import React, { useState, useEffect, useRef } from 'react';
import '../styles/DoctorPosts.css';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useThemeLang } from '../context/ThemeLangContext';
import { 
  getPosts, 
  createPost, 
  updatePost, 
  deletePost, 
  getSpecialtiesList, 
  uploadPostPhotoAPI, 
  uploadPostVideoAPI,
  getDoctorProfile
} from '../services/api';
import socket from '../services/socket';
import { 
  Newspaper, 
  Plus, 
  Trash2, 
  Edit3, 
  UploadCloud, 
  Link, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Check, 
  AlertCircle, 
  Search, 
  FileText, 
  Loader2, 
  ChevronDown,
  AlignLeft,
  Award,
  ExternalLink,
  Info,
  X
} from 'lucide-react';

const CustomSelect = ({ value, onChange, options, placeholder, zIndexVal = 100 }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const selectedOption = options.find(o => String(o.value) === String(value));

  return (
    <div ref={dropdownRef} className="custom-select-container" style={{ zIndex: isOpen ? 10000 : zIndexVal }}>
      <div 
        className={`custom-select-trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="select-text">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`select-chevron ${isOpen ? 'rotated' : ''}`} size={16} />
      </div>

      {isOpen && (
        <div className="custom-select-dropdown">
          <div className="custom-select-options-wrapper">
            {options.map((opt) => {
              const isSelected = String(opt.value) === String(value);
              return (
                <div
                  key={opt.value}
                  className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={14} className="check-icon" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

const DoctorPosts = () => {
  const { t, theme, lang } = useThemeLang();
  const [posts, setPosts] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSpecialty, setFilterSpecialty] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');

  // Form Drawer State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaPhoto, setMediaPhoto] = useState('');
  const [mediaVideo, setMediaVideo] = useState('');
  const [mediaLink, setMediaLink] = useState('');
  const [specialityId, setSpecialityId] = useState('');

  // Upload Indicators
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  // Confirmations
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fileInputPhotoRef = useRef(null);
  const fileInputVideoRef = useRef(null);

  useEffect(() => {
    fetchData();
    getDoctorProfile()
      .then((data) => {
        if (data) {
          setDoctorName(data.FullName || '');
          setDoctorAvatar(data.Avatar || '');
        }
      })
      .catch((err) => console.error('Failed to fetch doctor profile:', err));
  }, []);

  useEffect(() => {
    const handlePostsChanged = () => fetchData();
    socket.on('posts:changed', handlePostsChanged);
    return () => {
      socket.off('posts:changed', handlePostsChanged);
    };
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [postsData, specsData] = await Promise.all([
        getPosts(),
        getSpecialtiesList()
      ]);
      setPosts(postsData);
      setSpecialties(specsData);
    } catch (error) {
      console.error('Error fetching dashboard posts data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddForm = () => {
    setEditingPostId(null);
    setTitle('');
    setDescription('');
    setMediaPhoto('');
    setMediaVideo('');
    setMediaLink('');
    setSpecialityId(specialties[0]?.SpecialityID || '');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (post) => {
    setEditingPostId(post.PostID);
    setTitle(post.Title || '');
    setDescription(post.Description || '');
    setMediaPhoto(post.MediaPhoto || '');
    setMediaVideo(post.MediaVideo || '');
    setMediaLink(post.MediaLink || '');
    setSpecialityId(post.SpecialityID || '');
    setFormError(null);
    setIsFormOpen(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingPhoto(true);
      setFormError(null);
      const result = await uploadPostPhotoAPI(file);
      setMediaPhoto(result.photoUrl);
    } catch (error) {
      setFormError('Failed to upload photo: ' + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      setUploadingVideo(true);
      setFormError(null);
      const result = await uploadPostVideoAPI(file);
      setMediaVideo(result.videoUrl);
    } catch (error) {
      setFormError('Failed to upload video: ' + error.message);
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!specialityId) {
      setFormError(lang === 'fr' ? 'Veuillez sélectionner une spécialité.' : 'Please select a Speciality.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const payload = {
        Title: title,
        Description: description,
        MediaPhoto: mediaPhoto,
        MediaVideo: mediaVideo,
        MediaLink: mediaLink,
        SpecialityID: Number(specialityId)
      };

      if (editingPostId) {
        await updatePost(editingPostId, payload);
      } else {
        await createPost(payload);
      }

      setIsFormOpen(false);
      setSuccessMsg(editingPostId
        ? (lang === 'fr' ? 'Publication mise à jour !' : 'Post updated!')
        : (lang === 'fr' ? 'Publication créée !' : 'Post created!'));
      setTimeout(() => setSuccessMsg(''), 3500);
      fetchData();
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deletePost(id);
      setConfirmDeleteId(null);
      setSuccessMsg(lang === 'fr' ? 'Publication supprimée !' : 'Post deleted!');
      setTimeout(() => setSuccessMsg(''), 3500);
      fetchData();
    } catch (error) {
      console.error('Error deleting post:', error);
    }
  };

  const filteredPosts = posts.filter(post => {
    const matchesSearch = 
      (post.Title && post.Title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (post.Description && post.Description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesSpecialty = filterSpecialty ? String(post.SpecialityID) === String(filterSpecialty) : true;
    
    return matchesSearch && matchesSpecialty;
  });

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        <div className="portal-content">
          {/* styles moved to DoctorPosts.css */}

      <div className="posts-page-container" style={{ flex: 1 }}>

        {successMsg && (
          <div className="animate-fadeInUp" style={{
            padding: '14px 24px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid #10b981',
            borderRadius: '16px',
            color: '#10b981',
            fontSize: '14px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '24px',
            boxShadow: '0 8px 24px rgba(16, 185, 129, 0.12)'
          }}>
            <Check size={20} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Header Section */}
        <header className="dashboard-header" style={{ marginBottom: '24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
          <div>
            <h2 className="dashboard-heading" style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0, fontSize: '22px', fontWeight: '700', color: 'var(--text-primary)' }}>
              <Newspaper size={22} style={{ color: 'var(--primary-color)' }} />
              <span>{t('managePosts') || 'Manage Posts'}</span>
            </h2>
          </div>

          <button 
            type="button" 
            className="login-btn" 
            onClick={handleOpenAddForm}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              padding: '0 26px', 
              height: '48px', 
              marginTop: 0,
              borderRadius: '14px',
              fontWeight: '600',
              boxShadow: '0 4px 15px rgba(59, 130, 246, 0.25)',
              transition: 'all 0.3s cubic-bezier(0.165, 0.84, 0.44, 1)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(59, 130, 246, 0.25)';
            }}
          >
            <Plus size={18} />
            <span>{t('addPost')}</span>
          </button>
        </header>

        {/* Small stats cards overview */}
        <div className="stat-grid">
          <div className="stat-item">
            <div className="stat-icon-box">
              <Newspaper size={20} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>{posts.length}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'fr' ? 'Total des publications' : 'Total Posts'}</div>
            </div>
          </div>

          <div className="stat-item">
            <div className="stat-icon-box" style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
              <Award size={20} />
            </div>
            <div>
              <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>{specialties.length}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{lang === 'fr' ? 'Spécialités actives' : 'Active Specialties'}</div>
            </div>
          </div>
        </div>

        {/* Search & Filter Section */}
        <div className="premium-filter-bar">
          <div className="search-input-wrapper">
            <input 
              type="text" 
              className="premium-search-input"
              placeholder={lang === 'fr' ? 'Rechercher dans les articles & publications...' : 'Search in articles & posts...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <div className="search-icon-inside">
              <Search size={18} />
            </div>
          </div>

          <div style={{ flex: '0 1 250px', minWidth: '220px' }}>
            <CustomSelect 
              value={filterSpecialty}
              onChange={setFilterSpecialty}
              options={[
                { value: '', label: lang === 'fr' ? 'Toutes les spécialités' : 'All Specialties' },
                ...specialties.map(s => ({ value: s.SpecialityID, label: s.Name }))
              ]}
              placeholder={lang === 'fr' ? 'Filtrer par spécialité' : 'Filter by Specialty'}
              zIndexVal={50}
            />
          </div>
        </div>

        {/* List Grid View */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '260px', gap: '16px' }}>
            <Loader2 size={40} className="animate-spin" style={{ color: 'var(--primary-color)' }} />
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Loading posts...</span>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="settings-card" style={{ padding: '60px 24px', textAlign: 'center', borderRadius: '20px' }}>
            <Newspaper size={50} style={{ color: 'var(--text-secondary)', marginBottom: '16px', opacity: 0.4 }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px' }}>{t('noPosts')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px auto' }}>
              Create your very first informational article or post to showcase on the DCMS network.
            </p>
            <button className="login-btn" onClick={handleOpenAddForm} style={{ margin: '0 auto', display: 'inline-flex', padding: '0 24px', height: '44px', borderRadius: '12px' }}>
              <Plus size={16} style={{ marginRight: '8px' }} />
              {t('addPost')}
            </button>
          </div>
        ) : (
          <div className="posts-grid">
            {filteredPosts.map(post => (
              <article key={post.PostID} className="post-card">
                {/* Visual Cover Box */}
                <div className="card-media-box">
                  {post.MediaPhoto ? (
                    <img 
                      className="card-image"
                      src={post.MediaPhoto} 
                      alt={post.Title} 
                      loading="lazy"
                    />
                  ) : post.MediaVideo ? (
                    <video 
                      className="card-video"
                      src={post.MediaVideo} 
                      controls 
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--text-secondary)' }}>
                      <FileText size={42} style={{ opacity: 0.35 }} />
                      <span style={{ fontSize: '12px', opacity: 0.7 }}>{lang === 'fr' ? 'Aucun média joint' : 'No attached media'}</span>
                    </div>
                  )}

                  {/* Specialty badge */}
                  <div className="specialty-badge">
                    {post.SpecialityName || 'General'}
                  </div>
                </div>

                {/* Content info area */}
                <div className="card-body">
                  <div>
                    <h3 className="card-title">{post.Title || 'Untitled'}</h3>
                    <p className="card-description">{post.Description || 'No description provided.'}</p>

                    {post.MediaLink && (
                      <a 
                        className="card-link-btn"
                        href={post.MediaLink} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                      >
                        <Link size={14} />
                        <span>{lang === 'fr' ? 'Voir le lien' : 'Visit Link'}</span>
                        <ExternalLink size={12} style={{ opacity: 0.6 }} />
                      </a>
                    )}
                  </div>

                  {/* Bottom Action bar */}
                  <div className="card-actions-wrapper">
                    <button 
                      className="card-action-btn-edit"
                      onClick={() => handleOpenEditForm(post)}
                    >
                      <Edit3 size={15} />
                      <span>{lang === 'fr' ? 'Modifier' : 'Edit'}</span>
                    </button>

                    <button 
                      className="card-action-btn-delete"
                      onClick={() => setConfirmDeleteId(post.PostID)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Modern Slide-out Drawer */}
      {isFormOpen && (
        <div className="posts-drawer-overlay" onClick={() => setIsFormOpen(false)}>
          <div className="posts-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div>
              {/* Header inside drawer */}
              <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Newspaper size={20} style={{ color: 'var(--primary-color)' }} />
                  <h2 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '20px', fontWeight: '700' }}>
                    {editingPostId ? t('editPost') : t('addPost')}
                  </h2>
                </div>
                <button 
                  onClick={() => setIsFormOpen(false)}
                  style={{ 
                    background: 'rgba(255,255,255,0.05)', 
                    border: 'none', 
                    color: 'var(--text-secondary)', 
                    cursor: 'pointer', 
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                >
                  <X size={16} />
                </button>
              </header>

              {formError && (
                <div style={{ 
                  padding: '12px 16px', 
                  background: 'rgba(239, 68, 68, 0.08)', 
                  border: '1px solid rgba(239, 68, 68, 0.2)', 
                  borderRadius: '12px', 
                  color: '#ef4444', 
                  fontSize: '13px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  marginBottom: '24px' 
                }}>
                  <AlertCircle size={16} />
                  {formError}
                </div>
              )}

              {/* Form Input fields */}
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '22px' }} id="posts-form">
                
                {/* 1. Title Input */}
                <div className="input-group">
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('postTitle')}</label>
                  <div className="premium-input-container">
                    <input 
                      type="text" 
                      className="premium-input-field" 
                      required 
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Enter a catchy post title..."
                    />
                    <FileText className="premium-input-icon" size={18} />
                  </div>
                </div>

                {/* 2. Description Input */}
                <div className="input-group">
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('postDescription')}</label>
                  <div className="premium-input-container">
                    <textarea 
                      className="premium-textarea-field" 
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Write descriptive content of this post..."
                    />
                    <AlignLeft className="premium-input-icon" size={18} />
                  </div>
                </div>

                {/* 3. Speciality Selector */}
                <div className="input-group" style={{ overflow: 'visible' }}>
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('selectSpeciality')}</label>
                  <div className="premium-input-container" style={{ overflow: 'visible' }}>
                    <CustomSelect 
                      value={specialityId}
                      onChange={setSpecialityId}
                      options={specialties.map(s => ({ value: s.SpecialityID, label: s.Name }))}
                      placeholder="-- Select specialty --"
                      zIndexVal={100}
                    />
                    <Award className="premium-input-icon" size={18} style={{ zIndex: 10 }} />
                  </div>
                </div>

                {/* 4. Photo Upload Area */}
                <div className="input-group">
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('uploadPhotoUrl')}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {mediaPhoto ? (
                      <div className="upload-thumbnail-preview">
                        <img src={mediaPhoto} alt="Thumbnail preview" className="upload-thumbnail-image" />
                        <button 
                          type="button" 
                          className="remove-thumbnail-btn"
                          onClick={() => setMediaPhoto('')}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div 
                        className="upload-dropzone"
                        onClick={() => fileInputPhotoRef.current?.click()}
                      >
                        <input 
                          type="file" 
                          ref={fileInputPhotoRef}
                          accept="image/*" 
                          onChange={handlePhotoUpload} 
                          style={{ display: 'none' }} 
                        />
                        {uploadingPhoto ? (
                          <Loader2 size={24} className="animate-spin" style={{ color: 'var(--primary-color)' }} />
                        ) : (
                          <UploadCloud size={24} className="upload-dropzone-icon" />
                        )}
                        <span className="upload-dropzone-text">
                          {uploadingPhoto ? 'Uploading photo...' : 'Drag & drop image here or browse'}
                        </span>
                      </div>
                    )}
                    
                    {/* Fallback Manual Link */}
                    <div className="premium-input-container">
                      <input 
                        type="text" 
                        className="premium-input-field" 
                        value={mediaPhoto}
                        onChange={(e) => setMediaPhoto(e.target.value)}
                        placeholder="Or enter image link manually (http://...)"
                      />
                      <ImageIcon className="premium-input-icon" size={18} />
                    </div>
                  </div>
                </div>

                {/* 5. Video Upload Area */}
                <div className="input-group">
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('uploadVideoUrl')}</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {mediaVideo ? (
                      <div className="upload-thumbnail-preview" style={{ height: '90px', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)' }}>
                          <VideoIcon size={16} />
                          <span style={{ fontSize: '12px' }}>Video attached</span>
                        </div>
                        <button 
                          type="button" 
                          className="remove-thumbnail-btn"
                          onClick={() => setMediaVideo('')}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div 
                        className="upload-dropzone"
                        onClick={() => fileInputVideoRef.current?.click()}
                      >
                        <input 
                          type="file" 
                          ref={fileInputVideoRef}
                          accept="video/*" 
                          onChange={handleVideoUpload} 
                          style={{ display: 'none' }} 
                        />
                        {uploadingVideo ? (
                          <Loader2 size={24} className="animate-spin" style={{ color: 'var(--primary-color)' }} />
                        ) : (
                          <UploadCloud size={24} className="upload-dropzone-icon" />
                        )}
                        <span className="upload-dropzone-text">
                          {uploadingVideo ? 'Uploading video...' : 'Drag & drop video here or browse'}
                        </span>
                      </div>
                    )}
                    
                    {/* Fallback Manual Link */}
                    <div className="premium-input-container">
                      <input 
                        type="text" 
                        className="premium-input-field" 
                        value={mediaVideo}
                        onChange={(e) => setMediaVideo(e.target.value)}
                        placeholder="Or enter video link manually (http://...)"
                      />
                      <VideoIcon className="premium-input-icon" size={18} />
                    </div>
                  </div>
                </div>

                {/* 6. Media / External Link */}
                <div className="input-group">
                  <label className="input-label" style={{ marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500' }}>{t('mediaLinkUrl')}</label>
                  <div className="premium-input-container">
                    <input 
                      type="text" 
                      className="premium-input-field" 
                      value={mediaLink}
                      placeholder="https://example.com/more-details"
                      onChange={(e) => setMediaLink(e.target.value)}
                    />
                    <Link className="premium-input-icon" size={18} />
                  </div>
                </div>

              </form>
            </div>

            {/* Bottom Actions footer bar */}
            <div style={{ display: 'flex', gap: '16px', marginTop: '36px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
              <button 
                type="button" 
                onClick={() => setIsFormOpen(false)}
                style={{
                  flex: 1,
                  height: '48px',
                  background: 'none',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              
              <button 
                type="submit" 
                form="posts-form"
                disabled={submitting}
                style={{
                  flex: 1,
                  height: '48px',
                  background: 'var(--primary-color)',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  boxShadow: '0 4px 15px rgba(59, 130, 246, 0.25)',
                  transition: 'all 0.2s ease',
                  opacity: submitting ? 0.7 : 1
                }}
                onMouseEnter={(e) => {
                  if (!submitting) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.35)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(59, 130, 246, 0.25)';
                }}
              >
                {submitting ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <Loader2 size={16} className="animate-spin" />
                    <span>{lang === 'fr' ? 'Enregistrement...' : 'Saving...'}</span>
                  </div>
                ) : (lang === 'fr' ? 'Enregistrer' : 'Save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Delete Dialog Modal */}
      {confirmDeleteId && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'overlayFadeIn 0.2s ease'
        }}>
          <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '20px' }}>
            <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '700' }}>{t('deletePost')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>
              {t('confirmDeletePost')}
            </p>
            <div style={{ display: 'flex', gap: '14px' }}>
              <button 
                onClick={() => setConfirmDeleteId(null)}
                style={{
                  flex: 1,
                  height: '42px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                style={{
                  flex: 1,
                  height: '42px',
                  background: '#ef4444',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)'
                }}
              >
                {lang === 'fr' ? 'Supprimer' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
};

export default DoctorPosts;
