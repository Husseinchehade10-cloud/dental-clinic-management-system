import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, BadgeCheck, Clipboard, Calendar } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getPatientTretSessions, getPatientDiagnosesPatient } from '../../services/api';
import { getToothDisplayName, getSurfaceName } from '../../utils/dentalUtils';
import './PatientSessions.css';

// ── i18n ──────────────────────────────────────────────────────────────────────
const L = {
  en: {
    title: 'Sessions & Diagnoses',
    sub: 'Your dental treatment history.',
    sessions: 'Sessions',
    diagnoses: 'Diagnosis Records',
    noSessions: 'No sessions found.',
    noDiagnoses: 'No diagnosis records found.',
    active: 'Active', archived: 'Archived',
    today: 'Today',
    sessionDetail: 'Session Details',
    diagnosesSection: 'Diagnoses',
    completedSection: 'Completed Treatments',
    pendingSection: 'Pending Treatments',
    continuedSection: 'Completed in Later Session',
    sessionFee: 'Session Fee',
    consultFee: 'Consultation Fee',
    diagVisitPrice: 'Diagnosis visit price',
    customPrice: 'Custom session price',
    total: 'Total',
    treatments: 'treatments',
    diagnosis: 'diagnosis',
    diagnoses2: 'diagnoses',
    sessions2: 'sessions',
    session2: 'session',
    emptySession: 'Empty session',
    tooth: 'Tooth',
    pending: 'Pending',
    doneLater: 'Done later',
    closedOn: 'Closed',
    noLinkedDiag: 'No linked diagnoses.',
    sess: 'Sess.',
  },
  fr: {
    title: 'Séances & Diagnostics',
    sub: 'Votre historique de soins dentaires.',
    sessions: 'Séances',
    diagnoses: 'Dossiers Diagnostics',
    noSessions: 'Aucune séance trouvée.',
    noDiagnoses: 'Aucun dossier diagnostic trouvé.',
    active: 'Actif', archived: 'Archivé',
    today: "Aujourd'hui",
    sessionDetail: 'Détails de la séance',
    diagnosesSection: 'Diagnostics',
    completedSection: 'Actes Complétés',
    pendingSection: 'Actes en cours',
    continuedSection: 'Complétés en séance suivante',
    sessionFee: 'Frais de séance',
    consultFee: 'Frais de consultation',
    diagVisitPrice: 'Prix de la visite diagnostique',
    customPrice: 'Prix personnalisé',
    total: 'Total',
    treatments: 'actes',
    diagnosis: 'diagnostic',
    diagnoses2: 'diagnostics',
    sessions2: 'séances',
    session2: 'séance',
    emptySession: 'Séance vide',
    tooth: 'Dent',
    pending: 'En cours',
    doneLater: 'Complété après',
    closedOn: 'Clôturé le',
    noLinkedDiag: 'Aucun diagnostic lié.',
    sess: 'Séance',
  },
  ar: {
    title: 'الجلسات والتشخيصات',
    sub: 'سجل علاجاتك السنية.',
    sessions: 'الجلسات',
    diagnoses: 'سجلات التشخيص',
    noSessions: 'لا توجد جلسات.',
    noDiagnoses: 'لا توجد سجلات تشخيص.',
    active: 'نشط', archived: 'مؤرشف',
    today: 'اليوم',
    sessionDetail: 'تفاصيل الجلسة',
    diagnosesSection: 'التشخيصات',
    completedSection: 'العلاجات المكتملة',
    pendingSection: 'العلاجات الجارية',
    continuedSection: 'مكتمل في جلسة لاحقة',
    sessionFee: 'رسوم الجلسة',
    consultFee: 'رسوم الاستشارة',
    diagVisitPrice: 'سعر زيارة التشخيص',
    customPrice: 'سعر مخصص',
    total: 'الإجمالي',
    treatments: 'علاجات',
    diagnosis: 'تشخيص',
    diagnoses2: 'تشخيصات',
    sessions2: 'جلسات',
    session2: 'جلسة',
    emptySession: 'جلسة فارغة',
    tooth: 'السن',
    pending: 'معلق',
    doneLater: 'مكتمل لاحقاً',
    closedOn: 'مغلق بتاريخ',
    noLinkedDiag: 'لا توجد تشخيصات مرتبطة.',
    sess: 'جلسة',
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmtDate = (d, locale = 'en-GB') =>
  d ? new Date(d).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const isoDate = d => d ? (new Date(d).toLocaleDateString('sv')) : null; // YYYY-MM-DD

// Group treatments by tooth+service (deduplicate multi-surface)
const grpKey = t => `t${t.ToothNumber || ''}||s${t.ServicesID || t.ServiceName || ''}`;
const grpArr = arr => Object.values(arr.reduce((acc, t) => {
  const k = grpKey(t);
  if (!acc[k]) acc[k] = { ...t, _sides: t.SideNumber != null ? [t.SideNumber] : [] };
  else if (t.SideNumber != null && !acc[k]._sides.includes(t.SideNumber)) acc[k]._sides.push(t.SideNumber);
  return acc;
}, {}));

// Group diagnoses by tooth+name+service
const dgKey = d => `${d.ToothNumber || ''}||${d.DiagnosisName || ''}||${d.ServiceName || ''}`;
const grpDiags = arr => Object.values(arr.reduce((acc, d) => {
  const k = dgKey(d);
  if (!acc[k]) acc[k] = { ...d, _sides: d.SideNumber != null ? [d.SideNumber] : [], _photos: d.photos || [] };
  else {
    if (d.SideNumber != null && !acc[k]._sides.includes(d.SideNumber)) acc[k]._sides.push(d.SideNumber);
    acc[k]._photos = [...acc[k]._photos, ...(d.photos || [])];
  }
  return acc;
}, {}));

// ── Tooth chip ─────────────────────────────────────────────────────────────────
function ToothChip({ number, lang }) {
  const n = Number(number);
  const label = n === 51 ? (lang === 'fr' ? 'Supérieur' : 'Upper')
              : n === 52 ? (lang === 'fr' ? 'Inférieur' : 'Lower')
              : n === 53 ? (lang === 'fr' ? 'Tous' : 'All')
              : `${lang === 'fr' ? 'Dent' : 'Tooth'} ${number}`;
  return (
    <span className="ps2-chip ps2-chip-tooth">{label}</span>
  );
}

// ── Surface chips ──────────────────────────────────────────────────────────────
function SideChips({ sides }) {
  const arr = (sides && sides.length > 0) ? sides : [];
  return arr.map(s => (
    <span key={s} className="ps2-chip ps2-chip-side">{getSurfaceName(s)}</span>
  ));
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function PatientSessions({ patientId }) {
  const { lang } = useThemeLang();
  const t = L[lang] || L.en;
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  const [tab,                 setTab]                 = useState('sessions');
  const [tretSessions,        setTretSessions]        = useState([]);
  const [diagnosesPatientList,setDiagnosesPatientList]= useState([]);
  const [loading,             setLoading]             = useState(false);
  const [expandedSessionId,   setExpandedSessionId]   = useState(null);
  const [expandedDPId,        setExpandedDPId]        = useState(null);
  const [dpSubTab,            setDpSubTab]            = useState('active');

  useEffect(() => {
    if (!patientId) return;
    setLoading(true);
    Promise.all([
      getPatientTretSessions(patientId).catch(() => []),
      getPatientDiagnosesPatient(patientId).catch(() => []),
    ]).then(([sessions, dps]) => {
      setTretSessions(sessions || []);
      setDiagnosesPatientList(dps || []);
    }).finally(() => setLoading(false));
  }, [patientId]);

  const switchTab = next => { setTab(next); setExpandedSessionId(null); setExpandedDPId(null); };

  // ── DiagnosesPatient split ──
  const activeDPs   = diagnosesPatientList.filter(dp => Number(dp.Status) === 1);
  const archivedDPs = diagnosesPatientList.filter(dp => Number(dp.Status) === 0);
  const visibleDPs  = dpSubTab === 'active' ? activeDPs : archivedDPs;

  if (loading) {
    return (
      <div className="ps2-wrap">
        <div className="ps2-header">
          <h1 className="ps2-title">{t.title}</h1>
          <p className="ps2-sub">{t.sub}</p>
        </div>
        <div className="ps2-loading"><span className="ps2-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="ps2-wrap">
      <div className="ps2-header">
        <h1 className="ps2-title">{t.title}</h1>
        <p className="ps2-sub">{t.sub}</p>
      </div>

      {/* ── Tabs ── */}
      <div className="ps2-tabs">
        {[
          { key: 'sessions',  label: t.sessions,  count: tretSessions.length },
          { key: 'diagnoses', label: t.diagnoses, count: diagnosesPatientList.length },
        ].map(({ key, label, count }) => (
          <button key={key} className={`ps2-tab${tab === key ? ' active' : ''}`} onClick={() => switchTab(key)}>
            {label}
            {count > 0 && <span className="ps2-tab-badge">{count}</span>}
          </button>
        ))}
      </div>

      {/* ════════════════ SESSIONS TAB ════════════════ */}
      {tab === 'sessions' && (
        tretSessions.length === 0
          ? <div className="ps2-empty">{t.noSessions}</div>
          : (
            <div className="ps2-list">
              {[...tretSessions].sort((a, b) => new Date(b.Date) - new Date(a.Date)).map(session => {
                const sessionPrice         = Number(session.Price) || 0;
                const treatments           = session.treatments || [];
                const diagnoses            = session.diagnoses  || [];
                const sessDateStr          = isoDate(session.Date);
                const isExpanded           = expandedSessionId === session.TretSessionsId;
                const isToday              = session.Date && new Date(session.Date).toDateString() === new Date().toDateString();

                // Split treatments exactly like DoctorPatients
                const completedTreatments  = treatments.filter(t => {
                  if (t.StatusID !== 3) return false;
                  return isoDate(t.CreatedAt) === sessDateStr;
                });
                const continuedTreatments  = treatments.filter(t => {
                  if (t.StatusID !== 3) return false;
                  return isoDate(t.CreatedAt) !== sessDateStr;
                });
                const pendingTreatments    = treatments.filter(t => t.StatusID !== 3);

                const grpCompleted  = grpArr(completedTreatments);
                const grpPending    = grpArr(pendingTreatments);
                const grpContinued  = grpArr(continuedTreatments);
                const grpdDiagnoses = grpDiags(diagnoses);

                // DiagnosesPatient visit price (matched by date)
                const sessionDP     = diagnosesPatientList.find(dp => dp.Date && dp.Date.split('T')[0] === sessDateStr);
                const dpVisitPrice  = sessionDP ? (Number(sessionDP.Price) || 0) : 0;

                const completedServTotal = grpCompleted.reduce((sum, t) => sum + (Number(t.InvoiceTotal || t.ServicePrice) || 0), 0);
                const grandTotal         = sessionPrice + dpVisitPrice + completedServTotal;

                const dateLabel = session.Date
                  ? new Date(session.Date).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
                  : '—';

                return (
                  <div key={session.TretSessionsId} className={`ps2-card${isExpanded ? ' expanded' : ''}`}>

                    {/* ── Header row ── */}
                    <div className="ps2-card-header" onClick={() => setExpandedSessionId(isExpanded ? null : session.TretSessionsId)}>

                      {/* Session number bubble */}
                      <div className="ps2-sess-bubble">
                        <span className="ps2-sess-bubble-label">{t.sess}</span>
                        <span className="ps2-sess-bubble-num">#{session.SessionNumber}</span>
                      </div>

                      {/* Info column */}
                      <div className="ps2-card-info">
                        <div className="ps2-card-row1">
                          <span className="ps2-card-title">
                            {lang === 'fr' ? `Séance #${session.SessionNumber}` : `Session #${session.SessionNumber}`}
                          </span>
                          <span className="ps2-chip ps2-chip-date">{dateLabel}</span>
                          {isToday && <span className="ps2-today-badge">{t.today}</span>}
                          {treatments.length > 0 && (
                            <span className="ps2-chip ps2-chip-purple">
                              {completedTreatments.length}/{treatments.length} {t.treatments}
                            </span>
                          )}
                          {diagnoses.length > 0 && (
                            <span className="ps2-chip ps2-chip-amber">
                              {diagnoses.length} {diagnoses.length > 1 ? t.diagnoses2 : t.diagnosis}
                            </span>
                          )}
                        </div>
                        {/* Summary line */}
                        <div className="ps2-card-summary">
                          {[
                            ...completedTreatments.map(t => t.ServiceName).filter(Boolean),
                            ...diagnoses.map(d => d.DiagnosisName).filter(Boolean),
                          ].join(' · ') || t.emptySession}
                        </div>
                      </div>

                      {/* Total + chevron */}
                      <div className="ps2-card-right">
                        <span className="ps2-grand-total">{grandTotal.toFixed(2)} Dhs</span>
                        <span className="ps2-chevron">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                      </div>
                    </div>

                    {/* ── Expanded detail ── */}
                    {isExpanded && (
                      <div className="ps2-detail">
                        <div className="ps2-detail-section-title">
                          <BadgeCheck size={13} color="#38bdf8" />
                          {t.sessionDetail}
                        </div>

                        {/* Diagnoses in this session */}
                        {diagnoses.length > 0 && (
                          <div className="ps2-section">
                            <div className="ps2-section-header ps2-section-amber">
                              <span>{t.diagnosesSection}</span>
                              <span className="ps2-section-count ps2-count-amber">{grpdDiagnoses.length}</span>
                            </div>
                            {grpdDiagnoses.map((d, idx) => (
                              <div key={d.DiagnosisID || idx} className="ps2-row ps2-row-diag">
                                <span className="ps2-row-num">{idx + 1}</span>
                                <div className="ps2-row-body">
                                  <span className="ps2-diag-name">{d.DiagnosisName || '—'}</span>
                                  {d.ServiceName && <span className="ps2-diag-service">{d.ServiceName}</span>}
                                </div>
                                <div className="ps2-row-chips">
                                  {d.ToothNumber && <ToothChip number={d.ToothNumber} lang={lang} />}
                                  <SideChips sides={d._sides && d._sides.length > 0 ? d._sides : d.SideNumber != null ? [d.SideNumber] : []} />
                                </div>
                                <span className="ps2-row-price">
                                  {d.ServicePrice ? `${Number(d.ServicePrice).toFixed(2)} Dhs` : '—'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* DiagnosesPatient visit fee */}
                        {dpVisitPrice > 0 && (
                          <div className="ps2-row ps2-row-diag">
                            <span className="ps2-row-num">+</span>
                            <div className="ps2-row-body">
                              <span className="ps2-diag-name">{t.consultFee}</span>
                              <span className="ps2-diag-service">{t.diagVisitPrice}</span>
                            </div>
                            <div className="ps2-row-chips" />
                            <span className="ps2-row-price">{dpVisitPrice.toFixed(2)} Dhs</span>
                          </div>
                        )}

                        {/* Completed treatments (done on this session date) */}
                        {completedTreatments.length > 0 && (
                          <div className="ps2-section">
                            <div className="ps2-section-header ps2-section-green">
                              <span>{t.completedSection}</span>
                              <span className="ps2-section-count ps2-count-green">{grpCompleted.length}</span>
                            </div>
                            {grpCompleted.map((tr, idx) => (
                              <div key={tr.Real_WorkID || idx} className="ps2-row ps2-row-completed">
                                <span className="ps2-row-num">{idx + 1}</span>
                                <div className="ps2-row-body">
                                  <span className="ps2-treat-name">{tr.ServiceName || '—'}</span>
                                  {tr.ServiceCode && <span className="ps2-treat-code">{tr.ServiceCode}</span>}
                                </div>
                                <div className="ps2-row-chips">
                                  {tr.ToothNumber && <ToothChip number={tr.ToothNumber} lang={lang} />}
                                  <SideChips sides={tr._sides && tr._sides.length > 0 ? tr._sides : tr.SideNumber != null ? [tr.SideNumber] : []} />
                                </div>
                                <span className="ps2-row-price">
                                  {Number(tr.InvoiceTotal || tr.ServicePrice || 0).toFixed(2)} Dhs
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Pending treatments */}
                        {pendingTreatments.length > 0 && (
                          <div className="ps2-section">
                            <div className="ps2-section-header ps2-section-gray">
                              <span>{t.pendingSection}</span>
                              <span className="ps2-section-count ps2-count-gray">{grpPending.length}</span>
                            </div>
                            {grpPending.map((tr, idx) => (
                              <div key={tr.Real_WorkID || idx} className="ps2-row ps2-row-pending">
                                <span className="ps2-row-num">{idx + 1}</span>
                                <div className="ps2-row-body">
                                  <span className="ps2-treat-name ps2-treat-pending">{tr.ServiceName || '—'}</span>
                                  {tr.ServiceCode && <span className="ps2-treat-code">{tr.ServiceCode}</span>}
                                </div>
                                <div className="ps2-row-chips">
                                  {tr.ToothNumber && <ToothChip number={tr.ToothNumber} lang={lang} />}
                                  <SideChips sides={tr._sides && tr._sides.length > 0 ? tr._sides : tr.SideNumber != null ? [tr.SideNumber] : []} />
                                </div>
                                <span className="ps2-row-price ps2-pending-label">{t.pending}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Continued treatments (completed in a later session) */}
                        {continuedTreatments.length > 0 && (
                          <div className="ps2-section">
                            <div className="ps2-section-header ps2-section-blue">
                              <span>{t.continuedSection}</span>
                              <span className="ps2-section-count ps2-count-blue">{grpContinued.length}</span>
                            </div>
                            {grpContinued.map((tr, idx) => (
                              <div key={tr.Real_WorkID || idx} className="ps2-row ps2-row-continued">
                                <span className="ps2-row-num">{idx + 1}</span>
                                <div className="ps2-row-body">
                                  <span className="ps2-treat-name ps2-treat-continued">{tr.ServiceName || '—'}</span>
                                  {tr.ServiceCode && <span className="ps2-treat-code">{tr.ServiceCode}</span>}
                                </div>
                                <div className="ps2-row-chips">
                                  {tr.ToothNumber && <ToothChip number={tr.ToothNumber} lang={lang} />}
                                  <SideChips sides={tr._sides && tr._sides.length > 0 ? tr._sides : tr.SideNumber != null ? [tr.SideNumber] : []} />
                                </div>
                                <span className="ps2-row-price ps2-continued-label">{t.doneLater}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Session custom price */}
                        {sessionPrice > 0 && (
                          <div className="ps2-row ps2-row-fee">
                            <span className="ps2-row-num">+</span>
                            <div className="ps2-row-body">
                              <span className="ps2-diag-name ps2-fee-name">{t.sessionFee}</span>
                              <span className="ps2-diag-service">{t.customPrice}</span>
                            </div>
                            <div className="ps2-row-chips" />
                            <span className="ps2-row-price ps2-fee-price">{sessionPrice.toFixed(2)} Dhs</span>
                          </div>
                        )}

                        {/* Grand total */}
                        <div className="ps2-total-row">
                          <span className="ps2-total-label">{t.total}</span>
                          <span className="ps2-total-val">{grandTotal.toFixed(2)} Dhs</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
      )}

      {/* ════════════════ DIAGNOSES TAB ════════════════ */}
      {tab === 'diagnoses' && (
        <div className="ps2-diag-tab">
          {/* Sub-tabs: Active / Archived */}
          <div className="ps2-dp-subtabs">
            {[
              { key: 'active',   label: t.active,   count: activeDPs.length,   color: '#ef4444', activeBg: 'rgba(239,68,68,0.13)' },
              { key: 'archived', label: t.archived, count: archivedDPs.length, color: '#38bdf8', activeBg: 'rgba(56,189,248,0.11)' },
            ].map(st => {
              const isOn = dpSubTab === st.key;
              return (
                <button key={st.key} className={`ps2-dp-subtab${isOn ? ' active' : ''}`}
                  style={isOn ? { background: st.activeBg, color: st.color, borderColor: st.color + '44' } : {}}
                  onClick={() => { setDpSubTab(st.key); setExpandedDPId(null); }}>
                  {st.label}
                  <span className="ps2-dp-subtab-count"
                    style={isOn ? { background: st.color, color: '#fff' } : {}}>
                    {st.count}
                  </span>
                </button>
              );
            })}
          </div>

          {visibleDPs.length === 0 ? (
            <div className="ps2-empty">{t.noDiagnoses}</div>
          ) : (
            <div className="ps2-list">
              {visibleDPs.map(dp => {
                const isExpanded = expandedDPId === dp.DiagnosesPatientID;
                const isActive   = Number(dp.Status) === 1;
                const accent     = isActive ? '#ef4444' : '#38bdf8';
                const diagList   = dp.diagnoses || [];
                const diagCount  = diagList.length;
                const grpdDiags2 = grpDiags(diagList);
                const servTotal  = diagList.reduce((sum, d) => sum + (Number(d.ServicePrice) || 0), 0);
                const isToday    = dp.Date && new Date(dp.Date).toDateString() === new Date().toDateString();
                const dateLabel  = dp.Date
                  ? new Date(dp.Date).toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
                  : '—';

                return (
                  <div key={dp.DiagnosesPatientID} className={`ps2-card${isExpanded ? ' expanded' : ''}`}>

                    {/* ── Header ── */}
                    <div className="ps2-card-header" onClick={() => setExpandedDPId(isExpanded ? null : dp.DiagnosesPatientID)}>

                      {/* Icon badge */}
                      <div className="ps2-dp-icon" style={{ background: `rgba(${isActive ? '239,68,68' : '56,189,248'},0.12)`, border: `1px solid rgba(${isActive ? '239,68,68' : '56,189,248'},0.28)` }}>
                        <Clipboard size={17} color={accent} />
                      </div>

                      <div className="ps2-card-info">
                        <div className="ps2-card-row1">
                          <span className="ps2-card-title">{dateLabel}</span>
                          {isToday && <span className="ps2-today-badge">{t.today}</span>}
                          <span className="ps2-chip" style={{ background: `rgba(${isActive ? '239,68,68' : '56,189,248'},0.12)`, color: accent, border: `1px solid rgba(${isActive ? '239,68,68' : '56,189,248'},0.22)` }}>
                            {isActive ? t.active : t.archived}
                          </span>
                        </div>
                        <div className="ps2-dp-meta">
                          {dp.Price != null && Number(dp.Price) > 0 && (
                            <span className="ps2-chip ps2-chip-amber-price">{Number(dp.Price).toFixed(0)} Dhs</span>
                          )}
                          <span className="ps2-chip ps2-chip-gray">
                            <Clipboard size={9} style={{ marginRight: 3 }} />
                            {diagCount} {diagCount === 1 ? t.diagnosis : t.diagnoses2}
                          </span>
                          {dp.SessionCount != null && Number(dp.SessionCount) > 0 && (
                            <span className="ps2-chip ps2-chip-violet">
                              <Calendar size={9} style={{ marginRight: 3 }} />
                              {Number(dp.SessionCount)} {Number(dp.SessionCount) === 1 ? t.session2 : t.sessions2}
                            </span>
                          )}
                          {servTotal > 0 && (
                            <span className="ps2-chip ps2-chip-green-total">Σ {servTotal.toFixed(0)} Dhs</span>
                          )}
                          {!isActive && dp.EndDate && (
                            <span className="ps2-chip ps2-chip-closed">
                              {t.closedOn} {fmtDate(dp.EndDate)}
                            </span>
                          )}
                          {dp.Note && (
                            <span className="ps2-dp-note-preview">{dp.Note}</span>
                          )}
                        </div>
                      </div>

                      <div className="ps2-card-right">
                        <span className="ps2-chevron">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </span>
                      </div>
                    </div>

                    {/* ── Expanded diagnoses list ── */}
                    {isExpanded && (
                      <div className="ps2-detail">
                        {diagCount === 0 ? (
                          <p className="ps2-empty-sm">{t.noLinkedDiag}</p>
                        ) : (
                          <div className="ps2-diag-list">
                            {grpdDiags2.map(d => (
                              <div key={d.DiagnosisID} className="ps2-dp-diag-row"
                                style={{ background: `rgba(${isActive ? '239,68,68' : '56,189,248'},0.04)`, border: `1px solid rgba(${isActive ? '239,68,68' : '56,189,248'},0.1)` }}>
                                <div className="ps2-dp-diag-head">
                                  <span className="ps2-dp-diag-name" style={{ color: isActive ? '#fca5a5' : '#bae6fd' }}>
                                    {d.DiagnosisName || '—'}
                                  </span>
                                  {d.ToothNumber && <ToothChip number={d.ToothNumber} lang={lang} />}
                                  <SideChips sides={d._sides && d._sides.length > 0 ? d._sides : d.SideNumber != null ? [d.SideNumber] : []} />
                                </div>
                                {(d.ServiceName || (d.ServicePrice && Number(d.ServicePrice) > 0)) && (
                                  <div className="ps2-dp-diag-meta">
                                    {d.ServiceName && <span className="ps2-chip ps2-chip-violet">{d.ServiceName}</span>}
                                    {d.ServicePrice && Number(d.ServicePrice) > 0 && (
                                      <span className="ps2-dp-diag-price">{Number(d.ServicePrice).toFixed(2)} Dhs</span>
                                    )}
                                  </div>
                                )}
                                {d.Note && (
                                  <div className="ps2-dp-diag-note">{d.Note}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
