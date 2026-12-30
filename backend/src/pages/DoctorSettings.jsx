import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import {
  getDoctorProfile,
  updateDoctorProfile,
  updateDoctorPassword,
  getSpecialties,
  getSocialLinks,
  updateSocialLinks,
  getRoleBackgrounds,
  updateRoleBackground,
  uploadRoleBackgroundAPI,
  uploadDoctorAvatarAPI,
  getSecretaries,
  createSecretary,
  updateSecretary,
  deleteSecretary,
  uploadSecretaryAvatarAPI,
  getSecretaryProfile,
  updateSecretaryProfile,
  updateSecretaryPassword,
  uploadOwnSecretaryAvatarAPI,
} from '../services/api';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Award,
  Lock,
  Briefcase,
  Link2,
  UploadCloud,
  Check,
  AlertCircle,
  Calendar,
  Building,
  UserPlus,
  Pencil,
  Trash2,
  X,
  Eye,
  EyeOff,
  Sun,
  Moon,
} from 'lucide-react';

const DoctorSettings = () => {
  const { theme, lang, toggleTheme, toggleLang, t } = useThemeLang();
  const { role } = useUser();
  const isSecretary = role === 'Secretary';
  const [activeTab, setActiveTab] = useState('profile');

  // Profile State
  const [profile, setProfile] = useState({
    FullName: '',
    PhoneNumber: '',
    Address: '',
    Email: '',
    LicenseNumber: '',
    Specialties: [],
    Avatar: '',
  });

  const [specialtiesList, setSpecialtiesList] = useState([]);
  const [newSpecialty, setNewSpecialty] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmActionType, setConfirmActionType] = useState('profile');

  // Secretary State
  const [secretaries, setSecretaries] = useState([]);
  const [secForm, setSecForm] = useState({ FullName: '', Email: '', Password: '', PhoneNumber: '', Avatar: '' });
  const [editingSecId, setEditingSecId] = useState(null); // null = add mode, number = edit mode
  const [showSecConfirm, setShowSecConfirm] = useState(false);
  const [showDeleteSecConfirm, setShowDeleteSecConfirm] = useState(false);
  const [deletingSecId, setDeletingSecId] = useState(null);
  const [showSecForm, setShowSecForm] = useState(false);

  // External Links & Business Details State
  const [socialData, setSocialData] = useState({
    whatsapp: '',
    facebook: '',
    instagram: '',
    tiktok: '',
    businessNumber: '',
    clinicNumber: '',
    location: '',
  });

  // Password visibility toggles
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [showSecPw, setShowSecPw] = useState(false);

  // Role Backgrounds State
  const [bgs, setBgs] = useState({
    Doctor: '',
    Secretary: '',
    Patient: '',
  });

  // Password State
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      if (isSecretary) {
        const [profData, socData, bgData] = await Promise.all([
          getSecretaryProfile().catch(() => null),
          getSocialLinks().catch(() => []),
          getRoleBackgrounds().catch(() => []),
        ]);
        if (profData) {
          setProfile({
            FullName: profData.FullName || '',
            PhoneNumber: profData.PhoneNumber || '',
            Address: '',
            Email: profData.Email || '',
            LicenseNumber: '',
            Specialties: [],
            Avatar: profData.Avatar || '',
          });
        }
        if (socData && socData.length > 0) {
          const socObj = { whatsapp: '', facebook: '', instagram: '', tiktok: '', businessNumber: '', clinicNumber: '', location: '' };
          socData.forEach((s) => {
            const name = (s.Name || '').toLowerCase();
            if (name === 'whatsapp')        socObj.whatsapp       = s.Link || '';
            if (name === 'facebook')        socObj.facebook       = s.Link || '';
            if (name === 'instagram')       socObj.instagram      = s.Link || '';
            if (name === 'tiktok')          socObj.tiktok         = s.Link || '';
            if (name === 'business number') socObj.businessNumber = s.Link || '';
            if (name === 'clinic number')   socObj.clinicNumber   = s.Link || '';
            if (name === 'location')        socObj.location       = s.Link || '';
          });
          setSocialData(socObj);
        }
        if (bgData && bgData.length > 0) {
          const bgObj = { Doctor: '', Secretary: '', Patient: '' };
          bgData.forEach((b) => {
            if (bgObj[b.RoleName] !== undefined) bgObj[b.RoleName] = b.ImagePath || '';
          });
          setBgs(bgObj);
        }
        return;
      }

      const [profData, specsData, socData, bgData, secsData] = await Promise.all([
        getDoctorProfile().catch(() => null),
        getSpecialties().catch(() => []),
        getSocialLinks().catch(() => []),
        getRoleBackgrounds().catch(() => []),
        getSecretaries().catch(() => []),
      ]);

      if (secsData) setSecretaries(secsData);

      if (profData) {
        let loadedSpecs = [];
        if (profData.Specialties && Array.isArray(profData.Specialties)) {
          loadedSpecs = profData.Specialties;
        } else if (profData.Specialty) {
          loadedSpecs = [{ Name: profData.Specialty, DateOfGrad: '', University: '' }];
        }

        setProfile({
          FullName: profData.FullName || '',
          PhoneNumber: profData.PhoneNumber || '',
          Address: profData.Address || '',
          Email: profData.Email || '',
          LicenseNumber: profData.LicenseNumber || '',
          Specialties: loadedSpecs,
          Avatar: profData.Avatar || '',
        });
      }

      if (specsData) {
        setSpecialtiesList(specsData);
      }

      if (socData && socData.length > 0) {
        const socObj = { whatsapp: '', facebook: '', instagram: '', tiktok: '', businessNumber: '', clinicNumber: '', location: '' };
        socData.forEach((s) => {
          const name = (s.Name || '').toLowerCase();
          if (name === 'whatsapp')        socObj.whatsapp       = s.Link || '';
          if (name === 'facebook')        socObj.facebook       = s.Link || '';
          if (name === 'instagram')       socObj.instagram      = s.Link || '';
          if (name === 'tiktok')          socObj.tiktok         = s.Link || '';
          if (name === 'business number') socObj.businessNumber = s.Link || '';
          if (name === 'clinic number')   socObj.clinicNumber   = s.Link || '';
          if (name === 'location')        socObj.location       = s.Link || '';
        });
        setSocialData(socObj);
      }

      if (bgData && bgData.length > 0) {
        const bgObj = { Doctor: '', Secretary: '', Patient: '' };
        bgData.forEach((b) => {
          if (bgObj[b.RoleName] !== undefined) {
            bgObj[b.RoleName] = b.ImagePath || '';
          }
        });
        setBgs(bgObj);
      }
    } catch (err) {
      console.error('Error fetching settings data:', err);
    }
  };

  const showMsg = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // Trigger Confirmation Modal for All Tabs
  const handleFormSubmit = (e, type) => {
    e.preventDefault();
    setConfirmActionType(type);
    setShowConfirmModal(true);
  };

  // Confirm Save (Mutate Database)
  const handleConfirmSave = async () => {
    setLoading(true);
    try {
      if (confirmActionType === 'profile') {
        const { FullName, Email, PhoneNumber, Address, LicenseNumber, Avatar } = profile;
        if (isSecretary) {
          await updateSecretaryProfile({ FullName, Email, PhoneNumber, Avatar });
        } else {
          await updateDoctorProfile({ FullName, Email, PhoneNumber, Address, LicenseNumber, Avatar });
        }
        showMsg(t('settingsSaved'));
      } else if (confirmActionType === 'specialties') {
        await updateDoctorProfile({ Specialties: profile.Specialties });
        showMsg(t('settingsSaved'));
      } else if (confirmActionType === 'external') {
        await updateSocialLinks(socialData);
        showMsg(t('settingsSaved'));
      } else if (confirmActionType === 'backgrounds') {
        for (const r of ['Doctor', 'Secretary', 'Patient']) {
          if (bgs[r]) {
            await updateRoleBackground(r, bgs[r]);
          }
        }
        showMsg(t('settingsSaved'));
      }
      setShowConfirmModal(false);
    } catch (err) {
      console.error('Backend save error:', err);
      showMsg(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Specialty Chip
  const handleSpecialtyToggle = (specName) => {
    setProfile((prev) => {
      const exists = prev.Specialties.some((s) => s.Name === specName);
      const updated = exists
        ? prev.Specialties.filter((s) => s.Name !== specName)
        : [...prev.Specialties, { Name: specName, DateOfGrad: '', University: '' }];
      return { ...prev, Specialties: updated };
    });
  };

  // Remove Specialty Chip / Card
  const handleSpecialtyRemove = (e, specName) => {
    e.stopPropagation();
    setProfile((prev) => ({
      ...prev,
      Specialties: prev.Specialties.filter((s) => s.Name !== specName),
    }));
    showMsg(t('specRemovedMsg'));
  };

  // Handle Add New Specialty via Add Button
  const handleAddSpecialtyClick = () => {
    const trimmed = newSpecialty.trim();
    if (trimmed) {
      if (!specialtiesList.includes(trimmed)) {
        setSpecialtiesList((prev) => [...prev, trimmed]);
      }
      if (!profile.Specialties.some((s) => s.Name === trimmed)) {
        setProfile((prev) => ({
          ...prev,
          Specialties: [...prev.Specialties, { Name: trimmed, DateOfGrad: '', University: '' }],
        }));
      }
      setNewSpecialty('');
      showMsg(t('specAddedMsg'));
    }
  };

  // Handle Specialty Field Change (Graduation Year, University)
  const handleSpecialtyFieldChange = (index, field, value) => {
    setProfile((prev) => {
      const updated = [...prev.Specialties];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, Specialties: updated };
    });
  };

  // ── Secretary Handlers ────────────────────────────────────────────────────

  const handleSecAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
      const data = await uploadSecretaryAvatarAPI(file);
      setSecForm((prev) => ({ ...prev, Avatar: data.avatarUrl }));
      showMsg(t('photoUploadedMsg'));
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const openAddSecretary = () => {
    setEditingSecId(null);
    setSecForm({ FullName: '', Email: '', Password: '', PhoneNumber: '', Avatar: '' });
    setShowSecForm(true);
  };

  const openEditSecretary = (sec) => {
    setEditingSecId(sec.SecretaryID);
    setSecForm({ FullName: sec.FullName || '', Email: sec.Email || '', Password: '', PhoneNumber: sec.PhoneNumber || '', Avatar: sec.Avatar || '' });
    setShowSecForm(true);
  };

  const handleSecFormSubmit = (e) => {
    e.preventDefault();
    setShowSecConfirm(true);
  };

  const handleConfirmSecSave = async () => {
    setLoading(true);
    try {
      if (editingSecId) {
        await updateSecretary(editingSecId, secForm);
        showMsg(t('secretaryUpdated'));
      } else {
        await createSecretary(secForm);
        showMsg(t('secretaryAdded'));
      }
      setShowSecConfirm(false);
      setShowSecForm(false);
      const freshSecs = await getSecretaries();
      setSecretaries(freshSecs);
    } catch (err) {
      const isDup = err.message.toLowerCase().includes('duplicate');
      showMsg(isDup ? t('duplicateSecEmail') : err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSecClick = (id) => {
    setDeletingSecId(id);
    setShowDeleteSecConfirm(true);
  };

  const handleConfirmSecDelete = async () => {
    setLoading(true);
    try {
      await deleteSecretary(deletingSecId);
      showMsg(t('secretaryDeleted'));
      setShowDeleteSecConfirm(false);
      const freshSecs = await getSecretaries();
      setSecretaries(freshSecs);
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle Real File Upload for Role Backgrounds (Preview only, no DB mutation)
  const handleFileUpload = async (e, role) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = await uploadRoleBackgroundAPI(role, file);
      setBgs((prev) => ({ ...prev, [role]: data.imagePath }));
      showMsg(t('bgUploadedMsg'));
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle Avatar Upload
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    try {
      const data = isSecretary
        ? await uploadOwnSecretaryAvatarAPI(file)
        : await uploadDoctorAvatarAPI(file);
      setProfile((prev) => ({ ...prev, Avatar: data.avatarUrl }));
      showMsg(t('avatarUploadedMsg'));
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Handle Password Save
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showMsg(t('pwNoMatch'), 'error');
      return;
    }
    setLoading(true);
    try {
      if (isSecretary) {
        await updateSecretaryPassword(passwords.currentPassword, passwords.newPassword);
      } else {
        await updateDoctorPassword(passwords.currentPassword, passwords.newPassword);
      }
      showMsg(t('pwUpdateSuccess'));
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const isIncorrect = err.message.toLowerCase().includes('incorrect');
      showMsg(isIncorrect ? t('incorrectPw') : err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        <div className="portal-content">
          <div className="settings-header">
            <h1 className="dashboard-heading">{t('doctorSettings')}</h1>
            <p className="dashboard-subheading">{t('settingsSubtitle')}</p>
          </div>

          {message.text && (
            <div className={`status-alert ${message.type}`}>
              {message.text}
            </div>
          )}

          <div className="settings-container">
            {/* Settings Sidebar / Tabs */}
            <div className="settings-tabs">
              <button
                type="button"
                className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                {t('myProfile')}
              </button>
              {!isSecretary && (
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'specialties' ? 'active' : ''}`}
                  onClick={() => setActiveTab('specialties')}
                >
                  {t('specialtiesTab') || 'Specialties'}
                </button>
              )}
              <button
                type="button"
                className={`tab-btn ${activeTab === 'external' ? 'active' : ''}`}
                onClick={() => setActiveTab('external')}
              >
                {t('externalLinks')}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'backgrounds' ? 'active' : ''}`}
                onClick={() => setActiveTab('backgrounds')}
              >
                {t('loginBackgrounds')}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
                onClick={() => setActiveTab('password')}
              >
                {t('passwordSection')}
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`}
                onClick={() => setActiveTab('preferences')}
              >
                {t('preferencesTab') || 'Preferences'}
              </button>
              {!isSecretary && (
                <button
                  type="button"
                  className={`tab-btn ${activeTab === 'secretary' ? 'active' : ''}`}
                  onClick={() => setActiveTab('secretary')}
                >
                  <UserPlus size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  {t('secretaryManagement')}
                </button>
              )}
            </div>

            {/* Settings Content Panels */}
            <div className="settings-panel">
              {/* My Profile */}
              {activeTab === 'profile' && (
                <form onSubmit={(e) => handleFormSubmit(e, 'profile')} className="settings-form">
                  <h3 className="form-section-title">{t('myProfile')}</h3>
                  <div className="form-grid">
                    <div className="input-group">
                      <label className="input-label">{t('fullName')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><User size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          value={profile.FullName}
                          onChange={(e) => setProfile({ ...profile, FullName: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="input-group">
                      <label className="input-label">{t('emailLabel')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Mail size={18} /></div>
                        <input
                          type="email"
                          className="input-field"
                          value={profile.Email}
                          onChange={(e) => setProfile({ ...profile, Email: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="input-group">
                      <label className="input-label">{t('phoneNumber')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Phone size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          value={profile.PhoneNumber}
                          onChange={(e) => setProfile({ ...profile, PhoneNumber: e.target.value })}
                        />
                      </div>
                    </div>

                    {!isSecretary && (
                      <div className="input-group">
                        <label className="input-label">{t('licenseNumber')}</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper"><Award size={18} /></div>
                          <input
                            type="text"
                            className="input-field"
                            value={profile.LicenseNumber}
                            onChange={(e) => setProfile({ ...profile, LicenseNumber: e.target.value })}
                          />
                        </div>
                      </div>
                    )}

                    {!isSecretary && (
                      <div className="input-group full-width">
                        <label className="input-label">{t('address')}</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper"><MapPin size={18} /></div>
                          <input
                            type="text"
                            className="input-field"
                            value={profile.Address}
                            onChange={(e) => setProfile({ ...profile, Address: e.target.value })}
                          />
                        </div>
                      </div>
                    )}

                    <div className="input-group full-width">
                      <label className="input-label">{t('uploadPhoto')} ({t('doctorAvatarLabel')})</label>
                      <div
                        className="upload-dropzone"
                        onClick={() => document.getElementById('avatar-upload-input').click()}
                      >
                        <div className="upload-icon-wrapper"><UploadCloud size={28} /></div>
                        <span className="upload-text">{t('uploadClickOrDrag')}</span>
                        <span className="upload-subtext">{t('uploadFileTypes')}</span>
                      </div>
                      <input
                        id="avatar-upload-input"
                        type="file"
                        className="file-input-hidden"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        onClick={(e) => e.stopPropagation()}
                      />
                      {profile.Avatar && (
                        <div className="uploaded-preview" style={{ marginTop: '12px' }}>
                          <div className="preview-info">
                            <img src={profile.Avatar} alt="Doctor Avatar" className="preview-img" style={{ borderRadius: '50%', width: '48px', height: '48px', objectFit: 'cover' }} />
                            <span style={{ fontSize: '14px' }}>{t('currentAvatarPreview')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <button type="submit" className="login-btn save-btn" disabled={loading}>
                    {loading ? t('saving') : t('saveChanges')}
                  </button>
                </form>
              )}

              {/* Specialties Tab */}
              {activeTab === 'specialties' && (
                <form onSubmit={(e) => handleFormSubmit(e, 'specialties')} className="settings-form">
                  <h3 className="form-section-title">{t('specialtiesTab') || 'Specialties'}</h3>
                  
                  <div className="form-grid">
                    <div className="input-group full-width">
                      <label className="input-label">{t('typeNewSpecialty')}</label>
                      <div className="add-spec-container">
                        <div style={{ position: 'relative', flex: 1 }}>
                          <div className="input-icon-wrapper"><Award size={18} /></div>
                          <input
                            type="text"
                            className="input-field"
                            placeholder={t('typeNewSpecialty')}
                            value={newSpecialty}
                            onChange={(e) => setNewSpecialty(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSpecialtyClick(); } }}
                          />
                        </div>
                        <button
                          type="button"
                          className="login-btn add-spec-btn"
                          onClick={handleAddSpecialtyClick}
                        >
                          {t('addBtn')}
                        </button>
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('availableSpecialties')}</label>
                      <div className="chips-container">
                        {specialtiesList.map((specName, idx) => {
                          const isSelected = profile.Specialties.some((s) => s.Name === specName);
                          return (
                            <div
                              key={idx}
                              className={`specialty-chip ${isSelected ? 'selected' : ''}`}
                              onClick={() => handleSpecialtyToggle(specName)}
                            >
                              {isSelected && <Check size={14} />}
                              <span>{specName}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <h4 className="form-section-title" style={{ fontSize: '18px', marginTop: '16px', marginBottom: '8px' }}>
                    {t('selectedSpecialtiesDetails')}
                  </h4>
                  <div className="specialties-grid">
                    {profile.Specialties.map((specObj, idx) => (
                      <div key={idx} className="specialty-card">
                        <div className="specialty-card-header">
                          <div className="specialty-card-title">
                            <Award size={20} className="text-primary" />
                            <span>{specObj.Name}</span>
                          </div>
                          <button
                            type="button"
                            className="chip-remove-btn"
                            onClick={(e) => handleSpecialtyRemove(e, specObj.Name)}
                            title="Remove specialty"
                          >
                            &times;
                          </button>
                        </div>
                        <div className="specialty-card-fields">
                          <div className="input-group">
                            <label className="input-label" style={{ fontSize: '13px' }}>{t('graduationDate')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><Calendar size={16} /></div>
                              <input
                                type="date"
                                className="input-field"
                                value={specObj.DateOfGrad || ''}
                                onChange={(e) => handleSpecialtyFieldChange(idx, 'DateOfGrad', e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="input-group">
                            <label className="input-label" style={{ fontSize: '13px' }}>{t('universityName')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><Building size={16} /></div>
                              <input
                                type="text"
                                className="input-field"
                                placeholder={t('universityPlaceholder')}
                                value={specObj.University || ''}
                                onChange={(e) => handleSpecialtyFieldChange(idx, 'University', e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {profile.Specialties.length === 0 && (
                      <div className="input-group full-width" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                        {t('noSpecialtiesYet')}
                      </div>
                    )}
                  </div>

                  <button type="submit" className="login-btn save-btn" disabled={loading}>
                    {loading ? t('saving') : t('saveChanges')}
                  </button>
                </form>
              )}

              {/* External Links & Contact Info (merged) */}
              {activeTab === 'external' && (
                <form onSubmit={(e) => handleFormSubmit(e, 'external')} className="settings-form">
                  <h3 className="form-section-title">{t('externalLinks')}</h3>
                  <div className="form-grid">

                    <div className="input-group full-width">
                      <label className="input-label">{t('whatsappLink')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Phone size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="+961 XX XXX XXX"
                          value={socialData.whatsapp}
                          onChange={(e) => setSocialData({ ...socialData, whatsapp: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('facebookLink')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Link2 size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="https://facebook.com/..."
                          value={socialData.facebook}
                          onChange={(e) => setSocialData({ ...socialData, facebook: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('instagramLink')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Link2 size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="https://instagram.com/..."
                          value={socialData.instagram}
                          onChange={(e) => setSocialData({ ...socialData, instagram: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('tiktokLink')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Link2 size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="https://tiktok.com/@..."
                          value={socialData.tiktok}
                          onChange={(e) => setSocialData({ ...socialData, tiktok: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('businessNumber')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Briefcase size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={t('bizNumberPlaceholder')}
                          value={socialData.businessNumber}
                          onChange={(e) => setSocialData({ ...socialData, businessNumber: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('clinicNumber')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Phone size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={t('clinicNumberPlaceholder')}
                          value={socialData.clinicNumber}
                          onChange={(e) => setSocialData({ ...socialData, clinicNumber: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('locationLink')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><MapPin size={18} /></div>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="https://maps.google.com/... or address text"
                          value={socialData.location}
                          onChange={(e) => setSocialData({ ...socialData, location: e.target.value })}
                        />
                      </div>
                    </div>

                  </div>

                  <button type="submit" className="login-btn save-btn" disabled={loading}>
                    {loading ? t('saving') : t('saveChanges')}
                  </button>
                </form>
              )}

              {/* Login Backgrounds */}
              {activeTab === 'backgrounds' && (
                <form onSubmit={(e) => handleFormSubmit(e, 'backgrounds')} className="settings-form">
                  <h3 className="form-section-title">{t('loginBackgrounds')}</h3>
                  <div className="form-grid">
                    {['Doctor', 'Secretary', 'Patient'].map((r) => (
                      <div key={r} className="input-group full-width bg-upload-group">
                        <label className="input-label">{r} {t('loginBgLabel')}</label>
                        <div
                          className="upload-dropzone"
                          onClick={() => document.getElementById(`file-${r}`).click()}
                        >
                          <div className="upload-icon-wrapper"><UploadCloud size={28} /></div>
                          <span className="upload-text">{t('uploadClickOrDrag')}</span>
                          <span className="upload-subtext">{t('uploadFileTypes')}</span>
                        </div>
                        <input
                          id={`file-${r}`}
                          type="file"
                          className="file-input-hidden"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, r)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        {bgs[r] && (
                          <div className="uploaded-preview" style={{ marginTop: '12px' }}>
                            <div className="preview-info">
                              <img src={bgs[r]} alt="Preview" className="preview-img" />
                              <span style={{ fontSize: '14px' }}>{t('currentBgPreview')}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button type="submit" className="login-btn save-btn" disabled={loading}>
                    {loading ? t('saving') : t('saveChanges')}
                  </button>
                </form>
              )}

              {/* Password Section */}
              {activeTab === 'password' && (
                <form onSubmit={handlePasswordSubmit} className="settings-form">
                  <h3 className="form-section-title">{t('passwordSection')}</h3>
                  <div className="form-grid">
                    <div className="input-group full-width">
                      <label className="input-label">{t('currentPassword')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Lock size={18} /></div>
                        <input
                          type={showPw.current ? 'text' : 'password'}
                          className="input-field password-field"
                          value={passwords.currentPassword}
                          onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                          required
                        />
                        <button type="button" className="password-toggle-btn" tabIndex={-1}
                          onClick={() => setShowPw((p) => ({ ...p, current: !p.current }))}>
                          {showPw.current ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('newPassword')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Lock size={18} /></div>
                        <input
                          type={showPw.new ? 'text' : 'password'}
                          className="input-field password-field"
                          value={passwords.newPassword}
                          onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                          required
                        />
                        <button type="button" className="password-toggle-btn" tabIndex={-1}
                          onClick={() => setShowPw((p) => ({ ...p, new: !p.new }))}>
                          {showPw.new ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="input-group full-width">
                      <label className="input-label">{t('confirmPassword')}</label>
                      <div style={{ position: 'relative' }}>
                        <div className="input-icon-wrapper"><Lock size={18} /></div>
                        <input
                          type={showPw.confirm ? 'text' : 'password'}
                          className="input-field password-field"
                          value={passwords.confirmPassword}
                          onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                          required
                        />
                        <button type="button" className="password-toggle-btn" tabIndex={-1}
                          onClick={() => setShowPw((p) => ({ ...p, confirm: !p.confirm }))}>
                          {showPw.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="login-btn save-btn" disabled={loading}>
                    {loading ? t('saving') : t('updatePassword')}
                  </button>
                </form>
              )}

              {/* Preferences Tab */}
              {activeTab === 'preferences' && (
                <div className="settings-form">
                  <h3 className="form-section-title">{t('appPreferences') || 'App Preferences'}</h3>
                  
                  {/* Language Section */}
                  <div style={{ marginBottom: '36px' }}>
                    <h4 className="preference-section-title" style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '14px', fontWeight: 600 }}>
                      {t('language') || 'Language'}
                    </h4>
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => { if(lang !== 'en') toggleLang(); }}
                        className={`preference-card ${lang === 'en' ? 'active' : ''}`}
                        style={{
                          flex: '1',
                          minWidth: '220px',
                          maxWidth: '300px',
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '16px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.2s ease-in-out'
                        }}
                      >
                        <span className="pref-flag" style={{ fontSize: '26px' }}>🇺🇸</span>
                        <div className="pref-details">
                          <span className="pref-title" style={{ display: 'block', fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>English</span>
                          <span className="pref-sub" style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{t('prefsLangDesc')}</span>
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => { if(lang !== 'fr') toggleLang(); }}
                        className={`preference-card ${lang === 'fr' ? 'active' : ''}`}
                        style={{
                          flex: '1',
                          minWidth: '220px',
                          maxWidth: '300px',
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '16px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.2s ease-in-out'
                        }}
                      >
                        <span className="pref-flag" style={{ fontSize: '26px' }}>🇫🇷</span>
                        <div className="pref-details">
                          <span className="pref-title" style={{ display: 'block', fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>Français</span>
                          <span className="pref-sub" style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Traduction française complète</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Theme Section */}
                  <div>
                    <h4 className="preference-section-title" style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '14px', fontWeight: 600 }}>
                      {t('theme') || 'Theme'}
                    </h4>
                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => { if(theme !== 'light') toggleTheme(); }}
                        className={`preference-card ${theme === 'light' ? 'active' : ''}`}
                        style={{
                          flex: '1',
                          minWidth: '220px',
                          maxWidth: '300px',
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '16px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.2s ease-in-out'
                        }}
                      >
                        <div className="pref-icon-wrapper light" style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          background: 'rgba(245, 158, 11, 0.1)',
                          color: '#f59e0b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Sun size={22} />
                        </div>
                        <div className="pref-details">
                          <span className="pref-title" style={{ display: 'block', fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>{t('lightMode') || 'Light Mode'}</span>
                          <span className="pref-sub" style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{t('prefsLightDesc')}</span>
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => { if(theme !== 'dark') toggleTheme(); }}
                        className={`preference-card ${theme === 'dark' ? 'active' : ''}`}
                        style={{
                          flex: '1',
                          minWidth: '220px',
                          maxWidth: '300px',
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '16px',
                          padding: '16px 20px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '16px',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.2s ease-in-out'
                        }}
                      >
                        <div className="pref-icon-wrapper dark" style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          background: 'rgba(59, 130, 246, 0.1)',
                          color: '#3b82f6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <Moon size={22} />
                        </div>
                        <div className="pref-details">
                          <span className="pref-title" style={{ display: 'block', fontWeight: 700, fontSize: '15px', color: 'var(--text-primary)' }}>{t('darkMode') || 'Dark Mode'}</span>
                          <span className="pref-sub" style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{t('prefsDarkDesc')}</span>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Secretary Management */}
              {activeTab === 'secretary' && (
                <div className="settings-form">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                    <h3 className="form-section-title" style={{ margin: 0 }}>{t('secretaryManagement')}</h3>
                    <button
                      type="button"
                      className="login-btn save-btn"
                      style={{ width: 'auto', padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '8px' }}
                      onClick={openAddSecretary}
                    >
                      <UserPlus size={16} />
                      {t('addSecretaryBtn')}
                    </button>
                  </div>

                  {/* Secretary List */}
                  {secretaries.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-secondary)', background: 'var(--glass-bg)', borderRadius: '16px', border: '1px dashed var(--border-color)' }}>
                      <UserPlus size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
                      <p style={{ margin: 0 }}>{t('noSecretaries')}</p>
                    </div>
                  ) : (
                    <div className="specialties-grid">
                      {secretaries.map((sec) => (
                        <div key={sec.SecretaryID} className="specialty-card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px' }}>
                          <div style={{ flexShrink: 0 }}>
                            {sec.Avatar ? (
                              <img src={sec.Avatar} alt={sec.FullName} style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--accent-primary)' }} />
                            ) : (
                              <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <User size={24} color="white" />
                              </div>
                            )}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sec.FullName}</div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sec.Email}</div>
                            {sec.PhoneNumber && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{sec.PhoneNumber}</div>}
                          </div>
                          <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => openEditSecretary(sec)}
                              style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center' }}
                              title={t('editSecretary')}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSecClick(sec.SecretaryID)}
                              style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center' }}
                              title={t('deleteSecretary')}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Add / Edit Form */}
                  {showSecForm && (
                    <div style={{ marginTop: '32px', background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '20px', padding: '28px 24px', animation: 'fadeInUp 0.3s ease' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <h4 className="form-section-title" style={{ margin: 0, fontSize: '18px' }}>
                          {editingSecId ? t('editSecretary') : t('addSecretary')}
                        </h4>
                        <button type="button" onClick={() => setShowSecForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
                          <X size={20} />
                        </button>
                      </div>
                      <form onSubmit={handleSecFormSubmit}>
                        <div className="form-grid">
                          <div className="input-group">
                            <label className="input-label">{t('secretaryName')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><User size={18} /></div>
                              <input type="text" className="input-field" required value={secForm.FullName} onChange={(e) => setSecForm({ ...secForm, FullName: e.target.value })} placeholder={t('secNamePlaceholder')} />
                            </div>
                          </div>
                          <div className="input-group">
                            <label className="input-label">{t('secretaryEmail')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><Mail size={18} /></div>
                              <input type="email" className="input-field" required value={secForm.Email} onChange={(e) => setSecForm({ ...secForm, Email: e.target.value })} placeholder={t('secEmailPlaceholder')} />
                            </div>
                          </div>
                          <div className="input-group">
                            <label className="input-label">{t('secretaryPassword')}{editingSecId && <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginLeft: '6px' }}>({t('secretaryPasswordHint')})</span>}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><Lock size={18} /></div>
                              <input type={showSecPw ? 'text' : 'password'} className="input-field password-field" required={!editingSecId} value={secForm.Password} onChange={(e) => setSecForm({ ...secForm, Password: e.target.value })} placeholder={editingSecId ? '••••••••' : t('secPwPlaceholder')} />
                              <button type="button" className="password-toggle-btn" tabIndex={-1} onClick={() => setShowSecPw((v) => !v)}>
                                {showSecPw ? <EyeOff size={18} /> : <Eye size={18} />}
                              </button>
                            </div>
                          </div>
                          <div className="input-group">
                            <label className="input-label">{t('secretaryPhone')}</label>
                            <div style={{ position: 'relative' }}>
                              <div className="input-icon-wrapper"><Phone size={18} /></div>
                              <input type="text" className="input-field" value={secForm.PhoneNumber} onChange={(e) => setSecForm({ ...secForm, PhoneNumber: e.target.value })} placeholder={t('secPhonePlaceholder')} />
                            </div>
                          </div>
                          <div className="input-group full-width">
                            <label className="input-label">{t('secretaryAvatar')}</label>
                            <div className="upload-dropzone" onClick={() => document.getElementById('sec-avatar-upload').click()}>
                              <div className="upload-icon-wrapper"><UploadCloud size={28} /></div>
                              <span className="upload-text">{t('clickUploadPhoto')}</span>
                              <span className="upload-subtext">{t('uploadFileTypes')}</span>
                            </div>
                            <input id="sec-avatar-upload" type="file" className="file-input-hidden" accept="image/*" onChange={handleSecAvatarUpload} />
                            {secForm.Avatar && (
                              <div className="uploaded-preview" style={{ marginTop: '12px' }}>
                                <div className="preview-info">
                                  <img src={secForm.Avatar} alt="Secretary Avatar" className="preview-img" style={{ borderRadius: '50%', width: '48px', height: '48px', objectFit: 'cover' }} />
                                  <span style={{ fontSize: '14px' }}>{t('photoPreview')}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        <button type="submit" className="login-btn save-btn" disabled={loading} style={{ marginTop: '8px' }}>
                          {loading ? t('saving') : t('saveChanges')}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal Overlay */}
      {showConfirmModal && (
        <div className="modal-overlay">
          <div className="confirmation-modal">
            <div className="modal-icon-wrapper"><AlertCircle size={32} /></div>
            <h3 className="modal-title">{t('confirmSettingsTitle')}</h3>
            <p className="modal-text">{t('confirmSettingsMsg')}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn cancel"
                onClick={() => setShowConfirmModal(false)}
                disabled={loading}
              >
                {t('cancelBtn')}
              </button>
              <button
                type="button"
                className="modal-btn confirm"
                onClick={handleConfirmSave}
                disabled={loading}
              >
                {loading ? t('saving') : t('yesUpdateBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secretary Save Confirmation Modal */}
      {showSecConfirm && (
        <div className="modal-overlay">
          <div className="confirmation-modal">
            <div className="modal-icon-wrapper"><AlertCircle size={32} /></div>
            <h3 className="modal-title">{editingSecId ? t('editSecretary') : t('addSecretary')}</h3>
            <p className="modal-text">
              {editingSecId ? t('confirmSecSaveEdit') : t('confirmSecSaveAdd')}
            </p>
            <div className="modal-actions">
              <button type="button" className="modal-btn cancel" onClick={() => setShowSecConfirm(false)} disabled={loading}>{t('cancelBtn')}</button>
              <button type="button" className="modal-btn confirm" onClick={handleConfirmSecSave} disabled={loading}>
                {loading ? t('saving') : t('yesSaveBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Secretary Delete Confirmation Modal */}
      {showDeleteSecConfirm && (
        <div className="modal-overlay">
          <div className="confirmation-modal">
            <div className="modal-icon-wrapper" style={{ color: '#ef4444' }}><Trash2 size={32} /></div>
            <h3 className="modal-title">{t('deleteSecretary')}</h3>
            <p className="modal-text">{t('confirmDeleteSecretary')}</p>
            <div className="modal-actions">
              <button type="button" className="modal-btn cancel" onClick={() => setShowDeleteSecConfirm(false)} disabled={loading}>{t('cancelBtn')}</button>
              <button type="button" className="modal-btn confirm" style={{ background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }} onClick={handleConfirmSecDelete} disabled={loading}>
                {loading ? t('deletingLabel') : t('yesDeleteBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSettings;
