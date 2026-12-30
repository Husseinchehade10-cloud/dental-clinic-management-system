import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Lock, ArrowRight, Globe, Sun, Moon, Activity, Briefcase, Eye, EyeOff, MapPin,
  Mail, KeyRound, ShieldCheck, ArrowLeft, CheckCircle2,
} from 'lucide-react';
import { FaWhatsapp, FaFacebookF, FaInstagram, FaTiktok } from 'react-icons/fa';
import {
  loginAPI, getSocialLinks, getRoleBackgrounds,
  forgotPasswordAPI, verifyOtpAPI, resetPasswordAPI,
  patientForgotPasswordAPI, checkStaffEmailAPI, checkPatientUsernameAPI,
} from '../services/api';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';

const DEFAULT_BGS = {
  Doctor: 'https://images.unsplash.com/photo-1551076805-e1869033e561?auto=format&fit=crop&w=1920&q=80',
  Secretary: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1920&q=80',
  Patient: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1920&q=80',
};

const FOOTER_NAMES = ['WhatsApp', 'Facebook', 'Instagram', 'TikTok', 'Location'];

const Login = () => {
  const { theme, lang, setLang, toggleTheme, toggleLang, t } = useThemeLang();
  const { login } = useUser();
  const navigate = useNavigate();

  // ── Login state ─────────────────────────────────────────────────────────────
  const [role, setRole] = useState('Doctor');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ── Forgot password state ────────────────────────────────────────────────────
  // view: 'login' | 'forgot' | 'otp' | 'reset' | 'done' | 'patientForgot' | 'patientDone'
  const [view, setView] = useState('login');
  const [fpEmail, setFpEmail] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpResetToken, setFpResetToken] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpConfirmPassword, setFpConfirmPassword] = useState('');
  const [showFpPassword, setShowFpPassword] = useState(false);
  const [showFpConfirm, setShowFpConfirm] = useState(false);
  const [fpLoading, setFpLoading] = useState(false);
  const [fpError, setFpError] = useState('');

  // ── Patient forgot password state ────────────────────────────────────────────
  const [pfUsername, setPfUsername] = useState('');
  const [pfLoading, setPfLoading] = useState(false);
  const [pfError, setPfError] = useState('');
  const [showPfConfirm, setShowPfConfirm] = useState(false);

  // ── Backgrounds + social ─────────────────────────────────────────────────────
  const [backgrounds, setBackgrounds] = useState(DEFAULT_BGS);
  const [socialRows, setSocialRows] = useState([]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const [bgsData, socialData] = await Promise.all([
          getRoleBackgrounds().catch(() => []),
          getSocialLinks().catch(() => []),
        ]);
        if (bgsData && bgsData.length > 0) {
          const bgMap = {};
          bgsData.forEach((bg) => { bgMap[bg.RoleName] = bg.ImagePath; });
          setBackgrounds((prev) => ({ ...prev, ...bgMap }));
        }
        setSocialRows(
          socialData && socialData.length > 0
            ? socialData
            : [
                { Name: 'WhatsApp', Link: '#' },
                { Name: 'Facebook', Link: '#' },
                { Name: 'Instagram', Link: '#' },
                { Name: 'TikTok', Link: '#' },
                { Name: 'Location', Link: '#' },
              ]
        );
      } catch {}
    };
    fetchSettings();
  }, []);

  const socialMap = {};
  socialRows.forEach((r) => { if (r.Name) socialMap[r.Name] = r.Link || '#'; });

  // ── Login handler ────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!identifier || !password) {
      setLoginError(lang === 'fr' ? 'Veuillez remplir tous les champs' : 'Please fill in all fields');
      return;
    }
    setIsLoading(true);
    try {
      const response = await loginAPI(role, identifier, password);
      if (response && response.user) {
        login(response.user, role, response.token || '', rememberMe);
        if (role === 'Doctor') navigate('/doctor-dashboard');
        else if (role === 'Secretary') navigate('/doctor-dashboard');
        else navigate('/patient-dashboard');
      }
    } catch (err) {
      setLoginError(err.message || (lang === 'fr' ? 'Identifiants invalides' : 'Invalid credentials'));
    } finally {
      setIsLoading(false);
    }
  };

  // ── Forgot password handlers ─────────────────────────────────────────────────
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setFpError('');
    if (!fpEmail) { setFpError(lang === 'fr' ? 'Entrez votre adresse e-mail.' : 'Enter your email address.'); return; }
    setFpLoading(true);
    try {
      await forgotPasswordAPI(fpEmail, role);
      // Always move forward regardless — backend uses generic message to avoid email enumeration
      setView('otp');
    } catch (err) {
      setFpError(err.message || (lang === 'fr' ? 'Erreur. Réessayez.' : 'Something went wrong. Try again.'));
    } finally {
      setFpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setFpError('');
    if (!fpOtp) { setFpError(lang === 'fr' ? 'Entrez le code.' : 'Enter the code.'); return; }
    setFpLoading(true);
    try {
      const data = await verifyOtpAPI(fpEmail, fpOtp);
      setFpResetToken(data.resetToken);
      setView('reset');
    } catch (err) {
      setFpError(err.message || (lang === 'fr' ? 'Code incorrect ou expiré.' : 'Incorrect or expired code.'));
    } finally {
      setFpLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setFpError('');
    if (fpNewPassword.length < 6) { setFpError(t('fpPasswordShort')); return; }
    if (fpNewPassword !== fpConfirmPassword) { setFpError(t('fpPasswordMismatch')); return; }
    setFpLoading(true);
    try {
      await resetPasswordAPI(fpEmail, fpResetToken, fpNewPassword, role);
      setView('done');
    } catch (err) {
      setFpError(err.message || (lang === 'fr' ? 'Erreur. Réessayez.' : 'Something went wrong. Try again.'));
    } finally {
      setFpLoading(false);
    }
  };

  const resetFpFlow = () => {
    setView('login');
    setFpEmail(''); setFpOtp(''); setFpResetToken('');
    setFpNewPassword(''); setFpConfirmPassword('');
    setFpError('');
    setShowFpPassword(false); setShowFpConfirm(false);
  };

  // ── Patient forgot password handler ─────────────────────────────────────────
  const handlePatientForgot = async (e) => {
    e.preventDefault();
    setPfError('');
    if (!pfUsername.trim()) {
      setPfError(t('pfEnterUsername'));
      return;
    }
    setPfLoading(true);
    try {
      await patientForgotPasswordAPI(pfUsername.trim());
      setView('patientDone');
    } catch (err) {
      if (err.message === 'USERNAME_NOT_FOUND') {
        setPfError(t('pfUsernameNotFound'));
      } else {
        setPfError(err.message || t('pfGenericError'));
      }
    } finally {
      setPfLoading(false);
    }
  };

  const resetPfFlow = () => {
    setView('login');
    setPfUsername('');
    setPfError('');
  };

  // Reset to EN when Doctor/Secretary role is selected while AR is active
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (role !== 'Patient' && lang === 'ar') setLang('en'); }, [role]);

  // ── Social helpers ───────────────────────────────────────────────────────────
  const renderSocialIcon = (name) => {
    const lower = (name || '').toLowerCase();
    if (lower.includes('whatsapp')) return <FaWhatsapp size={20} />;
    if (lower.includes('facebook')) return <FaFacebookF size={20} />;
    if (lower.includes('instagram')) return <FaInstagram size={20} />;
    if (lower.includes('tiktok')) return <FaTiktok size={20} />;
    if (lower.includes('location')) return <MapPin size={20} />;
    return <Globe size={20} />;
  };

  const getSocialBrandClass = (name) => {
    const lower = (name || '').toLowerCase();
    if (lower.includes('whatsapp')) return 'brand-whatsapp';
    if (lower.includes('facebook')) return 'brand-facebook';
    if (lower.includes('instagram')) return 'brand-instagram';
    if (lower.includes('tiktok')) return 'brand-tiktok';
    if (lower.includes('location')) return 'brand-location';
    return 'brand-default';
  };

  const ensureHttp = (url) => {
    if (!url || url === '#') return '#';
    if (!/^https?:\/\//i.test(url) && (url.includes('.com') || url.includes('.gl') || url.includes('.me') || url.includes('.net') || url.includes('.org') || url.includes('www.'))) {
      return `https://${url}`;
    }
    return url;
  };

  const getSocialHref = (name) => {
    const lower = (name || '').toLowerCase();
    if (lower.includes('whatsapp')) {
      const clinicNum = socialMap['Clinic Number'] || '';
      const clean = clinicNum.replace(/[^0-9+]/g, '');
      return clean ? `https://wa.me/${clean}` : '#';
    }
    return ensureHttp(socialMap[name] || '#');
  };

  const getRoleIcon = (r) => {
    if (r === 'Doctor') return <Activity size={16} />;
    if (r === 'Secretary') return <Briefcase size={16} />;
    return <User size={16} />;
  };

  const footerIcons = FOOTER_NAMES.map((name) => ({ name, href: getSocialHref(name) }));

  // ── Shared card header (title + subtitle) used in all views ─────────────────
  const CardHeader = ({ icon, title, subtitle }) => (
    <div className="login-header">
      {icon && <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px', color: '#3b82f6' }}>{icon}</div>}
      <h1 className="login-title" style={{ fontSize: icon ? '22px' : undefined }}>{title}</h1>
      {subtitle && <p className="login-subtitle">{subtitle}</p>}
    </div>
  );

  // ── 3-language switcher shown only for Patient views ────────────────────────
  const PatientLangSwitcher = () => (
    <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginBottom: '16px' }}>
      {[['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(([code, label]) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          style={{
            padding: '4px 12px',
            borderRadius: '20px',
            border: lang === code ? 'none' : '1px solid rgba(148,163,184,0.3)',
            background: lang === code ? '#3b82f6' : 'transparent',
            color: lang === code ? '#fff' : '#94a3b8',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 600,
            transition: 'all 0.2s',
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );

  // ── Render card content by view ──────────────────────────────────────────────
  const renderCardContent = () => {

    // ── View: forgot — enter email ──────────────────────────────────────────
    if (view === 'forgot') {
      return (
        <>
          <CardHeader
            icon={<Mail size={32} />}
            title={t('fpTitle')}
            subtitle={t('fpSubtitle')}
          />
          {fpError && <div className="error-message">{fpError}</div>}
          <form onSubmit={handleSendOtp}>
            <div className="input-group">
              <label className="input-label">{t('fpEmailLabel')}</label>
              <div style={{ position: 'relative' }}>
                <div className="input-icon-wrapper"><Mail size={18} /></div>
                <input
                  type="email"
                  className="input-field"
                  value={fpEmail}
                  readOnly
                  style={{ cursor: 'default', opacity: 0.75 }}
                />
              </div>
            </div>
            <button type="submit" className={`login-btn ${fpLoading ? 'loading' : ''}`} disabled={fpLoading}>
              {fpLoading
                ? <><div className="spinner" /><span>{t('fpSending')}</span></>
                : <><span>{t('fpSendCode')}</span><ArrowRight size={18} className="arrow-icon" /></>}
            </button>
          </form>
          <button type="button" onClick={resetFpFlow} style={backBtnStyle}>
            <ArrowLeft size={15} /><span>{t('fpBackToLogin')}</span>
          </button>
        </>
      );
    }

    // ── View: otp — enter 6-digit code ──────────────────────────────────────
    if (view === 'otp') {
      return (
        <>
          <CardHeader
            icon={<KeyRound size={32} />}
            title={t('fpOtpTitle')}
            subtitle={`${t('fpOtpSubtitle')} ${fpEmail}`}
          />
          {fpError && <div className="error-message">{fpError}</div>}
          <form onSubmit={handleVerifyOtp}>
            <div className="input-group">
              <label className="input-label">{t('fpOtpLabel')}</label>
              <div style={{ position: 'relative' }}>
                <div className="input-icon-wrapper"><ShieldCheck size={18} /></div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input-field"
                  placeholder={t('fpOtpPlaceholder')}
                  value={fpOtp}
                  onChange={(e) => setFpOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                  style={{ letterSpacing: '6px', fontSize: '20px', textAlign: 'center' }}
                />
              </div>
            </div>
            <button type="submit" className={`login-btn ${fpLoading ? 'loading' : ''}`} disabled={fpLoading}>
              {fpLoading
                ? <><div className="spinner" /><span>{t('fpVerifying')}</span></>
                : <><span>{t('fpVerify')}</span><ArrowRight size={18} className="arrow-icon" /></>}
            </button>
          </form>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
            <button type="button" onClick={resetFpFlow} style={backBtnStyle}>
              <ArrowLeft size={15} /><span>{t('fpBackToLogin')}</span>
            </button>
            <button type="button" onClick={() => { setFpOtp(''); setFpError(''); setView('forgot'); }} style={backBtnStyle}>
              <span>{t('fpResend')}</span>
            </button>
          </div>
        </>
      );
    }

    // ── View: reset — enter new password ────────────────────────────────────
    if (view === 'reset') {
      return (
        <>
          <CardHeader
            icon={<Lock size={32} />}
            title={t('fpResetTitle')}
            subtitle={t('fpResetSubtitle')}
          />
          {fpError && <div className="error-message">{fpError}</div>}
          <form onSubmit={handleResetPassword}>
            <div className="input-group">
              <label className="input-label">{t('fpNewPasswordLabel')}</label>
              <div style={{ position: 'relative' }}>
                <div className="input-icon-wrapper"><Lock size={18} /></div>
                <input
                  type={showFpPassword ? 'text' : 'password'}
                  className="input-field password-field"
                  placeholder={t('fpNewPasswordPlaceholder')}
                  value={fpNewPassword}
                  onChange={(e) => setFpNewPassword(e.target.value)}
                  autoFocus
                />
                <button type="button" className="password-toggle-btn" onClick={() => setShowFpPassword(v => !v)} tabIndex={-1}>
                  {showFpPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">{t('fpConfirmPasswordLabel')}</label>
              <div style={{ position: 'relative' }}>
                <div className="input-icon-wrapper"><Lock size={18} /></div>
                <input
                  type={showFpConfirm ? 'text' : 'password'}
                  className="input-field password-field"
                  placeholder={t('fpConfirmPasswordPlaceholder')}
                  value={fpConfirmPassword}
                  onChange={(e) => setFpConfirmPassword(e.target.value)}
                />
                <button type="button" className="password-toggle-btn" onClick={() => setShowFpConfirm(v => !v)} tabIndex={-1}>
                  {showFpConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" className={`login-btn ${fpLoading ? 'loading' : ''}`} disabled={fpLoading}>
              {fpLoading
                ? <><div className="spinner" /><span>{t('fpResetting')}</span></>
                : <><span>{t('fpResetBtn')}</span><ArrowRight size={18} className="arrow-icon" /></>}
            </button>
          </form>
        </>
      );
    }

    // ── View: done — success screen ──────────────────────────────────────────
    if (view === 'done') {
      return (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <CheckCircle2 size={52} color="#22c55e" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '10px' }}>
            {lang === 'fr' ? 'Succès !' : 'Success!'}
          </h2>
          <p style={{ color: '#94a3b8', marginBottom: '24px', fontSize: '14px' }}>
            {t('fpSuccessMsg')}
          </p>
          <button type="button" className="login-btn" onClick={resetFpFlow}>
            <span>{lang === 'fr' ? 'Retour à la connexion' : 'Back to Sign In'}</span>
            <ArrowRight size={18} className="arrow-icon" />
          </button>
        </div>
      );
    }

    // ── View: patientForgot — patient enters username ────────────────────────
    if (view === 'patientForgot') {
      return (
        <>
          <PatientLangSwitcher />
          <CardHeader
            icon={<User size={32} />}
            title={t('pfTitle')}
            subtitle={t('pfSubtitle')}
          />
          {pfError && <div className="error-message">{pfError}</div>}
          <form onSubmit={handlePatientForgot}>
            <div className="input-group">
              <label className="input-label">{t('pfUsernameLabel')}</label>
              <div style={{ position: 'relative' }}>
                <div className="input-icon-wrapper"><User size={18} /></div>
                <input
                  type="text"
                  className="input-field"
                  value={pfUsername}
                  readOnly
                  style={{ cursor: 'default', opacity: 0.75 }}
                />
              </div>
            </div>
            <button type="submit" className={`login-btn ${pfLoading ? 'loading' : ''}`} disabled={pfLoading}>
              {pfLoading
                ? <><div className="spinner" /><span>{t('pfSending')}</span></>
                : <><span>{t('pfSendRequest')}</span><ArrowRight size={18} className="arrow-icon" /></>}
            </button>
          </form>
          <button type="button" onClick={resetPfFlow} style={backBtnStyle}>
            <ArrowLeft size={15} /><span>{t('fpBackToLogin')}</span>
          </button>
        </>
      );
    }

    // ── View: patientDone — request submitted successfully ───────────────────
    if (view === 'patientDone') {
      return (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <PatientLangSwitcher />
          <CheckCircle2 size={52} color="#22c55e" style={{ marginBottom: '16px' }} />
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '10px' }}>
            {t('pfSuccessTitle')}
          </h2>
          <p style={{ color: '#94a3b8', marginBottom: '24px', fontSize: '14px' }}>
            {t('pfSuccessMsg')}
          </p>
          <button type="button" className="login-btn" onClick={resetPfFlow}>
            <span>{t('fpBackToLogin')}</span>
            <ArrowRight size={18} className="arrow-icon" />
          </button>
        </div>
      );
    }

    // ── View: login (default) ────────────────────────────────────────────────
    return (
      <>
        <div className="login-header">
          <h1 className="login-title">{t('portalTitle')}</h1>
          <p className="login-subtitle">{t('portalSubtitle')}</p>
        </div>

        {role === 'Patient' && <PatientLangSwitcher />}

        <div className="role-selector">
          {['Doctor', 'Secretary', 'Patient'].map((r) => (
            <button
              key={r}
              type="button"
              className={`role-btn ${role === r ? 'active' : ''}`}
              onClick={() => { setRole(r); setIdentifier(''); setLoginError(''); }}
            >
              {getRoleIcon(r)}
              <span>{t(r.toLowerCase())}</span>
            </button>
          ))}
        </div>

        {loginError && <div className="error-message">{loginError}</div>}

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label className="input-label">
              {role === 'Patient' ? t('usernameLabel') : t('emailLabel')}
            </label>
            <div style={{ position: 'relative' }}>
              <div className="input-icon-wrapper"><User size={18} /></div>
              <input
                type={role === 'Patient' ? 'text' : 'email'}
                className="input-field"
                placeholder={role === 'Patient' ? t('usernamePlaceholder') : t('emailPlaceholder')}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">{t('passwordLabel')}</label>
            <div style={{ position: 'relative' }}>
              <div className="input-icon-wrapper"><Lock size={18} /></div>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field password-field"
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((v) => !v)}
                title={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="checkbox-group">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>{t('rememberMe')}</span>
            </label>
            {role !== 'Patient' && (
              <button
                type="button"
                className="forgot-link"
                onClick={async () => {
                  if (!identifier.trim()) {
                    setLoginError(lang === 'fr' ? "Veuillez d'abord saisir votre e-mail." : 'Please enter your email first.');
                    return;
                  }
                  setLoginError('');
                  try {
                    await checkStaffEmailAPI(identifier.trim(), role);
                    setFpEmail(identifier.trim()); setFpError(''); setView('forgot');
                  } catch (err) {
                    setLoginError(err.message === 'EMAIL_NOT_FOUND' ? t('fpEmailNotFound') : (err.message || (lang === 'fr' ? 'Erreur. Réessayez.' : 'Something went wrong.')));
                  }
                }}
              >
                {t('forgotPassword')}
              </button>
            )}
            {role === 'Patient' && (
              <button
                type="button"
                className="forgot-link"
                onClick={async () => {
                  if (!identifier.trim()) {
                    setLoginError(
                      lang === 'ar' ? 'يرجى إدخال اسم المستخدم أولاً.' :
                      lang === 'fr' ? "Veuillez d'abord saisir votre nom d'utilisateur." :
                      'Please enter your username first.'
                    );
                    return;
                  }
                  setLoginError('');
                  try {
                    await checkPatientUsernameAPI(identifier.trim());
                    setShowPfConfirm(true);
                  } catch (err) {
                    setLoginError(err.message === 'USERNAME_NOT_FOUND' ? t('pfUsernameNotFound') : (err.message || t('pfGenericError')));
                  }
                }}
              >
                {t('forgotPassword')}
              </button>
            )}
          </div>

          <button
            type="submit"
            className={`login-btn ${isLoading ? 'loading' : ''}`}
            disabled={isLoading}
          >
            {isLoading ? (
              <><div className="spinner" /><span>{t('signingIn')}</span></>
            ) : (
              <><span>{t('signIn')}</span><ArrowRight size={18} className="arrow-icon" /></>
            )}
          </button>
        </form>

        <div className="social-section">
          <div className="social-title">{t('connectWithUs')}</div>
          <div className="social-icons">
            {footerIcons.map(({ name, href }) => (
              <a key={name} href={href} target="_blank" rel="noreferrer"
                className={`social-icon ${getSocialBrandClass(name)}`} title={name}>
                {renderSocialIcon(name)}
              </a>
            ))}
          </div>
        </div>
      </>
    );
  };

  // ── Shared style for back/secondary buttons ──────────────────────────────────
  const backBtnStyle = {
    background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer',
    fontSize: '13px', display: 'flex', alignItems: 'center', gap: '5px',
    padding: '4px 0', marginTop: '4px',
  };

  return (
    <div className="app-container">
      <div className="login-top-bar">
        <button type="button" className="nav-control-btn glass-btn" onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        {role !== 'Patient' && (
          <button type="button" className="nav-control-btn lang-btn glass-btn" onClick={toggleLang} title="Switch Language">
            <Globe size={18} />
            <span className="lang-text">{lang === 'en' ? 'Français' : 'English'}</span>
          </button>
        )}
      </div>

      <div className="backgrounds-container">
        {['Doctor', 'Secretary', 'Patient'].map((r) => (
          <img
            key={r}
            src={backgrounds[r] || DEFAULT_BGS[r]}
            alt={`${r} Background`}
            className={`bg-layer ${role === r ? 'active' : ''}`}
            onError={(e) => { e.target.onerror = null; e.target.src = DEFAULT_BGS[r]; }}
          />
        ))}
        <div className="bg-overlay" />
      </div>

      <div className="floating-shapes-container">
        <div className="floating-shape shape-1" />
        <div className="floating-shape shape-2" />
        <div className="floating-shape shape-3" />
        <div className="floating-shape shape-4" />
      </div>

      <div className="login-card" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        {renderCardContent()}
      </div>

      {showPfConfirm && (
        <div
          style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}
          onClick={() => setShowPfConfirm(false)}
        >
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            style={{ background: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '32px 28px', maxWidth: '400px', width: 'calc(100% - 48px)', textAlign: lang === 'ar' ? 'right' : 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 12px', color: '#f1f5f9', fontSize: '18px', fontWeight: 700 }}>
              {t('pfConfirmTitle')}
            </h3>
            <p style={{ margin: '0 0 24px', color: '#94a3b8', fontSize: '14px', lineHeight: 1.6 }}>
              {t('pfConfirmBody')}
            </p>
            <div style={{ display: 'flex', gap: '12px', flexDirection: lang === 'ar' ? 'row-reverse' : 'row' }}>
              <button
                type="button"
                onClick={() => setShowPfConfirm(false)}
                style={{ flex: 1, padding: '11px 20px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                {t('pfConfirmCancel')}
              </button>
              <button
                type="button"
                onClick={() => { setShowPfConfirm(false); setPfUsername(identifier); setPfError(''); setView('patientForgot'); }}
                style={{ flex: 1, padding: '11px 20px', background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', border: 'none', borderRadius: '10px', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                {t('pfConfirmSend')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;