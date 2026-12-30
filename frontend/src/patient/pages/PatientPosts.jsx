import React, { useState, useEffect } from 'react';
import { X, Newspaper, ExternalLink } from 'lucide-react';
import { useThemeLang } from '../../context/ThemeLangContext';
import { getPosts, API_URL } from '../../services/api';
import socket from '../../services/socket';
import './PatientPosts.css';

const L = {
  en: {
    title: 'Explore', sub: 'Clinic articles and news.',
    search: 'Search posts…', noPosts: 'No posts available.', visitLink: 'Visit Link',
  },
  fr: {
    title: 'Explorer', sub: 'Articles et actualités de la clinique.',
    search: 'Rechercher…', noPosts: 'Aucune publication disponible.', visitLink: 'Voir le lien',
  },
  ar: {
    title: 'استكشف', sub: 'مقالات وأخبار العيادة.',
    search: 'ابحث…', noPosts: 'لا توجد منشورات.', visitLink: 'فتح الرابط',
  },
};

function resolveMedia(url) {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${API_URL}${url}`;
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PatientPosts() {
  const { lang } = useThemeLang();
  const t = (k) => (L[lang] || L.en)[k];

  const [posts,    setPosts]    = useState([]);
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getPosts().then(p => setPosts(p || [])).catch(console.error);
  }, []);

  useEffect(() => {
    const reload = () => getPosts().then(p => setPosts(p || [])).catch(console.error);
    socket.on('posts:changed', reload);
    return () => {
      socket.off('posts:changed', reload);
    };
  }, []);

  const filtered = posts.filter(p =>
    !search || p.Title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pposts-wrap">
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="pp-page-title">{t('title')}</h1>
          <p className="pp-page-sub">{t('sub')}</p>
        </div>
        <input
          className="pposts-search"
          placeholder={t('search')}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="pposts-empty">{t('noPosts')}</div>
      ) : (
        <div className="pposts-grid">
          {filtered.map((post, i) => {
            const img = resolveMedia(post.MediaPhoto);
            return (
              <div
                key={post.PostID}
                className="pposts-card"
                style={{ animationDelay: `${i * 60}ms` }}
                onClick={() => setSelected(post)}
              >
                <div className="pposts-card-img-wrap">
                  {img
                    ? <img src={img} alt={post.Title} className="pposts-card-img" onError={e => { e.currentTarget.parentElement.style.display = 'none'; }} />
                    : <div className="pposts-card-no-img"><Newspaper size={36} /></div>
                  }
                </div>
                <div className="pposts-card-body">
                  <div className="pposts-card-title">{post.Title}</div>
                  {post.Description && (
                    <div className="pposts-card-desc">{post.Description}</div>
                  )}
                  <div className="pposts-card-footer">
                    {post.SpecialityName && (
                      <span className="pposts-card-spec">{post.SpecialityName}</span>
                    )}
                    {post.CreatedAt && (
                      <span className="pposts-card-date">{formatDate(post.CreatedAt)}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Post Detail Modal */}
      {selected && (
        <div className="pposts-modal-overlay" onClick={() => setSelected(null)}>
          <div className="pposts-modal" onClick={e => e.stopPropagation()}>
            {resolveMedia(selected.MediaPhoto) && (
              <div className="pposts-modal-img-wrap">
                <img
                  src={resolveMedia(selected.MediaPhoto)}
                  alt={selected.Title}
                  className="pposts-modal-img"
                  onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
                />
              </div>
            )}
            <div className="pposts-modal-body">
              <div className="pposts-modal-header">
                <div className="pposts-modal-title">{selected.Title}</div>
                <button className="pposts-modal-close" onClick={() => setSelected(null)}>
                  <X size={18} />
                </button>
              </div>

              {(selected.SpecialityName || selected.CreatedAt) && (
                <div className="pposts-modal-meta">
                  {selected.SpecialityName && (
                    <span className="pposts-modal-spec">{selected.SpecialityName}</span>
                  )}
                  {selected.CreatedAt && (
                    <span className="pposts-modal-date">{formatDate(selected.CreatedAt)}</span>
                  )}
                </div>
              )}

              {selected.Description && (
                <p className="pposts-modal-desc">{selected.Description}</p>
              )}

              {resolveMedia(selected.MediaVideo) && (
                <div className="pposts-modal-video-wrap">
                  <video
                    src={resolveMedia(selected.MediaVideo)}
                    controls
                    className="pposts-modal-video"
                  />
                </div>
              )}

              {selected.MediaLink && (
                <a
                  href={selected.MediaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="pposts-modal-link"
                >
                  <ExternalLink size={14} />
                  {t('visitLink')}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
