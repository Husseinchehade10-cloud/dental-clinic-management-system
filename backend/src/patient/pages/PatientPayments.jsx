import React, { useState, useEffect } from 'react';
import { FileText, ChevronDown, ChevronUp, CreditCard, Calendar, Tag, Percent } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getPatientInvoices } from '../../services/api';
import './PatientPayments.css';

// ── Translations ─────────────────────────────────────────────────────────────
const L = {
  en: {
    title: 'My Payments',
    sub: 'All your invoices and payment history.',
    totalInvoiced: 'Total Invoiced',
    totalPaid: 'Total Paid',
    outstanding: 'Outstanding Balance',
    diagSection: 'Diagnosis Invoices',
    sessionSection: 'Session Invoices',
    treatSection: 'Treatment Invoices',
    noInvoices: 'No invoices found.',
    invoiceNum: 'Invoice',
    type: 'Type',
    service: 'Service',
    tooth: 'Tooth',
    surface: 'Surface',
    date: 'Date',
    due: 'Due Date',
    amount: 'Amount',
    discount: 'Discount',
    total: 'Total',
    paid: 'Paid',
    remaining: 'Remaining',
    progress: 'Payment Progress',
    paymentsHistory: 'Payment History',
    installments: 'Installments',
    noPayments: 'No payments recorded.',
    noInstallments: 'No installments.',
    method: 'Method',
    status: { Paid: 'Paid', Expired: 'Expired', Partial: 'Partial', Unpaid: 'Unpaid' },
    diagnosis: 'Diagnosis',
    session: 'Session',
    treatment: 'Treatment',
    collapse: 'Collapse',
    expand: 'View Details',
  },
  fr: {
    title: 'Mes Paiements',
    sub: 'Toutes vos factures et l\'historique des paiements.',
    totalInvoiced: 'Total Facturé',
    totalPaid: 'Total Payé',
    outstanding: 'Solde Dû',
    diagSection: 'Factures Diagnostic',
    sessionSection: 'Factures de Séance',
    treatSection: 'Factures de Traitement',
    noInvoices: 'Aucune facture trouvée.',
    invoiceNum: 'Facture',
    type: 'Type',
    service: 'Prestation',
    tooth: 'Dent',
    surface: 'Surface',
    date: 'Date',
    due: 'Échéance',
    amount: 'Montant',
    discount: 'Remise',
    total: 'Total',
    paid: 'Payé',
    remaining: 'Reste à payer',
    progress: 'Progression du paiement',
    paymentsHistory: 'Historique des paiements',
    installments: 'Échéancier',
    noPayments: 'Aucun paiement enregistré.',
    noInstallments: 'Aucun échéancier.',
    method: 'Méthode',
    status: { Paid: 'Payé', Expired: 'Expiré', Partial: 'Partiel', Unpaid: 'Impayé' },
    diagnosis: 'Diagnostic',
    session: 'Séance',
    treatment: 'Traitement',
    collapse: 'Réduire',
    expand: 'Voir détails',
  },
  ar: {
    title: 'مدفوعاتي',
    sub: 'جميع فواتيرك وسجل المدفوعات.',
    totalInvoiced: 'إجمالي الفواتير',
    totalPaid: 'المدفوع',
    outstanding: 'الرصيد المستحق',
    diagSection: 'فواتير التشخيص',
    sessionSection: 'فواتير الجلسات',
    treatSection: 'فواتير العلاجات',
    noInvoices: 'لا توجد فواتير.',
    invoiceNum: 'فاتورة',
    type: 'النوع',
    service: 'الخدمة',
    tooth: 'السن',
    surface: 'السطح',
    date: 'التاريخ',
    due: 'تاريخ الاستحقاق',
    amount: 'المبلغ',
    discount: 'الخصم',
    total: 'الإجمالي',
    paid: 'المدفوع',
    remaining: 'المتبقي',
    progress: 'تقدم الدفع',
    paymentsHistory: 'سجل المدفوعات',
    installments: 'الأقساط',
    noPayments: 'لا توجد مدفوعات.',
    noInstallments: 'لا توجد أقساط.',
    method: 'طريقة الدفع',
    status: { Paid: 'مدفوع', Expired: 'منتهي', Partial: 'جزئي', Unpaid: 'غير مدفوع' },
    diagnosis: 'تشخيص',
    session: 'جلسة',
    treatment: 'علاج',
    collapse: 'إخفاء',
    expand: 'عرض التفاصيل',
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function fmtAmt(v) {
  return Number(v || 0).toFixed(2);
}

function computeStatus(inv) {
  const total   = Number(inv.total ?? inv.amount ?? 0);
  const paid    = (inv.payments || []).reduce((s, p) => s + Number(p.amountPaid || 0), 0);
  const balance = Math.max(0, total - paid);
  const isPaid  = balance <= 0.01;

  // Effective due date: last installment date or dueDate
  const instArr  = inv.installments || [];
  const lastInst = instArr.length > 0
    ? [...instArr].sort((a, b) => new Date(b.createOfPayment || b.CreateOfPayment || 0) - new Date(a.createOfPayment || a.CreateOfPayment || 0))[0]
    : null;
  const effDueRaw = lastInst?.createOfPayment || lastInst?.CreateOfPayment || inv.dueDate || null;
  const effDue   = effDueRaw ? new Date(effDueRaw) : null;

  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const isExpired = !isPaid && effDue !== null && effDue < today;
  const isPartial = !isPaid && !isExpired && paid > 0.01;
  const progress  = total > 0 ? Math.min(100, (paid / total) * 100) : 0;

  return { total, paid, balance, isPaid, isExpired, isPartial, effDue, progress };
}

function statusInfo(s, t) {
  if (s.isPaid)    return { color: '#22c55e', label: t.status.Paid };
  if (s.isExpired) return { color: '#ef4444', label: t.status.Expired };
  if (s.isPartial) return { color: '#f59e0b', label: t.status.Partial };
  return               { color: '#f59e0b', label: t.status.Unpaid };
}

// Extract the three invoice groups from raw API data
function extractGroups(data) {
  if (!data) return { diag: [], session: [], treatment: [] };

  const diag = (data.cases || []).flatMap(c =>
    c.diagnosisInvoice
      ? [{ ...c.diagnosisInvoice, _date: c.caseDate, _label: null, _tooth: null, _side: null, _kind: 'diag' }]
      : []
  );

  const treatment = [
    ...(data.cases || []).flatMap(c =>
      (c.realWorkInvoices || [])
        .filter(i => i.invoiceId != null)
        .map(i => ({ ...i, _date: null, _label: i.serviceName || 'Treatment', _tooth: i.toothNumber, _side: i.sideNumber, _kind: 'treatment' }))
    ),
    ...(data.standaloneRealWorkInvoices || [])
      .filter(i => i.invoiceId != null)
      .map(i => ({ ...i, _date: null, _label: i.serviceName || 'Treatment', _tooth: i.toothNumber, _side: i.sideNumber, _kind: 'treatment' })),
  ];

  const session = (data.sessionInvoices || []).map(i => ({
    ...i,
    _date: i.sessionDate,
    _label: null,
    _tooth: null,
    _side: null,
    _kind: 'session',
  }));

  return { diag, session, treatment };
}

// ── Invoice row card ──────────────────────────────────────────────────────────
function InvoiceCard({ inv, accentColor, t, expanded, onToggle }) {
  const s   = computeStatus(inv);
  const si  = statusInfo(s, t);
  const id  = inv.invoiceId;

  const rowBg     = s.isPaid    ? 'rgba(34,197,94,0.04)'
                  : s.isExpired ? 'rgba(239,68,68,0.04)'
                  : 'rgba(255,255,255,0.02)';
  const rowBorder = s.isPaid    ? 'rgba(34,197,94,0.2)'
                  : s.isExpired ? 'rgba(239,68,68,0.2)'
                  : s.isPartial ? 'rgba(245,158,11,0.2)'
                  : 'rgba(255,255,255,0.07)';

  // Installments
  const instList = (inv.installments || [])
    .map(i => ({ ...i, _date: i.createOfPayment || i.CreateOfPayment, _price: Number(i.price || i.Price || 0), _note: i.note || i.Note || '' }))
    .sort((a, b) => new Date(a._date || 0) - new Date(b._date || 0));

  const payments = inv.payments || [];

  const typeLabel =
    inv._kind === 'diag'      ? t.diagnosis :
    inv._kind === 'session'   ? t.session   :
    t.treatment;

  return (
    <div
      className="ppb-inv-card"
      style={{ '--row-bg': rowBg, '--row-border': rowBorder }}
      onClick={onToggle}
    >
      {/* ── Summary row (always visible) ── */}
      <div className="ppb-inv-summary">
        {/* Left: number + date + type */}
        <div className="ppb-inv-left">
          <span className="ppb-inv-num">{inv.nbrOfInvoice || `#${id}`}</span>
          {inv._date && <span className="ppb-inv-date">{fmtDate(inv._date)}</span>}
          <span className="ppb-type-chip" style={{ color: accentColor, background: accentColor + '1a', borderColor: accentColor + '33' }}>
            {typeLabel}
          </span>
        </div>

        {/* Right: amounts + status + chevron */}
        <div className="ppb-inv-right">
          <div className="ppb-inv-amounts">
            <span className="ppb-inv-total">{fmtAmt(s.total)} Dhs</span>
            {s.paid > 0.01 && (
              <span className="ppb-inv-paid-sm">↑ {fmtAmt(s.paid)} Dhs</span>
            )}
            {s.balance > 0.01 && (
              <span className="ppb-inv-rem-sm" style={{ color: si.color }}>
                ↓ {fmtAmt(s.balance)} Dhs
              </span>
            )}
          </div>
          <span
            className="ppb-status-badge"
            style={{ color: si.color, background: si.color + '1a', borderColor: si.color + '33' }}
          >
            {si.label}
          </span>
          <span className="ppb-chevron">
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </div>
      </div>

      {/* Service / tooth hint in summary */}
      {(inv._label || inv._tooth) && (
        <div className="ppb-inv-hint" onClick={e => e.stopPropagation()}>
          {inv._tooth && <span>Tooth {inv._tooth}{inv._side ? ` · ${inv._side}` : ''} · </span>}
          {inv._label && <span>{inv._label}</span>}
        </div>
      )}

      {/* ── Expanded detail ── */}
      {expanded && (
        <div className="ppb-detail" onClick={e => e.stopPropagation()}>

          {/* Info rows */}
          <div className="ppb-detail-section">
            <div className="ppb-detail-grid">

              {inv._label && (
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key"><Tag size={12} />{t.service}</span>
                  <span className="ppb-detail-val">{inv._label}</span>
                </div>
              )}
              {inv._tooth && (
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key">{t.tooth}</span>
                  <span className="ppb-detail-val">Tooth {inv._tooth}</span>
                </div>
              )}
              {inv._side && (
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key">{t.surface}</span>
                  <span className="ppb-detail-val">{inv._side}</span>
                </div>
              )}
              {inv._date && (
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key"><Calendar size={12} />{t.date}</span>
                  <span className="ppb-detail-val">{fmtDate(inv._date)}</span>
                </div>
              )}
              {s.effDue && (
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key"><Calendar size={12} />{t.due}</span>
                  <span className="ppb-detail-val" style={{ color: s.isExpired ? '#ef4444' : 'inherit' }}>
                    {fmtDate(s.effDue)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Financial breakdown */}
          <div className="ppb-detail-section ppb-finance">
            {Number(inv.discount || 0) > 0 && (
              <>
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key">{t.amount}</span>
                  <span className="ppb-detail-val">{fmtAmt(inv.amount)} Dhs</span>
                </div>
                <div className="ppb-detail-row">
                  <span className="ppb-detail-key"><Percent size={12} />{t.discount}</span>
                  <span className="ppb-detail-val ppb-discount">−{fmtAmt(inv.discount)} Dhs</span>
                </div>
              </>
            )}
            <div className="ppb-detail-row ppb-row-total">
              <span className="ppb-detail-key">{t.total}</span>
              <span className="ppb-detail-val ppb-total-val">{fmtAmt(s.total)} Dhs</span>
            </div>
            <div className="ppb-detail-row">
              <span className="ppb-detail-key">{t.paid}</span>
              <span className="ppb-detail-val" style={{ color: '#10b981', fontWeight: 600 }}>{fmtAmt(s.paid)} Dhs</span>
            </div>
            {s.balance > 0.01 && (
              <div className="ppb-detail-row">
                <span className="ppb-detail-key">{t.remaining}</span>
                <span className="ppb-detail-val" style={{ color: s.isExpired ? '#ef4444' : '#f59e0b', fontWeight: 600 }}>
                  {fmtAmt(s.balance)} Dhs
                </span>
              </div>
            )}

            {/* Progress bar */}
            <div className="ppb-progress-wrap">
              <div className="ppb-progress-label">
                <span>{t.progress}</span>
                <span>{s.progress.toFixed(0)}%</span>
              </div>
              <div className="ppb-progress-track">
                <div
                  className="ppb-progress-fill"
                  style={{ width: `${s.progress}%`, background: s.isPaid ? '#10b981' : s.isExpired ? '#ef4444' : '#f59e0b' }}
                />
              </div>
            </div>
          </div>

          {/* Payment history */}
          {payments.length > 0 && (
            <div className="ppb-detail-section">
              <div className="ppb-sub-title">
                <CreditCard size={12} />
                {t.paymentsHistory}
              </div>
              {payments.map((p, i) => (
                <div key={i} className="ppb-payment-row">
                  <span className="ppb-payment-date">{fmtDate(p.paymentDate)}</span>
                  {p.typeOfPayment && (
                    <span className="ppb-payment-method">{p.typeOfPayment}</span>
                  )}
                  <span className="ppb-payment-amt">{fmtAmt(p.amountPaid)} Dhs</span>
                </div>
              ))}
            </div>
          )}

          {payments.length === 0 && instList.length === 0 && (
            <div className="ppb-detail-section">
              <span className="ppb-empty-sm">{t.noPayments}</span>
            </div>
          )}

          {/* Installments */}
          {instList.length > 0 && (
            <div className="ppb-detail-section">
              <div className="ppb-sub-title">
                <Calendar size={12} />
                {t.installments}
              </div>
              {instList.map((inst, i) => {
                const instDate  = inst._date ? new Date(inst._date) : null;
                const today     = new Date(); today.setHours(0,0,0,0);
                const overdue   = instDate && instDate < today;
                return (
                  <div key={i} className="ppb-inst-row">
                    <span className="ppb-inst-num">#{i + 1}</span>
                    <span className="ppb-inst-date" style={{ color: overdue ? '#ef4444' : undefined }}>
                      {fmtDate(inst._date)}
                    </span>
                    {inst._note && <span className="ppb-inst-note">{inst._note}</span>}
                    <span className="ppb-inst-amt">{fmtAmt(inst._price)} Dhs</span>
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

// ── Section block (collapsible group) ────────────────────────────────────────
function InvoiceSection({ title, icon, accentColor, invoices, t, expandedMap, onToggle }) {
  const [open, setOpen] = useState(true);

  if (invoices.length === 0) return null;

  return (
    <div className="ppb-section">
      <button className="ppb-section-header" onClick={() => setOpen(o => !o)}>
        <span className="ppb-section-icon" style={{ color: accentColor }}>{icon}</span>
        <span className="ppb-section-title">{title}</span>
        <span className="ppb-section-count" style={{ color: accentColor, background: accentColor + '1a' }}>
          {invoices.length}
        </span>
        <span className="ppb-section-chevron" style={{ marginLeft: 'auto' }}>
          {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {open && (
        <div className="ppb-section-body">
          {invoices.map(inv => (
            <InvoiceCard
              key={inv.invoiceId}
              inv={inv}
              accentColor={accentColor}
              t={t}
              expanded={!!expandedMap[inv.invoiceId]}
              onToggle={() => onToggle(inv.invoiceId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function PatientPayments({ patientId }) {
  const { lang } = useThemeLang();
  const t = L[lang] || L.en;

  const [data,        setData]        = useState(null);
  const [expandedMap, setExpandedMap] = useState({});

  useEffect(() => {
    if (!patientId) return;
    getPatientInvoices(patientId).then(setData).catch(console.error);
  }, [patientId]);

  const toggleInvoice = (id) =>
    setExpandedMap(m => ({ ...m, [id]: !m[id] }));

  const { diag, session, treatment } = extractGroups(data);

  // Grand totals across all invoices
  const allInvoices = [...diag, ...session, ...treatment];
  const grandTotal  = allInvoices.reduce((s, i) => s + Number(i.total ?? i.amount ?? 0), 0);
  const grandPaid   = allInvoices.reduce((s, i) =>
    s + (i.payments || []).reduce((pp, p) => pp + Number(p.amountPaid || 0), 0), 0);
  const grandBal    = Math.max(0, grandTotal - grandPaid);

  return (
    <div className="ppb-wrap">

      {/* Page header */}
      <div className="ppb-page-header">
        <h1 className="ppb-page-title">{t.title}</h1>
        <p className="ppb-page-sub">{t.sub}</p>
      </div>

      {/* Finance summary cards — exact DoctorPatients style */}
      <div className="ppb-finance-cards">
        <div className="ppb-fcard ppb-fcard-invoiced">
          <span className="ppb-fcard-label">{t.totalInvoiced}</span>
          <span className="ppb-fcard-val">{fmtAmt(grandTotal)} Dhs</span>
        </div>
        <div className="ppb-fcard ppb-fcard-paid">
          <span className="ppb-fcard-label">{t.totalPaid}</span>
          <span className="ppb-fcard-val" style={{ color: '#10b981' }}>{fmtAmt(grandPaid)} Dhs</span>
        </div>
        <div className="ppb-fcard ppb-fcard-due">
          <span className="ppb-fcard-label">{t.outstanding}</span>
          <span className="ppb-fcard-val" style={{ color: grandBal > 0 ? '#ef4444' : '#38bdf8' }}>
            {fmtAmt(grandBal)} Dhs
          </span>
        </div>
      </div>

      {/* Invoice sections */}
      {allInvoices.length === 0 && data !== null ? (
        <div className="ppb-empty">{t.noInvoices}</div>
      ) : (
        <div className="ppb-sections">
          <InvoiceSection
            title={t.diagSection}
            icon={<FileText size={15} />}
            accentColor="#a855f7"
            invoices={diag}
            t={t}
            expandedMap={expandedMap}
            onToggle={toggleInvoice}
          />
          <InvoiceSection
            title={t.sessionSection}
            icon={<FileText size={15} />}
            accentColor="#38bdf8"
            invoices={session}
            t={t}
            expandedMap={expandedMap}
            onToggle={toggleInvoice}
          />
          <InvoiceSection
            title={t.treatSection}
            icon={<FileText size={15} />}
            accentColor="#f59e0b"
            invoices={treatment}
            t={t}
            expandedMap={expandedMap}
            onToggle={toggleInvoice}
          />
        </div>
      )}
    </div>
  );
}
