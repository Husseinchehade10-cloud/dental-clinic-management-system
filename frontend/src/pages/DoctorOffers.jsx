import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import {
  Tag, Plus, Calendar, Percent, Edit2, Trash2,
  Mic, MicOff, X, Check, AlertCircle
} from 'lucide-react';
import { useThemeLang } from '../context/ThemeLangContext';
import { API_URL, getAuthHeaders } from '../services/api';
import socket from '../services/socket';

const BACKEND_URL = API_URL;

const DoctorOffers = () => {
  const { lang } = useThemeLang();

  const [offers, setOffers] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const [showForm, setShowForm] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [formData, setFormData] = useState({
    ServicesID: '',
    selectedCategoryId: null,
    DiscountPercent: '',
    StartAt: '',
    EndAt: '',
    Description: '',
  });
  const [formService, setFormService] = useState(null);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    const handleChanged = () => fetchAll();
    socket.on('offers:changed', handleChanged);
    socket.on('services:changed', handleChanged);
    return () => {
      socket.off('offers:changed', handleChanged);
      socket.off('services:changed', handleChanged);
    };
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [offersRes, servicesRes] = await Promise.all([
        fetch(`${BACKEND_URL}/offers`, { headers: getAuthHeaders() }),
        fetch(`${BACKEND_URL}/services`),
      ]);
      if (offersRes.ok) setOffers(await offersRes.json());
      if (servicesRes.ok) setServices(await servicesRes.json());
    } catch {}
    setLoading(false);
  };

  const categories = [...new Map(
    services.filter(s => s.CategoryID).map(s => [
      s.CategoryID,
      { id: s.CategoryID, name: s.CategoryName, iconPath: s.CategoryIconPath }
    ])
  ).values()];

  const filteredOffers = offers.filter(o => {
    if (filterStatus === 'active')  return o.Status === 'Active';
    if (filterStatus === 'expired') return o.Status === 'Expired';
    return true;
  });

  const newPrice = formService && formData.DiscountPercent !== ''
    ? Math.max(0, formService.Price - (formService.Price * Number(formData.DiscountPercent) / 100))
    : null;

  const activeCount  = offers.filter(o => o.Status === 'Active').length;
  const expiredCount = offers.filter(o => o.Status === 'Expired').length;

  const openAddForm = () => {
    setEditingOffer(null);
    setFormData({ ServicesID: '', selectedCategoryId: null, DiscountPercent: '', StartAt: '', EndAt: '', Description: '' });
    setFormService(null);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (offer) => {
    setEditingOffer(offer);
    const srv = services.find(s => String(s.ServicesID) === String(offer.ServicesID));
    setFormService(srv || null);
    setFormData({
      ServicesID:        String(offer.ServicesID),
      selectedCategoryId: srv?.CategoryID || null,
      DiscountPercent:   String(offer.DiscountPercent),
      StartAt:           offer.StartAt ? offer.StartAt.split('T')[0] : '',
      EndAt:             offer.EndAt   ? offer.EndAt.split('T')[0]   : '',
      Description:       offer.Description || '',
    });
    setFormError('');
    setShowForm(true);
  };

  const handleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition is not supported in this browser.'); return; }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const recognition = new SR();
    recognition.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setFormData(p => ({ ...p, Description: (p.Description ? p.Description + ' ' : '') + transcript }));
    };
    recognition.onend  = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const handleFormSubmit = async () => {
    setFormError('');
    if (!formData.ServicesID) {
      setFormError(lang === 'fr' ? 'Veuillez sélectionner un service.' : 'Please select a service.');
      return;
    }
    const pct = Number(formData.DiscountPercent);
    if (!formData.DiscountPercent || pct <= 0 || pct > 100) {
      setFormError(lang === 'fr' ? 'La réduction doit être entre 1 et 100.' : 'Discount must be between 1 and 100.');
      return;
    }
    if (!formData.StartAt || !formData.EndAt) {
      setFormError(lang === 'fr' ? 'Les dates de début et de fin sont requises.' : 'Start and End dates are required.');
      return;
    }
    if (new Date(formData.EndAt) < new Date(formData.StartAt)) {
      setFormError(lang === 'fr' ? 'La date de fin ne peut pas être avant la date de début.' : 'End date cannot be before start date.');
      return;
    }

    setFormLoading(true);
    try {
      const body = {
        ServicesID:      Number(formData.ServicesID),
        DiscountPercent: pct,
        StartAt:         formData.StartAt,
        EndAt:           formData.EndAt,
        Description:     formData.Description || null,
      };
      const url    = editingOffer ? `${BACKEND_URL}/offers/${editingOffer.OfferID}` : `${BACKEND_URL}/offers`;
      const method = editingOffer ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowForm(false);
        await fetchAll();
      } else {
        const data = await res.json();
        setFormError(data.message || (lang === 'fr' ? 'Échec de la sauvegarde.' : 'Failed to save offer.'));
      }
    } catch {
      setFormError(lang === 'fr' ? 'Erreur réseau. Réessayez.' : 'Network error. Please try again.');
    }
    setFormLoading(false);
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${BACKEND_URL}/offers/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (res.ok) { setDeletingId(null); await fetchAll(); }
    } catch {}
  };

  const formatDate = (d) => {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // ─────────────────────────── render ───────────────────────────
  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0d0e12', overflow: 'hidden' }}>
      <Sidebar />

      <main style={{ flex: 1, overflow: 'auto', padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.3px' }}>
              {lang === 'fr' ? 'Offres' : 'Offers'}
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#64748b' }}>
              {lang === 'fr' ? 'Gérez les offres de réduction sur les services' : 'Manage service discount offers'}
            </p>
          </div>
          <button
            onClick={openAddForm}
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 16px', background: '#3b82f6', border: 'none', borderRadius: '10px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.background = '#2563eb'}
            onMouseLeave={e => e.currentTarget.style.background = '#3b82f6'}
          >
            <Plus size={15} />
            {lang === 'fr' ? 'Ajouter une offre' : 'Add Offer'}
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {[
            { label: lang === 'fr' ? 'Total' : 'Total',    value: offers.length, color: '#3b82f6' },
            { label: lang === 'fr' ? 'Actives' : 'Active',  value: activeCount,   color: '#22c55e' },
            { label: lang === 'fr' ? 'Expirées' : 'Expired', value: expiredCount,  color: '#ef4444' },
          ].map(stat => (
            <div key={stat.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '12px', padding: '14px 20px', minWidth: '90px' }}>
              <div style={{ fontSize: '22px', fontWeight: 700, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {['all', 'active', 'expired'].map(f => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              style={{ padding: '6px 14px', borderRadius: '8px', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer', background: filterStatus === f ? 'rgba(59,130,246,0.18)' : 'rgba(255,255,255,0.04)', color: filterStatus === f ? '#93c5fd' : '#64748b', transition: 'all 0.15s' }}
            >
              {f === 'all' ? (lang === 'fr' ? 'Toutes' : 'All') : f === 'active' ? (lang === 'fr' ? 'Actives' : 'Active') : (lang === 'fr' ? 'Expirées' : 'Expired')}
            </button>
          ))}
        </div>

        {/* Offers grid */}
        {loading ? (
          <div style={{ color: '#64748b', textAlign: 'center', paddingTop: '40px' }}>Loading…</div>
        ) : filteredOffers.length === 0 ? (
          <div style={{ color: '#64748b', textAlign: 'center', paddingTop: '60px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <Tag size={36} color="#334155" />
            <span style={{ fontSize: '14px' }}>{lang === 'fr' ? 'Aucune offre trouvée' : 'No offers found'}</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '14px' }}>
            {filteredOffers.map(offer => (
              <div key={offer.OfferID}
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative', overflow: 'hidden' }}>

                {/* Status badge */}
                <div style={{ position: 'absolute', top: '14px', right: '14px', padding: '3px 9px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, background: offer.Status === 'Active' ? 'rgba(34,197,94,0.15)' : 'rgba(100,116,139,0.15)', color: offer.Status === 'Active' ? '#22c55e' : '#64748b', border: `1px solid ${offer.Status === 'Active' ? 'rgba(34,197,94,0.25)' : 'rgba(100,116,139,0.2)'}` }}>
                  {offer.Status === 'Active' ? (lang === 'fr' ? 'Active' : 'Active') : (lang === 'fr' ? 'Expirée' : 'Expired')}
                </div>

                {/* Service info */}
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9', marginBottom: '3px', paddingRight: '60px' }}>{offer.ServiceName}</div>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>{offer.CategoryName}</div>
                </div>

                {/* Pricing */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '12px', color: '#64748b', textDecoration: 'line-through' }}>
                    {Number(offer.ServicePrice).toFixed(2)} Dhs
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#f59e0b' }}>
                    {(Number(offer.ServicePrice) - (Number(offer.ServicePrice) * offer.DiscountPercent / 100)).toFixed(2)} Dhs
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '12px', fontWeight: 700, color: '#22c55e', background: 'rgba(34,197,94,0.1)', padding: '2px 8px', borderRadius: '999px' }}>
                    <Percent size={10} />
                    {offer.DiscountPercent}% off
                  </span>
                </div>

                {/* Dates */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#64748b' }}>
                  <Calendar size={12} />
                  {formatDate(offer.StartAt)} → {formatDate(offer.EndAt)}
                </div>

                {/* Description */}
                {offer.Description && (
                  <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.5', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '8px 10px', borderLeft: '2px solid rgba(59,130,246,0.3)' }}>
                    {offer.Description}
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '4px' }}>
                  <button
                    onClick={() => openEditForm(offer)}
                    style={{ flex: 1, padding: '7px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '8px', color: '#60a5fa', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', transition: 'all 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.18)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                  >
                    <Edit2 size={13} />
                    {lang === 'fr' ? 'Modifier' : 'Edit'}
                  </button>
                  <button
                    onClick={() => setDeletingId(offer.OfferID)}
                    style={{ padding: '7px 10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.18)', borderRadius: '8px', color: '#f87171', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.15)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Add/Edit modal ── */}
      {showForm && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <div style={{ background: '#13151e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflow: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Modal header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#f1f5f9' }}>
                {editingOffer ? (lang === 'fr' ? "Modifier l'offre" : 'Edit Offer') : (lang === 'fr' ? 'Nouvelle offre' : 'New Offer')}
              </h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}>
                <X size={18} />
              </button>
            </div>

            {/* Step 1: Category */}
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'block', marginBottom: '10px' }}>
                {lang === 'fr' ? '1. Catégorie' : '1. Category'}
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {categories.map(cat => {
                  const isSel = formData.selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => { setFormData(p => ({ ...p, selectedCategoryId: cat.id, ServicesID: '' })); setFormService(null); }}
                      style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '8px 13px', borderRadius: '10px', border: `1.5px solid ${isSel ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`, background: isSel ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)', color: isSel ? '#93c5fd' : '#94a3b8', fontSize: '12px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s' }}
                      onMouseEnter={e => { if (!isSel) { e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'; e.currentTarget.style.background = 'rgba(59,130,246,0.06)'; } }}
                      onMouseLeave={e => { if (!isSel) { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; } }}
                    >
                      {cat.iconPath && (
                        <img src={`${BACKEND_URL}${cat.iconPath}`} alt="" style={{ width: '16px', height: '16px', objectFit: 'contain' }} onError={e => { e.currentTarget.style.display = 'none'; }} />
                      )}
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Service */}
            {formData.selectedCategoryId && (
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'block', marginBottom: '10px' }}>
                  {lang === 'fr' ? '2. Service' : '2. Service'}
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {services.filter(s => s.CategoryID === formData.selectedCategoryId).map(s => {
                    const isSel = formData.ServicesID === String(s.ServicesID);
                    return (
                      <button
                        key={s.ServicesID}
                        onClick={() => { setFormData(p => ({ ...p, ServicesID: String(s.ServicesID) })); setFormService(s); }}
                        style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', padding: '10px 13px', borderRadius: '10px', border: `1.5px solid ${isSel ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`, background: isSel ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)', cursor: 'pointer', transition: 'all 0.15s', textAlign: 'left', minWidth: '130px' }}
                        onMouseEnter={e => { if (!isSel) { e.currentTarget.style.borderColor = 'rgba(59,130,246,0.4)'; e.currentTarget.style.background = 'rgba(59,130,246,0.06)'; } }}
                        onMouseLeave={e => { if (!isSel) { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; } }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: 600, color: isSel ? '#93c5fd' : '#f1f5f9' }}>{s.Name}</span>
                        {s.Price > 0 && <span style={{ fontSize: '11px', color: '#fbbf24', marginTop: '2px' }}>{Number(s.Price).toFixed(2)} Dhs</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Details — shown only after a service is selected */}
            {formService && (
              <>
                {/* Service summary card */}
                <div style={{ background: 'rgba(59,130,246,0.07)', border: '1px solid rgba(59,130,246,0.18)', borderRadius: '10px', padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9' }}>{formService.Name}</div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{formService.CategoryName}</div>
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#fbbf24' }}>{Number(formService.Price).toFixed(2)} Dhs</div>
                </div>

                {/* Discount + new price */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '7px' }}>
                      {lang === 'fr' ? 'Réduction (%)' : 'Discount (%)'}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        step="1"
                        value={formData.DiscountPercent}
                        onChange={e => setFormData(p => ({ ...p, DiscountPercent: e.target.value }))}
                        placeholder="0"
                        style={{ width: '100%', boxSizing: 'border-box', padding: '10px 32px 10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#f1f5f9', fontSize: '14px', fontWeight: 700, outline: 'none' }}
                      />
                      <Percent size={13} color="#64748b" style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '7px' }}>
                      {lang === 'fr' ? 'Nouveau prix' : 'New Price'}
                    </label>
                    <div style={{ padding: '10px 12px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '9px', fontSize: '14px', fontWeight: 700, color: '#f59e0b', minHeight: '42px', display: 'flex', alignItems: 'center' }}>
                      {newPrice !== null ? `${newPrice.toFixed(2)} Dhs` : '—'}
                    </div>
                  </div>
                </div>

                {/* Dates */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '7px' }}>
                      {lang === 'fr' ? 'Date de début' : 'Start Date'}
                    </label>
                    <input
                      type="date"
                      value={formData.StartAt}
                      onChange={e => setFormData(p => ({ ...p, StartAt: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#f1f5f9', fontSize: '13px', outline: 'none', colorScheme: 'dark' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '7px' }}>
                      {lang === 'fr' ? 'Date de fin' : 'End Date'}
                    </label>
                    <input
                      type="date"
                      value={formData.EndAt}
                      min={formData.StartAt || undefined}
                      onChange={e => setFormData(p => ({ ...p, EndAt: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#f1f5f9', fontSize: '13px', outline: 'none', colorScheme: 'dark' }}
                    />
                  </div>
                </div>

                {/* Description + voice */}
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '7px' }}>
                    {lang === 'fr' ? 'Description (optionnel)' : 'Description (optional)'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <textarea
                      value={formData.Description}
                      onChange={e => setFormData(p => ({ ...p, Description: e.target.value }))}
                      placeholder={lang === 'fr' ? "Décrivez l'offre…" : 'Describe the offer…'}
                      rows={3}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 42px 10px 12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#f1f5f9', fontSize: '13px', outline: 'none', resize: 'vertical', fontFamily: 'inherit', lineHeight: '1.5' }}
                    />
                    <button
                      type="button"
                      onClick={handleVoice}
                      title={isListening ? 'Stop recording' : 'Voice input'}
                      style={{ position: 'absolute', right: '8px', top: '8px', background: isListening ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)', border: `1px solid ${isListening ? 'rgba(239,68,68,0.4)' : 'rgba(255,255,255,0.12)'}`, borderRadius: '7px', padding: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      {isListening ? <MicOff size={14} color="#f87171" /> : <Mic size={14} color="#94a3b8" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Error */}
            {formError && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 13px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '9px', color: '#f87171', fontSize: '13px' }}>
                <AlertCircle size={14} />
                {formError}
              </div>
            )}

            {/* Buttons */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowForm(false)}
                style={{ padding: '9px 18px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#94a3b8', fontSize: '13px', cursor: 'pointer' }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                onClick={handleFormSubmit}
                disabled={formLoading || !formService}
                style={{ padding: '9px 18px', background: formLoading || !formService ? 'rgba(59,130,246,0.4)' : '#3b82f6', border: 'none', borderRadius: '9px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: formLoading || !formService ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                {formLoading ? '…' : <Check size={14} />}
                {editingOffer ? (lang === 'fr' ? 'Enregistrer' : 'Save') : (lang === 'fr' ? "Créer l'offre" : 'Create Offer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirm ── */}
      {deletingId && (
        <div
          onClick={e => { if (e.target === e.currentTarget) setDeletingId(null); }}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)', zIndex: 1001, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <div style={{ background: '#13151e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '14px', padding: '24px', maxWidth: '340px', width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9' }}>
              {lang === 'fr' ? "Supprimer l'offre ?" : 'Delete this offer?'}
            </div>
            <div style={{ fontSize: '13px', color: '#94a3b8' }}>
              {lang === 'fr' ? 'Cette action est irréversible.' : 'This action cannot be undone.'}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                onClick={() => setDeletingId(null)}
                style={{ padding: '8px 18px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '9px', color: '#94a3b8', fontSize: '13px', cursor: 'pointer' }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                onClick={() => handleDelete(deletingId)}
                style={{ padding: '8px 18px', background: '#ef4444', border: 'none', borderRadius: '9px', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {lang === 'fr' ? 'Supprimer' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorOffers;