import React, { useState, useEffect } from 'react';
import { Activity, Pill, FileText, CheckCircle, AlertTriangle, MapPin, X } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { API_URL, getPatientDentalRecords, getPatientPrescriptions } from '../../services/api';
import { getToothDisplayName, getSurfaceName } from '../../utils/dentalUtils';
import './PatientLab.css';

// ── i18n ──────────────────────────────────────────────────────────────────────
const L = {
  en: {
    title: 'Lab & Prescriptions',
    sub: 'Your lab requests and medication prescriptions.',
    labTab: 'Lab Requests',
    rxTab: 'Prescriptions',
    noLab: 'No lab requests recorded.',
    noRx: 'No prescriptions recorded.',
    labHistory: 'Lab Requests History',
    lab: 'Lab', material: 'Material', materialCode: 'Code',
    sent: 'Sent', received: 'Received',
    note: 'Note', status: 'Status',
    tooth: 'Tooth', surface: 'Surface',
    uploadedOn: 'Uploaded',
    notUploaded: 'Image not yet uploaded',
    prescription: 'Prescription',
    labRequest: 'Lab Request',
    capsPerDay: 'caps/day',
    days: 'days',
    statusMap: {
      Pending: 'Pending', Sent: 'Sent',
      'In Progress': 'In Progress', Received: 'Received', Completed: 'Completed',
    },
    typeMap: { Standard: 'Standard', Chronic: 'Chronic', Special: 'Special', LabRequest: 'Lab Request' },
  },
  fr: {
    title: 'Labo & Ordonnances',
    sub: 'Vos demandes de laboratoire et ordonnances médicales.',
    labTab: 'Labo',
    rxTab: 'Ordonnances',
    noLab: 'Aucune demande de laboratoire.',
    noRx: 'Aucune ordonnance enregistrée.',
    labHistory: 'Historique Demandes Labo',
    lab: 'Labo', material: 'Matériau', materialCode: 'Code',
    sent: 'Envoyé', received: 'Reçu',
    note: 'Note', status: 'Statut',
    tooth: 'Dent', surface: 'Surface',
    uploadedOn: 'Uploadé le',
    notUploaded: 'Image non encore uploadée',
    prescription: 'Ordonnance',
    labRequest: 'Demande Labo',
    capsPerDay: 'caps/jour',
    days: 'jours',
    statusMap: {
      Pending: 'En attente', Sent: 'Envoyé',
      'In Progress': 'En cours', Received: 'Reçu', Completed: 'Terminé',
    },
    typeMap: { Standard: 'Standard', Chronic: 'Chronique', Special: 'Spécial', LabRequest: 'Demande Labo' },
  },
  ar: {
    title: 'المختبر والوصفات',
    sub: 'طلبات المختبر ووصفاتك الطبية.',
    labTab: 'المختبر',
    rxTab: 'الوصفات',
    noLab: 'لا توجد طلبات مختبر.',
    noRx: 'لا توجد وصفات مسجلة.',
    labHistory: 'سجل طلبات المختبر',
    lab: 'المختبر', material: 'المادة', materialCode: 'الكود',
    sent: 'الإرسال', received: 'الاستلام',
    note: 'ملاحظة', status: 'الحالة',
    tooth: 'السن', surface: 'السطح',
    uploadedOn: 'رُفع بتاريخ',
    notUploaded: 'الصورة لم تُرفع بعد',
    prescription: 'وصفة',
    labRequest: 'طلب مختبر',
    capsPerDay: 'حبة/يوم',
    days: 'أيام',
    statusMap: {
      Pending: 'معلق', Sent: 'مُرسَل',
      'In Progress': 'جارٍ', Received: 'مستلم', Completed: 'مكتمل',
    },
    typeMap: { Standard: 'عادي', Chronic: 'مزمن', Special: 'خاص', LabRequest: 'طلب مختبر' },
  },
};

const fmtDate = d => d
  ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  : '—';

