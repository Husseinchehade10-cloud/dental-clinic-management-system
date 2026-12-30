import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import {
  getChatMessages, getChatDays, sendChatMessage, markChatRead, getPatients,
} from '../services/api';
import {
  MessageSquare, Send, Check, CheckCheck, Loader2,
  Mic, MicOff, Tag, User, ChevronUp,
} from 'lucide-react';

// ── Local date helper (YYYY-MM-DD in browser's local timezone) ────────────────
const localDateStr = (d = new Date()) =>
  d.getFullYear() + '-' +
  String(d.getMonth() + 1).padStart(2, '0') + '-' +
  String(d.getDate()).padStart(2, '0');

// ── Patient tag regex ─────────────────────────────────────────────────────────
// Format stored in DB: [patient:42:John Doe]
const TAG_RE    = /(\[patient:\d+:[^\]]+\])/g;
const TAG_PARSE = /^\[patient:(\d+):([^\]]+)\]$/;

const DoctorChat = () => {
  const { lang } = useThemeLang();
  const { user, role } = useUser();
  const navigate = useNavigate();

  // ── Day-based message state ───────────────────────────────────────────────────
  const [messagesByDate, setMessagesByDate] = useState({});   // { "2026-05-31": [...] }
  const [allDays,        setAllDays]        = useState([]);   // DESC from API
  const [loadedDays,     setLoadedDays]     = useState([]);   // date strings loaded so far
  const [loadMoreBusy,   setLoadMoreBusy]   = useState(false);

  // ── UI state ──────────────────────────────────────────────────────────────────
  const [inputText, setInputText] = useState('');
  const [sending,   setSending]   = useState(false);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // ── Voice state ───────────────────────────────────────────────────────────────
  const [isRecording,    setIsRecording]    = useState(false);
  const [voiceError,     setVoiceError]     = useState('');
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognizerRef = useRef(null);

  // ── Patient picker state ──────────────────────────────────────────────────────
  const [patients,          setPatients]          = useState([]);
  const [patientQuery,      setPatientQuery]      = useState('');
  const [showPatientPicker, setShowPatientPicker] = useState(false);
  const [patientsLoaded,    setPatientsLoaded]    = useState(false);
  const pickerRef = useRef(null);

  // ── Refs ──────────────────────────────────────────────────────────────────────
  const messagesEndRef = useRef(null);
  const textareaRef    = useRef(null);
  const pollRef        = useRef(null);

  const senderName = user?.FullName || (role === 'Doctor' ? 'Doctor' : 'Secretary');
  const today      = localDateStr();

  // ── Helpers ───────────────────────────────────────────────────────────────────

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d   = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return (
      d.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ' ' +
      d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
  };

  const formatDateLabel = (dateStr) => {
    const d   = new Date(dateStr + 'T12:00:00');
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return lang === 'fr' ? "Aujourd'hui" : 'Today';
    }
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) {
      return lang === 'fr' ? 'Hier' : 'Yesterday';
    }
    return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  };

  // ── Data fetching ─────────────────────────────────────────────────────────────

  const fetchDay = useCallback(async (date, opts = {}) => {
    const { doMark = false, showError = false } = opts;
    try {
      const data = await getChatMessages(date);
      setMessagesByDate(prev => ({ ...prev, [date]: data }));
      setError('');
      if (doMark && role) markChatRead(role).catch(() => {});
    } catch {
      if (showError) {
        setError(lang === 'fr'
          ? 'Impossible de charger les messages.'
          : 'Could not load messages.');
      }
    }
  }, [role, lang]);

  // Mount: load days list + today in parallel, then start 3s poll for today
  useEffect(() => {
    let alive = true;

    Promise.all([getChatDays(), getChatMessages(today)])
      .then(([days, msgs]) => {
        if (!alive) return;
        setAllDays(days.length ? days : [today]);
        setLoadedDays([today]);
        setMessagesByDate({ [today]: msgs });
        if (role) markChatRead(role).catch(() => {});
      })
      .catch(() => {
        if (!alive) return;
        setError(lang === 'fr'
          ? 'Impossible de charger les messages.'
          : 'Could not load messages.');
      })
      .finally(() => { if (alive) setLoading(false); });

    pollRef.current = setInterval(() => {
      fetchDay(today, { doMark: true });
    }, 3000);

    setVoiceSupported(
      !!(window.SpeechRecognition || window.webkitSpeechRecognition)
    );

    return () => {
      alive = false;
      clearInterval(pollRef.current);
      recognizerRef.current?.abort();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesByDate]);

  // Close patient picker on outside click
  useEffect(() => {
    if (!showPatientPicker) return;
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowPatientPicker(false);
        setPatientQuery('');
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showPatientPicker]);

  // ── Load More (one older day at a time) ───────────────────────────────────────

  const hasMoreDays = allDays.some(d => !loadedDays.includes(d));

  const loadMoreDay = async () => {
    const unloaded = allDays.filter(d => !loadedDays.includes(d));
    if (!unloaded.length) return;
    // allDays is DESC; first unloaded = the closest older day not yet shown
    const nextDay = unloaded[0];
    setLoadMoreBusy(true);
    try {
      const data = await getChatMessages(nextDay);
      setMessagesByDate(prev => ({ ...prev, [nextDay]: data }));
      setLoadedDays(prev => [...prev, nextDay]);
    } catch {
      // silent — user can retry
    }
    setLoadMoreBusy(false);
  };

  // ── Send ──────────────────────────────────────────────────────────────────────

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await sendChatMessage({ senderRole: role, senderName, messageText: text });
      setInputText('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
      await fetchDay(today, { doMark: true });
    } catch {
      // silent — user can retry
    }
    setSending(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    setInputText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  // ── Voice input ───────────────────────────────────────────────────────────────

  const handleVoice = () => {
    if (!voiceSupported) {
      setVoiceError(lang === 'fr'
        ? "La saisie vocale n'est pas prise en charge dans ce navigateur."
        : 'Voice input is not supported in this browser.');
      return;
    }
    if (isRecording) {
      recognizerRef.current?.stop();
      setIsRecording(false);
      return;
    }
    setVoiceError('');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r  = new SR();
    r.lang            = lang === 'fr' ? 'fr-FR' : 'en-US';
    r.interimResults  = false;
    r.maxAlternatives = 1;

    r.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInputText(prev => prev ? prev + ' ' + transcript : transcript);
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.style.height =
            Math.min(textareaRef.current.scrollHeight, 120) + 'px';
        }
      }, 0);
    };
    r.onerror = (e) => {
      if (e.error !== 'no-speech') {
        setVoiceError(lang === 'fr'
          ? 'Erreur de reconnaissance vocale. Veuillez réessayer.'
          : 'Speech recognition error. Please try again.');
      }
      setIsRecording(false);
    };
    r.onend = () => setIsRecording(false);

    recognizerRef.current = r;
    r.start();
    setIsRecording(true);
  };

  // ── Patient picker ────────────────────────────────────────────────────────────

  const openPatientPicker = async () => {
    setShowPatientPicker(v => !v);
    setPatientQuery('');
    if (!patientsLoaded) {
      try {
        const data = await getPatients();
        setPatients(data || []);
        setPatientsLoaded(true);
      } catch {
        setPatients([]);
      }
    }
  };

  const insertPatientTag = (patient) => {
    const tag = `[patient:${patient.PatientID}:${patient.FullName}] `;
    setInputText(prev => prev + tag);
    setShowPatientPicker(false);
    setPatientQuery('');
    textareaRef.current?.focus();
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height =
          Math.min(textareaRef.current.scrollHeight, 120) + 'px';
      }
    }, 0);
  };

  const filteredPatients = patientQuery.trim()
    ? patients
        .filter(p => p.FullName?.toLowerCase().includes(patientQuery.trim().toLowerCase()))
        .slice(0, 6)
    : patients.slice(0, 6);

  // ── Patient tag navigation ────────────────────────────────────────────────────

  const navigateToPatient = (id) => {
    navigate('/doctor-patients', { state: { openDrawer: true, returnPatientId: id } });
  };

  // ── Message text renderer ─────────────────────────────────────────────────────
  // Splits MessageText on [patient:ID:Name] markers and renders chips inline.

  const renderMessageText = (text, mine) => {
    const parts = text.split(TAG_RE);
    return parts.map((part, i) => {
      const m = part.match(TAG_PARSE);
      if (m) {
        const [, id, name] = m;
        return (
          <button
            key={i}
            onClick={() => navigateToPatient(id)}
            title={lang === 'fr' ? `Ouvrir : ${name}` : `Open patient: ${name}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '999px',
              border: mine
                ? '1px solid rgba(255,255,255,0.3)'
                : '1px solid rgba(168,85,247,0.35)',
              background: mine
                ? 'rgba(255,255,255,0.15)'
                : 'rgba(168,85,247,0.15)',
              color: mine ? '#ffffff' : '#c084fc',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              verticalAlign: 'middle',
              margin: '0 2px',
              lineHeight: 1.4,
            }}
          >
            <User size={11} />
            {name}
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // ── Message list builder ──────────────────────────────────────────────────────

  const buildItems = () => {
    const items = [];
    for (const date of [...loadedDays].sort()) {   // ASC — oldest day first
      items.push({ type: 'date', label: formatDateLabel(date), key: `d-${date}` });
      for (const msg of (messagesByDate[date] || [])) {
        items.push({ type: 'msg', msg });
      }
    }
    return items;
  };

  const isMine = (msg) => msg.SenderRole === role;

  const totalLoaded = loadedDays.reduce(
    (acc, d) => acc + (messagesByDate[d]?.length || 0), 0
  );

  // ── Styles ────────────────────────────────────────────────────────────────────

  const chatCard = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(15, 23, 42, 0.45)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid var(--border-color)',
    borderRadius: '24px',
    overflow: 'visible',          // allow picker to overflow card
    boxShadow: '0 30px 60px -15px rgba(0,0,0,0.4)',
    minHeight: 0,
    position: 'relative',
  };

  const myBubble = {
    maxWidth: '520px',
    padding: '10px 16px',
    borderRadius: '18px 18px 4px 18px',
    background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
    color: '#ffffff',
    fontSize: '14px',
    lineHeight: '1.55',
    wordBreak: 'break-word',
    boxShadow: '0 4px 12px rgba(37,99,235,0.35)',
  };

  const theirBubble = {
    maxWidth: '520px',
    padding: '10px 16px',
    borderRadius: '18px 18px 18px 4px',
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.08)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    lineHeight: '1.55',
    wordBreak: 'break-word',
  };

  const iconBtn = (active, activeColor) => ({
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    border: `1px solid ${active ? activeColor + '80' : 'var(--border-color)'}`,
    background: active ? activeColor + '22' : 'rgba(255,255,255,0.06)',
    color: active ? activeColor : 'var(--text-secondary)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  });

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="portal-layout">
      <style>{`
        @keyframes _chatSpin  { to { transform: rotate(360deg); } }
        @keyframes _chatPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>

      <Sidebar />

      <div className="portal-main">
        <Navbar />

        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)', padding: '24px', gap: '20px' }}>

          {/* Page header */}
          <div style={{ flexShrink: 0 }}>
            <h1 className="dashboard-heading" style={{ fontSize: '22px', marginBottom: '4px' }}>
              {lang === 'fr' ? 'Messagerie interne' : 'Internal Messaging'}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px' }}>
              {lang === 'fr'
                ? 'Canal privé · Docteur ↔ Secrétaire'
                : 'Private channel · Doctor ↔ Secretary'}
            </p>
          </div>

          {/* Chat card */}
          <div style={chatCard}>

            {/* ── Messages scroll area ── */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '2px', scrollBehavior: 'smooth' }}>

              {loading && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, color: 'var(--text-secondary)' }}>
                  <Loader2 size={28} style={{ animation: '_chatSpin 1s linear infinite' }} />
                </div>
              )}

              {!loading && error && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
                  <p style={{ color: '#f87171', fontSize: '14px' }}>{error}</p>
                </div>
              )}

              {!loading && !error && (
                <>
                  {/* Read More button */}
                  {hasMoreDays && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
                      <button
                        onClick={loadMoreDay}
                        disabled={loadMoreBusy}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 18px',
                          borderRadius: '999px',
                          border: '1px solid var(--border-color)',
                          background: 'rgba(255,255,255,0.05)',
                          color: 'var(--text-secondary)',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: loadMoreBusy ? 'not-allowed' : 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {loadMoreBusy
                          ? <Loader2 size={13} style={{ animation: '_chatSpin 1s linear infinite' }} />
                          : <ChevronUp size={13} />
                        }
                        {lang === 'fr' ? 'Voir plus' : 'Read More'}
                      </button>
                    </div>
                  )}

                  {/* Empty state */}
                  {totalLoaded === 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: '14px', color: 'var(--text-secondary)' }}>
                      <MessageSquare size={52} style={{ opacity: 0.25 }} />
                      <p style={{ fontSize: '14px', textAlign: 'center' }}>
                        {lang === 'fr'
                          ? "Aucun message pour l'instant.\nCommencez la conversation !"
                          : 'No messages yet.\nStart the conversation!'}
                      </p>
                    </div>
                  )}

                  {/* Message list */}
                  {buildItems().map((item) => {
                    if (item.type === 'date') {
                      return (
                        <div key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '20px 0 12px' }}>
                          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
                          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap', padding: '4px 10px', background: 'rgba(255,255,255,0.04)', borderRadius: '999px', border: '1px solid var(--border-color)' }}>
                            {item.label}
                          </span>
                          <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
                        </div>
                      );
                    }

                    const { msg } = item;
                    const mine    = isMine(msg);

                    return (
                      <div key={msg.MessageID} style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: '10px' }}>
                        {/* Sender meta */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '5px', flexDirection: mine ? 'row-reverse' : 'row' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, color: mine ? '#60a5fa' : '#a78bfa' }}>
                            {msg.SenderName}
                          </span>
                          <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: mine ? 'rgba(59,130,246,0.12)' : 'rgba(168,85,247,0.12)', color: mine ? '#60a5fa' : '#a78bfa', fontWeight: 600, border: mine ? '1px solid rgba(59,130,246,0.2)' : '1px solid rgba(168,85,247,0.2)' }}>
                            {msg.SenderRole}
                          </span>
                          <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                            {formatTime(msg.SentAt)}
                          </span>
                        </div>

                        {/* Bubble + read receipt */}
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', flexDirection: mine ? 'row-reverse' : 'row' }}>
                          <div style={mine ? myBubble : theirBubble}>
                            {renderMessageText(msg.MessageText, mine)}
                          </div>
                          {mine && (
                            <span
                              title={msg.ReadAt
                                ? (lang === 'fr' ? 'Lu' : 'Read')
                                : (lang === 'fr' ? 'Envoyé' : 'Sent')}
                              style={{ color: msg.ReadAt ? '#38bdf8' : 'rgba(148,163,184,0.55)', flexShrink: 0, paddingBottom: '3px' }}
                            >
                              {msg.ReadAt ? <CheckCheck size={14} /> : <Check size={14} />}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* ── Patient picker dropdown (positioned relative to card) ── */}
            {showPatientPicker && (
              <div
                ref={pickerRef}
                style={{
                  position: 'absolute',
                  bottom: '76px',
                  left: '20px',
                  width: '320px',
                  background: 'rgba(15, 23, 42, 0.97)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '16px',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                  zIndex: 50,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: '12px' }}>
                  <input
                    autoFocus
                    value={patientQuery}
                    onChange={e => setPatientQuery(e.target.value)}
                    placeholder={lang === 'fr' ? 'Rechercher un patient…' : 'Search patient…'}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {filteredPatients.length === 0 ? (
                    <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                      {lang === 'fr' ? 'Aucun patient trouvé' : 'No patients found'}
                    </div>
                  ) : filteredPatients.map(p => (
                    <button
                      key={p.PatientID}
                      onClick={() => insertPatientTag(p)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 14px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-primary)',
                        fontSize: '13.5px',
                        textAlign: 'left',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                    >
                      <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <User size={14} style={{ color: '#a78bfa' }} />
                      </span>
                      <span style={{ fontWeight: 500 }}>{p.FullName}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Input area ── */}
            <div style={{ flexShrink: 0, borderTop: '1px solid var(--border-color)', padding: '14px 20px', display: 'flex', gap: '8px', alignItems: 'flex-end', background: 'rgba(0,0,0,0.18)', position: 'relative' }}>

              {/* Voice error banner */}
              {voiceError && (
                <div style={{
                  position: 'absolute',
                  bottom: '100%',
                  left: '20px',
                  right: '20px',
                  marginBottom: '8px',
                  padding: '8px 14px',
                  background: 'rgba(239,68,68,0.12)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '10px',
                  color: '#f87171',
                  fontSize: '12.5px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <span>{voiceError}</span>
                  <button onClick={() => setVoiceError('')} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '16px', lineHeight: 1, padding: '0 0 0 8px' }}>×</button>
                </div>
              )}

              {/* Tag patient button */}
              <button
                onClick={openPatientPicker}
                title={lang === 'fr' ? 'Taguer un patient' : 'Tag a patient'}
                style={iconBtn(showPatientPicker, '#a78bfa')}
              >
                <Tag size={18} />
              </button>

              {/* Mic button */}
              <button
                onClick={handleVoice}
                title={isRecording
                  ? (lang === 'fr' ? "Arrêter l'enregistrement" : 'Stop recording')
                  : (lang === 'fr' ? 'Saisie vocale' : 'Voice input')}
                style={{
                  ...iconBtn(isRecording, '#f87171'),
                  animation: isRecording ? '_chatPulse 1.5s ease infinite' : 'none',
                }}
              >
                {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
              </button>

              {/* Text input */}
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={
                  isRecording
                    ? (lang === 'fr' ? 'Écoute en cours…' : 'Listening…')
                    : (lang === 'fr'
                        ? 'Tapez votre message… (Entrée pour envoyer, Maj+Entrée pour nouvelle ligne)'
                        : 'Type your message… (Enter to send, Shift+Enter for new line)')
                }
                style={{
                  flex: 1,
                  resize: 'none',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '14px',
                  padding: '12px 16px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  lineHeight: '1.5',
                  maxHeight: '120px',
                  overflowY: 'auto',
                  fontFamily: 'inherit',
                  transition: 'border-color 0.2s ease',
                }}
                onFocus={e => { e.target.style.borderColor = 'rgba(59,130,246,0.6)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border-color)'; }}
              />

              {/* Send button */}
              <button
                onClick={handleSend}
                disabled={!inputText.trim() || sending}
                title={lang === 'fr' ? 'Envoyer' : 'Send'}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  border: 'none',
                  background: !inputText.trim() || sending
                    ? 'rgba(255,255,255,0.06)'
                    : 'linear-gradient(135deg, #2563eb, #4f46e5)',
                  color: !inputText.trim() || sending ? 'var(--text-secondary)' : 'white',
                  cursor: !inputText.trim() || sending ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                  boxShadow: !inputText.trim() || sending ? 'none' : '0 4px 14px rgba(37,99,235,0.45)',
                }}
              >
                {sending
                  ? <Loader2 size={18} style={{ animation: '_chatSpin 1s linear infinite' }} />
                  : <Send size={18} />
                }
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorChat;