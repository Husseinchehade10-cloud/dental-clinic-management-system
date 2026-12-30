import React, { useState, useEffect, useCallback } from 'react';
import { Tag, Percent, Calendar } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import {
  getPatientById, updatePatient,
  getPatientMedical, getPatientCities,
  getPatientDentalRecords, checkPatientUsernameAPI,
  getActiveOffers,
} from '../../services/api';
import { formatDate, getAge } from '../../utils/patientUtils';
import PatientToothChart from '../components/PatientToothChart';
import './PatientProfile.css';
import socket from '../../services/socket';

const L = {
  en: {
    title: 'My Profile', sub: 'Your personal information and dental chart.',
    offersTitle: 'Special Offers', offUntil: 'Until', offOff: '% off',
    info: 'Personal Info', edit: 'Edit Profile', cancel: 'Cancel', save: 'Save Changes', saving: 'Saving...',
    fullName: 'Full Name', username: 'Username', dob: 'Date of Birth',
    city: 'City', gender: 'Gender', group: 'Group', status: 'Status',
    meds: 'Current Medications', noMeds: 'No medications recorded.',
    chart: 'Dental Chart', loadingChart: 'Loading chart...',
    saved: 'Profile updated.', err: 'Update failed.',
    usernameTaken: 'You cannot use this username.',
    selectCity: 'Select city',
    changePw: 'Change Password', newPw: 'New Password', confirmPw: 'Confirm Password',
    savePw: 'Update Password', savingPw: 'Updating...',
    pwSaved: 'Password updated successfully.',
    pwErr: 'Failed to update password.',
    pwMismatch: 'Passwords do not match.',
    pwWeak: 'Password must be at least 8 characters with uppercase, number, and special character.',
    pwNote: 'Note: current password is not required by the system.',
  },
  fr: {
    title: 'Mon Profil', sub: 'Vos informations personnelles et votre bilan dentaire.',
    offersTitle: 'Offres spéciales', offUntil: "Jusqu'au", offOff: '% réduction',
    info: 'Infos Personnelles', edit: 'Modifier', cancel: 'Annuler', save: 'Enregistrer', saving: 'Enregistrement...',
    fullName: 'Nom complet', username: "Nom d'utilisateur", dob: 'Date de naissance',
    city: 'Ville', gender: 'Genre', group: 'Groupe', status: 'Statut',
    meds: 'Médicaments actuels', noMeds: 'Aucun médicament enregistré.',
    chart: 'Schéma Dentaire', loadingChart: 'Chargement...',
    saved: 'Profil mis à jour.', err: 'Échec de la mise à jour.',
    usernameTaken: 'Vous ne pouvez pas utiliser ce nom d\'utilisateur.',
    selectCity: 'Sélectionner la ville',
    changePw: 'Changer le mot de passe', newPw: 'Nouveau mot de passe', confirmPw: 'Confirmer',
    savePw: 'Mettre à jour', savingPw: 'Mise à jour...',
    pwSaved: 'Mot de passe mis à jour.',
    pwErr: 'Échec de la mise à jour.',
    pwMismatch: 'Les mots de passe ne correspondent pas.',
    pwWeak: 'Minimum 8 caractères avec majuscule, chiffre et caractère spécial.',
    pwNote: 'Note : le mot de passe actuel n\'est pas requis.',
  },
  ar: {
    title: 'ملفي الشخصي', sub: 'معلوماتك الشخصية وخريطة أسنانك.',
    offersTitle: 'العروض الخاصة', offUntil: 'حتى', offOff: '% خصم',
    info: 'المعلومات الشخصية', edit: 'تعديل', cancel: 'إلغاء', save: 'حفظ', saving: 'جارٍ الحفظ...',
    fullName: 'الاسم الكامل', username: 'اسم المستخدم', dob: 'تاريخ الميلاد',
    city: 'المدينة', gender: 'الجنس', group: 'المجموعة', status: 'الحالة',
    meds: 'الأدوية الحالية', noMeds: 'لا توجد أدوية مسجلة.',
    chart: 'خريطة الأسنان', loadingChart: 'جارٍ التحميل...',
    saved: 'تم تحديث الملف.', err: 'فشل التحديث.',
    usernameTaken: 'لا يمكنك استخدام هذا الاسم.',
    selectCity: 'اختر المدينة',
    changePw: 'تغيير كلمة المرور', newPw: 'كلمة المرور الجديدة', confirmPw: 'تأكيد كلمة المرور',
    savePw: 'تحديث', savingPw: 'جارٍ التحديث...',
    pwSaved: 'تم تحديث كلمة المرور.',
    pwErr: 'فشل تحديث كلمة المرور.',
    pwMismatch: 'كلمتا المرور غير متطابقتين.',
    pwWeak: 'يجب أن تحتوي على 8 أحرف على الأقل مع حرف كبير ورقم ورمز خاص.',
    pwNote: 'ملاحظة: لا يُطلب كلمة المرور الحالية.',
  },
};

