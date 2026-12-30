import React, { useState, useEffect } from 'react';
import { X, Stethoscope } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getServices, getServiceCategories, API_URL } from '../../services/api';
import { renderCatalogIcon } from '../../utils/dentalUtils';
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

  useEffect(() => {
    Promise.all([getServices(), getServiceCategories()])
      .then(([s, c]) => { setServices(s || []); setCategories(c || []); })
      .catch(console.error);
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
                style={{ animationDelay: `${i * 55}ms` }}
                onClick={() => setSelected(s)}
              >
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
                      <span className="pps-card-price">${Number(s.Price).toFixed(2)}</span>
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
                  <span className="pps-modal-price">${Number(selected.Price).toFixed(2)}</span>
                )}
              </div>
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
