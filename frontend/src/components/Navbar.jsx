import React, { useState, useEffect, useRef } from 'react';
import { Menu, Bell, X, Lock, Eye, EyeOff, Clock, CheckCircle2, Printer, Send } from 'lucide-react';
import { formatLebaneseWhatsAppPhone } from '../utils/patientUtils';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import {
  getPatientResetRequestsAPI,
  resolvePatientResetAPI,
  getPatientResetHistoryAPI,
} from '../services/api';

const Navbar = ({ title }) => {
  const { openSidebar, lang, t } = useThemeLang();
  const { role } = useUser();

  const isStaff = role === 'Doctor' || role === 'Secretary';

  // ── Bell / notification state ─────────────────────────────────────────────
  const [bellOpen, setBellOpen] = useState(false);
  const [bellTab, setBellTab] = useState('pending');
  const [pendingList, setPendingList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [prPasswords, setPrPasswords] = useState({});
  const [prShowPw, setPrShowPw] = useState({});
  const [prResolving, setPrResolving] = useState({});
  const [prMsg, setPrMsg] = useState(null);
  const panelRef = useRef(null);

  // ── Resolve popup state ───────────────────────────────────────────────────
  // null | { patientName, username, password, phoneNumber, resolvedAt }
  const [resolvePopup, setResolvePopup] = useState(null);
  const [showResolvePw, setShowResolvePw] = useState(false);

  const fetchPending = async () => {
    setPendingLoading(true);
    try {
      const data = await getPatientResetRequestsAPI();
      setPendingList(Array.isArray(data) ? data : []);
    } catch {
      setPendingList([]);
    } finally {
      setPendingLoading(false);
    }
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const data = await getPatientResetHistoryAPI();
      setHistoryList(Array.isArray(data) ? data : []);
    } catch {
      setHistoryList([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Fetch badge count on mount
  useEffect(() => {
    if (isStaff) fetchPending();
  }, [isStaff]); // eslint-disable-line react-hooks/exhaustive-deps

  // Background polling — refresh badge count every 15 seconds
  useEffect(() => {
    if (!isStaff) return;
    const interval = setInterval(fetchPending, 15000);
    return () => clearInterval(interval);
  }, [isStaff]); // eslint-disable-line react-hooks/exhaustive-deps

  // Refresh pending when panel opens; load history when switching to history tab
  useEffect(() => {
    if (bellOpen) fetchPending();
  }, [bellOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (bellOpen && bellTab === 'history') fetchHistory();
  }, [bellTab]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-clear prMsg
  useEffect(() => {
    if (!prMsg) return;
    const timer = setTimeout(() => setPrMsg(null), 4000);
    return () => clearTimeout(timer);
  }, [prMsg]);

  // Close panel on outside click
  useEffect(() => {
    if (!bellOpen) return;
    const handleClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [bellOpen]);

  const handleResolve = async (requestId) => {
    const newPassword = prPasswords[requestId] || '';
    if (newPassword.length < 8) {
      setPrMsg({ type: 'error', text: t('prPasswordShort') });
      return;
    }
    setPrResolving((prev) => ({ ...prev, [requestId]: true }));
    setPrMsg(null);
    try {
      const data = await resolvePatientResetAPI(requestId, newPassword);
      setPendingList((prev) => prev.filter((r) => r.RequestID !== requestId));
      setPrPasswords((prev) => { const n = { ...prev }; delete n[requestId]; return n; });
      // Use server's resolvedAt so popup and panel both parse the same SQL Server local timestamp
      setResolvePopup({
        patientName: data.patient?.fullName || '',
        username: data.patient?.username || '',
        password: newPassword,
        phoneNumber: data.patient?.phoneNumber || '',
        resolvedAt: data.resolvedAt ? parseSqlDate(data.resolvedAt) : new Date(),
      });
      setShowResolvePw(false);
    } catch (err) {
      setPrMsg({ type: 'error', text: err.message || 'Failed to reset password.' });
    } finally {
      setPrResolving((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  const handleResolvePrint = (popup) => {
    const isFr = lang === 'fr';
    // Always en-GB for consistent display — same as WhatsApp (avoids fr-FR quirks on Windows)
    const dateStr = popup.resolvedAt.toLocaleDateString('en-GB');
    const timeStr = popup.resolvedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    // Build non-ASCII chars via code points so the source stays pure ASCII;
    // <meta charset="UTF-8"> in the print window handles any dynamic text (patient names).
    const E = String.fromCodePoint(0x00E9); // é
    const subtitle = isFr ? 'R' + E + 'initialisation du mot de passe' : 'Password Reset';
    const timeLabel  = isFr ? 'Heure' : 'Time';
    const userLabel  = isFr ? "Nom d'utilisateur" : 'Username';
    const pwLabel    = isFr ? 'Mot de passe' : 'Password';
    const printWindow = window.open('', '_blank');
    printWindow.document.write(
      '<html><head>' +
      '<meta charset="UTF-8" />' +
      '<title>DCMS - Password Reset</title>' +
      '<style>' +
      '  body { font-family: "Segoe UI", sans-serif; padding: 40px; background: #fff; display: flex; justify-content: center; align-items: center; height: 90vh; margin: 0; }' +
      '  .card { border: 2px dashed #0ea5e9; border-radius: 16px; padding: 40px; max-width: 420px; width: 100%; text-align: center; }' +
      '  .logo { font-size: 26px; font-weight: 800; color: #0ea5e9; margin-bottom: 4px; letter-spacing: 1px; }' +
      '  .subtitle { font-size: 12px; color: #64748b; margin-bottom: 28px; text-transform: uppercase; letter-spacing: 0.5px; }' +
      '  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid #e2e8f0; text-align: left; }' +
      '  .meta-label { font-size: 10px; color: #64748b; font-weight: 600; text-transform: uppercase; }' +
      '  .meta-value { font-size: 13px; color: #0f172a; font-weight: 700; }' +
      '  .field { margin-bottom: 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; text-align: left; }' +
      '  .field-label { font-size: 10px; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px; }' +
      '  .field-value { font-family: "Courier New", monospace; font-size: 20px; font-weight: 800; color: #0f172a; letter-spacing: 1px; }' +
      '  @media print { .card { border: 2px dashed #000; box-shadow: none; } }' +
      '</style></head><body>' +
      '<div class="card">' +
      '  <div class="logo">DCMS PORTAL</div>' +
      '  <div class="subtitle">' + subtitle + '</div>' +
      '  <div class="meta">' +
      '    <div><div class="meta-label">Patient</div><div class="meta-value">' + (popup.patientName || '—') + '</div></div>' +
      '    <div><div class="meta-label">Date</div><div class="meta-value">' + dateStr + '</div></div>' +
      '    <div><div class="meta-label">' + timeLabel + '</div><div class="meta-value">' + timeStr + '</div></div>' +
      '  </div>' +
      '  <div class="field"><div class="field-label">' + userLabel + '</div><div class="field-value">' + popup.username + '</div></div>' +
      '  <div class="field"><div class="field-label">' + pwLabel + '</div><div class="field-value">' + popup.password + '</div></div>' +
      '</div>' +
      '<script>window.onload=function(){window.print();setTimeout(function(){window.close();},500);};</script>' +
      '</body></html>'
    );
    printWindow.document.close();
  };

  const handleResolveWhatsApp = (popup) => {
    const phone = formatLebaneseWhatsAppPhone(popup.phoneNumber);
    if (!phone) {
      alert(lang === 'fr' ? 'Invalid phone number for WhatsApp. (Numero invalide)' : 'Invalid phone number for WhatsApp.');
      return;
    }
    const dateStr = popup.resolvedAt.toLocaleDateString('en-GB');
    const timeStr = popup.resolvedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    const cp = String.fromCodePoint;
    const AR_HDR  = cp(0x062A,0x062D,0x062F,0x064A,0x062B,0x20,0x0643,0x0644,0x0645,0x0629,0x20,0x0627,0x0644,0x0645,0x0631,0x0648,0x0631);
    const AR_USER = cp(0x0627,0x0633,0x0645,0x20,0x0627,0x0644,0x0645,0x0633,0x062A,0x062E,0x062F,0x0645);
    const AR_PW   = cp(0x0643,0x0644,0x0645,0x0629,0x20,0x0627,0x0644,0x0645,0x0631,0x0648,0x0631,0x20,0x0627,0x0644,0x062C,0x062F,0x064A,0x062F,0x0629);
    const AR_DATE = cp(0x0627,0x0644,0x062A,0x0627,0x0631,0x064A,0x062E);
    const AR_TIME = cp(0x0627,0x0644,0x0648,0x0642,0x062A);
    const REIN    = 'R' + cp(0x00E9) + 'initialisation';

    const msg = [
      '*Password Reset / ' + REIN + ' / ' + AR_HDR + '*',
      '',
      'AR:',
      AR_USER + ': ' + popup.username,
      AR_PW   + ': ' + popup.password,
      AR_DATE + ': ' + dateStr,
      AR_TIME + ': ' + timeStr,
      '',
      'FR:',
      "Nom d'utilisateur: " + popup.username,
      'Nouveau mot de passe: ' + popup.password,
      'Date: ' + dateStr,
      'Heure: ' + timeStr,
      '',
      'EN:',
      'Username: ' + popup.username,
      'New Password: ' + popup.password,
      'Date: ' + dateStr,
      'Time: ' + timeStr,
    ].join('\n');

    window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(msg), '_blank');
  };

  // Strip trailing Z so the browser treats the mssql-serialized DATETIME as the
  // server's local value — no UTC→local conversion, no timezone shift.
  const parseSqlDate = (d) => {
    if (!d) return new Date();
    const s = typeof d === 'string' ? d.replace(/Z$/, '') : d;
    return new Date(s);
  };

  const fmtDate = (d) => {
    if (!d) return '—';
    return parseSqlDate(d).toLocaleString('en-GB');
  };

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={openSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>
      </div>

      {isStaff && (
        <div style={{ position: 'relative' }} ref={panelRef}>
          {/* ── Bell button ── */}
          <button
            type="button"
            onClick={() => setBellOpen((v) => !v)}
            style={{
              background: bellOpen ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.05)',
              border: `1px solid ${bellOpen ? 'rgba(59,130,246,0.4)' : 'rgba(255,255,255,0.08)'}`,
              borderRadius: '10px',
              width: '40px', height: '40px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
              color: bellOpen ? '#3b82f6' : 'var(--text-secondary, #94a3b8)',
              position: 'relative',
              transition: 'all 0.2s',
              marginRight: '8px',
            }}
            aria-label="Notifications"
          >
            <Bell size={20} />
            {pendingList.length > 0 && (
              <span style={{
                position: 'absolute', top: '-5px', right: '-5px',
                background: '#ef4444', color: '#fff',
                borderRadius: '50%', minWidth: '18px', height: '18px',
                fontSize: '10px', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid var(--bg-primary, #0f172a)',
                padding: '0 2px',
              }}>
                {pendingList.length > 9 ? '9+' : pendingList.length}
              </span>
            )}
          </button>

          {/* ── Notification panel ── */}
          {bellOpen && (
            <div style={{
              position: 'absolute', top: 'calc(100% + 10px)', right: 0,
              width: '460px', maxWidth: 'calc(100vw - 24px)',
              background: 'var(--card-bg, #1e293b)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '16px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              zIndex: 1000,
              overflow: 'hidden',
            }}>
              {/* Panel header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px 0' }}>
                <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-primary, #f1f5f9)' }}>
                  {t('notifBellTitle')}
                </span>
                <button type="button" onClick={() => setBellOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary, #94a3b8)', display: 'flex', padding: '4px' }}>
                  <X size={18} />
                </button>
              </div>

              {/* Tabs */}
              <div style={{ display: 'flex', padding: '10px 20px 0', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                {[
                  { key: 'pending', label: pendingList.length > 0 ? `${t('notifPendingTab')} (${pendingList.length})` : t('notifPendingTab') },
                  { key: 'history', label: t('notifHistoryTab') },
                ].map(({ key, label }) => (
                  <button key={key} type="button"
                    onClick={() => setBellTab(key)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      padding: '6px 14px 10px',
                      fontSize: '13px', fontWeight: 600,
                      color: bellTab === key ? '#3b82f6' : 'var(--text-secondary, #94a3b8)',
                      borderBottom: bellTab === key ? '2px solid #3b82f6' : '2px solid transparent',
                      transition: 'color 0.15s',
                      marginBottom: '-1px',
                    }}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Panel body */}
              <div style={{ maxHeight: '420px', overflowY: 'auto', padding: '12px 20px 16px' }}>

                {/* ── Pending tab ── */}
                {bellTab === 'pending' && (
                  pendingLoading ? (
                    <div style={{ textAlign: 'center', padding: '32px' }}>
                      <div className="spinner" style={{ margin: '0 auto' }} />
                    </div>
                  ) : pendingList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-secondary, #94a3b8)', fontSize: '14px' }}>
                      <CheckCircle2 size={32} style={{ marginBottom: '8px', opacity: 0.4 }} />
                      <p style={{ margin: 0 }}>{t('prNoRequests')}</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {pendingList.map((req) => (
                        <div key={req.RequestID} style={{
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.07)',
                          borderRadius: '12px', padding: '14px 16px',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                            <div>
                              <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary, #f1f5f9)' }}>
                                {req.PatientFullName}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary, #94a3b8)', marginTop: '2px' }}>
                                {t('prUsernameLabel')}: <span style={{ color: 'var(--text-primary, #f1f5f9)' }}>{req.Username}</span>
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #94a3b8)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Clock size={11} />
                                {fmtDate(req.RequestedAt)}
                              </div>
                            </div>
                            <span style={{
                              background: 'rgba(234,179,8,0.12)', color: '#eab308',
                              border: '1px solid rgba(234,179,8,0.3)',
                              borderRadius: '20px', padding: '2px 10px',
                              fontSize: '11px', fontWeight: 600, flexShrink: 0,
                            }}>
                              {lang === 'fr' ? 'En attente' : 'Pending'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <div style={{ flex: 1, position: 'relative' }}>
                              <div className="input-icon-wrapper" style={{ top: '50%', transform: 'translateY(-50%)' }}>
                                <Lock size={16} />
                              </div>
                              <input
                                type={prShowPw[req.RequestID] ? 'text' : 'password'}
                                className="input-field password-field"
                                style={{ fontSize: '13px', padding: '8px 36px' }}
                                placeholder={t('prSetPassword')}
                                value={prPasswords[req.RequestID] || ''}
                                onChange={(e) => setPrPasswords((prev) => ({ ...prev, [req.RequestID]: e.target.value }))}
                              />
                              <button type="button" className="password-toggle-btn" tabIndex={-1}
                                onClick={() => setPrShowPw((prev) => ({ ...prev, [req.RequestID]: !prev[req.RequestID] }))}>
                                {prShowPw[req.RequestID] ? <EyeOff size={16} /> : <Eye size={16} />}
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleResolve(req.RequestID)}
                              disabled={prResolving[req.RequestID] || !prPasswords[req.RequestID]}
                              style={{
                                padding: '8px 14px', fontSize: '12px', fontWeight: 600,
                                background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                                border: 'none', borderRadius: '8px', color: '#fff',
                                cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                                opacity: (prResolving[req.RequestID] || !prPasswords[req.RequestID]) ? 0.5 : 1,
                              }}
                            >
                              {prResolving[req.RequestID] ? t('prResolving') : t('prResolve')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {/* ── History tab ── */}
                {bellTab === 'history' && (
                  historyLoading ? (
                    <div style={{ textAlign: 'center', padding: '32px' }}>
                      <div className="spinner" style={{ margin: '0 auto' }} />
                    </div>
                  ) : historyList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-secondary, #94a3b8)', fontSize: '14px' }}>
                      <CheckCircle2 size={32} style={{ marginBottom: '8px', opacity: 0.4 }} />
                      <p style={{ margin: 0 }}>{t('notifNoHistory')}</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {historyList.map((req) => (
                        <div key={req.RequestID} style={{
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.07)',
                          borderRadius: '12px', padding: '12px 16px',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary, #f1f5f9)' }}>
                                {req.PatientFullName}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary, #94a3b8)', marginTop: '2px' }}>
                                {t('prUsernameLabel')}: <span style={{ color: 'var(--text-primary, #f1f5f9)' }}>{req.Username}</span>
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #94a3b8)', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span>{t('prRequestedAt')}: {fmtDate(req.RequestedAt)}</span>
                                <span>{t('notifResolvedAt')}: {fmtDate(req.ResolvedAt)}</span>
                                {req.ResolvedBy && (
                                  <span>{t('notifResolvedBy')}: {req.ResolvedBy}</span>
                                )}
                              </div>
                            </div>
                            <span style={{
                              background: 'rgba(34,197,94,0.1)', color: '#22c55e',
                              border: '1px solid rgba(34,197,94,0.25)',
                              borderRadius: '20px', padding: '2px 10px',
                              fontSize: '11px', fontWeight: 600, flexShrink: 0,
                            }}>
                              {req.Status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {prMsg && (
                  <div className={`status-alert ${prMsg.type}`} style={{ marginTop: '10px', padding: '8px 14px', fontSize: '13px' }}>
                    {prMsg.text}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Resolve credentials popup ─────────────────────────────────────────── */}
      {resolvePopup && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(10,15,28,0.85)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 2000,
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            border: '1px solid rgba(56,189,248,0.25)',
            borderRadius: '20px',
            padding: '36px 32px',
            width: '420px',
            maxWidth: 'calc(100vw - 32px)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
          }}>
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(56,189,248,0.2), rgba(52,211,153,0.2))',
                border: '2px solid rgba(52,211,153,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 14px',
              }}>
                <CheckCircle2 size={28} color="#34d399" />
              </div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#fff' }}>
                {t('resolvePopupTitle')}
              </h2>
              {resolvePopup.patientName && (
                <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#38bdf8', fontWeight: 600 }}>
                  {resolvePopup.patientName}
                </p>
              )}
            </div>

            {/* Date / Time row */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
              {[
                { label: t('resolvePopupDate'), value: resolvePopup.resolvedAt.toLocaleDateString('en-GB') },
                { label: t('resolvePopupTime'), value: resolvePopup.resolvedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) },
              ].map(({ label, value }) => (
                <div key={label} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '10px 14px' }}>
                  <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{label}</div>
                  <div style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: 700 }}>{value}</div>
                </div>
              ))}
            </div>

            {/* Username */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                {t('prUsernameLabel')}
              </div>
              <div style={{
                background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(56,189,248,0.2)',
                borderRadius: '10px', padding: '12px 16px',
                color: '#38bdf8', fontFamily: 'monospace', fontSize: '16px', fontWeight: 700, letterSpacing: '0.5px',
              }}>
                {resolvePopup.username}
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: '28px' }}>
              <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>
                {lang === 'fr' ? 'Mot de passe' : 'Password'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  flex: 1, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(56,189,248,0.2)',
                  borderRadius: '10px', padding: '12px 16px',
                  color: '#e2e8f0', fontFamily: 'monospace', fontSize: '16px', fontWeight: 700,
                  letterSpacing: showResolvePw ? '0.5px' : '4px',
                }}>
                  {showResolvePw ? resolvePopup.password : '•'.repeat(resolvePopup.password.length)}
                </div>
                <button
                  type="button"
                  onClick={() => setShowResolvePw((v) => !v)}
                  style={{
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px', color: '#94a3b8', width: '42px', height: '42px',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {showResolvePw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
              <button
                type="button"
                onClick={() => handleResolvePrint(resolvePopup)}
                style={{
                  flex: 1, padding: '12px', fontSize: '13px', fontWeight: 600,
                  background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.3)',
                  borderRadius: '10px', color: '#38bdf8', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                }}
              >
                <Printer size={16} />
                {t('resolvePopupPrint')}
              </button>
              <button
                type="button"
                onClick={() => handleResolveWhatsApp(resolvePopup)}
                style={{
                  flex: 1, padding: '12px', fontSize: '13px', fontWeight: 600,
                  background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)',
                  borderRadius: '10px', color: '#22c55e', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                }}
              >
                <Send size={16} />
                {t('resolvePopupWhatsApp')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setResolvePopup(null)}
              style={{
                width: '100%', padding: '13px', fontSize: '14px', fontWeight: 600,
                background: 'linear-gradient(135deg, #10b981, #059669)',
                border: 'none', borderRadius: '10px', color: '#fff', cursor: 'pointer',
              }}
            >
              {t('resolvePopupClose')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;