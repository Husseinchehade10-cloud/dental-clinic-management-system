import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ChevronLeft, ChevronRight, Calendar, Clock, MapPin,
  CheckCircle, X, AlertCircle, CalendarDays, CalendarRange,
} from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import {
  getWorkplaces, getSchedules, getBookings,
  getPatientBookings, getBookingCauses, createBooking,
} from '../../services/api';
import './PatientBooking.css';

// ── i18n ──────────────────────────────────────────────────────────────────────
const L = {
  en: {
    title: 'Book Appointment',
    sub: 'Choose a clinic, then pick an available slot.',
    selectClinic: 'Choose a clinic to get started',
    views: { day: 'Day', week: 'Week', month: 'Month' },
    prev: 'Previous', next: 'Next',
    today: 'Today',
    available: 'Available', booked: 'Taken', mine: 'My Booking',
    past: 'Time Passed',       // matches DoctorCalendar "Time Passed"
    minePast: 'My Booking (Inactive)', // matches DoctorCalendar "Inactive" for past booked
    noSchedule: 'Closed',
    noSlots: 'No slots for this day.',
    bookTitle: 'Confirm your appointment',
    date: 'Date', time: 'Time', clinic: 'Clinic',
    cause: 'Reason for visit',
    selectCause: 'Select a reason',
    typeNote: 'Add a note (optional)',
    confirm: 'Confirm Booking',
    confirming: 'Confirming…',
    cancel: 'Cancel',
    success: '✓ Appointment confirmed!',
    alreadyBooked: 'You already have an appointment on this day. Please choose a different date.',
    needCause: 'Please select or type a reason for your visit.',
    noCauseAvail: 'No booking reasons available. Please contact the clinic.',
    myBookings: 'My Appointments',
    noMyBookings: 'You have no appointments.',
    myBookingsPast: 'Past', myBookingsFuture: 'Upcoming',
    days: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
    months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    monthsShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    daysFull: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
  },
  fr: {
    title: 'Prendre un rendez-vous',
    sub: 'Choisissez une clinique, puis un créneau disponible.',
    selectClinic: 'Choisissez une clinique pour commencer',
    views: { day: 'Jour', week: 'Semaine', month: 'Mois' },
    prev: 'Précédent', next: 'Suivant',
    today: 'Aujourd\'hui',
    available: 'Disponible', booked: 'Pris', mine: 'Mon RDV',
    past: 'Passé',
    minePast: 'Mon RDV (Inactif)',
    noSchedule: 'Fermé',
    noSlots: 'Aucun créneau ce jour.',
    bookTitle: 'Confirmer votre rendez-vous',
    date: 'Date', time: 'Heure', clinic: 'Clinique',
    cause: 'Motif de la visite',
    selectCause: 'Sélectionner un motif',
    typeNote: 'Ajouter une note (optionnel)',
    confirm: 'Confirmer le rendez-vous',
    confirming: 'Confirmation…',
    cancel: 'Annuler',
    success: '✓ Rendez-vous confirmé !',
    alreadyBooked: 'Vous avez déjà un rendez-vous ce jour. Choisissez une autre date.',
    needCause: 'Veuillez sélectionner ou écrire un motif.',
    noCauseAvail: 'Aucun motif disponible. Contactez la clinique.',
    myBookings: 'Mes rendez-vous',
    noMyBookings: 'Vous n\'avez aucun rendez-vous.',
    myBookingsPast: 'Passés', myBookingsFuture: 'À venir',
    days: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'],
    months: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
    monthsShort: ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'],
    daysFull: ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'],
  },
  ar: {
    title: 'حجز موعد',
    sub: 'اختر عيادة، ثم اختر وقتاً متاحاً.',
    selectClinic: 'اختر عيادة للبدء',
    views: { day: 'يوم', week: 'أسبوع', month: 'شهر' },
    prev: 'السابق', next: 'التالي',
    today: 'اليوم',
    available: 'متاح', booked: 'محجوز', mine: 'حجزي',
    past: 'انتهى الوقت',
    minePast: 'حجزي (منتهي)',
    noSchedule: 'مغلق',
    noSlots: 'لا مواعيد لهذا اليوم.',
    bookTitle: 'تأكيد الموعد',
    date: 'التاريخ', time: 'الوقت', clinic: 'العيادة',
    cause: 'سبب الزيارة',
    selectCause: 'اختر السبب',
    typeNote: 'أضف ملاحظة (اختياري)',
    confirm: 'تأكيد الحجز',
    confirming: 'جارٍ التأكيد…',
    cancel: 'إلغاء',
    success: '✓ تم تأكيد الموعد!',
    alreadyBooked: 'لديك موعد بالفعل في هذا اليوم. اختر تاريخاً مختلفاً.',
    needCause: 'يرجى اختيار أو كتابة سبب زيارتك.',
    noCauseAvail: 'لا أسباب حجز متاحة. اتصل بالعيادة.',
    myBookings: 'مواعيدي',
    noMyBookings: 'ليس لديك مواعيد.',
    myBookingsPast: 'السابقة', myBookingsFuture: 'القادمة',
    days: ['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'],
    months: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
    monthsShort: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
    daysFull: ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const DAY_MAP = {
  Sunday:0,Monday:1,Tuesday:2,Wednesday:3,Thursday:4,Friday:5,Saturday:6,
  Dimanche:0,Lundi:1,Mardi:2,Mercredi:3,Jeudi:4,Vendredi:5,Samedi:6,
};

function toISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate()+n); return r; }
function addMonths(d, n) { const r = new Date(d); r.setMonth(r.getMonth()+n); return r; }
function sameDay(a, b) { return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }
function startOfWeek(d) { const r = new Date(d); r.setDate(r.getDate()-r.getDay()); r.setHours(0,0,0,0); return r; }
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }

// Fix 2: parseTime — handles both plain "HH:MM:SS" and ISO-prefixed
// "1970-01-01T09:00:00.000Z" strings that node-mssql can return for TIME columns.
// Copied from DoctorCalendar.jsx parseTime.
function parseTime(timeStr) {
  if (!timeStr) return '';
  const parts = String(timeStr).split('T');
  const timeOnly = parts.length > 1 ? parts[1] : parts[0];
  const sub = timeOnly.split(' ')[0].split(':');
  if (sub.length >= 2) {
    const hh = sub[0].trim().slice(-2).padStart(2, '0');
    const mm = sub[1].trim().slice(-2).padStart(2, '0');
    return `${hh}:${mm}`;
  }
  return timeOnly.slice(0, 5);
}

function generateSlots(startTime, endTime, dur) {
  const start = parseTime(startTime);
  const end   = parseTime(endTime);
  const toM = t => { const [h,m]=t.split(':').map(Number); return h*60+m; };
  const toS = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  const slots = []; let cur = toM(start); const e = toM(end); const d = Number(dur)||30;
  while (cur+d <= e) { slots.push({ start:toS(cur), end:toS(cur+d) }); cur+=d; }
  return slots;
}

// Fix 2 (cont): fmtTime now uses parseTime to normalise any time format
function fmtTime(t) { return parseTime(t); }

