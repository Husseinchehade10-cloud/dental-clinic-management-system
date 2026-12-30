import React, { useState, useMemo } from 'react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getToothDisplayName, getSurfaceName, getToothPath } from '../../utils/dentalUtils';
import './PatientToothChart.css';

// FDI layout — same order as DoctorPatients
const Q1 = [18,17,16,15,14,13,12,11];
const Q2 = [21,22,23,24,25,26,27,28];
const Q4 = [48,47,46,45,44,43,42,41];
const Q3 = [31,32,33,34,35,36,37,38];
const UPPER_TEETH = [...Q1, ...Q2];
const LOWER_TEETH = [...Q4, ...Q3];

// ── Colors — exact match to DoctorPatients ───────────────────────────────────
// Tooth body fills
const TOOTH_FILL = {
  none:      'rgba(255,255,255,0.14)',
  diagnosed: 'rgba(239,68,68,0.70)',
  pending:   'rgba(34,197,94,0.85)',
  completed: 'rgba(34,197,94,0.40)',
};
const TOOTH_STROKE = {
  none:      'rgba(255,255,255,0.22)',
  diagnosed: '#ef4444',
  pending:   '#22c55e',
  completed: '#22c55e',
};
// Arch bar colors (matches DoctorPatients renderArchLine)
const ARCH_BG = {
  none:      'rgba(255,255,255,0.08)',
  diagnosed: '#ef4444',
  pending:   'rgba(34,197,94,0.85)',
  completed: '#e0f2fe',
};
const ARCH_SHADOW = {
  none:      'none',
  diagnosed: '0 0 10px #ef444499, 0 0 4px #ef4444cc',
  pending:   'none',
  completed: '0 0 14px #bae6fdcc, 0 0 6px #38bdf8ff, 0 0 2px #ffffff99',
};

// ── Labels ───────────────────────────────────────────────────────────────────
const L = {
  en: {
    all:'All', upper:'Upper', lower:'Lower',
    noRecord:'No records for this tooth.',
    noFilter:'No work recorded for this section.',
    allTitle:'All Dental Records',
    upperTitle:'Upper Teeth Records',
    lowerTitle:'Lower Teeth Records',
    diagnoses:'Diagnoses', treatments:'Treatments',
    surface:'Surface', service:'Service',
    date:'Date', note:'Note',
    completed:'Completed', pending:'In Progress', diagnosed:'Diagnosed',
    legNone:'Healthy', legDiag:'Diagnosed', legPend:'In Progress',
    legComp:'Completed', legDot:'Completed / History',
    clickHint:'Click any tooth to view details.',
    globalUpper:'Upper Teeth (Global)', globalLower:'Lower Teeth (Global)', globalAll:'All Teeth (Global)',
  },
  fr: {
    all:'Tout', upper:'Haut', lower:'Bas',
    noRecord:'Aucun enregistrement pour cette dent.',
    noFilter:'Aucun travail enregistré pour cette section.',
    allTitle:'Tous les enregistrements',
    upperTitle:'Dents supérieures',
    lowerTitle:'Dents inférieures',
    diagnoses:'Diagnostics', treatments:'Traitements',
    surface:'Surface', service:'Service',
    date:'Date', note:'Note',
    completed:'Terminé', pending:'En cours', diagnosed:'Diagnostiqué',
    legNone:'Sain', legDiag:'Diagnostiqué', legPend:'En cours',
    legComp:'Complété', legDot:'Complété / Historique',
    clickHint:'Cliquez sur une dent pour voir les détails.',
    globalUpper:'Dents supérieures (Global)', globalLower:'Dents inférieures (Global)', globalAll:'Toutes les dents (Global)',
  },
  ar: {
    all:'الكل', upper:'علوي', lower:'سفلي',
    noRecord:'لا توجد سجلات لهذه السنة.',
    noFilter:'لا يوجد عمل مسجل لهذا القسم.',
    allTitle:'جميع السجلات',
    upperTitle:'الأسنان العلوية',
    lowerTitle:'الأسنان السفلية',
    diagnoses:'التشخيصات', treatments:'العلاجات',
    surface:'السطح', service:'الخدمة',
    date:'التاريخ', note:'ملاحظة',
    completed:'مكتمل', pending:'قيد العلاج', diagnosed:'مُشخَّص',
    legNone:'سليم', legDiag:'مُشخَّص', legPend:'قيد العلاج',
    legComp:'مكتمل', legDot:'مكتمل / تاريخ سابق',
    clickHint:'انقر على أي سن لعرض التفاصيل.',
    globalUpper:'الأسنان العلوية (عام)', globalLower:'الأسنان السفلية (عام)', globalAll:'جميع الأسنان (عام)',
  },
};

