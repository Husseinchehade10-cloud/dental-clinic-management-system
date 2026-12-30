import React, { useState, useEffect, useRef } from 'react';
import '../styles/DoctorServices.css';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useThemeLang } from '../context/ThemeLangContext';
import { getDoctorProfile, API_URL } from '../services/api';
import socket from '../services/socket';
import {
  ClipboardList, Plus, Search, Edit2, Trash2, Tag,
  DollarSign, Activity, Stethoscope, Sparkles, AlertTriangle,
  Flame, HeartPulse, Skull, Info, X, Check, Globe, Upload, Image,
  FolderPlus, FileText, ChevronDown, CheckCircle, AlertCircle
} from 'lucide-react';

const API_BASE = `${API_URL}/services`;
const BACKEND_URL = API_URL;

// Dynamic Fallback-aware Category Icon Component
const CategoryIcon = ({ catName, iconPath, size = 20 }) => {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [iconPath]);

  const renderFallback = () => {
    const name = catName ? catName.toLowerCase() : '';
    if (name.includes('consult')) return <Stethoscope size={size} style={{ color: '#818cf8' }} />;
    if (name.includes('endo')) return <Activity size={size} style={{ color: '#38bdf8' }} />;
    if (name.includes('hyg') || name.includes('clean')) return <Sparkles size={size} style={{ color: '#34d399' }} />;
    if (name.includes('ortho') || name.includes('brace')) return <Flame size={size} style={{ color: '#fb7185' }} />;
    if (name.includes('restor')) return <Skull size={size} style={{ color: '#a78bfa' }} />;
    if (name.includes('surg') || name.includes('oral')) return <Activity size={size} style={{ color: '#f87171' }} />;
    return <ClipboardList size={size} style={{ color: '#94a3b8' }} />;
  };

  const isValidPath = iconPath && 
                      typeof iconPath === 'string' && 
                      iconPath.trim() !== '' && 
                      iconPath !== 'null' && 
                      iconPath !== 'undefined';

  if (isValidPath && !hasError) {
    const cleanPath = iconPath.replace(/\\/g, '/');
    const pathWithSlash = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
    const fullUrl = pathWithSlash.startsWith('http') ? pathWithSlash : `${BACKEND_URL}${pathWithSlash}`;
    return (
      <img 
        src={fullUrl} 
        onError={() => setHasError(true)}
        style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', borderRadius: '4px' }} 
        alt={catName || 'category'} 
      />
    );
  }

  return renderFallback();
};

// Dynamic Fallback-aware Item Icon Component
const ItemIcon = ({ iconPath, iconName, color = '#6366f1', size = 20 }) => {
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setHasError(false);
  }, [iconPath]);

  const renderFallback = () => {
    switch (iconName) {
      case 'Stethoscope': return <Stethoscope size={size} style={{ color }} />;
      case 'Sparkles': return <Sparkles size={size} style={{ color }} />;
      case 'HeartPulse': return <HeartPulse size={size} style={{ color }} />;
      case 'Activity': return <Activity size={size} style={{ color }} />;
      case 'Skull': return <Skull size={size} style={{ color }} />;
      case 'Flame': return <Flame size={size} style={{ color }} />;
      case 'AlertTriangle': return <AlertTriangle size={size} style={{ color }} />;
      default: return <ClipboardList size={size} style={{ color }} />;
    }
  };

  const isValidPath = iconPath && 
                      typeof iconPath === 'string' && 
                      iconPath.trim() !== '' && 
                      iconPath !== 'null' && 
                      iconPath !== 'undefined';

  if (isValidPath && !hasError) {
    const cleanPath = iconPath.replace(/\\/g, '/');
    const pathWithSlash = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;
    const fullUrl = pathWithSlash.startsWith('http') ? pathWithSlash : `${BACKEND_URL}${pathWithSlash}`;
    return (
      <img 
        src={fullUrl} 
        alt={iconName || 'icon'}
        onError={() => setHasError(true)}
        style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain' }} 
      />
    );
  }

  return renderFallback();
};