// ── Main Component ────────────────────────────────────────────────────────────
export default function PatientBooking({ patientId }) {
  const { lang } = useThemeLang();
  const t = L[lang] || L.en;

  // ── Data state ──
  const [workplaces,   setWorkplaces]   = useState([]);
  const [selectedWp,   setSelectedWp]   = useState('');
  const [schedules,    setSchedules]    = useState([]);
  const [allBookings,  setAllBookings]  = useState([]);
  const [myBookings,   setMyBookings]   = useState([]);
  const [causes,       setCauses]       = useState([]);
  const [loading,      setLoading]      = useState(false);

  // ── Calendar state ──
  const [calView,  setCalView]  = useState('week'); // 'day'|'week'|'month'
  const [anchor,   setAnchor]   = useState(() => { const d=new Date(); d.setHours(0,0,0,0); return d; });
  const [viewKey,  setViewKey]  = useState(0); // bump to trigger animation

  // ── Booking panel state ──
  const [slot,        setSlot]        = useState(null); // { date, start, end }
  const [causeId,     setCauseId]     = useState('');
  const [causeNote,   setCauseNote]   = useState('');
  const [bookErr,     setBookErr]     = useState('');
  const [bookOk,      setBookOk]      = useState(false);
  const [submitting,  setSubmitting]  = useState(false);
  const panelRef = useRef(null);

  const today = (() => { const d=new Date(); d.setHours(0,0,0,0); return d; })();

  // Load workplaces + causes once
  useEffect(() => {
    Promise.all([getWorkplaces(), getBookingCauses()])
      .then(([wp,c]) => { setWorkplaces(wp||[]); setCauses(c||[]); })
      .catch(console.error);
  }, []);

  // Load schedules + bookings when clinic changes
  const reload = useCallback(async (wpId) => {
    if (!wpId) return;
    setLoading(true);
    try {
      const [sched, allB, myB] = await Promise.all([
        getSchedules(wpId),
        getBookings(wpId),
        patientId ? getPatientBookings(patientId) : Promise.resolve([]),
      ]);
      setSchedules(sched||[]);
      setAllBookings(allB||[]);
      setMyBookings(myB||[]);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, [patientId]);

  useEffect(() => { reload(selectedWp); }, [selectedWp, reload]);

  // ── Slot status — matches DoctorCalendar exactly ────────────────────────────
  // DoctorCalendar uses: isPast = new Date(`${dateStr}T${slot.startTime}`) <= new Date()
  // This is a FULL datetime comparison (date + time), not just date.
  // Order: check booking first → then isPast — so mine-past is distinct from generic past.
  //
  // States (5):
  //   'available'  — future, unbooked            → green, clickable
  //   'past'       — past, unbooked              → gray "Time Passed", not-allowed
  //   'mine'       — future, booked by patient   → blue "My Booking", not clickable
  //   'mine-past'  — past, booked by patient     → red "Inactive", not clickable (shown in history)
  //   'booked'     — future/past, other patient  → muted "Taken", not clickable
  const slotStatus = (dateISO, startStr) => {
    // Full datetime comparison — matches DoctorCalendar: new Date(`${dateStr}T${slot.startTime}`) <= new Date()
    const isPast = new Date(`${dateISO}T${startStr}:00`) <= new Date();

    // Find any booking for this slot (all patients)
    const b = allBookings.find(b =>
      b.Date?.split('T')[0] === dateISO &&
      fmtTime(b.StartTime)  === fmtTime(startStr)
    );

    if (b) {
      const isMine = patientId && String(b.PatientID) === String(patientId);
      if (isMine) return isPast ? 'mine-past' : 'mine';
      return 'booked'; // other patient's booking — shown as taken, no details
    }

    if (isPast) return 'past';
    return 'available';
  };

  // ── Schedule for a given JS date ──
  // Fix 1: match by DateID (numeric, 1=Sun…7=Sat) — same logic as DoctorCalendar.
  // DAY_MAP[s.DateName] was fragile: if the DB Name column is not English/French it
  // always returns undefined, making every day appear closed with zero slots.
  const schedForDay = (date) => {
    const dateId = date.getDay() + 1; // DB convention: DateID 1=Sun, 2=Mon, ..., 7=Sat
    return schedules.find(s => parseInt(s.DateID) === dateId) || null;
  };

  const slotsForDay = (date) => {
    const s = schedForDay(date);
    return s ? generateSlots(s.StartTime, s.EndTime, s.SlotDuration) : [];
  };

  // ── Calendar navigation ──
  const bumpView = (delta) => {
    setViewKey(k => k+1);
    setAnchor(a => {
      if (calView === 'day')   return addDays(a, delta);
      if (calView === 'week')  return addDays(a, delta*7);
      if (calView === 'month') return addMonths(a, delta);
      return a;
    });
    setSlot(null);
  };

  const goToday = () => { setViewKey(k=>k+1); setAnchor(new Date(today)); setSlot(null); };

  const switchView = (v) => { setCalView(v); setViewKey(k=>k+1); setSlot(null); };

  // ── Click a slot ──
  const clickSlot = (date, s) => {
    if (slotStatus(toISO(date), s.start) !== 'available') return;
    setSlot({ date, start:s.start, end:s.end });
    setCauseId(''); setCauseNote(''); setBookErr(''); setBookOk(false);
    setTimeout(() => panelRef.current?.scrollIntoView({ behavior:'smooth', block:'nearest' }), 80);
  };

  // ── Submit booking ──
  const submit = async () => {
    if (!slot) return;
    const dateISO = toISO(slot.date);

    // One booking per day — check allBookings (not just myBookings which is future-only)
    // getPatientBookings only returns Date >= today, so use allBookings filtered by patientId
    const alreadyToday = allBookings.some(b =>
      b.Date?.split('T')[0] === dateISO &&
      String(b.PatientID) === String(patientId)
    );
    if (alreadyToday) { setBookErr(t.alreadyBooked); return; }

    const finalId = causeId ? Number(causeId) : (causes[0]?.CauseID || null);
    if (!finalId) { setBookErr(t.noCauseAvail); return; }
    if (!causeId && !causeNote.trim()) { setBookErr(t.needCause); return; }

    setSubmitting(true); setBookErr('');
    try {
      await createBooking({ PatientID:patientId, WorkplaceID:selectedWp, Date:dateISO, StartTime:slot.start, EndTime:slot.end, CauseID:finalId });
      setBookOk(true);
      await reload(selectedWp);
      setTimeout(() => { setSlot(null); setBookOk(false); }, 2400);
    } catch(e) { setBookErr(e.message || 'Booking failed.'); }
    finally { setSubmitting(false); }
  };

  const selectedClinic = workplaces.find(w => String(w.WorkplaceID)===String(selectedWp));
  const dl = t;

  // ── Calendar header label ──
  const calLabel = () => {
    if (calView === 'day') {
      const d = anchor;
      return `${dl.daysFull[d.getDay()]}, ${dl.monthsShort[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }
    if (calView === 'week') {
      const ws = startOfWeek(anchor);
      const we = addDays(ws,6);
      return `${dl.monthsShort[ws.getMonth()]} ${ws.getDate()} – ${dl.monthsShort[we.getMonth()]} ${we.getDate()}, ${ws.getFullYear()}`;
    }
    return `${dl.months[anchor.getMonth()]} ${anchor.getFullYear()}`;
  };

  // ── All patient bookings (past + future) — derived from allBookings ──
  // getPatientBookings returns only future (Date >= today), so we filter allBookings by patientId
  // to get the complete history including past appointments.
  const allMyBookings = allBookings
    .filter(b => patientId && String(b.PatientID) === String(patientId))
    .sort((a, b) => new Date(b.Date) - new Date(a.Date)); // newest first

  // Split into upcoming / past using full datetime comparison (matches DoctorCalendar isPast)
  const upcomingMyBookings = allMyBookings.filter(b =>
    b.Date && new Date(`${b.Date.split('T')[0]}T${fmtTime(b.StartTime) || '00:00'}:00`) > new Date()
  );
  const pastMyBookings = allMyBookings.filter(b =>
    b.Date && new Date(`${b.Date.split('T')[0]}T${fmtTime(b.StartTime) || '00:00'}:00`) <= new Date()
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER CALENDAR VIEWS
  // ─────────────────────────────────────────────────────────────────────────────

  const renderDayView = () => {
    const slots = slotsForDay(anchor);
    const iso   = toISO(anchor);
    const isToday = sameDay(anchor, today);
    return (
      <div className="pbk-day-view" key={`day-${viewKey}`}>
        <div className={`pbk-day-view-header${isToday ? ' is-today' : ''}`}>
          <span className="pbk-day-view-name">{dl.daysFull[anchor.getDay()]}</span>
          <span className="pbk-day-view-date">{dl.monthsShort[anchor.getMonth()]} {anchor.getDate()}, {anchor.getFullYear()}</span>
          {isToday && <span className="pbk-today-pip">Today</span>}
        </div>
        {slots.length === 0 ? (
          <div className="pbk-no-slots">{schedForDay(anchor) ? dl.noSlots : dl.noSchedule}</div>
        ) : (
          <div className="pbk-day-slots">
            {slots.map((s, i) => {
              const st = slotStatus(iso, s.start);
              const isSlotSel = slot && toISO(slot.date) === iso && slot.start === s.start;
              // Status label — matches DoctorCalendar: available/past/mine/mine-past/booked
              const stLabel = st === 'available' ? dl.available
                            : st === 'past'      ? dl.past
                            : st === 'mine'      ? dl.mine
                            : st === 'mine-past' ? dl.minePast
                            : dl.booked;
              return (
                <div
                  key={i}
                  className={`pbk-day-slot ${st}${isSlotSel ? ' selected' : ''}`}
                  style={{ animationDelay: `${i*40}ms` }}
                  onClick={() => clickSlot(anchor, s)}
                >
                  <span className="pbk-slot-time">{fmtTime(s.start)}</span>
                  <span className="pbk-slot-dash">–</span>
                  <span className="pbk-slot-time">{fmtTime(s.end)}</span>
                  <span className="pbk-slot-label">{stLabel}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderWeekView = () => {
    const ws = startOfWeek(anchor);
    const days = Array.from({length:7}, (_,i) => addDays(ws,i));
    return (
      <div className="pbk-week-grid" key={`week-${viewKey}`}>
        {days.map((day, di) => {
          const iso   = toISO(day);
          const isT   = sameDay(day, today);
          const slots = slotsForDay(day);
          return (
            <div key={di} className={`pbk-week-col${isT ? ' is-today' : ''}`}>
              <div className="pbk-week-col-header">
                <span className="pbk-week-day-name">{dl.days[day.getDay()]}</span>
                <span className={`pbk-week-day-num${isT ? ' today-num' : ''}`}>{day.getDate()}</span>
              </div>
              <div className="pbk-week-slots">
                {slots.length === 0 ? (
                  <div className="pbk-closed-label">{dl.noSchedule}</div>
                ) : slots.map((s, si) => {
                  const st = slotStatus(iso, s.start);
                  const isSel = slot && toISO(slot.date)===iso && slot.start===s.start;
                  return (
                    <div
                      key={si}
                      className={`pbk-wslot ${st}${isSel ? ' selected' : ''}`}
                      style={{ animationDelay:`${(di*slots.length+si)*18}ms` }}
                      onClick={() => clickSlot(day, s)}
                      title={`${fmtTime(s.start)} – ${fmtTime(s.end)}`}
                    >
                      {fmtTime(s.start)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderMonthView = () => {
    const ms = startOfMonth(anchor);
    const firstDow = ms.getDay(); // day-of-week of 1st
    const daysInMonth = new Date(anchor.getFullYear(), anchor.getMonth()+1, 0).getDate();
    const cells = [];
    // Leading empty cells
    for (let i=0; i<firstDow; i++) cells.push(null);
    // Day cells
    for (let d=1; d<=daysInMonth; d++) cells.push(new Date(anchor.getFullYear(), anchor.getMonth(), d));

    return (
      <div className="pbk-month-grid" key={`month-${viewKey}`}>
        {/* Day-of-week headers */}
        <div className="pbk-month-headers">
          {dl.days.map(d => <div key={d} className="pbk-month-dow">{d}</div>)}
        </div>
        <div className="pbk-month-cells">
          {cells.map((day, ci) => {
            if (!day) return <div key={`e-${ci}`} className="pbk-month-cell empty" />;
            const iso       = toISO(day);
            const isPastDay = day < today; // date-only for whole-day visual dimming
            const isT       = sameDay(day, today);
            const slots     = slotsForDay(day);
            // Use full datetime status for accurate slot classification
            const availCount    = slots.filter(s => slotStatus(iso, s.start) === 'available').length;
            const mineCount     = slots.filter(s => slotStatus(iso, s.start) === 'mine').length;
            const minePastCount = slots.filter(s => slotStatus(iso, s.start) === 'mine-past').length;
            const hasAny = availCount > 0 || mineCount > 0 || minePastCount > 0;
            return (
              <div
                key={ci}
                className={`pbk-month-cell${isT ? ' is-today' : ''}${isPastDay ? ' is-past' : ''}${hasAny ? ' has-slots' : ''}`}
                style={{ animationDelay:`${ci*8}ms` }}
                onClick={() => { if (slots.length > 0) { switchView('day'); setAnchor(day); } }}
                title={availCount > 0 ? `${availCount} slot${availCount>1?'s':''} available` : ''}
              >
                <span className="pbk-month-cell-num">{day.getDate()}</span>
                {slots.length > 0 && (
                  <div className="pbk-month-dots">
                    {availCount    > 0 && <span className="pbk-mdot available" />}
                    {mineCount     > 0 && <span className="pbk-mdot mine" />}
                    {/* mine-past dot — red "Inactive" — matches DoctorCalendar past booked */}
                    {minePastCount > 0 && <span className="pbk-mdot mine-past" />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="pbk-wrap">
      {/* ── Header ── */}
      <div className="pbk-header">
        <h1 className="pbk-title">{t.title}</h1>
        <p className="pbk-sub">{t.sub}</p>
      </div>

      {/* ── Clinic picker — cards, not dropdown ── */}
      {workplaces.length > 0 && (
        <div className="pbk-clinic-row">
          {workplaces.map((wp, i) => (
            <button
              key={wp.WorkplaceID}
              className={`pbk-clinic-card${String(selectedWp)===String(wp.WorkplaceID) ? ' active' : ''}`}
              style={{ animationDelay:`${i*60}ms` }}
              onClick={() => { setSelectedWp(String(wp.WorkplaceID)); setSlot(null); }}
            >
              <MapPin size={14} className="pbk-clinic-icon" />
              <span className="pbk-clinic-name">{wp.Name}</span>
              {wp.Location && <span className="pbk-clinic-loc">{wp.Location}</span>}
            </button>
          ))}
        </div>
      )}

      {!selectedWp ? (
        <div className="pbk-prompt-card">
          <Calendar size={32} className="pbk-prompt-icon" />
          <p>{t.selectClinic}</p>
        </div>
      ) : (
        <>
          {/* ── View switcher + nav ── */}
          <div className="pbk-controls">
            {/* View buttons */}
            <div className="pbk-view-switcher">
              {['day','week','month'].map(v => (
                <button
                  key={v}
                  className={`pbk-view-btn${calView===v ? ' active' : ''}`}
                  onClick={() => switchView(v)}
                >
                  {t.views[v]}
                </button>
              ))}
            </div>

            {/* Navigation */}
            <div className="pbk-nav-group">
              <button className="pbk-nav-btn" onClick={() => bumpView(-1)}>
                <ChevronLeft size={16} />
              </button>
              <button className="pbk-nav-today" onClick={goToday}>{t.today}</button>
              <button className="pbk-nav-btn" onClick={() => bumpView(1)}>
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Current period label */}
            <span className="pbk-period-label">{calLabel()}</span>
          </div>

          {/* ── Legend ── */}
          <div className="pbk-legend">
            {[
              { key:'available', label:t.available, cls:'available' },
              { key:'booked',    label:t.booked,    cls:'booked'    },
              { key:'mine',      label:t.mine,      cls:'mine'      },
            ].map(({ key, label, cls }) => (
              <div key={key} className="pbk-legend-item">
                <span className={`pbk-legend-pip ${cls}`} />
                {label}
              </div>
            ))}
          </div>

          {/* ── Calendar ── */}
          {loading ? (
            <div className="pbk-loading">
              <span className="pbk-spinner" />
            </div>
          ) : (
            <div className="pbk-calendar-wrap">
              {calView === 'day'   && renderDayView()}
              {calView === 'week'  && renderWeekView()}
              {calView === 'month' && renderMonthView()}
            </div>
          )}

          {/* ── Booking panel — inline, no modal ── */}
          {slot && (
            <div className="pbk-book-panel" ref={panelRef}>
              <div className="pbk-book-panel-inner">
                {bookOk ? (
                  <div className="pbk-success-msg">
                    <CheckCircle size={32} className="pbk-success-icon" />
                    <span>{t.success}</span>
                  </div>
                ) : (
                  <>
                    {/* Panel header */}
                    <div className="pbk-panel-head">
                      <span className="pbk-panel-title">{t.bookTitle}</span>
                      <button className="pbk-panel-close" onClick={() => setSlot(null)}>
                        <X size={16} />
                      </button>
                    </div>

                    {/* Slot summary */}
                    <div className="pbk-panel-summary">
                      <div className="pbk-panel-info-row">
                        <CalendarDays size={14} />
                        <span>
                          {dl.daysFull[slot.date.getDay()]}, {dl.monthsShort[slot.date.getMonth()]} {slot.date.getDate()}, {slot.date.getFullYear()}
                        </span>
                      </div>
                      <div className="pbk-panel-info-row">
                        <Clock size={14} />
                        <span>{fmtTime(slot.start)} – {fmtTime(slot.end)}</span>
                      </div>
                      <div className="pbk-panel-info-row">
                        <MapPin size={14} />
                        <span>{selectedClinic?.Name}{selectedClinic?.Location ? ` — ${selectedClinic.Location}` : ''}</span>
                      </div>
                    </div>

                    {/* Cause selection — pills if causes available */}
                    <div className="pbk-panel-field">
                      <label className="pbk-panel-label">{t.cause}</label>
                      {causes.length > 0 ? (
                        <div className="pbk-cause-pills">
                          {causes.map(c => (
                            <button
                              key={c.CauseID}
                              className={`pbk-cause-pill${String(causeId)===String(c.CauseID) ? ' active' : ''}`}
                              onClick={() => setCauseId(String(c.CauseID))}
                            >
                              {c.Note}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="pbk-no-cause">{t.noCauseAvail}</p>
                      )}
                    </div>

                    {/* Note field */}
                    <div className="pbk-panel-field">
                      <textarea
                        className="pbk-note-input"
                        placeholder={t.typeNote}
                        value={causeNote}
                        rows={2}
                        onChange={e => setCauseNote(e.target.value)}
                      />
                    </div>

                    {/* Error */}
                    {bookErr && (
                      <div className="pbk-book-err">
                        <AlertCircle size={14} />
                        <span>{bookErr}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="pbk-panel-actions">
                      <button
                        className="pbk-confirm-btn"
                        onClick={submit}
                        disabled={submitting || (!causeId && causes.length > 0)}
                      >
                        {submitting ? t.confirming : t.confirm}
                      </button>
                      <button className="pbk-cancel-btn" onClick={() => setSlot(null)} disabled={submitting}>
                        {t.cancel}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── My appointments (upcoming + past history) ── */}
          <div className="pbk-my-bookings">
            <div className="pbk-my-title">
              <CalendarRange size={15} />
              {t.myBookings}
            </div>
            {allMyBookings.length === 0 ? (
              <p className="pbk-my-empty">{t.noMyBookings}</p>
            ) : (
              <>
                {/* Upcoming */}
                {upcomingMyBookings.length > 0 && (
                  <>
                    <div className="pbk-my-sub-label pbk-my-sub-upcoming">{t.myBookingsFuture}</div>
                    <div className="pbk-my-list">
                      {upcomingMyBookings.map((b, i) => {
                        const bd = new Date(b.Date);
                        return (
                          <div key={b.BookID ?? i} className="pbk-my-item pbk-my-item-upcoming" style={{ animationDelay:`${i*50}ms` }}>
                            <div className="pbk-my-date">
                              <span className="pbk-my-day">{dl.days[bd.getDay()]}</span>
                              <span className="pbk-my-num">{bd.getDate()}</span>
                              <span className="pbk-my-mon">{dl.monthsShort[bd.getMonth()]}</span>
                            </div>
                            <div className="pbk-my-info">
                              <span className="pbk-my-time">{fmtTime(b.StartTime)} – {fmtTime(b.EndTime)}</span>
                              {b.CauseNote && <span className="pbk-my-cause">{b.CauseNote}</span>}
                              {b.WorkplaceName && <span className="pbk-my-clinic">{b.WorkplaceName}</span>}
                            </div>
                            <span className="pbk-my-confirmed">✓</span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Past — Status from API is 'Past' (computed server-side), matches DoctorCalendar */}
                {pastMyBookings.length > 0 && (
                  <>
                    <div className="pbk-my-sub-label pbk-my-sub-past">{t.myBookingsPast}</div>
                    <div className="pbk-my-list">
                      {pastMyBookings.map((b, i) => {
                        const bd = new Date(b.Date);
                        // b.Status is 'Past' (set by backend CASE expression matching DoctorCalendar)
                        return (
                          <div key={b.BookID ?? i} className="pbk-my-item pbk-my-item-past" style={{ animationDelay:`${i*40}ms` }}>
                            <div className="pbk-my-date pbk-my-date-past">
                              <span className="pbk-my-day">{dl.days[bd.getDay()]}</span>
                              <span className="pbk-my-num">{bd.getDate()}</span>
                              <span className="pbk-my-mon">{dl.monthsShort[bd.getMonth()]}</span>
                            </div>
                            <div className="pbk-my-info">
                              <span className="pbk-my-time">{fmtTime(b.StartTime)} – {fmtTime(b.EndTime)}</span>
                              {b.CauseNote && <span className="pbk-my-cause">{b.CauseNote}</span>}
                              {b.WorkplaceName && <span className="pbk-my-clinic">{b.WorkplaceName}</span>}
                            </div>
                            {/* Status label: 'Past' from backend — same as DoctorCalendar "Inactive" */}
                            <span className="pbk-my-past-badge">{t.minePast}</span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