export default function PatientProfile({ patientId }) {
  const { lang } = useThemeLang();
  const t = (k) => (L[lang] || L.en)[k];

  const [patient, setPatient]         = useState(null);
  const [medical, setMedical]         = useState(null);
  const [cities, setCities]           = useState([]);
  const [dentalData, setDentalData]   = useState(null);
  const [editing, setEditing]         = useState(false);
  const [saving, setSaving]           = useState(false);
  const [toast, setToast]             = useState(null);
  const [activeOffers, setActiveOffers] = useState([]);

  useEffect(() => {
    getActiveOffers()
      .then(data => setActiveOffers(data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const reload = () => getActiveOffers().then(data => setActiveOffers(data || [])).catch(() => {});
    socket.on('offers:changed', reload);
    return () => {
      socket.off('offers:changed', reload);
    };
  }, []);

  // Edit form state
  const [form, setForm] = useState({ FullName: '', Username: '', DateOfBirth: '', CityID: '' });
  const [usernameErr, setUsernameErr] = useState('');

  // Password change state
  const [pwForm, setPwForm]   = useState({ newPw: '', confirmPw: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError]   = useState('');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    if (!patientId) return;
    try {
      const [p, m, c, d] = await Promise.all([
        getPatientById(patientId),
        getPatientMedical(patientId),
        getPatientCities(),
        getPatientDentalRecords(patientId),
      ]);
      setPatient(p);
      setMedical(m);
      setCities(c || []);
      setDentalData(d);
      setForm({
        FullName:    p.FullName    || '',
        Username:    p.Username    || '',
        DateOfBirth: p.DateOfBirth ? p.DateOfBirth.split('T')[0] : '',
        CityID:      p.CityID      || '',
      });
    } catch (e) {
      console.error('Profile load error:', e);
    }
  }, [patientId]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async () => {
    if (!patientId) return;
    setUsernameErr('');

    // Check username availability only when it changed
    if (form.Username && form.Username !== patient?.Username) {
      try {
        const res = await checkPatientUsernameAPI(form.Username);
        if (res && res.available === false) {
          setUsernameErr(t('usernameTaken'));
          return;
        }
      } catch (e) {
        // If the check itself fails with "taken" message, surface it
        if (e.message && (e.message.toLowerCase().includes('taken') || e.message.toLowerCase().includes('already') || e.message.toLowerCase().includes('username'))) {
          setUsernameErr(t('usernameTaken'));
          return;
        }
      }
    }

    setSaving(true);
    try {
      await updatePatient(patientId, {
        FullName:    form.FullName,
        Username:    form.Username,
        DateOfBirth: form.DateOfBirth,
        CityID:      form.CityID || null,
        PhoneNumber: patient?.PhoneNumber,
        Gender:      patient?.Gender,
        Group:       patient?.Group,
      });
      showToast(t('saved'));
      setEditing(false);
      load();
    } catch (e) {
      const msg = e.message || '';
      if (msg.toLowerCase().includes('username') || msg.toLowerCase().includes('taken') || msg.toLowerCase().includes('already')) {
        setUsernameErr(t('usernameTaken'));
      } else {
        showToast(msg || t('err'), 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    setPwError('');
    const { newPw, confirmPw } = pwForm;
    if (newPw !== confirmPw) { setPwError(t('pwMismatch')); return; }
    const strong = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(newPw);
    if (!strong) { setPwError(t('pwWeak')); return; }
    setPwSaving(true);
    try {
      await updatePatient(patientId, {
        FullName:    patient.FullName,
        Username:    patient.Username,
        DateOfBirth: patient.DateOfBirth,
        CityID:      patient.CityID || null,
        PhoneNumber: patient.PhoneNumber,
        Gender:      patient.Gender,
        Group:       patient.Group,
        Password:    newPw,
      });
      showToast(t('pwSaved'));
      setPwForm({ newPw: '', confirmPw: '' });
    } catch (e) {
      showToast(e.message || t('pwErr'), 'error');
    } finally {
      setPwSaving(false);
    }
  };

  const medications = medical?.medications || [];

  if (!patient) {
    return <div className="pp-loading">Loading profile…</div>;
  }

  return (
    <div className="pp-profile">
      <div>
        <h1 className="pp-page-title">{t('title')}</h1>
        <p className="pp-page-sub">{t('sub')}</p>
      </div>

      {/* ── Active Offers Banner ── */}
      {activeOffers.length > 0 && (
        <div style={{ marginBottom: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Tag size={14} color="#f59e0b" />
            </div>
            <span style={{ fontSize: '15px', fontWeight: 700, color: '#f59e0b' }}>{t('offersTitle')}</span>
          </div>
          <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '6px' }}>
            {activeOffers.map(offer => {
              const discounted = (Number(offer.ServicePrice) * (1 - Number(offer.DiscountPercent) / 100)).toFixed(2);
              return (
                <div key={offer.OfferID} style={{ minWidth: '210px', maxWidth: '240px', flexShrink: 0, background: 'linear-gradient(135deg, rgba(245,158,11,0.1) 0%, rgba(245,158,11,0.04) 100%)', border: '1px solid rgba(245,158,11,0.28)', borderRadius: '14px', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'rgba(245,158,11,0.2)', color: '#f59e0b', fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '999px', border: '1px solid rgba(245,158,11,0.35)' }}>
                      <Percent size={9} />
                      {offer.DiscountPercent}{t('offOff')}
                    </span>
                  </div>
                  {/* Service name */}
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary, #f1f5f9)', lineHeight: 1.3 }}>{offer.ServiceName}</div>
                  {/* Pricing */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#64748b', textDecoration: 'line-through' }}>{Number(offer.ServicePrice).toFixed(2)} Dhs</span>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#f59e0b' }}>{discounted} Dhs</span>
                  </div>
                  {/* End date */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#94a3b8' }}>
                    <Calendar size={11} />
                    {t('offUntil')} {offer.EndAt}
                  </div>
                  {/* Description */}
                  {offer.Description && (
                    <div style={{ fontSize: '11.5px', color: '#94a3b8', lineHeight: 1.5, borderTop: '1px solid rgba(245,158,11,0.15)', paddingTop: '6px' }}>
                      {offer.Description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Read-only info ── */}
      <div className="pp-card">
        <h2 className="pp-card-title">{t('info')}</h2>
        <div className="pp-info-grid">
          <div className="pp-info-field">
            <span className="pp-info-label">{t('fullName')}</span>
            <span className="pp-info-value">{patient.FullName || '—'}</span>
          </div>
          <div className="pp-info-field">
            <span className="pp-info-label">{t('username')}</span>
            <span className="pp-info-value">{patient.Username || '—'}</span>
          </div>
          <div className="pp-info-field">
            <span className="pp-info-label">{t('dob')}</span>
            <span className="pp-info-value">
              {patient.DateOfBirth ? `${formatDate(patient.DateOfBirth)} (${getAge(patient.DateOfBirth)})` : '—'}
            </span>
          </div>
          <div className="pp-info-field">
            <span className="pp-info-label">{t('city')}</span>
            <span className="pp-info-value">
              {cities.find(c => c.CityID === patient.CityID)?.Name || patient.CityName || '—'}
            </span>
          </div>
          <div className="pp-info-field">
            <span className="pp-info-label">{t('gender')}</span>
            <span className="pp-info-value">{patient.Gender || '—'}</span>
          </div>
        </div>
      </div>

      {/* ── Edit form ── */}
      <div className="pp-card">
        <div className="pp-edit-header">
          <span className="pp-edit-title">{t('edit')}</span>
          <button className="pp-edit-toggle" onClick={() => { setEditing(e => !e); setUsernameErr(''); }}>
            {editing ? t('cancel') : t('edit')}
          </button>
        </div>

        {editing && (
          <>
            <div className="pp-form-grid">
              <div className="pp-form-group">
                <label className="pp-form-label">{t('fullName')}</label>
                <input
                  className="pp-form-input"
                  value={form.FullName}
                  onChange={e => setForm(f => ({ ...f, FullName: e.target.value }))}
                />
              </div>
              <div className="pp-form-group">
                <label className="pp-form-label">{t('username')}</label>
                <input
                  className={`pp-form-input${usernameErr ? ' pp-input-err' : ''}`}
                  value={form.Username}
                  onChange={e => { setForm(f => ({ ...f, Username: e.target.value })); setUsernameErr(''); }}
                />
                {usernameErr && <span className="pp-field-err">{usernameErr}</span>}
              </div>
              <div className="pp-form-group">
                <label className="pp-form-label">{t('dob')}</label>
                <input
                  className="pp-form-input"
                  type="date"
                  value={form.DateOfBirth}
                  onChange={e => setForm(f => ({ ...f, DateOfBirth: e.target.value }))}
                />
              </div>
              <div className="pp-form-group">
                <label className="pp-form-label">{t('city')}</label>
                <select
                  className="pp-form-select"
                  value={form.CityID}
                  onChange={e => setForm(f => ({ ...f, CityID: e.target.value }))}
                >
                  <option value="">{t('selectCity')}</option>
                  {cities.map(c => (
                    <option key={c.CityID} value={c.CityID}>{c.Name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="pp-form-actions">
              <button className="pp-btn pp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? t('saving') : t('save')}
              </button>
              <button className="pp-btn pp-btn-ghost" onClick={() => { setEditing(false); setUsernameErr(''); }}>
                {t('cancel')}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ── Change Password ── */}
      <div className="pp-card">
        <h2 className="pp-card-title">{t('changePw')}</h2>
        <p className="pp-pw-note">{t('pwNote')}</p>
        <div className="pp-form-grid">
          <div className="pp-form-group">
            <label className="pp-form-label">{t('newPw')}</label>
            <input
              className="pp-form-input"
              type="password"
              value={pwForm.newPw}
              onChange={e => setPwForm(f => ({ ...f, newPw: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
          <div className="pp-form-group">
            <label className="pp-form-label">{t('confirmPw')}</label>
            <input
              className="pp-form-input"
              type="password"
              value={pwForm.confirmPw}
              onChange={e => setPwForm(f => ({ ...f, confirmPw: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
        </div>
        {pwError && <p className="pp-pw-error">{pwError}</p>}
        <div className="pp-form-actions">
          <button
            className="pp-btn pp-btn-primary"
            onClick={handlePasswordSave}
            disabled={pwSaving || !pwForm.newPw || !pwForm.confirmPw}
          >
            {pwSaving ? t('savingPw') : t('savePw')}
          </button>
        </div>
      </div>

      {/* ── Medications (read-only) ── */}
      <div className="pp-card">
        <h2 className="pp-card-title">{t('meds')}</h2>
        {medications.length === 0 ? (
          <span className="pp-no-meds">{t('noMeds')}</span>
        ) : (
          <div className="pp-med-tags">
            {medications.map((m, i) => (
              <span key={i} className="pp-med-tag">{m.Name || m.MedicationName || m}</span>
            ))}
          </div>
        )}
      </div>

      {/* ── Dental Chart ── */}
      <div className="pp-card">
        <h2 className="pp-card-title">{t('chart')}</h2>
        {!dentalData ? (
          <div className="pp-chart-loading">{t('loadingChart')}</div>
        ) : (
          <PatientToothChart
            diagnoses={dentalData.diagnoses}
            treatments={dentalData.treatments}
          />
        )}
      </div>

      {toast && (
        <div className={`pp-toast ${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  );
}
