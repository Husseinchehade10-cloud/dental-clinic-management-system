import React, { useState, useEffect } from 'react';
import {
  User, Stethoscope, Newspaper, CreditCard,
  ClipboardList, FlaskConical, CalendarDays,
  Sun, Moon, LogOut, Menu, X, Globe
} from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getDoctorProfile, API_URL } from '../../services/api';
import PatientProfile   from '../pages/PatientProfile';
import PatientServices  from '../pages/PatientServices';
import PatientPosts     from '../pages/PatientPosts';
import PatientPayments  from '../pages/PatientPayments';
import PatientSessions  from '../pages/PatientSessions';
import PatientLab       from '../pages/PatientLab';
import PatientBooking   from '../pages/PatientBooking';
import './PatientLayout.css';

const PAGES = [
  { id: 'profile',   labelEn: 'Profile',   labelFr: 'Profil',        labelAr: 'الملف',       icon: User },
  { id: 'services',  labelEn: 'Services',  labelFr: 'Services',      labelAr: 'الخدمات',     icon: Stethoscope },
  { id: 'posts',     labelEn: 'Explore',   labelFr: 'Explorer',      labelAr: 'استكشف',      icon: Newspaper },
  { id: 'payments',  labelEn: 'Payments',  labelFr: 'Paiements',     labelAr: 'المدفوعات',   icon: CreditCard },
  { id: 'sessions',  labelEn: 'Sessions',  labelFr: 'Séances',       labelAr: 'الجلسات',     icon: ClipboardList },
  { id: 'lab',       labelEn: 'Lab & Rx',  labelFr: 'Labo & Rx',     labelAr: 'المختبر',     icon: FlaskConical },
  { id: 'booking',   labelEn: 'Booking',   labelFr: 'Rendez-vous',   labelAr: 'الحجز',       icon: CalendarDays },
];

const LANG_CYCLE = { en: 'fr', fr: 'ar', ar: 'en' };
const LANG_LABEL = { en: 'EN', fr: 'FR', ar: 'AR' };