// ── Tooth dimensions — same as DoctorPatients ─────────────────────────────────
function toothWidth(tNum) {
  const last = tNum % 10;
  if (last === 7 || last === 8) return 38;
  if (last === 6)               return 42;
  if (last === 4 || last === 5) return 32;
  if (last === 3)               return 28;
  if (last === 1)               return 32;
  return 26;
}

// ── Status computation — matching DoctorPatients logic ───────────────────────
function toothStatus(tNum, diagnoses, treatments) {
  const td = diagnoses.filter(d => Number(d.ToothNumber) === tNum);
  const tt = treatments.filter(t => Number(t.ToothNumber) === tNum);
  if (tt.length > 0) {
    return tt.every(t => Number(t.StatusID) === 3) ? 'completed' : 'pending';
  }
  if (td.length > 0) return 'diagnosed';
  return 'none';
}

// Arch bar status: worst-case across a set of teeth
function archStatus(teeth, diagnoses, treatments) {
  const statuses = teeth.map(n => toothStatus(n, diagnoses, treatments));
  if (statuses.includes('pending'))   return 'pending';
  if (statuses.includes('diagnosed')) return 'diagnosed';
  if (statuses.includes('completed') && statuses.every(s => s === 'completed' || s === 'none')) return 'completed';
  return 'none';
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
}

function badgeStyle(statusId) {
  const s = Number(statusId);
  if (s === 3) return { background:'rgba(34,197,94,0.18)',  color:'#22c55e' };
  if (s === 2) return { background:'rgba(34,197,94,0.12)',  color:'#86efac' };
  return             { background:'rgba(239,68,68,0.15)',   color:'#ef4444' };
}
function badgeLabel(statusId, t) {
  const s = Number(statusId);
  if (s === 3) return t.completed;
  if (s === 2) return t.pending;
  return t.diagnosed;
}

// ── Normalize special tooth names from DB → numeric IDs used throughout ──────
// DB stores 'Upper', 'Lower', 'All' for global treatment indicators.
// Map them to 51/52/53 so all equality checks work with Number().
const normToothNum = (v) => {
  if (v === 'Upper') return 51;
  if (v === 'Lower') return 52;
  if (v === 'All')   return 53;
  const n = Number(v);
  return isNaN(n) ? null : n;
};

