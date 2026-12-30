import React, { useState, useEffect } from 'react';
import { X, Stethoscope, Percent, Calendar } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getServices, getServiceCategories, getActiveOffers, API_URL } from '../../services/api';
import { renderCatalogIcon } from '../../utils/dentalUtils';
import socket from '../../services/socket';
import './PatientServices.css';

const L = {
  en: {
    title: 'Services', sub: 'All clinic services.', all: 'All',
    noServices: 'No services available.', price: 'Price', category: 'Category',
  },
  fr: {
    title: 'Services', sub: 'Tous les services de la clinique.', all: 'Tout',
    noServices: 'Aucun service disponible.', price: 'Prix', category: 'Catégorie',
  },
  ar: {
    title: 'الخدمات', sub: 'جميع خدمات العيادة.', all: 'الكل',
    noServices: 'لا توجد خدمات.', price: 'السعر', category: 'الفئة',
  },
};

export default function PatientServices() {
  const { lang } = useThemeLang();
  const t = (k) => (L[lang] || L.en)[k];

  const [services,   setServices]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCat,  setActiveCat]  = useState('all');
  const [selected,   setSelected]   = useState(null);
  const [offersMap,  setOffersMap]  = useState({});

  useEffect(() => {
    Promise.all([getServices(), getServiceCategories(), getActiveOffers()])
      .then(([s, c, o]) => {
        setServices(s || []);
        setCategories(c || []);
        const map = {};
        (o || []).forEach(off => { map[String(off.ServicesID)] = off; });
        setOffersMap(map);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const reload = () => {
      Promise.all([getServices(), getServiceCategories(), getActiveOffers()])
        .then(([s, c, o]) => {
          setServices(s || []);
          setCategories(c || []);
          const map = {};
          (o || []).forEach(off => { map[String(off.ServicesID)] = off; });
          setOffersMap(map);
        })
        .catch(console.error);
    };
    socket.on('services:changed', reload);
    socket.on('offers:changed', reload);
    return () => {
      socket.off('services:changed', reload);
      socket.off('offers:changed', reload);
    };
  }, []);

  const filtered = activeCat === 'all'
    ? services
    : services.filter(s => String(s.CategoryID) === String(activeCat));

  const getCatName = (id) => categories.find(c => c.CategoryID === id)?.Name || '';

  const resolveIcon = (s) => s.IconPath ? `${API_URL}${s.IconPath}` : null;

  return (
    <div className="pps-wrap">
      <div>
        <h1 className="pp-page-title">{t('title')}</h1>
        <p className="pp-page-sub">{t('sub')}</p>
      </div>

      {/* Category filter */}
      <div className="pps-cats">
        <button
          className={`pps-cat-btn ${activeCat === 'all' ? 'active' : ''}`}
          onClick={() => setActiveCat('all')}
        >
          {t('all')}
        </button>
        {categories.map(c => (
          <button
            key={c.CategoryID}
            className={`pps-cat-btn ${activeCat === String(c.CategoryID) ? 'active' : ''}`}
            onClick={() => setActiveCat(String(c.CategoryID))}
          >
            {c.Name}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="pps-empty">{t('noServices')}</div>
      ) : (
        <div className="pps-grid">
          {filtered.map((s, i) => {
            const imgSrc = resolveIcon(s);
            return (
              <div
                key={s.ServicesID}
                className="pps-card"
                style={{ animationDelay: `${i * 55}ms`, position: 'relative' }}
                onClick={() => setSelected(s)}
              >
                {offersMap[String(s.ServicesID)] && (
                  <div style={{ position:'absolute', top:'10px', right:'10px', display:'flex', alignItems:'center', gap:'3px', background:'rgba(245,158,11,0.18)', color:'#f59e0b', fontSize:'10px', fontWeight:800, padding:'3px 8px', borderRadius:'999px', border:'1px solid rgba(245,158,11,0.35)', zIndex:1, pointerEvents:'none' }}>
                    <Percent size={9} />
                    {offersMap[String(s.ServicesID)].DiscountPercent}% off
                  </div>
                )}
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={s.Name}
                    className="pps-card-img"
                    onError={e => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : s.Icon ? (
                  <div className="pps-card-icon-wrap">
                    <div className="pps-card-icon">
                      {renderCatalogIcon(s, 'service', 24)}
                    </div>
                  </div>
                ) : (
                  <div className="pps-card-placeholder">
                    <Stethoscope size={38} />
                  </div>
                )}
                <div className="pps-card-body">
                  <div className="pps-card-name">{s.Name}</div>
                  {s.Description && (
                    <div className="pps-card-desc">{s.Description}</div>
                  )}
                  <div className="pps-card-meta">
                    {s.CategoryID && (
                      <span className="pps-card-cat">{getCatName(s.CategoryID)}</span>
                    )}
                    {s.Price != null && s.Price !== '' && (
                      offersMap[String(s.ServicesID)] ? (
                        <span style={{ display:'flex', alignItems:'center', gap:'5px', flexWrap:'wrap' }}>
                          <span style={{ textDecoration:'line-through', color:'#94a3b8', fontSize:'11px' }}>{Number(s.Price).toFixed(2)} Dhs</span>
                          <span className="pps-card-price" style={{ color:'#f59e0b' }}>
                            {(Number(s.Price) * (1 - offersMap[String(s.ServicesID)].DiscountPercent / 100)).toFixed(2)} Dhs
                          </span>
                        </span>
                      ) : (
                        <span className="pps-card-price">{Number(s.Price).toFixed(2)} Dhs</span>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Service Detail Modal */}
      {selected && (
        <div className="pps-modal-overlay" onClick={() => setSelected(null)}>
          <div className="pps-modal" onClick={e => e.stopPropagation()}>
            {resolveIcon(selected) ? (
              <img
                src={resolveIcon(selected)}
                alt={selected.Name}
                className="pps-modal-img"
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div className="pps-modal-icon-banner">
                {renderCatalogIcon(selected, 'service', 48)}
              </div>
            )}
            <div className="pps-modal-body">
              <div className="pps-modal-header">
                <div className="pps-modal-title">{selected.Name}</div>
                <button className="pps-modal-close" onClick={() => setSelected(null)}>
                  <X size={18} />
                </button>
              </div>
              <div className="pps-modal-meta">
                {selected.CategoryID && (
                  <span className="pps-card-cat">{getCatName(selected.CategoryID)}</span>
                )}
                {selected.Price != null && selected.Price !== '' && (
                  offersMap[String(selected.ServicesID)] ? (
                    <span style={{ display:'flex', alignItems:'center', gap:'6px', flexWrap:'wrap' }}>
                      <span style={{ textDecoration:'line-through', color:'#94a3b8', fontSize:'13px' }}>{Number(selected.Price).toFixed(2)} Dhs</span>
                      <span className="pps-modal-price" style={{ color:'#f59e0b' }}>
                        {(Number(selected.Price) * (1 - offersMap[String(selected.ServicesID)].DiscountPercent / 100)).toFixed(2)} Dhs
                      </span>
                      <span style={{ display:'flex', alignItems:'center', gap:'3px', background:'rgba(245,158,11,0.15)', color:'#f59e0b', fontSize:'11px', fontWeight:700, padding:'2px 8px', borderRadius:'999px', border:'1px solid rgba(245,158,11,0.3)' }}>
                        <Percent size={10} />
                        {offersMap[String(selected.ServicesID)].DiscountPercent}% off
                      </span>
                    </span>
                  ) : (
                    <span className="pps-modal-price">{Number(selected.Price).toFixed(2)} Dhs</span>
                  )
                )}
              </div>
              {offersMap[String(selected.ServicesID)] && (
                <div style={{ display:'flex', alignItems:'center', gap:'5px', fontSize:'12px', color:'#94a3b8', marginTop:'6px' }}>
                  <Calendar size={12} />
                  {lang === 'ar' ? 'حتى' : lang === 'fr' ? "Jusqu'au" : 'Valid until'} {offersMap[String(selected.ServicesID)].EndAt}
                </div>
              )}
              {offersMap[String(selected.ServicesID)]?.Description && (
                <div style={{ marginTop:'8px', fontSize:'12px', color:'#94a3b8', lineHeight:1.5, background:'rgba(245,158,11,0.06)', borderRadius:'8px', padding:'8px 10px', borderLeft:'2px solid rgba(245,158,11,0.3)' }}>
                  {offersMap[String(selected.ServicesID)].Description}
                </div>
              )}
              {selected.Description && (
                <p className="pps-modal-desc">{selected.Description}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
