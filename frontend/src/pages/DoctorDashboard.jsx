import React, { useState, useEffect } from 'react';
import '../styles/DoctorDashboard.css';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import { getDoctorProfile, getDashboardStats, getAllLabRequests, getWorkplaces, getBookings } from '../services/api';
import { Users, Calendar, ChevronDown, ChevronUp, Activity, Clock } from 'lucide-react';

const STATUS_COLOR = {
  Pending:     '#eab308',
  Sent:        '#a855f7',
  'In Progress': '#3b82f6',
  Received:    '#10b981',
  Completed:   '#22c55e',
};

const DoctorDashboard = () => {
  const { t, lang } = useThemeLang();
  const navigate = useNavigate();
  const { role, user } = useUser();
  const isSecretary = role === 'Secretary';
  const [doctorName, setDoctorName]   = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  const [stats, setStats]             = useState({ totalPatients: '—', activePatients: '—', archivedPatients: '—', appointmentsToday: '—', recentBookings: [], todayBookings: [] });
  const [labRequests, setLabRequests] = useState([]);
  const [loadingLab, setLoadingLab]   = useState(true);
  const [showTodayAppts, setShowTodayAppts] = useState(false);
  const [workplaces, setWorkplaces] = useState([]);
  const [selectedWpId, setSelectedWpId] = useState(null);
  const [wpBookings, setWpBookings] = useState({});
  const [loadingWp, setLoadingWp] = useState(false);

  useEffect(() => {
    if (!isSecretary) {
      getDoctorProfile()
        .then(data => { if (data) { setDoctorName(data.FullName || ''); setDoctorAvatar(data.Avatar || ''); } })
        .catch(() => {});
    }

    getDashboardStats()
      .then(data => { if (data) setStats(data); })
      .catch(() => {});

    getAllLabRequests()
      .then(data => setLabRequests(Array.isArray(data) ? data : []))
      .catch(() => setLabRequests([]))
      .finally(() => setLoadingLab(false));

    getWorkplaces()
      .then(data => setWorkplaces(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  // todayBookings is already filtered server-side to upcoming only (StartTime > GETDATE())
  const todayUpcoming = stats.todayBookings || [];

  // SQL Server `time` columns come back as 1970-01-01T HH:MM:SS.000Z (UTC).
  // Read UTC parts directly to avoid local-timezone shift.
  const fmtTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
  };

  const todayDateStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  const handleSelectWorkplace = async (wpId) => {
    setSelectedWpId(wpId);
    if (wpBookings[wpId] !== undefined) return;
    setLoadingWp(true);
    try {
      const data = await getBookings(wpId);
      const todayOnly = (data || []).filter(b => b.Date && b.Date.slice(0, 10) === todayDateStr);
      todayOnly.sort((a, bk) => (a.StartTime || '').localeCompare(bk.StartTime || ''));
      setWpBookings(prev => ({ ...prev, [wpId]: todayOnly }));
    } catch {
      setWpBookings(prev => ({ ...prev, [wpId]: [] }));
    } finally {
      setLoadingWp(false);
    }
  };

  const getToothLabel = (num) => (num ? `Tooth ${num}` : '');

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        <div className="portal-content">

          {/* ── Welcome header ── */}
          <div className="dashboard-compact-header">
            <div className="dashboard-welcome-section">
              <div className="dashboard-avatar-wrapper">
                <img
                  src={isSecretary
                    ? (user?.Avatar || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=150&q=80')
                    : (doctorAvatar || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=150&q=80')}
                  alt={isSecretary ? 'Secretary Avatar' : 'Doctor Avatar'}
                  className="dashboard-doctor-avatar-small"
                />
                <span className="avatar-pulse-ring"></span>
              </div>
              <div className="dashboard-welcome-info">
                <span className="welcome-back-text">{t('welcomeBack') || 'Welcome back'}</span>
                <h1 className="doctor-welcome-name">
                  {isSecretary
                    ? (user?.FullName?.split(' ').slice(0, 2).join(' ') || 'Secretary')
                    : `Dr. ${doctorName || 'Hussein Chehade'}`}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/doctor-calendar')}
              className="dashboard-action-btn secondary"
            >
              <Calendar size={16} />
              <span>{t('calendar') || 'Calendar'}</span>
            </button>
          </div>

          {/* ── Stats grid (2 cards) ── */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon-wrapper blue"><Users size={24} /></div>
              <div className="stat-info">
                <span className="stat-title">{t('totalPatients') || 'Total Patients'}</span>
                <h3 className="stat-value">{stats.totalPatients ?? '—'}</h3>
                <div style={{ display: 'flex', gap: '12px', marginTop: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#22c55e' }}>Active: <strong>{stats.activePatients ?? '—'}</strong></span>
                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>Archived: <strong>{stats.archivedPatients ?? '—'}</strong></span>
                </div>
              </div>
            </div>

            <div
              className="stat-card dd-stat-clickable"
              onClick={() => setShowTodayAppts(p => !p)}
              style={{ userSelect: 'none' }}
            >
              <div className="stat-icon-wrapper green"><Calendar size={24} /></div>
              <div className="stat-info">
                <span className="stat-title">{t('appointmentsToday') || 'Appointments Today'}</span>
                <h3 className="stat-value">{stats.appointmentsToday ?? '—'}</h3>
              </div>
              <div style={{ marginLeft: 'auto', color: '#64748b' }}>
                {showTodayAppts ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </div>
            </div>
          </div>

          {/* ── Today Appointments expandable ── */}
          {showTodayAppts && (
            <div className="dashboard-card" style={{ marginTop: '0', borderTop: '2px solid rgba(34,197,94,0.3)' }}>
              <h3 className="card-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={15} color="#22c55e" />
                {t('appointmentsToday') || (lang === 'fr' ? "Rendez-vous d'aujourd'hui" : "Today's Appointments")}
              </h3>

              {/* Workplace filter tabs */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                {workplaces.length === 0 ? (
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {lang === 'fr' ? 'Chargement des lieux...' : 'Loading workplaces...'}
                  </span>
                ) : workplaces.map(wp => (
                  <button
                    key={wp.WorkplaceID}
                    type="button"
                    onClick={() => handleSelectWorkplace(wp.WorkplaceID)}
                    style={{
                      padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                      cursor: 'pointer', transition: 'all 0.15s',
                      background: selectedWpId === wp.WorkplaceID ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.04)',
                      color: selectedWpId === wp.WorkplaceID ? '#22c55e' : '#94a3b8',
                      border: selectedWpId === wp.WorkplaceID ? '1px solid rgba(34,197,94,0.4)' : '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    {wp.Name}
                  </button>
                ))}
              </div>

              {/* Booking list for selected workplace */}
              {!selectedWpId ? (
                <p className="dd-empty-text">
                  {lang === 'fr' ? "Sélectionnez un lieu de travail pour voir les rendez-vous." : "Select a workplace to see today's appointments."}
                </p>
              ) : loadingWp ? (
                <p className="dd-empty-text">Loading…</p>
              ) : (wpBookings[selectedWpId] || []).length === 0 ? (
                <p className="dd-empty-text">
                  {lang === 'fr' ? "Aucun rendez-vous aujourd'hui pour ce lieu." : 'No appointments today for this workplace.'}
                </p>
              ) : (
                <div className="activity-list">
                  {(wpBookings[selectedWpId] || []).map(b => {
                    const isPastAppt = b.Status === 'Past';
                    const dotColor   = isPastAppt ? '#ef4444' : '#22c55e';
                    const badgeBg    = isPastAppt ? 'rgba(239,68,68,0.12)'  : 'rgba(34,197,94,0.12)';
                    const badgeClr   = isPastAppt ? '#ef4444' : '#22c55e';
                    const badgeBdr   = isPastAppt ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(34,197,94,0.3)';
                    return (
                      <div className="activity-item" key={b.BookID} style={{ borderRadius: '8px', padding: '6px 8px' }}>
                        <div className="activity-dot" style={{ background: dotColor, flexShrink: 0 }}></div>
                        <div className="activity-details">
                          <p className="activity-text" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                            <strong>{b.PatientName || 'Unknown'}</strong>
                            {b.Status && (
                              <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: badgeBg, color: badgeClr, border: badgeBdr, whiteSpace: 'nowrap' }}>
                                {b.Status}
                              </span>
                            )}
                          </p>
                          <span className="activity-time">
                            {fmtTime(b.StartTime)}{b.EndTime ? ` – ${fmtTime(b.EndTime)}` : ''}
                            {b.CauseNote ? ` · ${b.CauseNote}` : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Lab Requests section ── */}
          <div className="dashboard-card" style={{ marginTop: '16px' }}>
            <h3 className="card-heading" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={15} color="#a855f7" />
              {t('labRequests') || 'Lab Requests'}
              <span style={{ fontSize: '11px', color: '#a855f7', background: 'rgba(168,85,247,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600, marginLeft: '4px' }}>
                {loadingLab ? '…' : labRequests.length}
              </span>
            </h3>

            {loadingLab ? (
              <p className="dd-empty-text">Loading…</p>
            ) : labRequests.length === 0 ? (
              <p className="dd-empty-text">No pending lab requests.</p>
            ) : (
              <div className="activity-list">
                {labRequests.map(lr => {
                  const statusColor = STATUS_COLOR[lr.LabStatus] || '#94a3b8';
                  const tooth = getToothLabel(lr.ToothNumber);
                  const side  = lr.SideNumber ? ` (${lr.SideNumber})` : '';
                  return (
                    <div
                      key={lr.Sending_To_LabID}
                      className="activity-item dd-lab-row"
                      onClick={() => navigate('/doctor-patients', {
                        state: {
                          returnPatientId:    lr.PatientID,
                          openLabTreatmentId: lr.Real_WorkID,
                          fromDashboard:      true,
                        }
                      })}
                      style={{ cursor: 'pointer', borderRadius: '8px', padding: '8px 10px', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(168,85,247,0.06)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="activity-dot" style={{ background: statusColor, flexShrink: 0 }}></div>
                      <div className="activity-details" style={{ flex: 1, minWidth: 0 }}>
                        <p className="activity-text" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span>
                            <strong>{lr.PatientName || '—'}</strong>
                            {lr.ServiceName ? ` · ${lr.ServiceName}` : ''}
                            {tooth ? ` · ${tooth}${side}` : ''}
                          </span>
                          <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: `${statusColor}22`, color: statusColor, border: `1px solid ${statusColor}44`, whiteSpace: 'nowrap' }}>
                            {lr.LabStatus || 'Pending'}
                          </span>
                        </p>
                        <span className="activity-time">
                          {lr.LabName ? `Lab: ${lr.LabName}` : ''}
                          {lr.MaterialName ? ` · ${lr.MaterialName}${lr.MaterialCode ? ` (${lr.MaterialCode})` : ''}` : ''}
                          {lr.SendAt ? ` · Sent: ${new Date(lr.SendAt).toLocaleDateString()}` : ''}
                        </span>
                        {lr.LabNote && (
                          <span className="activity-time" style={{ color: '#475569', fontStyle: 'italic' }}>{lr.LabNote}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>


        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;