// ── Main Component ────────────────────────────────────────────────────────────
export default function PatientToothChart({ diagnoses = [], treatments = [] }) {
  const { lang } = useThemeLang();
  const t = L[lang] || L.en;

  const [filter, setFilter]         = useState('all');
  const [selectedTooth, setSelected] = useState(null);

  // Normalize incoming ToothNumber values once so all comparisons use Number
  const normDiagnoses = useMemo(
    () => diagnoses.map(d => ({ ...d, ToothNumber: normToothNum(d.ToothNumber) })),
    [diagnoses]
  );
  const normTreatments = useMemo(
    () => treatments.map(tr => ({ ...tr, ToothNumber: normToothNum(tr.ToothNumber) })),
    [treatments]
  );

  // Precompute status for all regular teeth
  const statusMap = useMemo(() => {
    const m = {};
    [...UPPER_TEETH, ...LOWER_TEETH].forEach(n => {
      m[n] = toothStatus(n, normDiagnoses, normTreatments);
    });
    return m;
  }, [normDiagnoses, normTreatments]);

  // Arch bar statuses — include virtual global teeth matching DoctorPatients renderArchLine:
  //   Upper arch line checks [51, 53] (Upper + All)
  //   Lower arch line checks [52, 53] (Lower + All)
  const upperArchStatus = useMemo(
    () => archStatus([...UPPER_TEETH, 51, 53], normDiagnoses, normTreatments),
    [normDiagnoses, normTreatments]
  );
  const lowerArchStatus = useMemo(
    () => archStatus([...LOWER_TEETH, 52, 53], normDiagnoses, normTreatments),
    [normDiagnoses, normTreatments]
  );

  // Filter pool — include relevant virtual teeth so global records appear in summary
  const filterPool = filter === 'upper' ? [...UPPER_TEETH, 51, 53]
                   : filter === 'lower' ? [...LOWER_TEETH, 52, 53]
                   : [...UPPER_TEETH, ...LOWER_TEETH, 51, 52, 53];
  const filteredDiag = normDiagnoses.filter(d  => filterPool.includes(d.ToothNumber));
  const filteredTrt  = normTreatments.filter(tr => filterPool.includes(tr.ToothNumber));

  // Selected tooth records (use normalized arrays)
  const selDiag = selectedTooth ? normDiagnoses.filter(d  => d.ToothNumber === selectedTooth) : [];
  const selTrt  = selectedTooth ? normTreatments.filter(tr => tr.ToothNumber === selectedTooth) : [];

  // Summary list — teeth with records for current filter
  const summaryItems = useMemo(() => {
    const set = new Set([
      ...filteredDiag.map(d => Number(d.ToothNumber)),
      ...filteredTrt.map(t  => Number(t.ToothNumber)),
    ]);
    return [...set].sort((a, b) => a - b).map(n => ({
      n,
      diags: filteredDiag.filter(d => Number(d.ToothNumber) === n),
      trts:  filteredTrt.filter(t  => Number(t.ToothNumber) === n),
    }));
  }, [filteredDiag, filteredTrt]);

  const toggleTooth = (num) => setSelected(prev => prev === num ? null : num);

  // Display name for any tooth number including virtual 51/52/53
  const displayName = (n) => {
    if (n === 51) return t.globalUpper;
    if (n === 52) return t.globalLower;
    if (n === 53) return t.globalAll;
    return getToothDisplayName(n, lang);
  };

  // ── Arch bar (coloured line above/below arch) ─────────────────────────────
  const ArchBar = ({ status }) => (
    <div
      className="ptc-arch-bar"
      style={{
        background:  ARCH_BG[status]     || ARCH_BG.none,
        boxShadow:   ARCH_SHADOW[status] || 'none',
      }}
    />
  );

  // ── Single tooth SVG ──────────────────────────────────────────────────────
  const renderTooth = (num, isUpper) => {
    const W      = toothWidth(num);
    const H      = Math.round(W * 1.34);
    const status = statusMap[num] || 'none';
    const isSel  = selectedTooth === num;
    const isDone = status === 'completed';

    const fill   = isSel ? 'rgba(56,189,248,0.55)' : TOOTH_FILL[status];
    const stroke = isSel ? '#38bdf8'                 : TOOTH_STROKE[status];
    const sw     = isSel ? 2 : 0.75;

    return (
      <div
        key={num}
        className={`ptc-tooth ${isUpper ? 'ptc-upper' : 'ptc-lower'}${isSel ? ' ptc-sel' : ''}`}
        onClick={() => toggleTooth(num)}
        title={getToothDisplayName(num, lang)}
      >
        {/* Number above (upper teeth) */}
        {isUpper && (
          <span className="ptc-num" style={{ color: isSel ? '#38bdf8' : undefined }}>
            {num}
          </span>
        )}

        {/* Tooth silhouette */}
        <div className="ptc-svg-wrap" style={{ position:'relative' }}>
          <svg
            width={W} height={H}
            viewBox="0 10 100 134"
            style={{ display:'block', overflow:'visible', cursor:'pointer' }}
          >
            <path d={getToothPath(num)} fill={fill} stroke={stroke} strokeWidth={sw} />
          </svg>

          {/* Green dot — completed / has previous work */}
          {isDone && !isSel && (
            <span className="ptc-done-dot" />
          )}
        </div>

        {/* Number below (lower teeth) */}
        {!isUpper && (
          <span className="ptc-num" style={{ color: isSel ? '#38bdf8' : undefined }}>
            {num}
          </span>
        )}
      </div>
    );
  };

  // ── Quadrant row: Q label | left half | midline | right half | Q label ────
  const TeethRow = ({ left, right, qLeft, qRight, isUpper }) => (
    <div className={`ptc-teeth-row ${isUpper ? 'ptc-teeth-upper' : 'ptc-teeth-lower'}`}>
      <span className="ptc-q-label">{qLeft}</span>
      <div className={`ptc-half ${isUpper ? 'ptc-half-upper' : 'ptc-half-lower'}`}>
        {left.map(n => renderTooth(n, isUpper))}
      </div>
      <div className={`ptc-midline-v ${isUpper ? 'ptc-midline-upper' : 'ptc-midline-lower'}`} />
      <div className={`ptc-half ${isUpper ? 'ptc-half-upper' : 'ptc-half-lower'}`}>
        {right.map(n => renderTooth(n, isUpper))}
      </div>
      <span className="ptc-q-label">{qRight}</span>
    </div>
  );

  return (
    <div className="ptc-wrap">

      {/* ── Filter tabs ── */}
      <div className="ptc-filters">
        {['all','upper','lower'].map(f => (
          <button
            key={f}
            className={`ptc-filter-btn${filter === f ? ' active' : ''}`}
            onClick={() => { setFilter(f); setSelected(null); }}
          >
            {t[f]}
          </button>
        ))}
      </div>

      {/* ── Chart (always shows both jaws) ── */}
      <div className="ptc-chart">

        {/* Legend row — same style as DoctorPatients */}
        <div className="ptc-legend-row">
          {[
            { dot:'#22c55e', label: t.legDot,  shadow:'0 0 4px #22c55e66' },
            { dot:'#ef4444', label: t.legDiag, shadow:'0 0 4px #ef444466' },
            { dot:'rgba(34,197,94,0.85)', label: t.legPend, shadow:'0 0 4px rgba(34,197,94,0.4)' },
          ].map(({ dot, label, shadow }) => (
            <div key={label} className="ptc-legend-item">
              <span className="ptc-legend-dot" style={{ background: dot, boxShadow: shadow }} />
              {label}
            </div>
          ))}
        </div>

        {/* Upper arch bar */}
        <ArchBar status={upperArchStatus} />

        {/* Upper teeth */}
        <TeethRow left={Q1} right={Q2} qLeft="Q1" qRight="Q2" isUpper={true} />

        {/* Horizontal midline */}
        <div className="ptc-midline-h">
          <div className="ptc-midline-h-dot" />
        </div>

        {/* Lower teeth */}
        <TeethRow left={Q4} right={Q3} qLeft="Q4" qRight="Q3" isUpper={false} />

        {/* Lower arch bar */}
        <ArchBar status={lowerArchStatus} />

        {/* Hint */}
        <div className="ptc-hint">{t.clickHint}</div>
      </div>

      {/* ── Tooth detail panel ── */}
      {selectedTooth && (
        <div className="ptc-detail">
          <div className="ptc-detail-head">
            <span className="ptc-detail-title">{displayName(selectedTooth)}</span>
            <button className="ptc-detail-close" onClick={() => setSelected(null)}>✕</button>
          </div>

          {selDiag.length === 0 && selTrt.length === 0 ? (
            <p className="ptc-empty">{t.noRecord}</p>
          ) : (
            <div className="ptc-detail-body">
              {selDiag.length > 0 && (
                <div className="ptc-section">
                  <div className="ptc-section-title ptc-title-diag">{t.diagnoses}</div>
                  {selDiag.map((d, i) => (
                    <div key={d.DiagnosisID ?? i} className="ptc-card ptc-card-diag">
                      <div className="ptc-card-name">{d.DiagnosisName || '—'}</div>
                      <div className="ptc-card-meta">
                        {d.SideNumber  && <span>{t.surface}: {getSurfaceName(d.SideNumber, lang)}</span>}
                        {d.ServiceName && <span>{t.service}: {d.ServiceName}</span>}
                        {d.CreatedAt   && <span>{t.date}: {formatDate(d.CreatedAt)}</span>}
                        {d.Note        && <span>{t.note}: {d.Note}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {selTrt.length > 0 && (
                <div className="ptc-section">
                  <div className="ptc-section-title ptc-title-trt">{t.treatments}</div>
                  {selTrt.map((tr, i) => {
                    const bs = badgeStyle(tr.StatusID);
                    return (
                      <div key={tr.Real_WorkID ?? i} className="ptc-card ptc-card-trt">
                        <div className="ptc-card-name">
                          {tr.ServiceName || '—'}
                          <span className="ptc-badge" style={bs}>
                            {badgeLabel(tr.StatusID, t)}
                          </span>
                        </div>
                        <div className="ptc-card-meta">
                          {tr.SideNumber && <span>{t.surface}: {getSurfaceName(tr.SideNumber, lang)}</span>}
                          {tr.CreatedAt  && <span>{t.date}: {formatDate(tr.CreatedAt)}</span>}
                          {tr.Note       && <span>{t.note}: {tr.Note}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Summary section (changes with filter tab) ── */}
      <div className="ptc-summary">
        <div className="ptc-summary-head">
          {filter === 'upper' ? t.upperTitle : filter === 'lower' ? t.lowerTitle : t.allTitle}
        </div>

        {summaryItems.length === 0 ? (
          <p className="ptc-empty">{t.noFilter}</p>
        ) : (
          summaryItems.map(({ n, diags, trts }) => {
            const st = statusMap[n] || 'none';
            return (
              <div
                key={n}
                className={`ptc-sum-row${selectedTooth === n ? ' ptc-sum-active' : ''}`}
                onClick={() => toggleTooth(n)}
              >
                <span className="ptc-sum-dot" style={{ background: TOOTH_STROKE[st] || TOOTH_STROKE.none }} />
                <span className="ptc-sum-name">{displayName(n)}</span>
                <span className="ptc-sum-tags">
                  {diags.length > 0 && (
                    <span className="ptc-sum-tag ptc-tag-diag">{diags.length} {t.diagnoses}</span>
                  )}
                  {trts.length > 0 && (
                    <span className="ptc-sum-tag ptc-tag-trt">{trts.length} {t.treatments}</span>
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