// Lab status → colour (matches DoctorPatients exactly)
function labStatusColor(s) {
  if (s === 'Completed') return { color: '#10b981', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)' };
  if (s === 'Received')  return { color: '#e2e8f0', bg: 'rgba(226,232,240,0.1)', border: 'rgba(226,232,240,0.2)' };
  if (s === 'Sent' || s === 'In Progress') return { color: '#c084fc', bg: 'rgba(168,85,247,0.15)', border: 'rgba(168,85,247,0.3)' };
  return { color: '#ef4444', bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)' };
}

// Prescription type → colour
function typeColor(type, isLabRequest) {
  if (isLabRequest) return { color: '#10b981', bg: 'rgba(16,185,129,0.15)' };
  if (type === 'Chronic') return { color: '#d946ef', bg: 'rgba(217,70,239,0.1)' };
  if (type === 'Special') return { color: '#facc15', bg: 'rgba(234,179,8,0.1)' };
  return { color: '#38bdf8', bg: 'rgba(56,189,248,0.1)' };
}

// ── Simple lightbox ────────────────────────────────────────────────────────────
function Lightbox({ src, onClose }) {
  return (
    <div className="plab2-lightbox-overlay" onClick={onClose}>
      <button className="plab2-lightbox-close" onClick={onClose}><X size={18} /></button>
      <img src={src} alt="Prescription" className="plab2-lightbox-img" onClick={e => e.stopPropagation()} />
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function PatientLab({ patientId }) {
  const { lang } = useThemeLang();
  const t = L[lang] || L.en;

  const [tab,        setTab]        = useState('lab');
  const [labWorks,   setLabWorks]   = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [rxList,     setRxList]     = useState([]);
  const [lightbox,   setLightbox]   = useState(null);

  useEffect(() => {
    if (!patientId) return;
    Promise.all([
      getPatientDentalRecords(patientId),
      getPatientPrescriptions(patientId),
    ]).then(([dental, rx]) => {
      setLabWorks(dental?.labWorks   || []);
      setTreatments(dental?.treatments || []);
      setRxList(rx || []);
    }).catch(console.error);
  }, [patientId]);

  return (
    <div className="plab2-wrap">
      <div className="plab2-header">
        <h1 className="plab2-title">{t.title}</h1>
        <p className="plab2-sub">{t.sub}</p>
      </div>

      {/* Tabs */}
      <div className="plab2-tabs">
        {[
          { key: 'lab', label: t.labTab, count: labWorks.length },
          { key: 'rx',  label: t.rxTab,  count: rxList.length   },
        ].map(({ key, label, count }) => (
          <button key={key} className={`plab2-tab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
            {label}
            {count > 0 && <span className="plab2-tab-badge">{count}</span>}
          </button>
        ))}
      </div>

      {/* ════════════ LAB REQUESTS TAB ════════════ */}
      {tab === 'lab' && (
        <div className="plab2-section">
          {/* Section header — mirrors DoctorPatients "Lab Requests History" header */}
          <div className="plab2-section-title">
            <Activity size={13} color="#a855f7" />
            <span>{t.labHistory}</span>
            <span className="plab2-section-count">{labWorks.length}</span>
          </div>

          {labWorks.length === 0 ? (
            <div className="plab2-empty">{t.noLab}</div>
          ) : (
            <div className="plab2-list">
              {labWorks.map((lw, i) => {
                // Enrich with linked treatment — same as DoctorPatients
                const trt = treatments.find(tr => tr.Real_WorkID === lw.Real_WorkID);
                const sc  = labStatusColor(lw.LabStatus);
                return (
                  <div key={lw.Sending_To_LabID} className="plab2-lab-card" style={{ animationDelay: `${i * 45}ms` }}>

                    {/* ── Row 1: Tooth + service + status badge ── */}
                    <div className="plab2-lab-head">
                      <span className="plab2-lab-tooth">
                        {trt
                          ? `${getToothDisplayName(trt.ToothNumber, lang)}${trt.SideNumber ? ` (${getSurfaceName(trt.SideNumber, lang)})` : ''}`
                          : `RW #${lw.Real_WorkID}`}
                      </span>
                      <span className="plab2-lab-status"
                        style={{ color: sc.color, background: sc.bg, border: `1px solid ${sc.border}` }}>
                        {lw.LabStatus || 'Pending'}
                      </span>
                    </div>

                    {/* ── Service name ── */}
                    {trt?.ServiceName && (
                      <div className="plab2-lab-service">{trt.ServiceName}</div>
                    )}

                    {/* ── Lab + material info ── */}
                    <div className="plab2-lab-info">
                      <span>
                        🏢 {t.lab}: <strong>{lw.LabName || '—'}</strong>
                        {lw.LabLocation ? ` · ${lw.LabLocation}` : ''}
                      </span>
                      {lw.MaterialName && (
                        <span>
                          🧪 {t.material}: <strong>{lw.MaterialName}</strong>
                          {lw.MaterialCode ? ` (${lw.MaterialCode})` : ''}
                        </span>
                      )}
                    </div>

                    {/* ── Dates ── */}
                    <div className="plab2-lab-dates">
                      <span>{t.sent}: {fmtDate(lw.SendAt)}</span>
                      <span>{t.received}: {fmtDate(lw.ReceivedAt)}</span>
                    </div>

                    {/* ── Note ── */}
                    {lw.LabNote && (
                      <div className="plab2-lab-note">📝 {lw.LabNote}</div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ════════════ PRESCRIPTIONS TAB ════════════ */}
      {tab === 'rx' && (
        rxList.length === 0 ? (
          <div className="plab2-empty">{t.noRx}</div>
        ) : (
          <div className="plab2-list">
            {rxList.map((pres, i) => {
              const isLabRequest = pres.Type === 'LabRequest';
              // Legacy: Note starts with JSON (old format)
              const isLegacy = isLabRequest && pres.Note && pres.Note.trim().startsWith('{');
              let labParsed = {};
              if (isLegacy) { try { labParsed = JSON.parse(pres.Note); } catch(e) {} }

              const tc = typeColor(pres.Type, isLabRequest);

              return (
                <div key={pres.PrescriptionID}
                  className="plab2-rx-card"
                  style={{
                    background: isLabRequest ? 'rgba(16,185,129,0.03)' : 'rgba(255,255,255,0.01)',
                    border:     isLabRequest ? '1px solid rgba(16,185,129,0.18)' : '1px solid rgba(255,255,255,0.04)',
                    animationDelay: `${i * 50}ms`,
                  }}>

                  {/* ── Card header — mirrors DoctorPatients meta row ── */}
                  <div className="plab2-rx-head">
                    <div className="plab2-rx-head-left">
                      {isLabRequest
                        ? <><FileText size={14} color="#10b981" /><span className="plab2-rx-id">{t.labRequest} #{pres.PrescriptionID}</span></>
                        : <><Pill size={14} color="#38bdf8" /><span className="plab2-rx-id">{t.prescription} #{pres.PrescriptionID}</span></>
                      }
                      <span className="plab2-rx-type-badge" style={{ color: tc.color, background: tc.bg }}>
                        {isLabRequest
                          ? (isLegacy ? (labParsed.requestType || t.labRequest) : (t.typeMap.LabRequest))
                          : (t.typeMap[pres.Type] || pres.Type || 'Standard')}
                      </span>
                    </div>
                    <span className="plab2-rx-date">{new Date(pres.CreatedAt).toLocaleString()}</span>
                  </div>

                  {/* ── LAB REQUEST CARD CONTENT ── */}
                  {isLabRequest ? (
                    isLegacy ? (
                      /* Legacy JSON format */
                      <div className="plab2-lab-req-legacy">
                        <div className="plab2-lab-req-name">{labParsed.requestName || '—'}</div>
                        {labParsed.note && <div className="plab2-rx-note">{labParsed.note}</div>}
                        {pres.place && (
                          <div className="plab2-place-row">
                            <MapPin size={14} color="#10b981" />
                            <div>
                              <div className="plab2-place-name">{pres.place.Name}</div>
                              {pres.place.Location   && <div className="plab2-place-meta">📍 {pres.place.Location}</div>}
                              {pres.place.PhoneNumber && <div className="plab2-place-meta">📞 {pres.place.PhoneNumber}</div>}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Modern relational format */
                      <div className="plab2-lab-req-list">
                        {(pres.labRequests || []).map((req, idx) => {
                          const uploaded = !!req.PhotoUploaded;
                          const photoSrc = uploaded ? `${API_URL}/uploads/patients/${req.PhotoUploaded}` : null;
                          return (
                            <div key={idx}
                              className="plab2-req-item"
                              style={{
                                background: uploaded ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.05)',
                                border:     `1px solid ${uploaded ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.28)'}`,
                              }}>
                              {/* Type name + status icon */}
                              <div className="plab2-req-item-head">
                                <span className="plab2-req-type" style={{ color: uploaded ? '#34d399' : '#f87171' }}>
                                  {uploaded
                                    ? <CheckCircle size={13} color="#34d399" />
                                    : <AlertTriangle size={13} color="#f87171" />}
                                  {req.RequestTypeName || 'Lab / Image Request'}
                                </span>
                                {/* Show thumbnail if uploaded — patient can view result */}
                                {photoSrc && (
                                  <div className="plab2-req-thumb"
                                    onClick={() => setLightbox(photoSrc)}>
                                    <img src={photoSrc} alt={req.RequestTypeName || 'Result'} />
                                  </div>
                                )}
                              </div>
                              {/* Place info */}
                              {req.PlaceName && (
                                <div className="plab2-req-place"
                                  style={{ borderTopColor: uploaded ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)' }}>
                                  <MapPin size={12} color={uploaded ? '#10b981' : '#f87171'} />
                                  <div>
                                    <span className="plab2-place-name">{req.PlaceName}</span>
                                    {req.PlaceLocation && <span className="plab2-place-meta"> · 📍 {req.PlaceLocation}</span>}
                                    {req.PlacePhone    && <span className="plab2-place-meta"> · 📞 {req.PlacePhone}</span>}
                                  </div>
                                </div>
                              )}
                              {/* Upload status */}
                              <div className="plab2-req-upload-status"
                                style={{ color: uploaded ? 'rgba(52,211,153,0.8)' : 'rgba(248,113,113,0.7)' }}>
                                {uploaded
                                  ? `✓ ${t.uploadedOn} ${fmtDate(req.WhenUploadedPhoto)}`
                                  : `⚠ ${t.notUploaded}`}
                              </div>
                            </div>
                          );
                        })}
                        {pres.Note && (
                          <div className="plab2-rx-note" style={{ borderLeftColor: 'rgba(16,185,129,0.3)' }}>
                            📝 {pres.Note}
                          </div>
                        )}
                      </div>
                    )
                  ) : (
                    /* ── MEDICATION PRESCRIPTION CONTENT ── */
                    <>
                      {pres.medications && pres.medications.length > 0 && (
                        <div className="plab2-med-list">
                          {pres.medications.map((med, mIdx) => (
                            <div key={mIdx} className="plab2-med-row">
                              <div className="plab2-med-name-col">
                                <span className="plab2-med-name">{med.Name}</span>
                                {med.Note && <span className="plab2-med-note">{med.Note}</span>}
                              </div>
                              <span className="plab2-med-usage">{med.UsageName}</span>
                              <span className="plab2-med-duration">{med.NbrOfDays}d ({med.NbrOfCapsules} caps)</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {pres.Note && (
                        <div className="plab2-rx-note">📝 {pres.Note}</div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Lightbox */}
      {lightbox && <Lightbox src={lightbox} onClose={() => setLightbox(null)} />}
    </div>
  );
}