export default function PatientLayout() {
  const { user, logout } = useUser();
  const { theme, lang, setLang, toggleTheme } = useThemeLang();
  const [activePage, setActivePage]     = useState('profile');
  const [drawerOpen, setDrawerOpen]     = useState(false);
  const [doctor, setDoctor]             = useState(null);

  useEffect(() => {
    getDoctorProfile()
      .then(d => setDoctor(d))
      .catch(() => {});
  }, []);

  const patientId = user?.PatientID;

  const pageLabel = (p) => {
    if (lang === 'fr') return p.labelFr;
    if (lang === 'ar') return p.labelAr;
    return p.labelEn;
  };

  const cycleLang = () => setLang(LANG_CYCLE[lang] || 'en');

  const navigate = (id) => {
    setActivePage(id);
    setDrawerOpen(false);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'profile':  return <PatientProfile  patientId={patientId} />;
      case 'services': return <PatientServices />;
      case 'posts':    return <PatientPosts />;
      case 'payments': return <PatientPayments patientId={patientId} />;
      case 'sessions': return <PatientSessions patientId={patientId} />;
      case 'lab':      return <PatientLab      patientId={patientId} />;
      case 'booking':  return <PatientBooking  patientId={patientId} />;
      default:         return <PatientProfile  patientId={patientId} />;
    }
  };

  return (
    <div className="pp-layout">
      {/* ── Top Navigation ── */}
      <nav className="pp-nav">
        <div className="pp-nav-brand" style={{ display:'flex', alignItems:'center', gap:'8px', flexShrink:0 }}>
          {doctor?.Avatar ? (
            <img
              src={`${API_URL}${doctor.Avatar}`}
              alt="Doctor"
              style={{ width:'32px', height:'32px', borderRadius:'50%', objectFit:'cover', border:'2px solid rgba(59,130,246,0.45)', flexShrink:0 }}
              onError={e => { e.currentTarget.style.display = 'none'; }}
            />
          ) : (
            <div style={{ width:'32px', height:'32px', borderRadius:'50%', background:'rgba(59,130,246,0.18)', border:'2px solid rgba(59,130,246,0.35)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Stethoscope size={15} color="#3b82f6" />
            </div>
          )}
          <div style={{ lineHeight:1.25, overflow:'hidden' }}>
            <div style={{ fontSize:'13px', fontWeight:700, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:'130px' }}>
              {doctor ? `Dr. ${doctor.FullName.split(' ').slice(0, 2).join(' ')}` : 'DCMS'}
            </div>
            {doctor?.Specialty && (
              <div style={{ fontSize:'10px', color:'#94a3b8', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:'130px' }}>
                {doctor.Specialty}
              </div>
            )}
          </div>
        </div>

        {/* Desktop links */}
        <div className="pp-nav-links">
          {PAGES.map(p => {
            const Icon = p.icon;
            return (
              <button
                key={p.id}
                className={`pp-nav-btn ${activePage === p.id ? 'active' : ''}`}
                onClick={() => navigate(p.id)}
              >
                <Icon size={14} />
                {pageLabel(p)}
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div className="pp-nav-controls">
          <button className="pp-ctrl-btn" onClick={cycleLang} title="Switch language">
            <Globe size={13} />
            {LANG_LABEL[lang]}
          </button>
          <button className="pp-ctrl-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
          </button>
          <button className="pp-ctrl-btn pp-logout" onClick={logout} title="Logout">
            <LogOut size={13} />
          </button>
        </div>

        {/* Hamburger */}
        <button className="pp-hamburger" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
          <span /><span /><span />
        </button>
      </nav>

      {/* ── Mobile Drawer ── */}
      <div
        className={`pp-drawer-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />
      <div className={`pp-drawer ${drawerOpen ? 'open' : ''}`}>
        <div className="pp-drawer-header">
          <div className="pp-drawer-brand" style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            {doctor?.Avatar ? (
              <img
                src={`${API_URL}${doctor.Avatar}`}
                alt="Doctor"
                style={{ width:'28px', height:'28px', borderRadius:'50%', objectFit:'cover', border:'2px solid rgba(59,130,246,0.45)', flexShrink:0 }}
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div style={{ width:'28px', height:'28px', borderRadius:'50%', background:'rgba(59,130,246,0.18)', border:'2px solid rgba(59,130,246,0.35)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Stethoscope size={13} color="#3b82f6" />
              </div>
            )}
            <div style={{ lineHeight:1.25 }}>
              <div style={{ fontSize:'13px', fontWeight:700 }}>
                {doctor ? `Dr. ${doctor.FullName.split(' ').slice(0, 2).join(' ')}` : 'DCMS'}
              </div>
              {doctor?.Specialty && (
                <div style={{ fontSize:'10px', color:'#94a3b8' }}>{doctor.Specialty}</div>
              )}
            </div>
          </div>
          <button className="pp-drawer-close" onClick={() => setDrawerOpen(false)}>
            <X size={18} />
          </button>
        </div>

        {PAGES.map(p => {
          const Icon = p.icon;
          return (
            <button
              key={p.id}
              className={`pp-drawer-btn ${activePage === p.id ? 'active' : ''}`}
              onClick={() => navigate(p.id)}
            >
              <Icon size={16} />
              {pageLabel(p)}
            </button>
          );
        })}

        <div className="pp-drawer-sep">
          <button className="pp-drawer-btn" onClick={cycleLang}>
            <Globe size={16} /> {LANG_LABEL[lang]}
          </button>
          <button className="pp-drawer-btn" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button className="pp-drawer-btn" onClick={logout} style={{ color: '#ef4444' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {/* ── Page Content — key forces remount so entry animations replay on nav ── */}
      <main className="pp-main" key={activePage}>
        {renderPage()}
      </main>
    </div>
  );
}
