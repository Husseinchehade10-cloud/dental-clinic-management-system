import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/DoctorCalendar.css';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useThemeLang } from '../context/ThemeLangContext';
import {
  getWorkplaces,
  getSchedules,
  getPatients,
  getBookingCauses,
  createBookingCause,
  getBookings,
  createBooking,
  updateBooking,
  deleteBooking,
  getDoctorProfile
} from '../services/api';
import socket from '../services/socket';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  MapPin, 
  Plus, 
  Search, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Edit2, 
  Trash2, 
  User, 
  FileText, 
  Phone,
  AlertCircle,
  Check,
  Stethoscope,
  Scissors,
  ShieldAlert,
  Activity,
  Heart
} from 'lucide-react';

const DoctorCalendar = () => {
  const { lang, theme, t } = useThemeLang();
  const navigate     = useNavigate();
  const location     = useLocation();

  // Prefill context passed from DoctorPatients (return flow)
  const prefillState  = location.state || null;
  const isReturnFlow  = Boolean(prefillState?.returnTo);
  const [prefillCauseId, setPrefillCauseId] = useState(null);

  // Doctor profile info
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');

  // Core Data State
  const [workplaces, setWorkplaces] = useState([]);
  const [selectedWorkplace, setSelectedWorkplace] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [patients, setPatients] = useState([]);
  const [causes, setCauses] = useState([]);
  
  // UX State
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week' | 'day'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Modal / Operations State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeSlot, setActiveSlot] = useState(null); // { dateString, startTime, endTime }
  const [activeBooking, setActiveBooking] = useState(null); // Existing booking object
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [actionToast, setActionToast] = useState('');
  const [bookingFormError, setBookingFormError] = useState('');
  const [causeError, setCauseError] = useState('');

  // Form State
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedCauseId, setSelectedCauseId] = useState('');
  const [newCauseText, setNewCauseText] = useState('');
  const [showNewCauseInput, setShowNewCauseInput] = useState(false);
  const [bookingToast, setBookingToast] = useState(false);

  // Searchable Patient Dropdown State
  const [searchPatientQuery, setSearchPatientQuery] = useState('');
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const patientDropdownRef = useRef(null);

  // Fetch Doctor Profile
  useEffect(() => {
    getDoctorProfile()
      .then((data) => {
        if (data) {
          setDoctorName(data.FullName || '');
          setDoctorAvatar(data.Avatar || '');
        }
      })
      .catch((err) => console.error('Failed to fetch doctor profile:', err));
  }, []);

  // Fetch initial base data (workplaces, patients, causes)
  useEffect(() => {
    setLoading(true);
    Promise.all([getWorkplaces(), getPatients(), getBookingCauses()])
      .then(([wpData, patData, causesData]) => {
        setWorkplaces(wpData || []);
        setPatients(patData || []);
        setCauses(causesData || []);

        // Auto select first workplace
        if (wpData && wpData.length > 0) {
          setSelectedWorkplace(wpData[0]);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Error fetching base data:', err);
        setLoading(false);
      });
  }, []);

  // When base data is ready and we're in return flow, auto-select patient + resolve cause
  useEffect(() => {
    if (!isReturnFlow || !prefillState || patients.length === 0 || causes.length === 0) return;

    if (prefillState.prefillPatientId) {
      const pat = patients.find(p => String(p.PatientID) === String(prefillState.prefillPatientId));
      if (pat) {
        setSelectedPatientId(pat.PatientID);
        setSearchPatientQuery(pat.FullName);
      }
    }

    if (prefillState.prefillCause) {
      const existing = causes.find(
        c => c.Note && c.Note.toLowerCase() === prefillState.prefillCause.toLowerCase()
      );
      if (existing) {
        setPrefillCauseId(existing.CauseID);
        setSelectedCauseId(existing.CauseID);
      } else {
        createBookingCause({ Note: prefillState.prefillCause })
          .then(newCause => getBookingCauses().then(updated => {
            setCauses(updated || []);
            setPrefillCauseId(newCause.CauseID);
            setSelectedCauseId(newCause.CauseID);
          }))
          .catch(() => {});
      }
    }
  }, [isReturnFlow, patients, causes]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch schedules and bookings when workplace changes
  useEffect(() => {
    if (!selectedWorkplace) return;
    setLoading(true);
    setActiveBooking(null);
    Promise.all([
      getSchedules(selectedWorkplace.WorkplaceID),
      getBookings(selectedWorkplace.WorkplaceID)
    ])
      .then(([schedData, bookingData]) => {
        setSchedules(schedData || []);
        setBookings(bookingData || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching schedule/booking data:', err);
        setLoading(false);
      });
  }, [selectedWorkplace]);

  useEffect(() => {
    const handleBookingChanged = ({ WorkplaceID }) => {
      if (selectedWorkplace && (WorkplaceID === null || String(selectedWorkplace.WorkplaceID) === String(WorkplaceID))) {
        getBookings(selectedWorkplace.WorkplaceID).then(data => setBookings(data || []));
      }
    };
    socket.on('booking:created', handleBookingChanged);
    socket.on('booking:updated', handleBookingChanged);
    socket.on('booking:deleted', handleBookingChanged);
    return () => {
      socket.off('booking:created', handleBookingChanged);
      socket.off('booking:updated', handleBookingChanged);
      socket.off('booking:deleted', handleBookingChanged);
    };
  }, [selectedWorkplace]);

  // Click outside patient dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (patientDropdownRef.current && !patientDropdownRef.current.contains(event.target)) {
        setShowPatientDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format YYYY-MM-DD timezone-safely
  const formatDateLocal = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Navigations
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') {
      d.setMonth(d.getMonth() - 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() - 7);
    } else {
      d.setDate(d.getDate() - 1);
    }
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') {
      d.setMonth(d.getMonth() + 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() + 7);
    } else {
      d.setDate(d.getDate() + 1);
    }
    setCurrentDate(d);
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  // Format label for controls
  const formatCurrentDateLabel = () => {
    if (viewMode === 'month') {
      return currentDate.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { month: 'long', year: 'numeric' });
    } else if (viewMode === 'week') {
      const start = getWeekDays(currentDate)[0];
      const end = getWeekDays(currentDate)[6];
      const opt = { month: 'short', day: 'numeric' };
      return `${start.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', opt)} - ${end.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { ...opt, year: 'numeric' })}`;
    } else {
      return currentDate.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
  };

  // Helper: Convert database time format safely to "HH:MM", handling ISO datetimes or raw time strings
  const parseTime = (timeStr) => {
    if (!timeStr) return '';
    const parts = String(timeStr).split('T');
    const timeOnly = parts.length > 1 ? parts[1] : parts[0];
    const subparts = timeOnly.split(' ')[0].split(':');
    if (subparts.length >= 2) {
      const hh = subparts[0].trim().slice(-2).padStart(2, '0');
      const mm = subparts[1].trim().slice(-2).padStart(2, '0');
      return `${hh}:${mm}`;
    }
    return timeOnly.slice(0, 5);
  };

  // Helper: Get icon based on cause description note
  const getCauseIcon = (note = '') => {
    const text = String(note).toLowerCase();
    if (text.includes('check') || text.includes('consult') || text.includes('exam')) return <Stethoscope size={18} />;
    if (text.includes('surg') || text.includes('oper') || text.includes('extract') || text.includes('cut')) return <Scissors size={18} />;
    if (text.includes('pain') || text.includes('emerg') || text.includes('ache')) return <ShieldAlert size={18} />;
    if (text.includes('clean') || text.includes('scale') || text.includes('hygiene')) return <Activity size={18} />;
    if (text.includes('follow') || text.includes('review') || text.includes('control')) return <Heart size={18} />;
    return <FileText size={18} />;
  };

  // Helper: check if a day of the week has availability
  const hasAvailabilityForDate = (dateObj) => {
    const dateId = dateObj.getDay() + 1; // getDay() is 0 (Sunday) to 6 (Saturday). DateID is 1 to 7.
    return schedules.some(s => parseInt(s.DateID) === parseInt(dateId));
  };

  // Helper: generate slots for date
  const generateSlotsForDate = (dateObj) => {
    const dateId = dateObj.getDay() + 1;
    const daySchedules = schedules.filter(s => parseInt(s.DateID) === parseInt(dateId));
    if (daySchedules.length === 0) return [];

    let allSlots = [];
    daySchedules.forEach(sched => {
      const startStr = parseTime(sched.StartTime);
      const endStr = parseTime(sched.EndTime);
      const duration = sched.SlotDuration || 30;

      const [startH, startM] = startStr.split(':').map(Number);
      const [endH, endM] = endStr.split(':').map(Number);

      let currentMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      while (currentMinutes + duration <= endMinutes) {
        const sh = Math.floor(currentMinutes / 60);
        const sm = currentMinutes % 60;
        const eh = Math.floor((currentMinutes + duration) / 60);
        const em = (currentMinutes + duration) % 60;

        const formatTime = (h, m) => {
          const hh = String(h).padStart(2, '0');
          const mm = String(m).padStart(2, '0');
          return `${hh}:${mm}`;
        };

        allSlots.push({
          startTime: formatTime(sh, sm),
          endTime: formatTime(eh, em),
        });

        currentMinutes += duration;
      }
    });

    allSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return allSlots;
  };

  // Helper: check if slot is booked
  const getBookingForSlot = (dateString, startTime) => {
    return bookings.find(b => {
      const bDate = b.Date ? b.Date.slice(0, 10) : '';
      const bTime = b.StartTime ? parseTime(b.StartTime) : '';
      return bDate === dateString && parseTime(bTime) === parseTime(startTime);
    });
  };

  // Generate Month View calendar array
  const getMonthDays = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const daysInMonth = lastDay.getDate();
    const startDayIndex = firstDay.getDay(); // 0 Sunday, 6 Saturday
    
    const days = [];
    // Pad previous month
    const prevMonthLast = new Date(year, month, 0).getDate();
    for (let i = startDayIndex - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLast - i),
        isCurrentMonth: false,
      });
    }
    
    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true,
      });
    }
    
    // Pad next month
    const totalCells = 42;
    const remainingCells = totalCells - days.length;
    for (let i = 1; i <= remainingCells; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
      });
    }
    
    return days;
  };

  // Generate Week View calendar array
  const getWeekDays = (date) => {
    const current = new Date(date);
    const day = current.getDay();
    const diff = current.getDate() - day; // back to Sunday
    const startOfWeek = new Date(current.setDate(diff));
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    return days;
  };

  // Open Booking Modal for an available slot
  const openBookingModal = (slot) => {
    const dateObj = slot.date || currentDate;
    const dateString = formatDateLocal(dateObj);
    // Reject clicks on past slots
    if (new Date(`${dateString}T${slot.startTime}`) <= new Date()) return;
    const slotData = { dateString, startTime: slot.startTime, endTime: slot.endTime };
    setActiveSlot(slotData);
    setNewCauseText('');
    setShowNewCauseInput(false);
    setIsEditing(false);

    if (isReturnFlow && prefillState?.prefillPatientId) {
      // Pre-fill patient and cause — doctor cannot change them
      const pat = patients.find(p => String(p.PatientID) === String(prefillState.prefillPatientId));
      setSelectedPatientId(prefillState.prefillPatientId);
      setSearchPatientQuery(pat ? pat.FullName : prefillState.prefillPatientName || '');
      setSelectedCauseId(prefillCauseId || '');
    } else {
      setSelectedPatientId('');
      setSearchPatientQuery('');
      setSelectedCauseId('');
    }

    setShowBookingModal(true);
  };

  // Handle slot click
  const handleSlotClick = (dateObj, slot) => {
    const dateString = formatDateLocal(dateObj);
    const existing = getBookingForSlot(dateString, slot.startTime);
    
    if (existing) {
      // Slot is booked - show details popup
      setActiveBooking(existing);
      setShowDetailsModal(true);
    } else {
      openBookingModal({ ...slot, date: dateObj });
    }
  };

  // Handle Edit Booking trigger
  const triggerEditBooking = () => {
    setSelectedPatientId(activeBooking.PatientID);
    const pat = patients.find(p => p.PatientID === activeBooking.PatientID);
    setSearchPatientQuery(pat ? pat.FullName : '');
    setSelectedCauseId(activeBooking.CauseID);
    setNewCauseText('');
    setShowNewCauseInput(false);
    
    setActiveSlot({
      dateString: activeBooking.Date.slice(0, 10),
      startTime: parseTime(activeBooking.StartTime),
      endTime: parseTime(activeBooking.EndTime)
    });
    
    setShowDetailsModal(false);
    setIsEditing(true);
    setShowBookingModal(true);
  };

  // Handle Cancel Booking — opens confirm modal
  const handleCancelBooking = (bookingOverride) => {
    const b = bookingOverride || activeBooking;
    setCancelTarget(b);
    setShowCancelConfirm(true);
  };

  const handleConfirmCancelBooking = async () => {
    if (!cancelTarget) return;
    try {
      setLoading(true);
      await deleteBooking(cancelTarget.BookID);
      const bookingData = await getBookings(selectedWorkplace.WorkplaceID);
      setBookings(bookingData || []);
      setShowCancelConfirm(false);
      setCancelTarget(null);
      setActiveBooking(null);
      setActionToast(lang === 'fr' ? 'Rendez-vous annulé.' : 'Booking cancelled.');
      setTimeout(() => setActionToast(''), 3000);
    } catch (err) {
      setShowCancelConfirm(false);
      setCancelTarget(null);
      setActionToast(err.message || (lang === 'fr' ? "Échec de l'annulation." : 'Failed to cancel booking.'));
      setTimeout(() => setActionToast(''), 3500);
    } finally {
      setLoading(false);
    }
  };

  // Handle Add New Cause inline in Modal
  const handleAddNewCauseInline = async () => {
    if (!newCauseText || !newCauseText.trim()) {
      setCauseError(lang === 'fr' ? 'Veuillez saisir une description pour le nouveau motif.' : 'Please enter a description for the new cause.');
      return;
    }
    setCauseError('');
    try {
      setLoading(true);
      const newCause = await createBookingCause({ Note: newCauseText.trim() });
      const updatedCauses = await getBookingCauses();
      setCauses(updatedCauses || []);
      setSelectedCauseId(newCause.CauseID);
      setNewCauseText('');
      setShowNewCauseInput(false);
    } catch (err) {
      setCauseError(err.message || (lang === 'fr' ? 'Impossible de créer le motif.' : 'Failed to create new cause.'));
    } finally {
      setLoading(false);
    }
  };

  // Handle Save (Create/Update) Booking
  const handleSaveBooking = async (e) => {
    e.preventDefault();
    setBookingFormError('');
    if (!selectedPatientId) {
      setBookingFormError(lang === 'fr' ? 'Veuillez sélectionner un patient.' : 'Please select a patient.');
      return;
    }

    if (!selectedCauseId && !showNewCauseInput && !(isReturnFlow && prefillState?.prefillCause && prefillCauseId)) {
      setBookingFormError(lang === 'fr' ? 'Veuillez sélectionner un motif de rendez-vous.' : 'Please select a cause of booking.');
      return;
    }

    // Client-side double booking prevention
    const hasDoubleBook = bookings.some(b => {
      const bDate = b.Date ? b.Date.slice(0, 10) : '';
      const bTime = b.StartTime ? parseTime(b.StartTime) : '';
      const isSameSlot = bDate === activeSlot.dateString && parseTime(bTime) === parseTime(activeSlot.startTime);
      if (isEditing && activeBooking) {
        return isSameSlot && b.BookID !== activeBooking.BookID;
      }
      return isSameSlot;
    });

    if (hasDoubleBook) {
      setBookingFormError(lang === 'fr'
        ? 'Ce créneau est déjà réservé ! Veuillez en choisir un autre.'
        : 'This slot is already booked! Please select another slot.');
      return;
    }

    try {
      setLoading(true);
      
      // Resolve cause ID — in return flow fall back to prefillCauseId if selectedCauseId is empty
      let finalCauseId = selectedCauseId || ((isReturnFlow && prefillState?.prefillCause) ? prefillCauseId : null);
      if (showNewCauseInput || selectedCauseId === 'NEW') {
        if (!newCauseText || !newCauseText.trim()) {
          setBookingFormError(lang === 'fr' ? 'Veuillez saisir une description pour le nouveau motif.' : 'Please enter description for the new cause.');
          setLoading(false);
          return;
        }
        
        const newCause = await createBookingCause({ Note: newCauseText });
        finalCauseId = newCause.CauseID;
        
        // Refresh cause list
        const updatedCauses = await getBookingCauses();
        setCauses(updatedCauses || []);
      }

      const bookingPayload = {
        PatientID: parseInt(selectedPatientId),
        WorkplaceID: selectedWorkplace.WorkplaceID,
        Date: activeSlot.dateString,
        StartTime: activeSlot.startTime + ':00',
        EndTime: activeSlot.endTime + ':00',
        CauseID: parseInt(finalCauseId)
      };

      if (isEditing) {
        await updateBooking(activeBooking.BookID, bookingPayload);
        setActionToast(t('bookingUpdatedSuccess'));
        setTimeout(() => setActionToast(''), 3000);
      } else {
        await createBooking(bookingPayload);

        // In return flow: navigate back immediately after creating booking
        if (isReturnFlow && prefillState?.returnTo) {
          navigate(prefillState.returnTo, {
            state: { returnPatientId: prefillState.returnPatientId },
            replace: true,
          });
          return;
        }

        setBookingToast(true);
        setTimeout(() => setBookingToast(false), 3500);
      }

      // Reload bookings (normal flow only)
      const bookingData = await getBookings(selectedWorkplace.WorkplaceID);
      setBookings(bookingData || []);

      if (isEditing && activeBooking) {
        const updated = bookingData.find(b => b.BookID === activeBooking.BookID);
        setActiveBooking(updated || null);
      } else {
        setActiveBooking(null);
      }

      setShowBookingModal(false);
    } catch (err) {
      alert(err.message || 'Error saving booking');
    } finally {
      setLoading(false);
    }
  };

  const handlePatientSelect = (p) => {
    setSelectedPatientId(p.PatientID);
    setSearchPatientQuery(p.FullName);
    setShowPatientDropdown(false);
  };

  const selectedPatientObj = patients.find(p => p.PatientID === parseInt(selectedPatientId));

  // Search filtered patients list
  const filteredPatients = patients.filter(p => {
    const q = searchPatientQuery.toLowerCase().trim();
    if (!q) return true;
    const name = p.FullName ? p.FullName.toLowerCase() : '';
    const phone = p.PhoneNumber ? p.PhoneNumber : '';
    const id = p.PatientID ? String(p.PatientID) : '';
    return name.includes(q) || phone.includes(q) || id.includes(q);
  });


  // Patient object for the Booking+ return flow info panel
  const prefillPatient = (isReturnFlow && prefillState?.prefillPatientId)
    ? patients.find(p => String(p.PatientID) === String(prefillState.prefillPatientId)) || null
    : null;

  const isBookingPast = activeBooking ? (() => {
    const dateStr = activeBooking.Date ? activeBooking.Date.slice(0, 10) : '';
    const timeStr = activeBooking.StartTime ? parseTime(activeBooking.StartTime) : '';
    return dateStr && timeStr ? new Date(`${dateStr}T${timeStr}`) < new Date() : false;
  })() : false;

  return (
    <div className="portal-layout" onClick={() => setActiveBooking(null)}>
      {/* styles moved to DoctorCalendar.css */}


      <Sidebar />
      <div className="portal-main">
        <Navbar />
        
        <div className="portal-content">

          {/* Return-flow banner — visible when arriving from DoctorPatients booking prompt */}
          {isReturnFlow && (
            <div style={{ display:'flex', alignItems:'center', gap:'12px', background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.22)', borderRadius:'10px', padding:'10px 16px', marginBottom:'16px', flexWrap:'wrap' }}>
              <button
                onClick={() => navigate(prefillState.returnTo, { state: { returnPatientId: prefillState.returnPatientId }, replace: true })}
                style={{ display:'flex', alignItems:'center', gap:'6px', background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.3)', borderRadius:'7px', color:'#93c5fd', padding:'6px 12px', fontSize:'12px', fontWeight:600, cursor:'pointer', whiteSpace:'nowrap' }}>
                ← {lang === 'fr' ? 'Retour au patient' : 'Back to Patient'}
              </button>
              <span style={{ fontSize:'12px', color:'#94a3b8' }}>
                {lang === 'fr' ? 'Réservation pour' : 'Booking for'}
                <strong style={{ color:'#f8fafc', marginLeft:'4px' }}>{prefillState.prefillPatientName}</strong>
              </span>
              {prefillState?.prefillCause && (
                <span style={{ marginLeft:'auto', background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', borderRadius:'6px', padding:'3px 10px', fontSize:'11px', color:'#93c5fd', fontWeight:600 }}>
                  {lang === 'fr' ? 'Motif : Continuer le traitement' : 'Cause: Continue Treatment'}
                </span>
              )}
            </div>
          )}

          {/* 1. Workplace Selection Cards */}
          <div className="workplace-filters-section">
            <h3 className="section-title">{t('workplacesFilter')}</h3>
            <div className="workplace-cards-grid">
              {workplaces.map(wp => (
                <div 
                  key={wp.WorkplaceID}
                  className={`workplace-filter-card ${selectedWorkplace?.WorkplaceID === wp.WorkplaceID ? 'active' : ''}`}
                  onClick={() => setSelectedWorkplace(wp)}
                >
                  <div className="wp-card-icon"><MapPin size={20} /></div>
                  <div className="wp-card-details">
                    <h4 className="wp-card-name">{wp.Name}</h4>
                    <p className="wp-card-address">{wp.Address}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Main Calendar Body Card */}
          {selectedWorkplace ? (
            <div className={`calendar-layout-container ${(activeBooking || (isReturnFlow && prefillState?.prefillPatientId)) ? 'has-sidebar' : ''}`}>
              <div className="calendar-left-section">
                <div className="calendar-main-card">
              
              {/* Controls */}
              <div className="calendar-controls">
                <div className="date-navigator">
                  <button className="nav-btn" onClick={handlePrev}>
                    <ChevronLeft size={20} />
                  </button>
                  <span className="current-date-label">{formatCurrentDateLabel()}</span>
                  <button className="nav-btn" onClick={handleNext}>
                    <ChevronRight size={20} />
                  </button>
                  <button className="today-btn" onClick={handleToday}>{lang === 'fr' ? "Aujourd'hui" : 'Today'}</button>
                </div>

                <div className="view-toggle">
                  <button 
                    className={`view-btn ${viewMode === 'month' ? 'active' : ''}`} 
                    onClick={() => setViewMode('month')}
                  >
                    {t('monthView')}
                  </button>
                  <button 
                    className={`view-btn ${viewMode === 'week' ? 'active' : ''}`} 
                    onClick={() => setViewMode('week')}
                  >
                    {t('weekView')}
                  </button>
                  <button 
                    className={`view-btn ${viewMode === 'day' ? 'active' : ''}`} 
                    onClick={() => setViewMode('day')}
                  >
                    {t('dayView')}
                  </button>
                </div>
              </div>

              {/* View Renderings */}
              {loading ? (
                <div className="no-slots-placeholder">
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                    <div className="spinner" style={{ borderTopColor: 'var(--primary-color)', width: '30px', height: '30px' }}></div>
                    <span>{t('loadingBookingData')}</span>
                  </div>
                </div>
              ) : (
                <>
                  {/* --- MONTH VIEW --- */}
                  {viewMode === 'month' && (
                    <div className="month-calendar-layout">
                      <div className="month-grid-wrapper">
                        <div className="weekdays-header">
                          <span>{lang === 'fr' ? 'Dim' : 'Sun'}</span>
                          <span>{lang === 'fr' ? 'Lun' : 'Mon'}</span>
                          <span>{lang === 'fr' ? 'Mar' : 'Tue'}</span>
                          <span>{lang === 'fr' ? 'Mer' : 'Wed'}</span>
                          <span>{lang === 'fr' ? 'Jeu' : 'Thu'}</span>
                          <span>{lang === 'fr' ? 'Ven' : 'Fri'}</span>
                          <span>{lang === 'fr' ? 'Sam' : 'Sat'}</span>
                        </div>
                        
                        <div className="days-grid">
                          {getMonthDays(currentDate).map((cell, idx) => {
                            const dateStr = formatDateLocal(cell.date);
                            const isSelected = formatDateLocal(selectedDate) === dateStr;
                            const isToday = formatDateLocal(new Date()) === dateStr;
                            const hasOpenHours = hasAvailabilityForDate(cell.date);
                            
                            const slots = generateSlotsForDate(cell.date);
                            const displaySlots = slots.slice(0, 3);
                            const extraSlots = slots.length - 3;
                            
                            return (
                              <div 
                                key={idx}
                                className={`day-cell ${cell.isCurrentMonth ? '' : 'other-month'} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                                onClick={() => {
                                  setSelectedDate(cell.date);
                                }}
                              >
                                <div className="day-cell-header">
                                  <span className="day-num">{cell.date.getDate()}</span>
                                </div>
                                
                                {hasOpenHours ? (
                                  <div className="day-cell-slots">
                                    {displaySlots.map((slot, sIdx) => {
                                      const b = getBookingForSlot(dateStr, slot.startTime);
                                      const slotWithDate = { ...slot, date: cell.date };
                                      const isPast = new Date(`${dateStr}T${slot.startTime}`) <= new Date();
                                      return (
                                        <div
                                          key={sIdx}
                                          className={`month-slot-chip ${b ? 'booked' : isPast ? 'past' : 'available'}`}
                                          title={isPast ? (lang === 'fr' ? 'Créneau passé' : 'Past time slot') : b ? `${b.PatientName} | ID: #${b.PatientID} | Phone: ${b.PatientPhone || '-'} | Time: ${slot.startTime} | Cause: ${b.CauseNote || '-'}` : ''}
                                          style={
                                            isPast && b  ? { background: 'rgba(239,68,68,0.12)', borderColor: 'rgba(239,68,68,0.3)' } :
                                            isPast && !b ? { opacity: 0.45, cursor: 'not-allowed', background: 'rgba(100,116,139,0.12)', borderColor: 'rgba(100,116,139,0.2)' } : {}
                                          }
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (isPast && !b) return;
                                            if (!b) {
                                              openBookingModal(slotWithDate);
                                            } else {
                                              setActiveBooking(b);
                                            }
                                          }}
                                        >
                                          <span className="chip-time">{slot.startTime}</span>
                                          {b ? (
                                            <>
                                              <span className="chip-patient">{b.PatientName} ({b.CauseNote || '-'})</span>
                                              {isPast && <span style={{ fontSize: '9px', fontWeight: 700, color: '#ef4444', marginLeft: '2px' }}>{lang === 'fr' ? 'Inactif' : 'Inactive'}</span>}
                                            </>
                                          ) : isPast ? (
                                            <span className="chip-avail" style={{ color: '#64748b' }}>{lang === 'fr' ? 'Passé' : 'Time Passed'}</span>
                                          ) : (
                                            <span className="chip-avail">+ {lang === 'fr' ? 'Rndv' : 'Book'}</span>
                                          )}
                                        </div>
                                      );
                                    })}
                                    {extraSlots > 0 && (
                                      <div 
                                        className="month-slot-more"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setSelectedDate(cell.date);
                                          setCurrentDate(cell.date);
                                          setViewMode('day');
                                        }}
                                      >
                                        +{extraSlots} {lang === 'fr' ? 'plus' : 'more'}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="day-cell-closed">
                                    {t('closed')}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* --- WEEK VIEW: Time column LEFT, Day columns RIGHT --- */}
                  {viewMode === 'week' && (() => {
                    const weekDays = getWeekDays(currentDate);
                    // Collect all unique time slots across the week for the left axis
                    const allTimeSlots = [];
                    const seenTimes = new Set();
                    weekDays.forEach(day => {
                      generateSlotsForDate(day).forEach(slot => {
                        if (!seenTimes.has(slot.startTime)) {
                          seenTimes.add(slot.startTime);
                          allTimeSlots.push(slot);
                        }
                      });
                    });
                    allTimeSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));

                    return (
                      <div style={{ border: '1px solid var(--border-color)', borderRadius: '16px', overflow: 'hidden' }}>
                        {/* HEADER ROW: empty time col + 7 day headers */}
                        <div style={{ display: 'flex', borderBottom: '2px solid var(--border-color)', background: 'rgba(255,255,255,0.03)' }}>
                          <div style={{ width: '72px', minWidth: '72px', padding: '12px 8px', borderRight: '1px solid var(--border-color)' }} />
                          {weekDays.map((day, idx) => {
                            const isToday = formatDateLocal(new Date()) === formatDateLocal(day);
                            return (
                              <div key={idx} style={{
                                flex: 1, textAlign: 'center', padding: '12px 4px',
                                borderRight: idx < 6 ? '1px solid var(--border-color)' : 'none',
                                background: isToday ? 'rgba(59,130,246,0.08)' : 'transparent'
                              }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                                  {day.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'short' })}
                                </div>
                                <div style={{ fontSize: '20px', fontWeight: '800', color: isToday ? 'var(--primary-color)' : 'var(--text-primary)', marginTop: '4px' }}>
                                  {day.getDate()}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* ROWS: one row per time slot */}
                        {allTimeSlots.length === 0 ? (
                          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                            {t('noSchedulesForWorkplace')}
                          </div>
                        ) : (
                          allTimeSlots.map((timeSlot, rowIdx) => (
                            <div key={rowIdx} style={{ display: 'flex', borderBottom: rowIdx < allTimeSlots.length - 1 ? '1px solid var(--border-color)' : 'none', minHeight: '64px' }}>
                              {/* LEFT TIME LABEL */}
                              <div style={{
                                width: '72px', minWidth: '72px',
                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                borderRight: '1px solid var(--border-color)',
                                padding: '8px 4px',
                                background: 'rgba(255,255,255,0.01)',
                                fontWeight: '700', fontSize: '12px', color: 'var(--text-secondary)'
                              }}>
                                <span>{timeSlot.startTime}</span>
                              </div>

                              {/* DAY CELLS */}
                              {weekDays.map((day, dayIdx) => {
                                const dateStr = formatDateLocal(day);
                                const hasSched = hasAvailabilityForDate(day);
                                const daySlots = generateSlotsForDate(day);
                                const matchingSlot = daySlots.find(s => s.startTime === timeSlot.startTime);
                                const isToday = formatDateLocal(new Date()) === dateStr;

                                if (!matchingSlot) {
                                  return (
                                    <div key={dayIdx} style={{
                                      flex: 1,
                                      borderRight: dayIdx < 6 ? '1px solid var(--border-color)' : 'none',
                                      background: isToday ? 'rgba(59,130,246,0.02)' : 'rgba(0,0,0,0.02)'
                                    }} />
                                  );
                                }

                                const b = getBookingForSlot(dateStr, matchingSlot.startTime);
                                const isBooked = !!b;
                                const isPast = new Date(`${dateStr}T${matchingSlot.startTime}`) <= new Date();

                                return (
                                  <div
                                    key={dayIdx}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isPast && !isBooked) return;
                                      if (!isBooked) {
                                        openBookingModal({ ...matchingSlot, date: day });
                                      } else {
                                        setActiveBooking(b);
                                      }
                                    }}
                                    style={{
                                      flex: 1,
                                      borderRight: dayIdx < 6 ? '1px solid var(--border-color)' : 'none',
                                      padding: '6px',
                                      cursor: isPast && !isBooked ? 'not-allowed' : 'pointer',
                                      background: (isBooked && isPast)
                                        ? 'rgba(239,68,68,0.07)'
                                        : isBooked ? 'rgba(59,130,246,0.07)'
                                        : isPast ? 'rgba(100,116,139,0.05)'
                                        : isToday ? 'rgba(59,130,246,0.03)' : 'transparent',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                                      transition: 'background 0.15s',
                                      opacity: isPast && !isBooked ? 0.5 : 1,
                                    }}
                                    onMouseEnter={e => { if (!isPast || isBooked) e.currentTarget.style.background = (isBooked && isPast) ? 'rgba(239,68,68,0.15)' : isBooked ? 'rgba(59,130,246,0.15)' : 'rgba(16,185,129,0.12)'; }}
                                    onMouseLeave={e => e.currentTarget.style.background = (isBooked && isPast) ? 'rgba(239,68,68,0.07)' : isBooked ? 'rgba(59,130,246,0.07)' : isPast ? 'rgba(100,116,139,0.05)' : isToday ? 'rgba(59,130,246,0.03)' : 'transparent'}
                                  >
                                    <div style={{
                                      width: '100%', padding: '6px 8px', borderRadius: '8px', fontSize: '11px', fontWeight: '600',
                                      background: (isBooked && isPast) ? 'rgba(239,68,68,0.15)' : isBooked ? 'rgba(59,130,246,0.15)' : isPast ? 'rgba(100,116,139,0.12)' : 'rgba(16,185,129,0.18)',
                                      color: (isBooked && isPast) ? '#ef4444' : isBooked ? '#3b82f6' : isPast ? '#64748b' : '#10b981',
                                      border: `1px solid ${(isBooked && isPast) ? 'rgba(239,68,68,0.3)' : isBooked ? 'rgba(59,130,246,0.3)' : isPast ? 'rgba(100,116,139,0.2)' : 'rgba(16,185,129,0.4)'}`,
                                      textAlign: 'center', overflow: 'hidden'
                                    }}>
                                      {isBooked ? (
                                        <div>
                                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                                            {b.PatientName}
                                          </span>
                                          {isPast && <span style={{ fontSize: '9px', fontWeight: 700 }}>{lang === 'fr' ? 'Inactif' : 'Inactive'}</span>}
                                        </div>
                                      ) : isPast ? (
                                        <span>{lang === 'fr' ? 'Passé' : 'Time Passed'}</span>
                                      ) : (
                                        <span>+ {lang === 'fr' ? 'Réserver' : 'Book'}</span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ))
                        )}
                      </div>
                    );
                  })()}

                  {/* --- DAY VIEW --- */}
                  {viewMode === 'day' && (
                    <div style={{ border: '1px solid var(--border-color)', borderRadius: '16px', overflow: 'hidden', background: 'rgba(0,0,0,0.08)' }}>
                      {/* Day header */}
                      <div style={{ padding: '18px 24px', borderBottom: '2px solid var(--border-color)', fontWeight: '700', fontSize: '16px', textAlign: 'center', color: 'var(--text-primary)', background: 'rgba(255,255,255,0.02)' }}>
                        {currentDate.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      </div>

                      {hasAvailabilityForDate(currentDate) ? (
                        generateSlotsForDate(currentDate).map((slot, index) => {
                          const dateStr = formatDateLocal(currentDate);
                          const b = getBookingForSlot(dateStr, slot.startTime);
                          const isBooked = !!b;
                          const isPast = new Date(`${dateStr}T${slot.startTime}`) <= new Date();

                          return (
                            <div
                              key={index}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isPast && !isBooked) return;
                                if (!isBooked) {
                                  openBookingModal({ ...slot, date: currentDate });
                                } else {
                                  setActiveBooking(b);
                                }
                              }}
                              style={{
                                display: 'flex',
                                borderBottom: '1px solid var(--border-color)',
                                minHeight: '72px',
                                cursor: isPast && !isBooked ? 'not-allowed' : 'pointer',
                                transition: 'background 0.15s',
                                opacity: isPast && !isBooked ? 0.5 : 1,
                              }}
                              onMouseEnter={e => { if (!isPast || isBooked) e.currentTarget.style.background = isBooked ? 'rgba(59,130,246,0.04)' : 'rgba(16,185,129,0.06)'; }}
                              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                            >
                              {/* TIME COLUMN — LEFT */}
                              <div style={{
                                width: '110px', minWidth: '110px',
                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                gap: '4px',
                                padding: '12px 8px',
                                borderRight: `4px solid ${isBooked && isPast ? '#ef4444' : isBooked ? '#3b82f6' : isPast ? '#475569' : '#10b981'}`,
                                background: isBooked && isPast ? 'rgba(239,68,68,0.06)' : isBooked ? 'rgba(59,130,246,0.06)' : isPast ? 'rgba(100,116,139,0.06)' : 'rgba(16,185,129,0.04)',
                                fontWeight: '700', fontSize: '15px',
                                color: isBooked && isPast ? '#ef4444' : isBooked ? '#3b82f6' : isPast ? '#64748b' : '#10b981'
                              }}>
                                <Clock size={16} />
                                <span>{slot.startTime}</span>
                                <span style={{ fontSize: '11px', fontWeight: '500', opacity: 0.7 }}>{slot.endTime}</span>
                              </div>

                              {/* CONTENT — RIGHT */}
                              <div style={{ flex: 1, padding: '14px 20px', display: 'flex', alignItems: 'center' }}>
                                {isBooked ? (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '12px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                      <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <User size={16} /> {b.PatientName}
                                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#3b82f6', background: 'rgba(59,130,246,0.12)', padding: '2px 6px', borderRadius: '6px' }}>#{b.PatientID}</span>
                                        {isPast && <span style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', padding: '1px 6px', borderRadius: '4px' }}>{lang === 'fr' ? 'Inactif' : 'Inactive'}</span>}
                                      </div>
                                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Phone size={13} /> {b.PatientPhone || '-'}
                                      </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                      <span style={{ fontSize: '13px', fontWeight: '500', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', padding: '5px 12px', borderRadius: '8px', color: 'var(--text-primary)' }}>
                                        {b.CauseNote || '-'}
                                      </span>
                                      <button type="button" onClick={(e) => { e.stopPropagation(); setActiveBooking(b); triggerEditBooking(); }}
                                        style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Edit2 size={13} /> {t('editBooking')}
                                      </button>
                                      <button type="button" onClick={(e) => { e.stopPropagation(); setActiveBooking(b); handleCancelBooking(b); }}
                                        style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Trash2 size={13} /> {t('cancelBooking')}
                                      </button>
                                    </div>
                                  </div>
                                ) : isPast ? (
                                  <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                    <div style={{ border: '2px dashed rgba(100,116,139,0.3)', borderRadius: '10px', padding: '14px 28px', color: '#64748b', fontWeight: '600', fontSize: '14px', letterSpacing: '0.3px' }}>
                                      {lang === 'fr' ? 'Créneau passé' : 'Time Passed'}
                                    </div>
                                  </div>
                                ) : (
                                  <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                    <div style={{ border: '2px dashed rgba(16,185,129,0.5)', borderRadius: '10px', padding: '14px 28px', color: '#10b981', fontWeight: '700', fontSize: '15px', letterSpacing: '0.3px', transition: 'all 0.2s' }}>
                                      + {lang === 'fr' ? 'Nouveau Rendez-vous' : 'Book New Appointment'}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          <AlertCircle size={32} style={{ marginBottom: '15px', opacity: 0.5 }} />
                          <p>{t('noSchedulesForWorkplace')}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div> {/* Close calendar-main-card */}
          </div> {/* Close calendar-left-section */}

          {/* Right Section — booking details OR patient info panel in Booking+ return flow */}
          {(activeBooking || (isReturnFlow && prefillState?.prefillPatientId)) && (
            <div className="calendar-right-section">
              {activeBooking ? (
              <div className="booked-details-panel" onClick={(e) => e.stopPropagation()}>
                <div className="panel-header-section">
                  <h3 className="panel-title">{lang === 'fr' ? 'Détails du Rendez-vous' : 'Appointment Details'}</h3>
                  <span className="status-badge" style={isBookingPast ? { background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' } : {}}>
                    {isBookingPast ? (lang === 'fr' ? 'Inactif' : 'Inactive') : (lang === 'fr' ? 'Confirmé' : 'Confirmed')}
                  </span>
                </div>
                
                <div className="panel-body-section">
                  <div className="patient-info-card">
                    <div className="patient-avatar-large">
                      {activeBooking.PatientName ? activeBooking.PatientName.charAt(0).toUpperCase() : 'P'}
                    </div>
                    <div className="patient-meta-large">
                      <h4>{activeBooking.PatientName}</h4>
                      <p className="phone-line"><Phone size={14} /> {activeBooking.PatientPhone || '-'}</p>
                      <p className="file-line"><FileText size={14} /> {lang === 'fr' ? 'Dossier N°' : 'File No'}: #{activeBooking.PatientID}</p>
                    </div>
                  </div>

                  <div className="specs-container">
                    <div className="spec-row-item">
                      <div className="spec-icon-wrapper"><CalendarIcon size={18} /></div>
                      <div className="spec-text-details">
                        <span className="spec-text-label">{lang === 'fr' ? 'Date' : 'Date'}</span>
                        <span className="spec-text-value">
                          {new Date(activeBooking.Date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                    </div>

                    <div className="spec-row-item">
                      <div className="spec-icon-wrapper"><Clock size={18} /></div>
                      <div className="spec-text-details">
                        <span className="spec-text-label">{lang === 'fr' ? 'Créneau horaire' : 'Time Slot'}</span>
                        <span className="spec-text-value">
                          {parseTime(activeBooking.StartTime)} - {parseTime(activeBooking.EndTime)}
                        </span>
                      </div>
                    </div>

                    <div className="spec-row-item">
                      <div className="spec-icon-wrapper"><MapPin size={18} /></div>
                      <div className="spec-text-details">
                        <span className="spec-text-label">{lang === 'fr' ? 'Lieu de travail' : 'Workplace'}</span>
                        <span className="spec-text-value">{activeBooking.WorkplaceName}</span>
                      </div>
                    </div>

                    <div className="spec-row-item">
                      <div className="spec-icon-wrapper">{getCauseIcon(activeBooking.CauseNote)}</div>
                      <div className="spec-text-details">
                        <span className="spec-text-label">{lang === 'fr' ? 'Motif de visite' : 'Cause of Visit'}</span>
                        <span className="spec-text-value">{activeBooking.CauseNote || '-'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="panel-action-buttons">
                    <button className="panel-btn edit" onClick={(e) => { e.stopPropagation(); triggerEditBooking(); }}>
                      <Edit2 size={16} />
                      <span>{lang === 'fr' ? 'Modifier la réservation' : 'Edit Booking'}</span>
                    </button>
                    <button className="panel-btn cancel" onClick={(e) => { e.stopPropagation(); handleCancelBooking(); }}>
                      <Trash2 size={16} />
                      <span>{lang === 'fr' ? 'Annuler la réservation' : 'Cancel Booking'}</span>
                    </button>
                  </div>
                </div>
              </div>
              ) : (
              /* Patient info panel — Booking+ flow: patient pre-selected, choose slot on calendar */
              <div className="booked-details-panel" onClick={(e) => e.stopPropagation()}>
                <div className="panel-header-section">
                  <h3 className="panel-title">{lang === 'fr' ? 'Patient sélectionné' : 'Selected Patient'}</h3>
                  <span className="status-badge" style={{ background:'rgba(99,102,241,0.15)', color:'#a5b4fc', border:'1px solid rgba(99,102,241,0.3)' }}>
                    {lang === 'fr' ? 'Réservation' : 'Booking'}
                  </span>
                </div>
                <div className="panel-body-section">
                  <div className="patient-info-card">
                    <div className="patient-avatar-large">
                      {(prefillPatient?.FullName || prefillState?.prefillPatientName || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div className="patient-meta-large">
                      <h4>{prefillPatient?.FullName || prefillState?.prefillPatientName}</h4>
                      {prefillPatient?.PhoneNumber && (
                        <p className="phone-line"><Phone size={14} /> {prefillPatient.PhoneNumber}</p>
                      )}
                      <p className="file-line"><FileText size={14} /> {lang === 'fr' ? 'Dossier N°' : 'File No'}: #{prefillState?.prefillPatientId}</p>
                      {prefillPatient?.Group && (
                        <p style={{ margin:'4px 0 0', fontSize:'12px' }}>
                          <span style={{ background: prefillPatient.Group === 'VIP' ? 'rgba(250,204,21,0.12)' : 'rgba(255,255,255,0.05)', color: prefillPatient.Group === 'VIP' ? '#facc15' : '#94a3b8', border: `1px solid ${prefillPatient.Group === 'VIP' ? 'rgba(250,204,21,0.25)' : 'rgba(255,255,255,0.1)'}`, borderRadius:'10px', padding:'2px 8px', fontWeight:600 }}>
                            {prefillPatient.Group}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                  <div style={{ marginTop:'16px', padding:'12px 14px', background:'rgba(99,102,241,0.07)', border:'1px solid rgba(99,102,241,0.18)', borderRadius:'10px', fontSize:'12px', color:'#94a3b8', lineHeight:'1.6' }}>
                    {lang === 'fr'
                      ? 'Sélectionnez un créneau sur le calendrier pour réserver un rendez-vous pour ce patient.'
                      : 'Select a time slot on the calendar to book an appointment for this patient.'}
                  </div>
                </div>
              </div>
              )}
            </div>
          )}
        </div>
          ) : (
            <div className="no-slots-placeholder card-glass">
              <AlertCircle size={32} style={{ marginBottom: '15px', opacity: 0.5 }} />
              <p>{t('selectWorkplaceDesc')}</p>
            </div>
          )}

        </div>{/* END portal-content */}
      </div>{/* END portal-main */}

      {/* 3. BOOKING CREATION & EDIT MODAL                               */}
      {/* ============================================================== */}
      {showBookingModal && activeSlot && (
        <div className="modal-overlay">
          <div className="modal-window">
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditing ? t('editBooking') : t('bookAppointment')}
              </h3>
              <button className="close-btn" onClick={() => setShowBookingModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSaveBooking}>
              <div className="modal-body">

                {bookingFormError && (
                  <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                    <AlertCircle size={15} />
                    {bookingFormError}
                  </div>
                )}

                {/* Summary of Date/Time */}
                <div className="modal-info-summary">
                  <div className="summary-row">
                    <span className="summary-label">{t('bookingDate')}</span>
                    <span className="summary-value">{activeSlot.dateString}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-label">{t('bookingTime')}</span>
                    <span className="summary-value">{activeSlot.startTime} - {activeSlot.endTime}</span>
                  </div>
                  <div className="summary-row">
                    <span className="summary-label">{lang === 'fr' ? 'Lieu de travail' : 'Workplace'}</span>
                    <span className="summary-value">{selectedWorkplace?.Name}</span>
                  </div>
                </div>

                {/* Searchable Patient Field */}
                <div className="form-group" ref={patientDropdownRef}>
                  <label className="form-label">{t('patientDropdownLabel')}</label>
                  
                  {selectedPatientId ? (
                    <div className="patient-profile-card">
                      <div className="patient-avatar-circle">
                        {selectedPatientObj ? selectedPatientObj.FullName.charAt(0).toUpperCase() : 'P'}
                      </div>
                      <div className="patient-profile-meta">
                        <span className="patient-profile-name">{selectedPatientObj ? selectedPatientObj.FullName : ''}</span>
                        <div className="patient-profile-details">
                          <span><strong>ID:</strong> #{selectedPatientId}</span>
                          <span>•</span>
                          <span><strong>Phone:</strong> {selectedPatientObj ? selectedPatientObj.PhoneNumber : ''}</span>
                        </div>
                      </div>
                      {!isReturnFlow && (
                        <button
                          type="button"
                          className="clear-patient-btn"
                          onClick={() => { setSelectedPatientId(''); setSearchPatientQuery(''); }}
                        >
                          {lang === 'fr' ? 'Modifier' : 'Change'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="patient-search-wrapper">
                      <input
                        type="text"
                        className="patient-search-input"
                        placeholder={lang === 'fr' ? 'Rechercher un patient par nom, téléphone ou n° de dossier' : 'Search patient by name, phone, or file number'}
                        value={searchPatientQuery}
                        onChange={(e) => {
                          setSearchPatientQuery(e.target.value);
                          setShowPatientDropdown(true);
                        }}
                        onFocus={() => setShowPatientDropdown(true)}
                      />
                      <Search size={18} className="patient-search-icon" />
                      
                      {showPatientDropdown && (
                        <div className="patient-dropdown-list">
                          {filteredPatients.length > 0 ? (
                            filteredPatients.map(p => (
                              <div 
                                key={p.PatientID}
                                className="patient-option-item"
                                onClick={() => handlePatientSelect(p)}
                              >
                                <div className="patient-option-avatar">
                                  {p.FullName ? p.FullName.charAt(0).toUpperCase() : 'P'}
                                </div>
                                <div className="patient-option-info">
                                  <span className="patient-option-name">{p.FullName}</span>
                                  <span className="patient-option-sub">
                                    ID: #{p.PatientID} • {p.PhoneNumber}
                                  </span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="patient-dropdown-item" style={{ cursor: 'default', color: 'var(--text-secondary)' }}>
                              {lang === 'fr' ? 'Aucun patient trouvé' : 'No patients found'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Cause dropdown selection */}
                <div className="form-group">
                  <label className="form-label" style={{ marginBottom: '8px' }}>{t('causeLabel')}</label>

                  {(isReturnFlow && prefillState?.prefillCause) ? (
                    <div style={{ background:'rgba(59,130,246,0.07)', border:'1px solid rgba(59,130,246,0.25)', borderRadius:'9px', padding:'10px 14px', fontSize:'13px', color:'#93c5fd', fontWeight:600 }}>
                      {lang === 'fr' ? 'Continuer le traitement' : 'Continue Treatment'}
                    </div>
                  ) : !showNewCauseInput ? (
                    <div className="causes-grid">
                      {causes.map(c => {
                        const isSelected = parseInt(selectedCauseId) === parseInt(c.CauseID);
                        return (
                          <div 
                            key={c.CauseID}
                            className={`cause-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedCauseId(c.CauseID);
                              setShowNewCauseInput(false);
                            }}
                          >
                            <div className="cause-card-icon">
                              {getCauseIcon(c.Note)}
                            </div>
                            <span className="cause-card-label">{c.Note}</span>
                          </div>
                        );
                      })}
                      
                      <div 
                        className="cause-card add-new"
                        onClick={() => {
                          setShowNewCauseInput(true);
                          setSelectedCauseId('NEW');
                        }}
                      >
                        <div className="cause-card-icon">
                          <Plus size={18} />
                        </div>
                        <span className="cause-card-label">{lang === 'fr' ? 'Ajouter nouveau' : 'Add New'}</span>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
                      {causeError && (
                        <div style={{ padding: '8px 12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '8px', color: '#ef4444', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertCircle size={13} />
                          {causeError}
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <input 
                          type="text" 
                          className="patient-search-input" 
                          style={{ flex: 1, paddingLeft: '14px', paddingRight: '14px', margin: 0 }}
                          placeholder={t('typeNewCausePlaceholder')}
                          value={newCauseText}
                          onChange={(e) => setNewCauseText(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn-confirm"
                          style={{ width: 'auto', padding: '10px 18px', borderRadius: '10px', fontSize: '13px', margin: 0 }}
                          onClick={handleAddNewCauseInline}
                        >
                          {lang === 'fr' ? 'Enregistrer' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewCauseInput(false);
                            setSelectedCauseId('');
                            setNewCauseText('');
                          }}
                          style={{
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            fontWeight: '600'
                          }}
                        >
                          {lang === 'fr' ? 'Annuler' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn-cancel" 
                  onClick={() => setShowBookingModal(false)}
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
                <button 
                  type="submit" 
                  className="btn-confirm"
                >
                  {isEditing ? (lang === 'fr' ? 'Enregistrer les modifications' : 'Save Changes') : t('bookAppointment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Booking Confirm Modal */}
      {showCancelConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(8px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '100%', padding: '28px', textAlign: 'center', borderRadius: '20px' }}>
            <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '700' }}>
              {lang === 'fr' ? 'Annuler le rendez-vous ?' : 'Cancel Booking?'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>
              {lang === 'fr' ? 'Cette action est irréversible. Le créneau sera libéré.' : 'This action cannot be undone. The slot will be freed.'}
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => { setShowCancelConfirm(false); setCancelTarget(null); }}
                style={{ flex: 1, height: '44px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '12px', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}
              >
                {lang === 'fr' ? 'Retour' : 'Go Back'}
              </button>
              <button
                onClick={handleConfirmCancelBooking}
                style={{ flex: 1, height: '44px', background: '#ef4444', border: 'none', borderRadius: '12px', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700', boxShadow: '0 4px 12px rgba(239,68,68,0.25)' }}
              >
                {lang === 'fr' ? 'Confirmer l\'annulation' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action toast (edit success / cancel success) */}
      {actionToast && (
        <div style={{
          position: 'fixed', bottom: '32px', left: '50%', transform: 'translateX(-50%)',
          background: 'linear-gradient(135deg, #059669, #10b981)',
          color: '#fff', padding: '13px 24px', borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(16,185,129,0.35)',
          fontSize: '14px', fontWeight: 600, zIndex: 9999,
          display: 'flex', alignItems: 'center', gap: '10px',
          whiteSpace: 'nowrap', pointerEvents: 'none'
        }}>
          <Check size={17} />
          {actionToast}
        </div>
      )}

      {bookingToast && (
        <div style={{
          position: 'fixed', bottom: '32px', left: '50%', transform: 'translateX(-50%)',
          background: 'linear-gradient(135deg, #059669, #10b981)',
          color: '#fff', padding: '13px 24px', borderRadius: '12px',
          boxShadow: '0 8px 32px rgba(16,185,129,0.35)',
          fontSize: '14px', fontWeight: 600, zIndex: 9999,
          display: 'flex', alignItems: 'center', gap: '10px',
          whiteSpace: 'nowrap', pointerEvents: 'none'
        }}>
          <Check size={17} />
          {t('bookingCreatedSuccess')}
        </div>
      )}
    </div>
  );
};

export default DoctorCalendar;