const DoctorServices = () => {
  const { lang, theme } = useThemeLang();
  
  // Custom localization dictionaries
  const dict = {
    en: {
      servicesDiagnoses: "Services & Diagnoses",
      servicesTitle: "Dental Services & Procedures",
      diagnosesTitle: "Clinical Diagnoses Catalog",
      searchServices: "Search service by name or code...",
      searchDiagnoses: "Search diagnosis by name or code...",
      allCategories: "All Categories",
      addService: "Add Service",
      addDiagnosis: "Add Diagnosis",
      editService: "Edit Service",
      editDiagnosis: "Edit Diagnosis",
      serviceName: "Service Name",
      serviceCode: "Service Code",
      price: "Base Price",
      icon: "Select Predefined Icon",
      customIcon: "Or Upload Custom Icon File",
      category: "Service Category",
      newCategory: "Or add new category...",
      addNewCategoryBtn: "Add Category",
      diagnosisName: "Diagnosis Name",
      diagnosisCode: "Diagnosis Code",
      description: "Clinical Description",
      cancel: "Cancel",
      save: "Save",
      deleteConfirm: "Are you sure you want to delete this?",
      noData: "No entries found matching filters.",
      activeServices: "Active Services",
      activeDiagnoses: "Diagnoses Catalog",
      deleteSuccess: "Successfully deleted!",
      createSuccess: "Successfully created!",
      updateSuccess: "Successfully updated!",
      dbError: "Database synchronization error. Please check backend connection.",
      validationError: "Please fill in all required fields.",
      catPlaceholder: "Type custom category name...",
      selectFile: "Choose SVG/PNG Icon File",
      uploading: "Uploading icon...",
      uploadedMsg: "Icon uploaded successfully!",
      serviceCategory: "Service Category",
      clearSelection: "Clear",
      newCategoryCard: "New Category",
      categoryNameLabel: "Category Name",
      categoryNamePlaceholder: "Write category name...",
      categoryIcon: "Category Icon",
      uploadIcon: "Upload Icon",
      manageCategories: "Manage Categories",
      selectIcon: "Select Icon",
      uploadCustomIcon: "Or Upload Custom Icon",
      chooseIconFile: "Choose Icon File",
      customIconPreview: "Custom / Vector Icon",
      iconHintService: "This icon will display on the service card",
      iconHintDiagnosis: "This icon will display on the diagnosis card",
      reset: "Reset",
      loading: "Loading...",
      unassigned: "Unassigned",
      duplicateService: "A service with this name already exists.",
      duplicateDiagnosis: "A diagnosis with this name already exists.",
      duplicateCategory: "A category with this name already exists.",
      saveError: "Failed to save.",
      catIconUpdated: 'Category icon updated!',
      removeIcon: 'Remove',
      catCreated: 'Category added!'
    },
    fr: {
      servicesDiagnoses: "Services & Diagnostics",
      servicesTitle: "Services & Procédures Dentaires",
      diagnosesTitle: "Catalogue des Diagnostics Cliniques",
      searchServices: "Rechercher un service par nom ou code...",
      searchDiagnoses: "Rechercher un diagnostic par nom ou code...",
      allCategories: "Toutes les catégories",
      addService: "Ajouter un service",
      addDiagnosis: "Ajouter un diagnostic",
      editService: "Modifier le service",
      editDiagnosis: "Modifier le diagnostic",
      serviceName: "Nom du service",
      serviceCode: "Code du service",
      price: "Prix de base ($)",
      icon: "Sélectionner une icône prédéfinie",
      customIcon: "Ou télécharger une icône personnalisée",
      category: "Catégorie de service",
      newCategory: "Ou ajouter une nouvelle catégorie...",
      addNewCategoryBtn: "Ajouter une catégorie",
      diagnosisName: "Nom du diagnostic",
      diagnosisCode: "Code du diagnostic (CIM)",
      description: "Description clinique",
      cancel: "Annuler",
      save: "Enregistrer",
      deleteConfirm: "Êtes-vous sûr de vouloir supprimer cet élément ?",
      noData: "Aucune entrée ne correspond aux filtres actifs.",
      activeServices: "Services actifs",
      activeDiagnoses: "Catalogue des diagnostics",
      deleteSuccess: "Supprimé avec succès !",
      createSuccess: "Créé avec succès !",
      updateSuccess: "Mis à jour avec succès !",
      dbError: "Erreur de synchronisation de la base de données. Veuillez vérifier la connexion au serveur.",
      validationError: "Veuillez remplir tous les champs obligatoires.",
      catPlaceholder: "Taper le nom de la catégorie personnalisée...",
      selectFile: "Choisir un fichier d'icône SVG/PNG",
      uploading: "Téléchargement de l'icône...",
      uploadedMsg: "Icône téléchargée avec succès !",
      serviceCategory: "Catégorie de service",
      clearSelection: "Effacer",
      newCategoryCard: "Nouvelle catégorie",
      categoryNameLabel: "Nom de la catégorie",
      categoryNamePlaceholder: "Écrire le nom de la catégorie...",
      categoryIcon: "Icône de catégorie",
      uploadIcon: "Télécharger une icône",
      manageCategories: "Gérer les catégories",
      selectIcon: "Sélectionner une icône",
      uploadCustomIcon: "Ou télécharger une icône personnalisée",
      chooseIconFile: "Choisir un fichier d'icône",
      customIconPreview: "Icône personnalisée / Vectorielle",
      iconHintService: "Cette icône s'affichera sur la fiche service",
      iconHintDiagnosis: "Cette icône s'affichera sur la fiche diagnostic",
      reset: "Réinitialiser",
      loading: "Chargement...",
      unassigned: "Non assigné",
      duplicateService: "Un service avec ce nom existe déjà.",
      duplicateDiagnosis: "Un diagnostic avec ce nom existe déjà.",
      duplicateCategory: "Une catégorie avec ce nom existe déjà.",
      saveError: "Impossible d'enregistrer.",
      catIconUpdated: 'Icône de catégorie mise à jour !',
      removeIcon: 'Retirer',
      catCreated: 'Catégorie ajoutée !'
    }
  };

  const getTr = (key) => {
    return dict[lang]?.[key] || dict['en'][key] || key;
  };

  // State Management
  const [activeTab, setActiveTab] = useState('services'); // services | diagnoses
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  
  // Data State
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [diagnoses, setDiagnoses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [srvFormError, setSrvFormError] = useState('');
  const [dxFormError, setDxFormError] = useState('');
  const [inlineCatError, setInlineCatError] = useState('');
  const [confirmDeleteServiceId, setConfirmDeleteServiceId] = useState(null);
  const [confirmDeleteDiagId, setConfirmDeleteDiagId] = useState(null);
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState(null);

  // Filters & Search
  const [serviceSearch, setServiceSearch] = useState('');
  const [diagSearch, setDiagSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [catFilterOpen, setCatFilterOpen] = useState(false);

  // Drawers & Modals
  const [showServiceDrawer, setShowServiceDrawer] = useState(false);
  const [showDiagDrawer, setShowDiagDrawer] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [editingDiagId, setEditingDiagId] = useState(null);

  // Form Fields - Services
  const [srvName, setSrvName] = useState('');
  const [srvCode, setSrvCode] = useState('');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvIcon, setSrvIcon] = useState('Stethoscope');
  const [srvIconPath, setSrvIconPath] = useState('');
  const [srvCategory, setSrvCategory] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIconPath, setNewCatIconPath] = useState('');
  const [showInlineCat, setShowInlineCat] = useState(false);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [uploadingCatIcon, setUploadingCatIcon] = useState(false);
  const [updatingCatIconId, setUpdatingCatIconId] = useState(null); // which category icon is being updated

  // Form Fields - Diagnoses
  const [dxName, setDxName] = useState('');
  const [dxCode, setDxCode] = useState('');
  const [dxDesc, setDxDesc] = useState('');
  const [dxIcon, setDxIcon] = useState('HeartPulse');
  const [dxIconPath, setDxIconPath] = useState('');

  // File Upload References
  const serviceFileInputRef = useRef(null);
  const diagFileInputRef = useRef(null);
  const catFileInputRef = useRef(null);

  // Predefined default SVG icons populated inside uploads/icons/
  const defaultServiceIcons = [
    { name: 'Consultation Stethoscope', path: '/uploads/icons/services/consultation.svg' },
    { name: 'Hygiene & Cleaning', path: '/uploads/icons/services/cleaning.svg' },
    { name: 'Composite Restoration', path: '/uploads/icons/services/restoration.svg' }
  ];

  const defaultDiagIcons = [
    { name: 'Dental Caries', path: '/uploads/icons/diagnoses/caries.svg' },
    { name: 'Gingivitis Inflammation', path: '/uploads/icons/diagnoses/gingivitis.svg' },
    { name: 'Pulpitis Warning', path: '/uploads/icons/diagnoses/pulpitis.svg' }
  ];

  const defaultCategoryIcons = [
    { name: 'Consultation Category', path: '/uploads/icons/services/consultation.svg' },
    { name: 'Cleaning Category', path: '/uploads/icons/services/cleaning.svg' },
    { name: 'Restoration Category', path: '/uploads/icons/services/restoration.svg' }
  ];

  const [serviceIconsList, setServiceIconsList] = useState(defaultServiceIcons);
  const [diagIconsList, setDiagIconsList] = useState(defaultDiagIcons);
  const [categoryIconsList, setCategoryIconsList] = useState(defaultCategoryIcons);

  // Lucide Icons catalog fallback mapping
  const iconOptions = [
    { value: 'Stethoscope', label: 'Stethoscope', icon: <Stethoscope size={16} /> },
    { value: 'Sparkles', label: 'Sparkles / Cleaning', icon: <Sparkles size={16} /> },
    { value: 'HeartPulse', label: 'Pulse / Heartbeat', icon: <HeartPulse size={16} /> },
    { value: 'Activity', label: 'Activity Track', icon: <Activity size={16} /> },
    { value: 'Skull', label: 'Tooth / Skull', icon: <Skull size={16} /> },
    { value: 'Flame', label: 'Pulpitis / Inflammation', icon: <Flame size={16} /> },
    { value: 'AlertTriangle', label: 'Periodontitis', icon: <AlertTriangle size={16} /> }
  ];

  // Load doctor and catalog data
  useEffect(() => {
    fetchDoctor();
    fetchAllData();
  }, []);

  useEffect(() => {
    const handleServicesChanged = () => fetchAllData();
    socket.on('services:changed', handleServicesChanged);
    return () => {
      socket.off('services:changed', handleServicesChanged);
    };
  }, []);

  const fetchDoctor = () => {
    getDoctorProfile()
      .then((data) => {
        if (data) {
          setDoctorName(data.FullName || '');
          setDoctorAvatar(data.Avatar || '');
        }
      })
      .catch((err) => console.error('Failed to fetch doctor profile:', err));
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [resSrv, resCats, resDx, resSrvIcons, resDxIcons, resCatIcons] = await Promise.all([
        fetch(`${API_BASE}`).then(r => r.json()),
        fetch(`${API_BASE}/categories`).then(r => r.json()),
        fetch(`${API_BASE}/diagnoses/list`).then(r => r.json()),
        fetch(`${API_BASE}/icons-library?type=Service`).then(r => r.json()).catch(() => defaultServiceIcons),
        fetch(`${API_BASE}/icons-library?type=Diagnosis`).then(r => r.json()).catch(() => defaultDiagIcons),
        fetch(`${API_BASE}/icons-library?type=Category`).then(r => r.json()).catch(() => defaultCategoryIcons)
      ]);

      setServices(Array.isArray(resSrv) ? resSrv : []);
      setCategories(Array.isArray(resCats) ? resCats : []);
      setDiagnoses(Array.isArray(resDx) ? resDx : []);
      setServiceIconsList(Array.isArray(resSrvIcons) && resSrvIcons.length > 0 ? resSrvIcons : defaultServiceIcons);
      setDiagIconsList(Array.isArray(resDxIcons) && resDxIcons.length > 0 ? resDxIcons : defaultDiagIcons);
      setCategoryIconsList(Array.isArray(resCatIcons) && resCatIcons.length > 0 ? resCatIcons : defaultCategoryIcons);
    } catch (err) {
      console.error(err);
      setErrorMessage(getTr('dbError'));
      setTimeout(() => setErrorMessage(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  // --- SERVICE ACTIONS ---
  const handleOpenServiceAdd = () => {
    setEditingServiceId(null);
    setSrvName('');
    setSrvCode('');
    setSrvPrice('');
    setSrvIcon('Stethoscope');
    setSrvIconPath('');
    setSrvCategory(categories[0]?.CategoryID || '');
    setNewCatName('');
    setShowInlineCat(false);
    setInlineCatError('');
    setSrvFormError('');
    setShowServiceDrawer(true);
  };

  const handleOpenServiceEdit = (srv) => {
    setEditingServiceId(srv.ServicesID);
    setSrvName(srv.Name);
    setSrvCode(srv.Code || '');
    setSrvPrice(srv.Price || '');
    setSrvIcon(srv.Icon || 'Stethoscope');
    setSrvIconPath(srv.IconPath || '');
    setSrvCategory(srv.CategoryID);
    setNewCatName('');
    setShowInlineCat(false);
    setInlineCatError('');
    setSrvFormError('');
    setShowServiceDrawer(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!srvName.trim() || !srvCategory) {
      setSrvFormError(getTr('validationError'));
      return;
    }

    const payload = {
      Name: srvName,
      Code: srvCode,
      Price: Number(srvPrice) || 0.0,
      Icon: srvIcon,
      IconPath: srvIconPath,
      CategoryID: Number(srvCategory)
    };

    try {
      let url = API_BASE;
      let method = 'POST';
      if (editingServiceId) {
        url = `${API_BASE}/${editingServiceId}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const isDup = (errData.error || '').toLowerCase().includes('duplicate');
        setSrvFormError(isDup ? getTr('duplicateService') : getTr('saveError'));
        return;
      }

      setActionMessage(editingServiceId ? getTr('updateSuccess') : getTr('createSuccess'));
      setShowServiceDrawer(false);
      fetchAllData();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setSrvFormError(getTr('saveError'));
    }
  };

  const handleDeleteService = (id) => {
    setConfirmDeleteServiceId(id);
  };

  const handleConfirmDeleteService = async () => {
    if (!confirmDeleteServiceId) return;
    try {
      const res = await fetch(`${API_BASE}/${confirmDeleteServiceId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to delete');
      }
      setConfirmDeleteServiceId(null);
      setActionMessage(getTr('deleteSuccess'));
      fetchAllData();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setConfirmDeleteServiceId(null);
      setErrorMessage(err.message);
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  // --- SERVICE ICON FILE UPLOAD ---
  const handleServiceIconFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('icon', file);

    try {
      setUploadingIcon(true);
      const res = await fetch(`${API_BASE}/upload-icon`, {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Icon upload failed');
      const data = await res.json();
      setSrvIconPath(data.iconPath);
      setSrvIcon(''); // Clear predefined Lucide icon
      setActionMessage(getTr('uploadedMsg'));
      fetchAllData(); // Refresh icons library instantly
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingIcon(false);
    }
  };

  // --- SERVICE CATEGORIES ACTIONS ---
  const handleCatIconFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('icon', file);

    try {
      setUploadingCatIcon(true);
      // Use dedicated category icon upload endpoint
      const res = await fetch(`${API_BASE}/categories/upload-icon`, {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Category Icon upload failed');
      const data = await res.json();
      setNewCatIconPath(data.iconPath);
      setActionMessage(getTr('uploadedMsg'));
      setTimeout(() => setActionMessage(''), 3000);
      fetchAllData();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingCatIcon(false);
    }
  };

  const handleAddInlineCategory = async () => {
    if (!newCatName.trim()) return;
    setInlineCatError('');
    try {
      const res = await fetch(`${API_BASE}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: newCatName.trim(), IconPath: newCatIconPath })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const isDup = (errData.error || '').toLowerCase().includes('duplicate');
        setInlineCatError(isDup ? getTr('duplicateCategory') : getTr('saveError'));
        return;
      }
      const data = await res.json();
      const updatedCats = await fetch(`${API_BASE}/categories`).then(r => r.json());
      setCategories(updatedCats);
      setSrvCategory(data.CategoryID);
      setNewCatName('');
      setNewCatIconPath('');
      setInlineCatError('');
      setShowInlineCat(false);
      setActionMessage(getTr('catCreated'));
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      setInlineCatError(getTr('saveError'));
    }
  };

  const handleUpdateCategoryIcon = async (categoryId, file) => {
    if (!file) return;
    const cat = categories.find(c => c.CategoryID === categoryId);
    if (!cat) return;
    try {
      setUpdatingCatIconId(categoryId);
      // 1. Upload the icon file
      const formData = new FormData();
      formData.append('icon', file);
      const uploadRes = await fetch(`${API_BASE}/categories/upload-icon`, { method: 'POST', body: formData });
      if (!uploadRes.ok) throw new Error('Icon upload failed');
      const { iconPath } = await uploadRes.json();
      // 2. Save the new path on the category
      const updateRes = await fetch(`${API_BASE}/categories/${categoryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: cat.Name, IconPath: iconPath })
      });
      if (!updateRes.ok) throw new Error('Failed to update category');
      await fetchAllData();
      setActionMessage(getTr('catIconUpdated'));
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingCatIconId(null);
    }
  };

  const handleDeleteCategory = (catId) => {
    setConfirmDeleteCategoryId(catId);
  };

  const handleConfirmDeleteCategory = async () => {
    if (!confirmDeleteCategoryId) return;
    try {
      const res = await fetch(`${API_BASE}/categories/${confirmDeleteCategoryId}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to delete category');
      }
      const updatedCats = await fetch(`${API_BASE}/categories`).then(r => r.json());
      setCategories(updatedCats);
      setSrvCategory(updatedCats[0]?.CategoryID || '');
      setConfirmDeleteCategoryId(null);
      setActionMessage(getTr('deleteSuccess'));
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setConfirmDeleteCategoryId(null);
      setErrorMessage(err.message);
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  // --- DIAGNOSES ACTIONS ---
  const handleOpenDiagAdd = () => {
    setEditingDiagId(null);
    setDxName('');
    setDxCode('');
    setDxDesc('');
    setDxIcon('HeartPulse');
    setDxIconPath('');
    setDxFormError('');
    setShowDiagDrawer(true);
  };

  const handleOpenDiagEdit = (diag) => {
    setEditingDiagId(diag.DiagnosisID);
    setDxName(diag.Name);
    setDxCode(diag.Code || '');
    setDxDesc(diag.Description || '');
    setDxIcon(diag.Icon || 'HeartPulse');
    setDxIconPath(diag.IconPath || '');
    setDxFormError('');
    setShowDiagDrawer(true);
  };

  const handleSaveDiag = async (e) => {
    e.preventDefault();
    if (!dxName.trim()) {
      setDxFormError(getTr('validationError'));
      return;
    }

    const payload = {
      Name: dxName,
      Code: dxCode,
      Description: dxDesc,
      Icon: dxIcon,
      IconPath: dxIconPath
    };

    try {
      let url = `${API_BASE}/diagnoses/list`;
      let method = 'POST';
      if (editingDiagId) {
        url = `${API_BASE}/diagnoses/list/${editingDiagId}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const isDup = (errData.error || '').toLowerCase().includes('duplicate');
        setDxFormError(isDup ? getTr('duplicateDiagnosis') : getTr('saveError'));
        return;
      }

      setActionMessage(editingDiagId ? getTr('updateSuccess') : getTr('createSuccess'));
      setShowDiagDrawer(false);
      fetchAllData();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setDxFormError(getTr('saveError'));
    }
  };

  const handleDeleteDiag = (id) => {
    setConfirmDeleteDiagId(id);
  };

  const handleConfirmDeleteDiag = async () => {
    if (!confirmDeleteDiagId) return;
    try {
      const res = await fetch(`${API_BASE}/diagnoses/list/${confirmDeleteDiagId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete diagnosis');
      setConfirmDeleteDiagId(null);
      setActionMessage(getTr('deleteSuccess'));
      fetchAllData();
      setTimeout(() => setActionMessage(''), 4000);
    } catch (err) {
      setConfirmDeleteDiagId(null);
      setErrorMessage(err.message);
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  // --- DIAGNOSIS ICON FILE UPLOAD ---
  const handleDiagIconFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('icon', file);

    try {
      setUploadingIcon(true);
      const res = await fetch(`${API_BASE}/diagnoses/upload-icon`, {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Icon upload failed');
      const data = await res.json();
      setDxIconPath(data.iconPath);
      setDxIcon(''); // clear Lucide override
      setActionMessage(getTr('uploadedMsg'));
      fetchAllData(); // Refresh icons library instantly
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingIcon(false);
    }
  };

  // --- FILTERING LOGIC ---
  const filteredServices = services.filter(s => {
    const matchesSearch = s.Name.toLowerCase().includes(serviceSearch.toLowerCase()) || 
                          (s.Code && s.Code.toLowerCase().includes(serviceSearch.toLowerCase()));
    const matchesCat = selectedCategoryFilter === 'All' ? true : String(s.CategoryID) === String(selectedCategoryFilter);
    return matchesSearch && matchesCat;
  });

  const filteredDiagnoses = diagnoses.filter(d => {
    const matchesSearch = d.Name.toLowerCase().includes(diagSearch.toLowerCase()) || 
                          (d.Code && d.Code.toLowerCase().includes(diagSearch.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        
        <div className="portal-content" style={{ paddingTop: 0 }}>

          <div className="services-page-container">
            {/* Page header divider */}
            <div style={{ padding: '18px 0 14px', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '0', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <ClipboardList size={16} style={{ color: '#818cf8', flexShrink: 0 }} />
              <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {lang === 'fr' ? 'Services & Diagnostics' : 'Services & Diagnoses'}
              </span>
            </div>

            {/* Action Success / Error Messages */}
            {actionMessage && (
              <div className="animate-fadeInUp" style={{
                position: 'fixed', bottom: '24px', right: '24px',
                padding: '16px 28px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff', borderRadius: '16px', zIndex: 110000, display: 'flex', alignItems: 'center', gap: '10px',
                boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)'
              }}>
                <CheckCircle size={20} />
                <span style={{ fontWeight: '700' }}>{actionMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="animate-fadeInUp" style={{
                position: 'fixed', bottom: '24px', right: '24px',
                padding: '16px 28px', background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#ffffff', borderRadius: '16px', zIndex: 110000, display: 'flex', alignItems: 'center', gap: '10px',
                boxShadow: '0 10px 25px rgba(239, 68, 68, 0.3)'
              }}>
                <AlertCircle size={20} />
                <span style={{ fontWeight: '700' }}>{errorMessage}</span>
              </div>
            )}

            {/* Sub-tab Navigation */}
            <div className="svc-subtab-navigation-bar">
              <button
                className={`svc-subtab-nav-item ${activeTab === 'services' ? 'active' : ''}`}
                onClick={() => setActiveTab('services')}
              >
                <ClipboardList size={18} />
                <span>{getTr('activeServices')}</span>
                <span style={{ fontSize: '11px', background: 'rgba(99, 102, 241, 0.1)', padding: '2px 8px', borderRadius: '10px', marginLeft: '6px' }}>
                  {services.length}
                </span>
              </button>

              <button
                className={`svc-subtab-nav-item ${activeTab === 'diagnoses' ? 'active' : ''}`}
                onClick={() => setActiveTab('diagnoses')}
              >
                <Activity size={18} />
                <span>{getTr('activeDiagnoses')}</span>
                <span style={{ fontSize: '11px', background: 'rgba(255, 255, 255, 0.05)', padding: '2px 8px', borderRadius: '10px', marginLeft: '6px' }}>
                  {diagnoses.length}
                </span>
              </button>
            </div>

            {/* SERVICES PROCEDURES GRID */}
            {activeTab === 'services' && (
              <div className="svc-glass-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>{getTr('servicesTitle')}</h2>
                  
                  <button 
                    className="login-btn" 
                    onClick={handleOpenServiceAdd}
                    style={{ margin: 0, height: '44px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 22px', borderRadius: '14px' }}
                  >
                    <Plus size={18} />
                    <span>{getTr('addService')}</span>
                  </button>
                </div>

                {/* Filter and Search Inputs */}
                <div className="search-filter-wrapper">
                  <div className="icon-input-container" style={{ flex: '1 1 280px' }}>
                    <input 
                      type="text" 
                      className="input-field"
                      placeholder={getTr('searchServices')}
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                    />
                    <div className="input-icon-decor"><Search size={18} /></div>
                  </div>

                  <div style={{ flex: '0 1 240px', position: 'relative' }}>
                    {catFilterOpen && (
                      <div style={{ position: 'fixed', inset: 0, zIndex: 1999 }} onClick={() => setCatFilterOpen(false)} />
                    )}
                    <button
                      type="button"
                      className="cat-filter-trigger"
                      onClick={() => setCatFilterOpen(v => !v)}
                    >
                      <Tag size={16} className="cat-filter-icon" />
                      <span className="cat-filter-label">
                        {selectedCategoryFilter === 'All'
                          ? getTr('allCategories')
                          : (categories.find(c => String(c.CategoryID) === String(selectedCategoryFilter))?.Name || getTr('allCategories'))}
                      </span>
                      <ChevronDown size={16} className={`cat-filter-chevron${catFilterOpen ? ' open' : ''}`} />
                    </button>
                    {catFilterOpen && (
                      <div className="cat-filter-dropdown">
                        <button
                          type="button"
                          className={`cat-filter-option${selectedCategoryFilter === 'All' ? ' selected' : ''}`}
                          onClick={() => { setSelectedCategoryFilter('All'); setCatFilterOpen(false); }}
                        >
                          {getTr('allCategories')}
                        </button>
                        {categories.map(c => (
                          <button
                            key={c.CategoryID}
                            type="button"
                            className={`cat-filter-option${String(selectedCategoryFilter) === String(c.CategoryID) ? ' selected' : ''}`}
                            onClick={() => { setSelectedCategoryFilter(c.CategoryID); setCatFilterOpen(false); }}
                          >
                            {c.Name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Services Cards */}
                {loading ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{getTr('loading')}</p>
                ) : filteredServices.length > 0 ? (
                  <div className="catalog-grid">
                    {filteredServices.map(srv => (
                      <div key={srv.ServicesID} className="catalog-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <ItemIcon iconPath={srv.IconPath} iconName={srv.Icon} color="var(--primary-color)" />
                            </div>
                            <div>
                              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>{srv.Name}</h4>
                              <span style={{ fontSize: '11px', color: 'var(--primary-color)', background: 'rgba(99, 102, 241, 0.08)', padding: '2px 10px', borderRadius: '20px', display: 'inline-block', marginTop: '4px', fontWeight: '700' }}>
                                {srv.CategoryName || getTr('unassigned')}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => handleOpenServiceEdit(srv)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px', transition: 'color 0.2s' }}>
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => handleDeleteService(srv.ServicesID)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px', transition: 'color 0.2s' }}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '14px' }}>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'monospace', letterSpacing: '0.5px' }}>
                            {srv.Code || 'NO-CODE'}
                          </span>
                          <span style={{ fontSize: '17px', fontWeight: '800', color: '#10b981' }}>
                            ${Number(srv.Price || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    <Info size={24} style={{ marginBottom: '8px' }} />
                    <p>{getTr('noData')}</p>
                  </div>
                )}
              </div>
            )}

            {/* DIAGNOSES CATALOG GRID */}
            {activeTab === 'diagnoses' && (
              <div className="svc-glass-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
                  <h2 style={{ fontSize: '22px', fontWeight: '800', margin: 0, color: 'var(--text-primary)' }}>{getTr('diagnosesTitle')}</h2>
                  
                  <button 
                    className="login-btn" 
                    onClick={handleOpenDiagAdd}
                    style={{ margin: 0, height: '44px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 22px', borderRadius: '14px' }}
                  >
                    <Plus size={18} />
                    <span>{getTr('addDiagnosis')}</span>
                  </button>
                </div>

                {/* Filter and Search */}
                <div className="search-filter-wrapper">
                  <div className="icon-input-container">
                    <input 
                      type="text" 
                      className="input-field"
                      placeholder={getTr('searchDiagnoses')}
                      value={diagSearch}
                      onChange={(e) => setDiagSearch(e.target.value)}
                    />
                    <div className="input-icon-decor"><Search size={18} /></div>
                  </div>
                </div>

                {/* Diagnoses Cards */}
                {loading ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{getTr('loading')}</p>
                ) : filteredDiagnoses.length > 0 ? (
                  <div className="catalog-grid">
                    {filteredDiagnoses.map(diag => (
                      <div key={diag.DiagnosisID} className="catalog-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(236, 72, 153, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <ItemIcon iconPath={diag.IconPath} iconName={diag.Icon} color="#ec4899" />
                            </div>
                            <div>
                              <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>{diag.Name}</h4>
                              <span style={{ fontSize: '10px', color: '#ec4899', background: 'rgba(236, 72, 153, 0.08)', padding: '2px 10px', borderRadius: '20px', display: 'inline-block', marginTop: '4px', fontWeight: '700', fontFamily: 'monospace' }}>
                                {diag.Code || 'ICD-UNKNOWN'}
                              </span>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button onClick={() => handleOpenDiagEdit(diag)} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px' }}>
                              <Edit2 size={16} />
                            </button>
                            <button onClick={() => handleDeleteDiag(diag.DiagnosisID)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px' }}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {diag.Description && (
                          <p style={{ marginTop: '16px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px', marginBottom: 0 }}>
                            {diag.Description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    <Info size={24} style={{ marginBottom: '8px' }} />
                    <p>{getTr('noData')}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- ADD/EDIT SERVICE DRAWER --- */}
      {showServiceDrawer && (
        <>
          <div className="svc-drawer-overlay" onClick={() => setShowServiceDrawer(false)}></div>
          <div className="svc-drawer-content">
            <div className="svc-drawer-header" style={{ padding: '24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                {editingServiceId ? getTr('editService') : getTr('addService')}
              </h3>
              <button onClick={() => setShowServiceDrawer(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveService} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto', padding: '24px', gap: '22px' }}>
              <div className="input-group">
                <label className="input-label">{getTr('serviceName')} *</label>
                <div className="icon-input-container">
                  <input 
                    type="text" 
                    className="input-field" 
                    value={srvName} 
                    onChange={(e) => setSrvName(e.target.value)} 
                    required 
                  />
                  <div className="input-icon-decor"><FileText size={18} /></div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">{getTr('serviceCode')}</label>
                <div className="icon-input-container">
                  <input 
                    type="text" 
                    className="input-field" 
                    value={srvCode} 
                    onChange={(e) => setSrvCode(e.target.value)} 
                  />
                  <div className="input-icon-decor"><FolderPlus size={18} /></div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">{getTr('price')} ($)</label>
                <div className="icon-input-container">
                  <input 
                    type="number" 
                    step="0.01"
                    className="input-field" 
                    value={srvPrice} 
                    onChange={(e) => setSrvPrice(e.target.value)} 
                  />
                  <div className="input-icon-decor"><DollarSign size={18} /></div>
                </div>
              </div>

              {/* PREMIUM CATEGORY CARDS SELECTOR (REFERENCE UI LAYOUT) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                    <Tag size={16} style={{ color: 'var(--primary-color)' }} />
                    <span>{getTr('serviceCategory')} *</span>
                  </label>
                  {srvCategory && (
                    <button
                      type="button"
                      onClick={() => setSrvCategory('')}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: 'none',
                        color: '#ef4444',
                        fontSize: '11px',
                        fontWeight: '700',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.2s'
                      }}
                    >
                      <X size={12} />
                      <span>{getTr('clearSelection')}</span>
                    </button>
                  )}
                </div>

                {/* Categories cards selection grid */}
                <div className="category-card-selection-grid">
                  {categories.map(c => (
                    <div
                      key={c.CategoryID}
                      className={`category-selection-card ${String(srvCategory) === String(c.CategoryID) ? 'selected' : ''}`}
                      onClick={() => setSrvCategory(c.CategoryID)}
                    >
                      <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>{c.Name}</span>
                      
                      {String(srvCategory) === String(c.CategoryID) && (
                        <div className="selected-badge">
                          <CheckCircle size={10} style={{ strokeWidth: 3 }} />
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Dotted + New Category card */}
                  <div
                    className={`category-selection-card dotted-card ${showInlineCat ? 'selected' : ''}`}
                    onClick={() => { setShowInlineCat(v => { if (v) setInlineCatError(''); return !v; }); }}
                  >
                    <Plus size={22} style={{ color: 'var(--text-secondary)' }} />
                    <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>{getTr('newCategoryCard')}</span>
                  </div>
                </div>

                {/* OR Separator */}
                {showInlineCat && (
                  <div className="or-divider-separator">
                    <span>OR</span>
                  </div>
                )}

                {/* Create New Category Container */}
                {showInlineCat && (
                  <div className="animate-fadeInUp" style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '16px',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '24px',
                    padding: '20px',
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
                  }}>
                    
                    {/* Category Name Input and Add Button */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {getTr('categoryNameLabel')} *
                      </span>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', width: '100%' }}>
                        <div className="icon-input-container" style={{ flex: '1 1 200px', minWidth: '200px' }}>
                          <input
                            type="text"
                            className="input-field"
                            placeholder={getTr('categoryNamePlaceholder')}
                            value={newCatName}
                            onChange={(e) => setNewCatName(e.target.value)}
                            style={{
                              background: 'rgba(255,255,255,0.04) !important',
                              border: '1px solid rgba(255,255,255,0.15) !important',
                              color: '#ffffff !important',
                              paddingLeft: '44px !important',
                              paddingRight: '16px !important',
                              fontSize: '14px',
                              height: '46px',
                              width: '100%',
                              borderRadius: '14px',
                              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)'
                            }}
                          />
                          <div className="input-icon-decor" style={{ left: '16px', transform: 'translateY(-50%)' }}>
                            <Tag size={16} style={{ color: 'var(--primary-color)' }} />
                          </div>
                        </div>

                        {/* Add Button */}
                        <button
                          type="button"
                          onClick={handleAddInlineCategory}
                          className="login-btn"
                          style={{
                            margin: 0,
                            height: '46px',
                            padding: '0 24px',
                            borderRadius: '14px',
                            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                            boxShadow: '0 4px 14px rgba(99, 102, 241, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                            transition: 'all 0.2s ease-in-out'
                          }}
                        >
                          <Plus size={16} />
                          <span>{getTr('addNewCategoryBtn')}</span>
                        </button>
                      </div>
                    </div>

                    {inlineCatError && (
                      <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertCircle size={15} />
                        {inlineCatError}
                      </div>
                    )}

                    {/* Upload Icon for new category */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {getTr('categoryIcon')}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <input
                          type="file"
                          accept="image/svg+xml,image/png,image/jpeg"
                          ref={catFileInputRef}
                          style={{ display: 'none' }}
                          onChange={handleCatIconFileChange}
                        />
                        <button
                          type="button"
                          onClick={() => catFileInputRef.current?.click()}
                          disabled={uploadingCatIcon}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            padding: '10px 18px', borderRadius: '12px',
                            border: '1.5px dashed rgba(255,255,255,0.2)',
                            background: 'rgba(255,255,255,0.03)',
                            color: 'var(--text-secondary)', fontSize: '13px',
                            fontWeight: '600', cursor: uploadingCatIcon ? 'wait' : 'pointer',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--primary-color)'; e.currentTarget.style.color = 'var(--primary-color)'; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                        >
                          <Upload size={15} />
                          {uploadingCatIcon ? getTr('uploading') : getTr('uploadIcon')}
                        </button>

                        {newCatIconPath && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <img
                              src={`${BACKEND_URL}${newCatIconPath}`}
                              alt="category icon"
                              style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', padding: '4px' }}
                            />
                            <button
                              type="button"
                              onClick={() => setNewCatIconPath('')}
                              style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              <X size={13} /> {getTr('removeIcon')}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                )}

                {/* MANAGE CATEGORIES LIST */}
                <div style={{ marginTop: '16px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)', display: 'block', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {getTr('manageCategories')}
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                    {categories.map(c => (
                      <div
                        key={c.CategoryID}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'rgba(255,255,255,0.02)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          padding: '10px 12px',
                          borderRadius: '14px',
                          transition: 'all 0.2s',
                          gap: '8px'
                        }}
                      >
                        {/* Icon preview + upload */}
                        <label
                          title="Click to change icon"
                          style={{ cursor: 'pointer', flexShrink: 0, position: 'relative' }}
                        >
                          <input
                            type="file"
                            accept="image/svg+xml,image/png,image/jpeg"
                            style={{ display: 'none' }}
                            disabled={updatingCatIconId === c.CategoryID}
                            onChange={e => handleUpdateCategoryIcon(c.CategoryID, e.target.files?.[0])}
                          />
                          {c.IconPath ? (
                            <img
                              src={`${BACKEND_URL}${c.IconPath}`}
                              alt={c.Name}
                              style={{ width: '28px', height: '28px', objectFit: 'contain', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', padding: '3px', display: 'block' }}
                              onError={e => { e.currentTarget.style.display = 'none'; }}
                            />
                          ) : (
                            <div style={{ width: '28px', height: '28px', borderRadius: '6px', border: '1.5px dashed rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Upload size={12} color="#64748b" />
                            </div>
                          )}
                          {updatingCatIconId === c.CategoryID && (
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', borderRadius: '6px' }}>
                              <div style={{ width: '10px', height: '10px', border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
                            </div>
                          )}
                        </label>

                        {/* Name */}
                        <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: '600', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.Name}</span>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c.CategoryID)}
                          style={{ border: 'none', background: 'transparent', color: '#94a3b8', cursor: 'pointer', transition: 'color 0.2s', flexShrink: 0 }}
                          onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                          onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* SELECT ICONPicker */}
              <div className="input-group" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '16px', marginTop: '8px' }}>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={16} style={{ color: 'var(--primary-color)' }} />
                  <span>{getTr('selectIcon')}</span>
                </label>
                <div className="select-icon-horizontal-row">
                  {serviceIconsList.map(ico => {
                    const path = ico.IconPath || ico.path;
                    const name = ico.Name || ico.name;
                    return (
                      <button
                        key={path}
                        type="button"
                        className={`select-icon-btn ${srvIconPath === path ? 'selected' : ''}`}
                        onClick={() => {
                          setSrvIconPath(path);
                          setSrvIcon(''); // clear Lucide override
                        }}
                      >
                        <ItemIcon iconPath={path} iconName={name} color="var(--primary-color)" size={28} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CUSTOM FILE UPLOAD DRAGAREA */}
              <div className="input-group" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '16px', marginTop: '8px' }}>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Upload size={16} style={{ color: 'var(--primary-color)' }} />
                  <span>{getTr('uploadCustomIcon')}</span>
                </label>
                <div
                  className="custom-upload-dragarea"
                  onClick={() => serviceFileInputRef.current.click()}
                >
                  <Upload size={32} style={{ color: 'var(--text-secondary)', opacity: 0.8 }} />
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>{getTr('chooseIconFile')}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>SVG, PNG (Max. 2MB)</div>

                  <input
                    type="file"
                    ref={serviceFileInputRef}
                    onChange={handleServiceIconFileChange}
                    accept="image/svg+xml,image/png"
                    style={{ display: 'none' }}
                  />
                </div>

                {/* CURRENTLY SELECTED ICON PREVIEW CHIP (VERY ANIMATED) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '12px 16px', marginTop: '14px', animation: 'scaleUp 0.3s ease' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ItemIcon iconPath={srvIconPath} iconName={srvIcon} color="var(--primary-color)" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#ffffff' }}>
                      {srvIconPath ? getTr('customIconPreview') : `Predefined Icon (${srvIcon})`}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                      {getTr('iconHintService')}
                    </span>
                  </div>
                  {(srvIconPath || srvIcon !== 'Stethoscope') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSrvIconPath('');
                        setSrvIcon('Stethoscope');
                      }}
                      style={{
                        border: 'none',
                        background: 'rgba(239, 68, 68, 0.12)',
                        color: '#ef4444',
                        marginLeft: 'auto',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: '700',
                        transition: 'all 0.2s'
                      }}
                    >
                      {getTr('reset')}
                    </button>
                  )}
                </div>
              </div>

              {srvFormError && (
                <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={15} />
                  {srvFormError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '14px', marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                <button
                  type="button"
                  onClick={() => setShowServiceDrawer(false)}
                  className="login-btn"
                  style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', margin: 0, flex: 1 }}
                >
                  {getTr('cancel')}
                </button>
                <button
                  type="submit"
                  className="login-btn"
                  style={{ margin: 0, flex: 1 }}
                >
                  {getTr('save')}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* --- DELETE SERVICE CONFIRM MODAL --- */}
      {confirmDeleteServiceId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '20px' }}>
            <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('activeServices')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>{getTr('deleteConfirm')}</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setConfirmDeleteServiceId(null)} style={{ flex: 1, height: '44px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '12px', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>
                {getTr('cancel')}
              </button>
              <button onClick={handleConfirmDeleteService} style={{ flex: 1, height: '44px', background: '#ef4444', border: 'none', borderRadius: '12px', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' }}>
                {getTr('deleteBtn') || getTr('cancel').replace('Cancel','Delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE DIAGNOSIS CONFIRM MODAL --- */}
      {confirmDeleteDiagId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '20px' }}>
            <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('activeDiagnoses')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>{getTr('deleteConfirm')}</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setConfirmDeleteDiagId(null)} style={{ flex: 1, height: '44px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '12px', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>
                {getTr('cancel')}
              </button>
              <button onClick={handleConfirmDeleteDiag} style={{ flex: 1, height: '44px', background: '#ef4444', border: 'none', borderRadius: '12px', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' }}>
                {lang === 'fr' ? 'Supprimer' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE CATEGORY CONFIRM MODAL --- */}
      {confirmDeleteCategoryId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(8px)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '20px' }}>
            <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
            <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('manageCategories')}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>{getTr('deleteConfirm')}</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setConfirmDeleteCategoryId(null)} style={{ flex: 1, height: '44px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-color)', borderRadius: '12px', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>
                {getTr('cancel')}
              </button>
              <button onClick={handleConfirmDeleteCategory} style={{ flex: 1, height: '44px', background: '#ef4444', border: 'none', borderRadius: '12px', color: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '700' }}>
                {lang === 'fr' ? 'Supprimer' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ADD/EDIT DIAGNOSIS DRAWER --- */}
      {showDiagDrawer && (
        <>
          <div className="svc-drawer-overlay" onClick={() => setShowDiagDrawer(false)}></div>
          <div className="svc-drawer-content">
            <div className="svc-drawer-header" style={{ padding: '24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                {editingDiagId ? getTr('editDiagnosis') : getTr('addDiagnosis')}
              </h3>
              <button onClick={() => setShowDiagDrawer(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveDiag} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto', padding: '24px', gap: '22px' }}>
              <div className="input-group">
                <label className="input-label">{getTr('diagnosisName')} *</label>
                <div className="icon-input-container">
                  <input 
                    type="text" 
                    className="input-field" 
                    value={dxName} 
                    onChange={(e) => setDxName(e.target.value)} 
                    required 
                  />
                  <div className="input-icon-decor"><FileText size={18} /></div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">{getTr('diagnosisCode')} (e.g. ICD-10)</label>
                <div className="icon-input-container">
                  <input 
                    type="text" 
                    className="input-field" 
                    value={dxCode} 
                    onChange={(e) => setDxCode(e.target.value)} 
                  />
                  <div className="input-icon-decor"><FolderPlus size={18} /></div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">{getTr('description')}</label>
                <textarea 
                  className="input-field" 
                  rows={4}
                  value={dxDesc} 
                  onChange={(e) => setDxDesc(e.target.value)} 
                  style={{ resize: 'none', padding: '12px 12px 12px 42px' }}
                />
              </div>

              {/* SELECT ICONPicker */}
              <div className="input-group" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '16px', marginTop: '8px' }}>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={16} style={{ color: 'var(--primary-color)' }} />
                  <span>{getTr('selectIcon')}</span>
                </label>
                <div className="select-icon-horizontal-row">
                  {diagIconsList.map(ico => {
                    const path = ico.IconPath || ico.path;
                    const name = ico.Name || ico.name;
                    return (
                      <button
                        key={path}
                        type="button"
                        className={`select-icon-btn ${dxIconPath === path ? 'selected' : ''}`}
                        onClick={() => {
                          setDxIconPath(path);
                          setDxIcon(''); // clear Lucide override
                        }}
                      >
                        <ItemIcon iconPath={path} iconName={name} color="#ec4899" size={28} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CUSTOM FILE UPLOAD DRAGAREA */}
              <div className="input-group" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)', paddingTop: '16px', marginTop: '8px' }}>
                <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Upload size={16} style={{ color: 'var(--primary-color)' }} />
                  <span>{getTr('uploadCustomIcon')}</span>
                </label>
                <div
                  className="custom-upload-dragarea"
                  onClick={() => diagFileInputRef.current.click()}
                >
                  <Upload size={32} style={{ color: 'var(--text-secondary)', opacity: 0.8 }} />
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>{getTr('chooseIconFile')}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>SVG, PNG (Max. 2MB)</div>

                  <input
                    type="file"
                    ref={diagFileInputRef}
                    onChange={handleDiagIconFileChange}
                    accept="image/svg+xml,image/png"
                    style={{ display: 'none' }}
                  />
                </div>

                {/* CURRENTLY SELECTED ICON PREVIEW CHIP (VERY ANIMATED) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '12px 16px', marginTop: '14px', animation: 'scaleUp 0.3s ease' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(236, 72, 153, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <ItemIcon iconPath={dxIconPath} iconName={dxIcon} color="#ec4899" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#ffffff' }}>
                      {dxIconPath ? getTr('customIconPreview') : `Predefined Icon (${dxIcon})`}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                      {getTr('iconHintDiagnosis')}
                    </span>
                  </div>
                  {(dxIconPath || dxIcon !== 'HeartPulse') && (
                    <button
                      type="button"
                      onClick={() => {
                        setDxIconPath('');
                        setDxIcon('HeartPulse');
                      }}
                      style={{
                        border: 'none',
                        background: 'rgba(239, 68, 68, 0.12)',
                        color: '#ef4444',
                        marginLeft: 'auto',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '11px',
                        fontWeight: '700',
                        transition: 'all 0.2s'
                      }}
                    >
                      {getTr('reset')}
                    </button>
                  )}
                </div>
              </div>

              {dxFormError && (
                <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertCircle size={15} />
                  {dxFormError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '14px', marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
                <button
                  type="button"
                  onClick={() => setShowDiagDrawer(false)}
                  className="login-btn"
                  style={{ background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-primary)', margin: 0, flex: 1 }}
                >
                  {getTr('cancel')}
                </button>
                <button
                  type="submit"
                  className="login-btn"
                  style={{ margin: 0, flex: 1 }}
                >
                  {getTr('save')}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

    </div>
  );
};

export default DoctorServices;
