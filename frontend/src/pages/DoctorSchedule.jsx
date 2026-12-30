import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useThemeLang } from '../context/ThemeLangContext';
import { Sun, Moon, Globe, Plus, Trash2, MapPin, Clock, Calendar, Timer, AlertCircle, ChevronDown, Check } from 'lucide-react';
import {
  getWorkplaces,
  createWorkplace,
  deleteWorkplace,
  getDates,
  getSchedules,
  createSchedule,
  deleteSchedule,
  getDoctorProfile,
  getBookings,
  deleteBooking
} from '../services/api';

const CustomSelect = ({ value, onChange, options, placeholder, zIndexVal = 100 }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedOption = options.find(o => String(o.value) === String(value));

  return (
    <div ref={dropdownRef} style={{ position: 'relative', width: '100%', userSelect: 'none', zIndex: isOpen ? 10000 : zIndexVal }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px 12px 44px',
          background: 'var(--input-bg, rgba(255, 255, 255, 0.05))',
          border: isOpen ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
          borderRadius: '12px',
          color: selectedOption ? 'var(--text-primary)' : 'var(--text-secondary)',
          cursor: 'pointer',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          boxShadow: isOpen ? '0 0 10px rgba(59, 130, 246, 0.15)' : 'none',
          fontSize: '14px',
          height: '46px',
          boxSizing: 'border-box'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown 
          size={16} 
          style={{ 
            transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)', 
            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            color: 'var(--text-secondary)'
          }} 
        />
      </div>

      {isOpen && (
        <div 
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            right: 0,
            background: 'var(--glass-bg, rgba(30, 41, 59, 0.95))',
            backdropFilter: 'blur(16px)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.3)',
            zIndex: 100000,
            overflow: 'hidden',
            animation: 'fadeInUp 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
        >
          <div style={{ maxHeight: '200px', overflowY: 'auto', padding: '6px' }}>
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <div
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                    color: isSelected ? 'var(--primary-color)' : 'var(--text-primary)',
                    fontSize: '14px',
                    transition: 'all 0.2s ease',
                    fontWeight: isSelected ? '600' : 'normal',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && (
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary-color)' }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const DoctorSchedule = () => {
  const { theme, lang, toggleTheme, toggleLang, t } = useThemeLang();
  
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  const [workplaces, setWorkplaces] = useState([]);
  const [dates, setDates] = useState([]);
  const [schedules, setSchedules] = useState({}); // { workplaceId: [] }
  
  const [newWorkplace, setNewWorkplace] = useState({ Name: '', Location: '' });
  const [newSchedule, setNewSchedule] = useState({}); // { workplaceId: { DateID: '', StartTime: '', EndTime: '', SlotDuration: 30 } }
  const [expandedWorkplaceId, setExpandedWorkplaceId] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deletingSchedule, setDeletingSchedule] = useState(false);
  const [wpDeleteConfirm, setWpDeleteConfirm] = useState(null);
  const [wpDeleting, setWpDeleting] = useState(false);
  const [wpCreateError, setWpCreateError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      getDoctorProfile()
        .then((data) => {
          if (data) {
            setDoctorName(data.FullName || '');
            setDoctorAvatar(data.Avatar || '');
          }
        })
        .catch((err) => console.error('Failed to fetch doctor profile:', err));

      const [wpRes, datesRes] = await Promise.all([
        getWorkplaces().catch(() => []),
        getDates().catch(() => [])
      ]);
      setWorkplaces(wpRes || []);
      setDates(datesRes || []);
      
      // Fetch schedules for all workplaces
      if (wpRes && wpRes.length > 0) {
        const schedMap = {};
        for (const wp of wpRes) {
          const s = await getSchedules(wp.WorkplaceID).catch(() => []);
          schedMap[wp.WorkplaceID] = s || [];
          
          // Init schedule form state for this workplace
          setNewSchedule(prev => ({
            ...prev,
            [wp.WorkplaceID]: { DateID: '', StartTime: '', EndTime: '', SlotDuration: 30 }
          }));
        }
        setSchedules(schedMap);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddWorkplace = async (e) => {
    e.preventDefault();
    setWpCreateError(null);
    if (!newWorkplace.Name || !newWorkplace.Location) return;
    
    try {
      await createWorkplace({ name: newWorkplace.Name, location: newWorkplace.Location });
      setNewWorkplace({ Name: '', Location: '' });
      fetchInitialData();
      setSuccessMsg(lang === 'fr' ? 'Lieu de travail créé avec succès !' : 'Workplace created successfully!');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      const isDuplicate = err.message && err.message.toLowerCase().includes('duplicate');
      setWpCreateError(isDuplicate
        ? (lang === 'fr' ? 'Un lieu de travail avec ce nom et cette adresse existe déjà.' : 'A workplace with this name and location already exists.')
        : (lang === 'fr' ? 'Impossible de créer le lieu de travail.' : 'Failed to create workplace.'));
    }
  };

  const handleDeleteWorkplace = async (id) => {
    try {
      const allBookings = await getBookings(id);
      const active = (allBookings || []).filter(b => b.Status !== 'Past');
      const wp = workplaces.find(w => String(w.WorkplaceID) === String(id));
      if (active.length === 0) {
        await deleteWorkplace(id);
        fetchInitialData();
        setSuccessMsg(lang === 'fr' ? 'Lieu de travail supprimé.' : 'Workplace deleted.');
        setTimeout(() => setSuccessMsg(''), 3500);
      } else {
        setWpDeleteConfirm({ wpId: id, wpName: wp?.Name || '', affectedBookings: active });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmDeleteWorkplace = async () => {
    if (!wpDeleteConfirm) return;
    setWpDeleting(true);
    try {
      await deleteWorkplace(wpDeleteConfirm.wpId);
      setWpDeleteConfirm(null);
      fetchInitialData();
      setSuccessMsg(lang === 'fr' ? 'Lieu de travail et rendez-vous supprimés.' : 'Workplace and bookings deleted.');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      console.error(err);
    } finally {
      setWpDeleting(false);
    }
  };

  const handleScheduleChange = (wpId, field, value) => {
    setScheduleError(null);
    setNewSchedule(prev => ({
      ...prev,
      [wpId]: { ...prev[wpId], [field]: value }
    }));
  };

  const timeToMins = (tStr) => {
    if (!tStr) return 0;
    const parts = String(tStr).split('T');
    const timeOnly = parts.length > 1 ? parts[1] : parts[0];
    const subparts = timeOnly.split(' ')[0].split(':');
    if (subparts.length < 2) return 0;
    const h = Number(subparts[0]);
    const m = Number(subparts[1]);
    return h * 60 + m;
  };

  const minsToTime = (mins) => {
    let h = Math.floor(mins / 60);
    let m = mins % 60;
    if (h >= 24) {
      h = 23;
      m = 59;
    }
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const checkFormOverlap = (wpId, customDateID, customStart, customEnd, customSlot) => {
    const s = newSchedule[wpId];
    if (!s) return null;
    
    const dateId = customDateID || s.DateID;
    const startTime = customStart || s.StartTime;
    const endTime = customEnd || s.EndTime;
    const slotDuration = customSlot || s.SlotDuration;

    if (!dateId || !startTime || !endTime) return null;

    const newStartMins = timeToMins(startTime);
    const newEndMins = timeToMins(endTime);
    
    if (newEndMins <= newStartMins) {
      return lang === 'fr' ? "L'heure de fin doit être après l'heure de début." : "End time must be after start time.";
    }

    if (slotDuration && Number(slotDuration) > 300) {
      return lang === 'fr' ? "La durée du créneau ne doit pas dépasser 5 heures (300 minutes)." : "Slot duration must not exceed 5 hours (300 minutes).";
    }

    const totalMins = newEndMins - newStartMins;
    if (slotDuration && totalMins < Number(slotDuration)) {
      return lang === 'fr'
        ? `La durée du créneau (${slotDuration} mins) ne peut pas dépasser la plage horaire totale (${totalMins} mins).`
        : `Slot duration (${slotDuration} mins) cannot be larger than the total schedule time (${totalMins} mins).`;
    }

    for (const [otherWpId, scheds] of Object.entries(schedules)) {
      for (const existing of scheds) {
        if (String(existing.DateID) === String(dateId)) {
          const exStartMins = timeToMins(existing.StartTime);
          const exEndMins = timeToMins(existing.EndTime);

          if (newStartMins < exEndMins && newEndMins > exStartMins) {
            const isSameWp = String(otherWpId) === String(wpId);
            const wpName = workplaces.find(w => String(w.WorkplaceID) === String(otherWpId))?.Name || (lang === 'fr' ? 'un autre lieu' : 'another clinic');
            if (isSameWp) {
              return lang === 'fr'
                ? `Conflit : Chevauchement horaire pour ce lieu. Déjà planifié de ${formatTime(existing.StartTime)} à ${formatTime(existing.EndTime)}.`
                : `Conflict: Overlapping time at this workplace. Already scheduled here from ${formatTime(existing.StartTime)} to ${formatTime(existing.EndTime)}.`;
            } else {
              return lang === 'fr'
                ? `Conflit : Le médecin ne peut pas travailler dans deux lieux en même temps. Déjà planifié à ${wpName} de ${formatTime(existing.StartTime)} à ${formatTime(existing.EndTime)}.`
                : `Conflict: Doctor cannot work in two places at the same time. Already scheduled at ${wpName} from ${formatTime(existing.StartTime)} to ${formatTime(existing.EndTime)}.`;
            }
          }
        }
      }
    }
    return null;
  };

  const handleAddSchedule = async (e, wpId) => {
    e.preventDefault();
    setScheduleError(null);
    const s = newSchedule[wpId];
    if (!s.DateID || !s.StartTime || !s.EndTime || !s.SlotDuration) return;

    const startMins = timeToMins(s.StartTime);
    const endMins = timeToMins(s.EndTime);
    const slotSize = Number(s.SlotDuration);
    const totalMins = endMins - startMins;

    if (totalMins < slotSize) {
      setScheduleError(lang === 'fr'
        ? `La durée du créneau (${slotSize}m) est supérieure à la plage horaire totale (${totalMins}m).`
        : `Slot duration (${slotSize}m) is larger than the total available time (${totalMins}m).`);
      return;
    }

    if (slotSize > 300) {
      setScheduleError(lang === 'fr' ? "La durée du créneau ne doit pas dépasser 5 heures (300 minutes)." : "Slot duration must not exceed 5 hours (300 minutes).");
      return;
    }

    // Dynamic remainder alignment
    const remainder = totalMins % slotSize;
    let finalEndTime = s.EndTime;
    let finalEndMins = endMins;

    if (remainder !== 0) {
      const halfSlot = slotSize / 2;
      if (remainder < halfSlot) {
        // Reduce EndTime
        finalEndMins = endMins - remainder;
      } else {
        // Extend EndTime
        finalEndMins = endMins + (slotSize - remainder);
      }
      finalEndTime = minsToTime(finalEndMins);
    }

    // Validate adjusted times for overlaps
    const overlapErr = checkFormOverlap(wpId, s.DateID, s.StartTime, finalEndTime, slotSize);
    if (overlapErr) {
      setScheduleError(overlapErr);
      return;
    }
    
    try {
      await createSchedule(wpId, {
        dateId: s.DateID,
        startTime: s.StartTime,
        endTime: finalEndTime,
        slotDuration: slotSize
      });
      // Clear form
      setNewSchedule(prev => ({
        ...prev,
        [wpId]: { DateID: '', StartTime: '', EndTime: '', SlotDuration: 30 }
      }));
      // Refetch schedules for this wp
      const sched = await getSchedules(wpId);
      setSchedules(prev => ({ ...prev, [wpId]: sched }));
      setSuccessMsg(lang === 'fr' ? 'Horaire ajouté avec succès !' : 'Schedule added successfully!');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      console.error(err);
      setScheduleError(lang === 'fr' ? "Impossible d'enregistrer l'horaire." : "Failed to save schedule.");
    }
  };

  const handleDeleteSchedule = async (wpId, dateId, startTime, dateName) => {
    const dayMap = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };
    try {
      const allBookings = await getBookings(wpId);
      const targetDay = dayMap[dateName];
      const active = (allBookings || []).filter(b => {
        if (b.Status === 'Past') return false;
        const parts = (b.Date || '').slice(0, 10).split('-');
        if (parts.length < 3) return false;
        const bd = new Date(+parts[0], +parts[1] - 1, +parts[2]);
        return bd.getDay() === targetDay;
      });
      if (active.length === 0) {
        await deleteSchedule(wpId, dateId, encodeURIComponent(startTime));
        const sched = await getSchedules(wpId);
        setSchedules(prev => ({ ...prev, [wpId]: sched }));
        setSuccessMsg(lang === 'fr' ? 'Horaire supprimé.' : 'Schedule deleted.');
        setTimeout(() => setSuccessMsg(''), 3500);
      } else {
        setDeleteConfirm({ wpId, dateId, startTime, dateName, affectedBookings: active });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmDeleteSchedule = async () => {
    if (!deleteConfirm) return;
    const { wpId, dateId, startTime, affectedBookings } = deleteConfirm;
    setDeletingSchedule(true);
    try {
      for (const b of affectedBookings) {
        await deleteBooking(b.BookID);
      }
      await deleteSchedule(wpId, dateId, encodeURIComponent(startTime));
      const sched = await getSchedules(wpId);
      setSchedules(prev => ({ ...prev, [wpId]: sched }));
      setDeleteConfirm(null);
      setSuccessMsg(lang === 'fr' ? 'Horaire et rendez-vous supprimés.' : 'Schedule and bookings deleted.');
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingSchedule(false);
    }
  };

  // Convert time format perfectly to "HH:MM", safely stripping dates/seconds
  const formatTime = (timeStr) => {
    if (!timeStr) return '';
    const parts = String(timeStr).split('T');
    const timeOnly = parts.length > 1 ? parts[1] : parts[0];
    const subparts = timeOnly.split(' ')[0].split(':');
    if (subparts.length >= 2) {
      const hh = subparts[0].trim().slice(-2).padStart(2, '0');
      const mm = subparts[1].trim().slice(-2).padStart(2, '0');
      return `${hh}:${mm}`;
    }
    return timeOnly;
  };

  const translateDayName = (name) => {
    if (lang !== 'fr') return name;
    const fr = { Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi', Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche' };
    return fr[name] || name;
  };

  const getBookedTimesForDate = (dateId) => {
    if (!dateId) return [];
    const booked = [];
    Object.entries(schedules).forEach(([otherWpId, scheds]) => {
      scheds.forEach(existing => {
        if (String(existing.DateID) === String(dateId)) {
          const wpName = workplaces.find(w => String(w.WorkplaceID) === String(otherWpId))?.Name;
          booked.push({ ...existing, wpName });
        }
      });
    });
    return booked.sort((a, b) => timeToMins(a.StartTime) - timeToMins(b.StartTime));
  };

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        <div className="portal-content" style={{ animation: 'fadeInUp 0.3s ease' }}>
          
          <div className="settings-header">
            <h1 className="dashboard-heading">{t('availabilitySchedule')}</h1>
            <p className="dashboard-subheading">{t('manageSchedule')}</p>
          </div>

          {successMsg && (
            <div className="animate-fadeInUp" style={{
              padding: '14px 24px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid #10b981',
              borderRadius: '16px',
              color: '#10b981',
              fontSize: '14px',
              fontWeight: '700',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '24px',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.12)'
            }}>
              <Check size={20} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Add Workplace Form */}
          <div className="settings-card" style={{ marginBottom: '24px' }}>
            <h3 className="form-section-title">{t('addWorkplace')}</h3>
            <form onSubmit={handleAddWorkplace} className="form-grid" style={{ alignItems: 'end' }}>
              <div className="input-group">
                <label className="input-label">{t('clinicName')}</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder={lang === 'fr' ? "ex. Hôpital Ville" : "e.g. City Hospital"}
                  required
                  value={newWorkplace.Name}
                  onChange={(e) => setNewWorkplace({ ...newWorkplace, Name: e.target.value })}
                />
              </div>
              <div className="input-group">
                <label className="input-label">{t('locationAddress')}</label>
                <div style={{ position: 'relative' }}>
                  <div className="input-icon-wrapper"><MapPin size={18} /></div>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={lang === 'fr' ? "Adresse ou lien Google Maps" : "Address or Google Maps link"}
                    required
                    style={{ paddingLeft: '44px' }}
                    value={newWorkplace.Location}
                    onChange={(e) => setNewWorkplace({ ...newWorkplace, Location: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="login-btn" style={{ height: '52px', marginTop: '0', display: 'flex', gap: '8px' }}>
                <Plus size={18} /> {t('addWorkplace')}
              </button>
            </form>
            {wpCreateError && (
              <div style={{ marginTop: '12px', padding: '12px 16px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '12px', color: '#ef4444', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', animation: 'fadeInUp 0.3s ease' }}>
                <AlertCircle size={16} />
                {wpCreateError}
              </div>
            )}
          </div>

          {/* Workplaces List */}
          <h3 className="form-section-title" style={{ marginTop: '32px' }}>{t('workplaces')}</h3>
          {workplaces.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)', background: 'var(--glass-bg)', borderRadius: '20px' }}>
              {t('noWorkplaces')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {workplaces.map(wp => {
                const isExpanded = String(expandedWorkplaceId) === String(wp.WorkplaceID);
                const selectedDateId = newSchedule[wp.WorkplaceID]?.DateID;
                const bookedTimes = isExpanded ? getBookedTimesForDate(selectedDateId) : [];
                const currentFormError = checkFormOverlap(wp.WorkplaceID);
                const finalError = scheduleError || currentFormError;

                return (
                  <div 
                    key={wp.WorkplaceID} 
                    className="settings-card" 
                    style={{ 
                      position: 'relative', 
                      border: isExpanded ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                      boxShadow: isExpanded ? '0 0 15px rgba(59, 130, 246, 0.2)' : 'none',
                      transition: 'all 0.3s ease',
                      padding: '0',
                      overflow: isExpanded ? 'visible' : 'hidden',
                      zIndex: isExpanded ? 100 : 1
                    }}
                  >
                    {/* Header: Clickable to expand/collapse */}
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setExpandedWorkplaceId(isExpanded ? null : wp.WorkplaceID);
                        setScheduleError(null);
                      }}
                      style={{ 
                        width: '100%', 
                        textAlign: 'left', 
                        padding: '24px', 
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between', 
                        background: isExpanded ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                        border: 'none',
                        outline: 'none',
                        position: 'relative',
                        zIndex: 20
                      }}
                    >
                      <div>
                        <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ 
                            width: '20px', 
                            height: '20px', 
                            borderRadius: '4px', 
                            border: isExpanded ? 'none' : '2px solid var(--text-secondary)',
                            background: isExpanded ? 'var(--primary-color)' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s ease'
                          }}>
                            {isExpanded && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                          </div>
                          {wp.Name}
                        </h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                          <MapPin size={16} />
                          <span>{wp.Location}</span>
                        </div>
                      </div>

                      <div 
                        onClick={(e) => { e.stopPropagation(); handleDeleteWorkplace(wp.WorkplaceID); }}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '8px', zIndex: 30 }}
                        title={lang === 'fr' ? 'Supprimer le lieu de travail' : 'Delete Workplace'}
                      >
                        <Trash2 size={20} />
                      </div>
                    </button>

                    {/* Expandable Content */}
                    {isExpanded && (
                      <div style={{ background: 'rgba(0,0,0,0.2)', padding: '24px', borderTop: '1px solid var(--border-color)', animation: 'fadeInUp 0.3s ease', overflow: 'visible' }}>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                          <h4 style={{ margin: 0, fontSize: '16px', color: 'var(--text-primary)' }}>{t('schedules')}</h4>
                        </div>
                        
                        {/* Schedules List (Chips Layout) */}
                        {schedules[wp.WorkplaceID]?.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                            {schedules[wp.WorkplaceID]?.map((s, idx) => (
                              <div key={idx} style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                gap: '10px', 
                                background: 'rgba(59, 130, 246, 0.1)', 
                                border: '1px solid rgba(59, 130, 246, 0.3)',
                                padding: '8px 12px', 
                                borderRadius: '20px' 
                              }}>
                                <span style={{ fontWeight: '600', color: 'var(--primary-color)' }}>{translateDayName(s.DateName)}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                                  <Clock size={14} />
                                  <span>{formatTime(s.StartTime)} - {formatTime(s.EndTime)}</span>
                                </div>
                                <span style={{ fontSize: '12px', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '10px', color: 'var(--text-primary)' }}>
                                  {s.SlotDuration}m
                                </span>
                                <button 
                                  onClick={() => handleDeleteSchedule(wp.WorkplaceID, s.DateID, s.StartTime, s.DateName)}
                                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0 0 0 4px', display: 'flex', alignItems: 'center' }}
                                  title={lang === 'fr' ? "Supprimer l'horaire" : 'Delete Schedule'}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>{t('noSchedules')}</p>
                        )}

                        {/* Error Message */}
                        {finalError && (
                          <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '12px', color: '#ef4444', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', animation: 'fadeInUp 0.3s ease' }}>
                            <AlertCircle size={16} />
                            {finalError}
                          </div>
                        )}

                        {/* Booked Times Indicator & Visual 24h Timeline */}
                        {selectedDateId && bookedTimes.length > 0 && (
                          <div style={{ marginBottom: '16px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', fontSize: '13px', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', animation: 'fadeInUp 0.3s ease' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', color: 'var(--text-primary)' }}>
                              <AlertCircle size={14} />
                              <strong>{lang === 'fr' ? 'Horaires déjà réservés pour ce jour :' : 'Already Booked Times For This Day:'}</strong>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                              {bookedTimes.map((b, i) => (
                                <span key={i} style={{ background: 'rgba(0,0,0,0.2)', padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                  {formatTime(b.StartTime)} - {formatTime(b.EndTime)} <span style={{ opacity: 0.6 }}>({b.wpName})</span>
                                </span>
                              ))}
                            </div>

                            {/* A premium visual 24h timeline representation */}
                            <div style={{ marginTop: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                                <span>00:00</span>
                                <span>06:00</span>
                                <span>12:00</span>
                                <span>18:00</span>
                                <span>24:00</span>
                              </div>
                              <div style={{ display: 'flex', height: '14px', borderRadius: '7px', overflow: 'hidden', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                                {Array.from({ length: 48 }).map((_, idx) => {
                                  const blockStartMins = idx * 30;
                                  const blockEndMins = (idx + 1) * 30;
                                  
                                  let isBooked = false;
                                  let clinicName = '';
                                  for (const b of bookedTimes) {
                                    const bStart = timeToMins(b.StartTime);
                                    const bEnd = timeToMins(b.EndTime);
                                    if (blockStartMins < bEnd && blockEndMins > bStart) {
                                      isBooked = true;
                                      clinicName = b.wpName;
                                      break;
                                    }
                                  }

                                  return (
                                    <div 
                                      key={idx} 
                                      title={isBooked ? (lang === 'fr' ? `Réservé à ${clinicName}` : `Booked at ${clinicName}`) : (lang === 'fr' ? 'Disponible' : 'Available')}
                                      style={{ 
                                        flex: 1, 
                                        background: isBooked ? 'rgba(239, 68, 68, 0.7)' : 'rgba(16, 185, 129, 0.15)',
                                        borderRight: idx === 47 ? 'none' : '1px solid rgba(0,0,0,0.15)',
                                        transition: 'all 0.3s ease'
                                      }} 
                                    />
                                  );
                                })}
                              </div>
                              <div style={{ display: 'flex', gap: '12px', marginTop: '8px', fontSize: '11px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(239, 68, 68, 0.7)' }}></div>
                                  <span>{lang === 'fr' ? 'Réservé (Indisponible)' : 'Booked (Unavailable)'}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(16, 185, 129, 0.15)' }}></div>
                                  <span>{lang === 'fr' ? 'Libre' : 'Free'}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Add Schedule Form for this workplace */}
                        <form 
                          onSubmit={(e) => handleAddSchedule(e, wp.WorkplaceID)} 
                          style={{ 
                            display: 'flex', 
                            flexWrap: 'wrap', 
                            gap: '16px', 
                            alignItems: 'flex-end', 
                            background: 'var(--glass-bg)', 
                            padding: '20px', 
                            borderRadius: '16px', 
                            border: '1px solid var(--border-color)',
                            marginTop: '16px',
                            transition: 'all 0.3s ease',
                            overflow: 'visible'
                          }}
                        >
                           <div className="input-group" style={{ flex: '1 1 180px', minWidth: '140px', marginBottom: 0, overflow: 'visible' }}>
                            <label className="input-label" style={{ fontSize: '12px' }}>{t('dayOfWeek')}</label>
                            <div style={{ position: 'relative', overflow: 'visible' }}>
                              <div className="input-icon-wrapper" style={{ zIndex: 10 }}><Calendar size={18} /></div>
                              <CustomSelect 
                                value={newSchedule[wp.WorkplaceID]?.DateID || ''}
                                onChange={(val) => handleScheduleChange(wp.WorkplaceID, 'DateID', val)}
                                options={dates.map(d => ({ value: d.DateID, label: translateDayName(d.Name) }))}
                                placeholder={lang === 'fr' ? '-- Sélectionner --' : '-- Select --'}
                                zIndexVal={50}
                              />
                            </div>
                          </div>
                          
                          <div className="input-group" style={{ flex: '1 1 180px', minWidth: '140px', marginBottom: 0 }}>
                            <label className="input-label" style={{ fontSize: '12px' }}>{t('startTime')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper" style={{ zIndex: 10 }}><Clock size={18} /></div>
                              <input 
                                type="time" 
                                className="input-field" 
                                required 
                                style={{ 
                                  width: '100%',
                                  height: '46px',
                                  padding: '12px 16px 12px 44px',
                                  background: 'var(--input-bg, rgba(255, 255, 255, 0.05))',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '12px',
                                  color: 'var(--text-primary)',
                                  fontSize: '14px',
                                  outline: 'none',
                                  transition: 'all 0.3s ease',
                                  boxSizing: 'border-box'
                                }}
                                value={newSchedule[wp.WorkplaceID]?.StartTime || ''}
                                onChange={(e) => handleScheduleChange(wp.WorkplaceID, 'StartTime', e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="input-group" style={{ flex: '1 1 180px', minWidth: '140px', marginBottom: 0 }}>
                            <label className="input-label" style={{ fontSize: '12px' }}>{t('endTime')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper" style={{ zIndex: 10 }}><Clock size={18} /></div>
                              <input 
                                type="time" 
                                className="input-field" 
                                required 
                                style={{ 
                                  width: '100%',
                                  height: '46px',
                                  padding: '12px 16px 12px 44px',
                                  background: 'var(--input-bg, rgba(255, 255, 255, 0.05))',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '12px',
                                  color: 'var(--text-primary)',
                                  fontSize: '14px',
                                  outline: 'none',
                                  transition: 'all 0.3s ease',
                                  boxSizing: 'border-box'
                                }}
                                value={newSchedule[wp.WorkplaceID]?.EndTime || ''}
                                onChange={(e) => handleScheduleChange(wp.WorkplaceID, 'EndTime', e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="input-group" style={{ flex: '1 1 180px', minWidth: '140px', marginBottom: 0 }}>
                            <label className="input-label" style={{ fontSize: '12px' }}>{t('slotDuration')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper" style={{ zIndex: 10 }}><Timer size={18} /></div>
                              <input 
                                type="number" 
                                min="5" 
                                max="300"
                                className="input-field" 
                                required 
                                placeholder="30"
                                style={{ 
                                  width: '100%',
                                  height: '46px',
                                  padding: '12px 16px 12px 44px',
                                  background: 'var(--input-bg, rgba(255, 255, 255, 0.05))',
                                  border: '1px solid var(--border-color)',
                                  borderRadius: '12px',
                                  color: 'var(--text-primary)',
                                  fontSize: '14px',
                                  outline: 'none',
                                  transition: 'all 0.3s ease',
                                  boxSizing: 'border-box'
                                }}
                                value={newSchedule[wp.WorkplaceID]?.SlotDuration || ''}
                                onChange={(e) => handleScheduleChange(wp.WorkplaceID, 'SlotDuration', e.target.value)}
                              />
                            </div>
                          </div>

                          <button 
                            type="submit" 
                            className="login-btn" 
                            style={{ 
                              padding: '0 24px', 
                              height: '52px', 
                              marginTop: 0, 
                              flex: '0 0 auto',
                              minWidth: '52px',
                              opacity: finalError ? 0.5 : 1, 
                              cursor: finalError ? 'not-allowed' : 'pointer',
                              zIndex: 10
                            }}
                            disabled={!!finalError}
                          >
                            <Plus size={18} />
                          </button>
                        </form>

                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Delete Workplace Confirmation Popup ── */}
      {wpDeleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--glass-bg, rgba(15,23,42,0.97))', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '16px', padding: '28px', maxWidth: '520px', width: '100%', maxHeight: '80vh', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', backdropFilter: 'blur(16px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <AlertCircle size={20} color="#ef4444" />
              <h3 style={{ margin: 0, color: '#ef4444', fontSize: '16px', fontWeight: 700 }}>
                {lang === 'fr' ? 'Supprimer le lieu de travail' : 'Delete Workplace'}
              </h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '14px' }}>
              {lang === 'fr'
                ? `Le lieu de travail "${wpDeleteConfirm.wpName}" a des rendez-vous actifs à venir qui seront annulés.`
                : `Workplace "${wpDeleteConfirm.wpName}" has active upcoming bookings that will be cancelled.`}
            </p>
            <p style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
              {lang === 'fr' ? 'Rendez-vous actifs à annuler :' : 'Active bookings to be cancelled:'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {wpDeleteConfirm.affectedBookings.map(b => (
                <div key={b.BookID} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px' }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }}></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '13px' }}>{b.PatientName || '—'}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '12px', marginLeft: '8px' }}>
                      {b.Date ? b.Date.slice(0, 10) : ''} · {formatTime(b.StartTime)}{b.EndTime ? ` – ${formatTime(b.EndTime)}` : ''}{b.CauseNote ? ` · ${b.CauseNote}` : ''}
                    </span>
                  </div>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', whiteSpace: 'nowrap' }}>
                    {lang === 'fr' ? 'Actif' : 'Active'}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setWpDeleteConfirm(null)}
                style={{ padding: '10px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', background: 'rgba(255,255,255,0.07)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteWorkplace}
                disabled={wpDeleting}
                style={{ padding: '10px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: wpDeleting ? 'not-allowed' : 'pointer', background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.4)', opacity: wpDeleting ? 0.6 : 1 }}
              >
                {wpDeleting
                  ? (lang === 'fr' ? 'Suppression...' : 'Deleting...')
                  : (lang === 'fr' ? 'Supprimer le lieu et les rendez-vous' : 'Delete Workplace & Bookings')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Schedule Confirmation Popup ── */}
      {deleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--glass-bg, rgba(15,23,42,0.97))', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '16px', padding: '28px', maxWidth: '520px', width: '100%', maxHeight: '80vh', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', backdropFilter: 'blur(16px)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <AlertCircle size={20} color="#ef4444" />
              <h3 style={{ margin: 0, color: '#ef4444', fontSize: '16px', fontWeight: 700 }}>
                {lang === 'fr' ? "Supprimer l'horaire" : 'Delete Schedule'}
              </h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '14px' }}>
              {lang === 'fr'
                ? `Cet horaire a des rendez-vous actifs à venir (les ${translateDayName(deleteConfirm.dateName)}s) qui seront annulés.`
                : `This schedule has active upcoming bookings on ${deleteConfirm.dateName}s that will be cancelled.`}
            </p>
            <p style={{ color: 'var(--text-primary)', fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
              {lang === 'fr' ? 'Rendez-vous actifs à annuler :' : 'Active bookings to be cancelled:'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {deleteConfirm.affectedBookings.map(b => (
                <div key={b.BookID} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px' }}>
                  <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }}></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '13px' }}>{b.PatientName || '—'}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '12px', marginLeft: '8px' }}>
                      {b.Date ? b.Date.slice(0, 10) : ''} · {formatTime(b.StartTime)}{b.EndTime ? ` – ${formatTime(b.EndTime)}` : ''}{b.CauseNote ? ` · ${b.CauseNote}` : ''}
                    </span>
                  </div>
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', whiteSpace: 'nowrap' }}>
                    {lang === 'fr' ? 'Actif' : 'Active'}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                style={{ padding: '10px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', background: 'rgba(255,255,255,0.07)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSchedule}
                disabled={deletingSchedule}
                style={{ padding: '10px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 600, cursor: deletingSchedule ? 'not-allowed' : 'pointer', background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.4)', opacity: deletingSchedule ? 0.6 : 1 }}
              >
                {deletingSchedule
                  ? (lang === 'fr' ? 'Suppression...' : 'Deleting...')
                  : (lang === 'fr' ? 'Supprimer et annuler les rendez-vous' : 'Delete & Cancel Bookings')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSchedule;
