import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Users,
  DollarSign,
  Settings,
  X,
  Newspaper,
  Stethoscope,
  Clock,
  LogOut,
  MessageSquare,
  Tag
} from 'lucide-react';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import { getDoctorProfile, getChatUnreadCount } from '../services/api';

const Sidebar = ({ onPatientsClick }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [avatarHovered, setAvatarHovered] = useState(false);
  const { t, sidebarOpen, closeSidebar } = useThemeLang();
  const { role, user, logout } = useUser();
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (role === 'Doctor') {
      getDoctorProfile()
        .then((data) => {
          if (data) {
            setDoctorName(data.FullName || '');
            setDoctorAvatar(data.Avatar || '');
          }
        })
        .catch(() => {});
    }
  }, [role]);

  useEffect(() => {
    if (!role) return;
    const fetchUnread = () => {
      getChatUnreadCount(role)
        .then((data) => setUnreadCount(data?.count || 0))
        .catch(() => {});
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 10000);
    return () => clearInterval(interval);
  }, [role]);

  const handlePatientsClick = (e) => {
    closeSidebar();
    if (location.pathname === '/doctor-patients' && onPatientsClick) {
      e.preventDefault();
      onPatientsClick();
    } else {
      navigate('/doctor-patients', { state: { openDrawer: true } });
    }
  };

  const handleNav = (path) => {
    closeSidebar();
    navigate(path);
  };

  const handleLogout = () => logout();

  const isSecretary = role === 'Secretary';

  const rawName = isSecretary ? (user?.FullName || '') : doctorName;
  const displayName = rawName
    ? rawName.split(' ').slice(0, 2).join(' ')
    : (isSecretary ? 'Secretary' : 'Doctor');

  const avatarSrc = isSecretary
    ? (user?.Avatar || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=80&q=80')
    : (doctorAvatar || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=80&q=80');

  return (
    <>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div className="sidebar-mobile-backdrop" onClick={closeSidebar} />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>

        {/* ── Doctor Welcome Header ── */}
        <div className="sidebar-doctor-header">
          {/* Mobile close button — only visible on mobile */}
          <button 
            type="button" 
            className="sidebar-close-btn"
            onClick={closeSidebar}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>

          {/* Avatar with hover tooltip */}
          <div
            className="sidebar-avatar-wrap"
            onMouseEnter={() => setAvatarHovered(true)}
            onMouseLeave={() => setAvatarHovered(false)}
            style={{ position: 'relative' }}
          >
            <img
              src={avatarSrc}
              alt="User avatar"
              className="sidebar-avatar-img"
            />
            <span className="sidebar-avatar-online" />

            {avatarHovered && (
              <div style={{
                position: 'absolute',
                left: '58px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(15, 23, 42, 0.92)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '12px',
                padding: '10px 14px',
                whiteSpace: 'nowrap',
                zIndex: 200,
                pointerEvents: 'none',
                boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                animation: 'fadeInTooltip 0.18s ease forwards',
              }}>
                <span style={{ display: 'block', fontSize: '10px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '3px' }}>
                  {isSecretary ? 'Secretary' : 'Welcome Doctor'}
                </span>
                <span style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                  {displayName}
                </span>
                {/* Arrow */}
                <div style={{
                  position: 'absolute',
                  left: '-6px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 0,
                  height: 0,
                  borderTop: '6px solid transparent',
                  borderBottom: '6px solid transparent',
                  borderRight: '6px solid rgba(15, 23, 42, 0.92)',
                }} />
              </div>
            )}
          </div>

          {/* Text — only shown in expanded (mobile drawer) mode */}
          <div className="sidebar-doctor-info">
            <span className="sidebar-welcome-label">
              {t('welcomeBack') || 'Welcome back'}
            </span>
            <span className="sidebar-doctor-name">
              {isSecretary ? displayName : `Dr. ${displayName}`}
            </span>
          </div>
        </div>

        {/* Thin divider */}
        <div className="sidebar-divider" />

        {/* ── Nav List ── */}
        <nav className="sidebar-nav">
          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-dashboard' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-dashboard')}
            title="Dashboard"
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-calendar' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-calendar')}
            title="Calendar"
          >
            <Calendar size={20} />
            <span>Calendar</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-patients' ? 'active' : ''}`}
            onClick={handlePatientsClick}
            title="Patients"
          >
            <Users size={20} />
            <span>Patients</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-services' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-services')}
            title="Services & Diagnoses"
          >
            <Stethoscope size={20} />
            <span>Services</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-offers' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-offers')}
            title="Offers"
          >
            <Tag size={20} />
            <span>Offers</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-posts' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-posts')}
            title="Posts"
          >
            <Newspaper size={20} />
            <span>Posts</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-schedule' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-schedule')}
            title="Availability"
          >
            <Clock size={20} />
            <span>Availability</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-expenses' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-expenses')}
            title="Expenses"
          >
            <DollarSign size={20} />
            <span>Expenses</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-settings' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-settings')}
            title="Settings"
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>

          <button
            type="button"
            className={`sidebar-link ${location.pathname === '/doctor-chat' ? 'active' : ''}`}
            onClick={() => handleNav('/doctor-chat')}
            title="Chat"
            style={{ position: 'relative' }}
          >
            <MessageSquare size={20} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '5px',
                right: '5px',
                background: '#ef4444',
                color: '#ffffff',
                fontSize: '9px',
                fontWeight: 700,
                minWidth: '16px',
                height: '16px',
                borderRadius: '999px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 3px',
                border: '1.5px solid #0d0e12',
                lineHeight: 1,
                pointerEvents: 'none',
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
            <span>Chat</span>
          </button>
        </nav>

        {/* ── Bottom: Logout ── */}
        <div className="sidebar-footer-area">
          <div className="sidebar-divider" />
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
            title={t('logout') || 'Logout'}
          >
            <LogOut size={18} />
            <span>{t('logout') || 'Logout'}</span>
          </button>
        </div>

      </aside>
    </>
  );
};

export default Sidebar;
