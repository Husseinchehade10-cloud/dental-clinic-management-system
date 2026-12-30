import React, { useState, useEffect, useRef } from 'react';
import '../styles/DoctorPatients.css';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useThemeLang } from '../context/ThemeLangContext';
import { useUser } from '../context/UserContext';
import {
  getDoctorProfile,
  getWorkplaces,
  getPatientBookings,
  deleteBooking,
  getSocialLinks,
  API_URL,
  getAuthHeaders
} from '../services/api';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users, Plus, Search, Edit2, Trash2, Phone,
  MapPin, Activity, User, Lock, CheckCircle,
  Download, ChevronRight, Upload, X, Code, RotateCcw,
  AlertTriangle, Heart, Pill, Target, Printer, Eye, EyeOff, Copy, Send,
  Sun, Moon, Mail, FileText, Key, Calendar, Clipboard, ShieldAlert, BadgeCheck,
  DollarSign, Wallet, Mic, MicOff
} from 'lucide-react';
import {
  formatDate, getAge, getAgeYears, getSortValue,
  validateLebanesePhone, formatLebaneseWhatsAppPhone, getListAvatar
} from '../utils/patientUtils';
import {
  getToothDisplayName as _getToothDisplayName,
  getSurfaceName as _getSurfaceName,
  getToothPath, getServiceIcon, getDiagnosisIcon, renderCatalogIcon
} from '../utils/dentalUtils';
import socket from '../services/socket';

const API_BASE = `${API_URL}/patients`;
const BACKEND_URL = API_URL;
const authFetch = (url, { headers = {}, ...opts } = {}) =>
  fetch(url, { headers: { ...getAuthHeaders(), ...headers }, ...opts });

const DoctorPatients = () => {
  const { lang, theme, toggleTheme, t } = useThemeLang();
  const { role } = useUser();
  const isSecretary = role === 'Secretary';
  const getToothDisplayName = (tNum) => _getToothDisplayName(tNum, lang);
  const getSurfaceName = (sNum) => _getSurfaceName(sNum, lang);
  
  const dict = {
    en: {
      patients: "Patients",
      searchPatients: "Search by Name...",
      createPatient: "Create Patient",
      editPatient: "Edit Patient",
      active: "Active",
      archived: "Archived",
      allPatients: "All Patients",
      vip: "VIP",
      normal: "Normal",
      profile: "Profile",
      address: "Address",
      medical: "Medical",
      username: "Username",
      password: "Password",
      fullName: "Full Name",
      phone: "Phone",
      gender: "Gender",
      dob: "Birthday",
      group: "Group",
      status: "Status",
      city: "City",
      save: "Create Patient",
      update: "Update Patient",
      cancel: "Cancel",
      noData: "No patients found.",
      createSuccess: "Patient created successfully!",
      updateSuccess: "Patient updated successfully!",
      deleteSuccess: "Patient archived successfully!",
      restoreSuccess: "Patient restored successfully!",
      allergies: "Allergies",
      chronic: "Chronic Conditions",
      medications: "Medications",
      infectious: "Infectious Diseases",
      surgical: "Surgical History",
      lifestyle: "Lifestyle Factors",
      male: "Male",
      female: "Female",
      assign: "Assign",
      photo: "Upload Photo",
      printProfile: "Print Profile",
      print: "Print",
      newCity: "Or type new city...",
      comingSoon: "Detailed fields coming soon..."
    },
    fr: {
      patients: "Patients",
      searchPatients: "Rechercher par nom...",
      createPatient: "Créer un patient",
      editPatient: "Modifier le patient",
      active: "Actif",
      archived: "Archivé",
      allPatients: "Tous les patients",
      vip: "VIP",
      normal: "Normal",
      profile: "Profil",
      address: "Adresse",
      medical: "Dossier médical",
      username: "Nom d'utilisateur",
      password: "Mot de passe",
      fullName: "Nom complet",
      phone: "Téléphone",
      gender: "Genre",
      dob: "Date de naissance",
      group: "Groupe",
      status: "Statut",
      city: "Ville",
      save: "Créer le patient",
      update: "Mettre à jour le patient",
      cancel: "Annuler",
      noData: "Aucun patient trouvé.",
      createSuccess: "Patient créé avec succès !",
      updateSuccess: "Patient mis à jour avec succès !",
      deleteSuccess: "Patient archivé avec succès !",
      restoreSuccess: "Patient restauré avec succès !",
      allergies: "Allergies",
      chronic: "Maladies chroniques",
      medications: "Médicaments",
      infectious: "Maladies infectieuses",
      surgical: "Antécédents chirurgicaux",
      lifestyle: "Style de vie",
      male: "Homme",
      female: "Femme",
      assign: "Assigner",
      photo: "Télécharger une photo",
      printProfile: "Imprimer le profil",
      print: "Imprimer",
      newCity: "Ou taper une nouvelle ville...",
      comingSoon: "Détails supplémentaires à venir..."
    }
  };

  const getTr = (key) => dict[lang]?.[key] || dict['en'][key] || key;

  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  const [patients, setPatients] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [searchField, setSearchField] = useState('name'); // 'id' | 'name' | 'phone' | 'birthday' | 'age'
  const [sortDir, setSortDir] = useState('asc');          // 'asc' | 'desc'
  const [activeListTab, setActiveListTab] = useState('Active');
  
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  
  const [activeModalTab, setActiveModalTab] = useState('profile');
  const [showPassword, setShowPassword] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [dobError, setDobError] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const usernameCheckTimer = useRef(null);
  const [passwordError, setPasswordError] = useState('');

  const [medDicts, setMedDicts] = useState({ allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: [] });
  const [medSearches, setMedSearches] = useState({ allergies: '', chronic: '', medications: '', infectious: '', surgical: '', lifestyle: '' });
  const [tempMedicalRecords, setTempMedicalRecords] = useState({
    allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
  });
  const [tempUnselectedNewItems, setTempUnselectedNewItems] = useState({
    allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
  });

  // Credentials reveal modal
  const [showCredentials, setShowCredentials] = useState(false);
  const [newCredentials, setNewCredentials] = useState({ username: '', password: '', patientId: null, fullName: '', phoneNumber: '' });
  const [showCredsPassword, setShowCredsPassword] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const [originalUsername, setOriginalUsername] = useState('');

  // Splitscreen selection state
  const [selectedPatient, setSelectedPatient] = useState(null);
  const selectedPatientRef = useRef(null);
  const [selectedPatientMedical, setSelectedPatientMedical] = useState(null);

  // Dental Chart State
  const [dentalRecords, setDentalRecords] = useState({ diagnoses: [], treatments: [], photos: [], sessions: [], labWorks: [] });
  const [servicesCatalog, setServicesCatalog] = useState([]);
  const [activeOffers, setActiveOffers] = useState({});
  const [diagnosesCatalog, setDiagnosesCatalog] = useState([]);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState(null);
  const [selectedTeeth, setSelectedTeeth] = useState([]); // Array of { tooth: number, surface: number|null }
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState('chart'); // 'chart' | 'medical' | 'timeline'
  const [popupTooth, setPopupTooth] = useState(null); // { tooth: number, surface: number|null, x: number, y: number }
  const [activeChartMode, setActiveChartMode] = useState(null); // null | 'diagnosis' | 'realwork'
  const [proposedServiceId, setProposedServiceId] = useState(null); // set via "Work" button; guards against accidental service changes
  const [changeServiceConfirm, setChangeServiceConfirm] = useState(null); // { newServicesID, newPrice } when confirmation pending
  const [workForDiagnosis, setWorkForDiagnosis] = useState(null); // { ToothNumber, SideNumber, DiagnosisName } — set when "Work" clicked
  const [diagSyncRef, setDiagSyncRef] = useState(null); // { diagnosisId, originalServicesID } — tracks which diagnosis to sync after Real Work save
  const [editingDiagnosisId, setEditingDiagnosisId] = useState(null); // DiagnosisID of an existing record being edited in diagnosis mode
  const [selectedRecordForPhotos, setSelectedRecordForPhotos] = useState(null);
  const [dentalForm, setDentalForm] = useState({
    Status_Of_DiagnosisID: '',
    ServicesID: '',
    Price: '',
    Note: '',
    StatusID: '3', // 3 = Completed, 1 = Planned
    activeForm: 'diagnosis'
  });
  const [stagedWorkList, setStagedWorkList] = useState([]);
  const [activeCatalogTab, setActiveCatalogTab] = useState('diagnoses');
  const [selectedCatalogItem, setSelectedCatalogItem] = useState(null);

  // SVG dimensions for standardization
  const toothWidth = 44;
  const toothHeight = 44;

  // New state variables for drawer and sub-panels
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [billingData, setBillingData] = useState({ cases: [], sessionInvoices: [], standaloneRealWorkInvoices: [] });
  const [invoiceConfirmPopup, setInvoiceConfirmPopup] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // Installments and Invoices Detail States
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [invoiceInstallments, setInvoiceInstallments] = useState([]);
  const [showSplitsConfig, setShowSplitsConfig] = useState(false);
  const [numberOfSplits, setNumberOfSplits] = useState(2);
  const [splitsList, setSplitsList] = useState([]);
  const [splitFrequency, setSplitFrequency] = useState('monthly');
  const [splitStartDate, setSplitStartDate] = useState('');
  const [splitAmountPerInstallment, setSplitAmountPerInstallment] = useState(0);
  const [clinicWishNumber, setClinicWishNumber] = useState('');

  const [prescriptionsList, setPrescriptionsList] = useState([]);
  const [showPrescriptionWizard, setShowPrescriptionWizard] = useState(false);
  const [newPrescription, setNewPrescription] = useState({ Note: '', Type: 'Standard', medications: [], photoIds: [], photos: [] });

  // Medications db list
  const [medicationsDb, setMedicationsDb] = useState([]);
  const [showNewMedicationForm, setShowNewMedicationForm] = useState(false);
  const [newMedicationVal, setNewMedicationVal] = useState('');
  const [medicationSearchQuery, setMedicationSearchQuery] = useState('');

  // Image/Lab Request States
  const [showLabRequestModal, setShowLabRequestModal] = useState(false);
  const [pendingLabOpen, setPendingLabOpen] = useState(null);
  const [pendingFromDashboard, setPendingFromDashboard] = useState(false);
  const [paceOfPhotoPlaces, setPaceOfPhotoPlaces] = useState([]);
  const [photoTypes, setPhotoTypes] = useState([]);
  const [showNewPhotoTypeForm, setShowNewPhotoTypeForm] = useState(false);
  const [newPhotoTypeVal, setNewPhotoTypeVal] = useState('');
  const [selectedLabRequests, setSelectedLabRequests] = useState([]); // Array of { photoOfPresecreptionId, paceOfPhotoId }
  const [addingPlaceForTypeId, setAddingPlaceForTypeId] = useState(null);
  const [inlineNewPlace, setInlineNewPlace] = useState({ Name: '', Location: '', PhoneNumber: '' });
  const [labTypeSearchQuery, setLabTypeSearchQuery] = useState('');
  const [labRequestGlobalNote, setLabRequestGlobalNote] = useState('');
  const [labRequestSaving, setLabRequestSaving] = useState(false);
  const [labPhotoUploadingKey, setLabPhotoUploadingKey] = useState(null);
  const [labPhotoViewModal, setLabPhotoViewModal] = useState(null);
  const [imgZoom, setImgZoom] = useState(1);
  const [imgPan, setImgPan] = useState({x:0, y:0});
  const [imgDragging, setImgDragging] = useState(false);
  const imgDragRef = useRef({startX:0, startY:0, startPanX:0, startPanY:0});
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [workplaceInfo, setWorkplaceInfo] = useState(null);

  // Payment recorder state
  const [showPaymentModal, setShowPaymentModal] = useState(null); // Invoice object or null
  const [paymentForm, setPaymentForm] = useState({ Value: '', TypeOfPayment: 'Cash' });
  const [installmentPayPopup, setInstallmentPayPopup] = useState(null); // { installmentId, invoiceId, price }
  const [installmentPayType, setInstallmentPayType] = useState('Cash');


  // Treatment Sessions (TretSessions) state
  const [tretSessions, setTretSessions] = useState([]);
  const [newSessionForm, setNewSessionForm] = useState({ Date: new Date().toISOString().split('T')[0], Price: '', realWorkIds: [] });
  const [showNewSessionForm, setShowNewSessionForm] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionActionLoading, setSessionActionLoading] = useState(false);
  const [showSessionPopup, setShowSessionPopup] = useState(false);
  const [sessionPopupPrice, setSessionPopupPrice] = useState('');
  const [pendingRealWorkItem, setPendingRealWorkItem] = useState(null);
  const [editingRealWorkId, setEditingRealWorkId] = useState(null); // non-null = completing an existing pending record
  const [groupedPendingRealWorkIds, setGroupedPendingRealWorkIds] = useState([]); // { realWorkId, surface }[] for grouped completion
  const [sessionPopupIsForPending, setSessionPopupIsForPending] = useState(false); // true = popup confirms a pending save

  // Manual "+ Session" popup
  const [showManualSessionPopup, setShowManualSessionPopup] = useState(false);
  const [manualSessionPrice, setManualSessionPrice] = useState('');

  // Next-appointment booking prompt (shown after Pending Real Work save)
  const [showNextApptPrompt, setShowNextApptPrompt] = useState(false);

  // Upcoming appointments for the selected patient (shown in patient header)
  const [upcomingAppts, setUpcomingAppts] = useState([]);
  const [upcomingApptLoading, setUpcomingApptLoading] = useState(false);

  // Sessions page state
  const [sessSubTab, setSessSubTab] = useState('active'); // 'active' | 'archive'
  const [selectedSessionDetail, setSelectedSessionDetail] = useState(null);

  // Lab & Material state
  const [labs, setLabs] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [treatmentLabInfo, setTreatmentLabInfo] = useState({}); // keyed by Real_WorkID
  const [labFormData, setLabFormData] = useState({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });
  const [showLabForm, setShowLabForm] = useState(null); // Real_WorkID or null
  const [newLabForm, setNewLabForm] = useState({ Name: '', Location: '', PhoneNumber: '' });
  const [showNewLabForm, setShowNewLabForm] = useState(false);
  const [newMaterialForm, setNewMaterialForm] = useState({ Name: '', Code: '' });
  const [showNewMaterialForm, setShowNewMaterialForm] = useState(false);
  const [labSaving, setLabSaving] = useState(false);

  const isTreatmentSessionArchived = (realWorkId) => {
    const sessionLinks = (dentalRecords.sessions || []).filter(s => s.Real_WorkID === realWorkId);
    if (sessionLinks.length === 0) return false;
    return sessionLinks.some(link => {
      const session = tretSessions.find(s => s.TretSessionsId === link.TretSessionsId);
      return session && session.Status === 0;
    });
  };

  const isTreatmentActive = (t) => {
    if (t.StatusID === 3) return false;
    return !isTreatmentSessionArchived(t.Real_WorkID);
  };

  // Tooth popup active tab
  const [toothDetailTab, setToothDetailTab] = useState('records'); // 'records' | 'sessions' | 'lab'

  // Photo uploads
  const [photoType, setPhotoType] = useState('Before');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const [toothPhotoPreview, setToothPhotoPreview] = useState(null);

  // Staged files, photos, lab states
  const [stagedPhotos, setStagedPhotos] = useState([]);
  const [showStagedLabFields, setShowStagedLabFields] = useState(false);

  // Hover tooltip state
  const [hoveredTooth, setHoveredTooth] = useState(null); // { tooth, x, y, above }
  const tooltipTimerRef = useRef(null);
  const recognitionRef = useRef(null);
  const [stagedLabForm, setStagedLabForm] = useState({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });
  const [editingLabTreatmentId, setEditingLabTreatmentId] = useState(null);
  const [labReturnContext, setLabReturnContext] = useState(null);
  const [isListening, setIsListening] = useState(false);

  // DiagnosesPatient grouping popup (blue save in diagnosis mode)
  const [diagPatientPopup, setDiagPatientPopup] = useState(false);
  const [diagPatientForm, setDiagPatientForm] = useState({ Price: '', Note: '' });
  const [diagPatientSaving, setDiagPatientSaving] = useState(false);
  const [diagSaving, setDiagSaving] = useState(false);
  const [activeVoiceField, setActiveVoiceField] = useState(null);
  const [diagValidationError, setDiagValidationError] = useState('');
  const [treatValidationError, setTreatValidationError] = useState('');
  const [diagnosesPatientList, setDiagnosesPatientList] = useState([]);
  const [diagnosesPatientTab, setDiagnosesPatientTab] = useState('active');
  const [expandedDPId, setExpandedDPId] = useState(null);
  const dpCardRefs = useRef({});
  const [dpDateFilter, setDpDateFilter] = useState('');
  // IDs saved in this browser session — updated immediately on save success so the
  // session box re-renders with the correct filter before the async DB fetch arrives.
  const [savedDiagIds, setSavedDiagIds] = useState([]);
  // Same-day DiagnosesPatient conflict popup (holds the existing restored DP record)
  const [sameDayDPPopup, setSameDayDPPopup] = useState(null);
  // IDs of DiagnosesPatient records reactivated this session (for green row indicator)
  const [reactivatedDPIds, setReactivatedDPIds] = useState(new Set());
  // Blocks Real Work access when the target tooth has no active diagnosis
  const [noDiagPopup, setNoDiagPopup] = useState(false);
  const [diagDuplicateWarning, setDiagDuplicateWarning] = useState(false);
  // DiagnosesPatientID of the DP being worked on — used to group sessions by DP+date
  const [activeWorkDPId, setActiveWorkDPId] = useState(null);

  const closeToothPopup = () => {
    setPopupTooth(null);
    setSelectedTeeth([]);
    setStagedPhotos([]);
    setShowStagedLabFields(false);
    setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });
    setEditingDiagnosisId(null);
  };

  // Panel 1 Tab
  const [panel1Tab, setPanel1Tab] = useState('Records'); // 'Records' | 'Profile'
  const [showCatalogModal, setShowCatalogModal] = useState(null); // null | 'diagnoses' | 'services'
  const [catalogModalSearch, setCatalogModalSearch] = useState('');
  const [activeCatalogPanel, setActiveCatalogPanel] = useState(null); // null | 'diagnoses' | 'services'
  const [showAddDiagModal, setShowAddDiagModal] = useState(false);
  const [showAddServiceModal, setShowAddServiceModal] = useState(false);
  const [newDiagForm, setNewDiagForm] = useState({ Name: '', Code: '', Description: '', Icon: '' });
  const [newServiceForm, setNewServiceForm] = useState({ Name: '', Code: '', Price: '', Icon: '', CategoryID: '' });
  const [catalogAddLoading, setCatalogAddLoading] = useState(false);

  const location = useLocation();
  const navigate  = useNavigate();

  // Monitor navigation state to toggle drawer
  useEffect(() => {
    getSocialLinks().then(links => {
      const row = (links || []).find(l => l.Name === 'Clinic Number');
      if (row?.Link) setClinicWishNumber(row.Link);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (location.state?.openDrawer) {
      setIsDrawerOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  // Auto-select patient when returning from Calendar booking flow
  useEffect(() => {
    const returnPatientId = location.state?.returnPatientId;
    if (!returnPatientId || patients.length === 0) return;
    const patient = patients.find(p => String(p.PatientID) === String(returnPatientId));
    if (patient) {
      setSelectedPatient(patient);
      // Clear stale dental chart data and explicitly re-fetch so the chart
      // renders immediately without requiring a full browser reload
      setDentalRecords({ diagnoses: [], treatments: [], photos: [], sessions: [], labWorks: [] });
      fetchPatientDentalRecords(patient.PatientID);
      fetchPatientTretSessions(patient.PatientID);
      fetchDiagnosesPatient(patient.PatientID);
      const _openLabId = location.state?.openLabTreatmentId;
      if (_openLabId) {
        setPendingLabOpen(Number(_openLabId));
        setPendingFromDashboard(!!location.state?.fromDashboard);
      }
      window.history.replaceState({}, document.title);
    }
  }, [location.state, patients]);

  // Open the lab edit form when navigating here from the Dashboard lab-request list
  useEffect(() => {
    if (!pendingLabOpen || !dentalRecords.treatments.length) return;
    const trt = dentalRecords.treatments.find(t => t.Real_WorkID === pendingLabOpen);
    if (trt) {
      setPendingLabOpen(null);
      setActiveWorkspaceTab('prescriptions');
      setLabReturnContext({ tab: 'prescriptions', fromDashboard: pendingFromDashboard });
      handleEditLabClick(trt);
    }
  }, [dentalRecords.treatments, pendingLabOpen]);

  // Fetch upcoming appointments for the selected patient
  useEffect(() => {
    if (!selectedPatient) { setUpcomingAppts([]); return; }
    setUpcomingApptLoading(true);
    getPatientBookings(selectedPatient.PatientID)
      .then(bookings => {
        const now = new Date();
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const upcoming = (bookings || []).filter(b => {
          const dateStr = (b.Date || '').split('T')[0];
          return dateStr >= todayStr && b.Status !== 'Cancelled';
        });
        setUpcomingAppts(upcoming);
      })
      .catch(() => setUpcomingAppts([]))
      .finally(() => setUpcomingApptLoading(false));
  }, [selectedPatient]);

  useEffect(() => {
    if (showPrescriptionWizard) {
      fetchMedicationsDb();
      setNewPrescription({ Note: '', Type: 'Standard', medications: [], photoIds: [], photos: [] });
      setMedicationSearchQuery('');
      setShowNewMedicationForm(false);
      setNewMedicationVal('');
    }
  }, [showPrescriptionWizard]);

  useEffect(() => {
    if (showLabRequestModal) {
      fetchPhotoTypes();
      fetchPaceOfPhotoPlaces();
      setSelectedLabRequests([]);
      setLabRequestGlobalNote('');
      setLabTypeSearchQuery('');
      setAddingPlaceForTypeId(null);
      setInlineNewPlace({ Name: '', Location: '', PhoneNumber: '' });
    }
  }, [showLabRequestModal]);

  useEffect(() => {
    if (labPhotoViewModal) { setImgZoom(1); setImgPan({x:0, y:0}); setImgDragging(false); }
  }, [labPhotoViewModal?.src]);

  useEffect(() => {
    if (!popupTooth) {
      setProposedServiceId(null);
      setChangeServiceConfirm(null);
      setWorkForDiagnosis(null);
      setDiagSyncRef(null);
      setShowSessionPopup(false);
      setPendingRealWorkItem(null);
      setSessionPopupPrice('');
      setActiveWorkDPId(null);
      setEditingRealWorkId(null);
      setGroupedPendingRealWorkIds([]);
      setSessionPopupIsForPending(false);
    }
  }, [popupTooth]);

  const fetchSelectedPatientMedical = async (patientId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/medical/patient/${patientId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedPatientMedical(data);
      }
    } catch (err) {
      console.error("Failed to load selected patient medical records:", err);
    }
  };

  const fetchPatientDentalRecords = async (patientId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/${patientId}`);
      if (res.ok) {
        const data = await res.json();
        // Tooth.Number is varchar in DB → comes back as string. Normalize all
        // numeric IDs so strict-equality comparisons work throughout the UI.
        // Tooth.Number is varchar in DB → some IDs come back as strings.
        // Normalize every numeric ID so strict === comparisons work throughout.
        const normNum = v => (v != null && v !== '') ? Number(v) : null;
        // Special tooth names in DB ('Upper','Lower','All') map to UI IDs 51/52/53
        const normToothNum = v => {
          if (v === 'Upper') return 51;
          if (v === 'Lower') return 52;
          if (v === 'All')   return 53;
          return normNum(v);
        };
        const diagnoses = (data.diagnoses || []).map(d => ({
          ...d,
          DiagnosisID:           normNum(d.DiagnosisID),
          ToothNumber:           normToothNum(d.ToothNumber),
          SideNumber:            normNum(d.SideNumber),
          Status_Of_DiagnosisID: normNum(d.Status_Of_DiagnosisID),
          ServicesID:            normNum(d.ServicesID),
          CreatedAt:             d.CreatedAt || null,
        }));
        const treatments = (data.treatments || []).map(t => ({
          ...t,
          Real_WorkID: normNum(t.Real_WorkID),
          ToothNumber: normToothNum(t.ToothNumber),
          SideNumber:  normNum(t.SideNumber),
          ServicesID:  normNum(t.ServicesID),
          StatusID:    normNum(t.StatusID),
        }));
        const photos = (data.photos || []).map(p => ({
          ...p,
          PhotoID:     normNum(p.PhotoID),
          DiagnosisID: normNum(p.DiagnosisID),
          Real_WorkID: normNum(p.Real_WorkID),
        }));
        const sessions = (data.sessions || []).map(s => ({
          ...s,
          TretSessionsId:       normNum(s.TretSessionsId),
          Real_WorkID:          normNum(s.Real_WorkID),
          DiagnosesPatientID:   normNum(s.DiagnosesPatientID),
        }));
        const labWorks = (data.labWorks || []).map(l => ({
          ...l,
          Sending_To_LabID:  normNum(l.Sending_To_LabID),
          Real_WorkID:       normNum(l.Real_WorkID),
          LabID:             normNum(l.LabID),
          Type_Of_MaterialID: normNum(l.Type_Of_MaterialID),
        }));
        setDentalRecords({ diagnoses, treatments, photos, sessions, labWorks });
        return { diagnoses, treatments, photos, sessions, labWorks };
      }
    } catch (err) {
      console.error("Failed to fetch dental records:", err);
    }
  };

  const fetchPatientInvoicesAndPayments = async (patientId) => {
    setInvoiceLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/dental/${patientId}/invoices`);
      if (res.ok) {
        const data = await res.json();
        setBillingData({
          cases: data.cases || [],
          sessionInvoices: data.sessionInvoices || [],
          standaloneRealWorkInvoices: data.standaloneRealWorkInvoices || []
        });
        const flatInvoices = [
          ...(data.cases || []).flatMap(c => (c.realWorkInvoices || []).filter(i => i.invoiceId != null).map(i => ({
            InvoiceID: Number(i.invoiceId),
            Real_WorkID: Number(i.realWorkId),
            Discount: Number(i.discount || 0)
          }))),
          ...(data.standaloneRealWorkInvoices || []).filter(i => i.invoiceId != null).map(i => ({
            InvoiceID: Number(i.invoiceId),
            Real_WorkID: Number(i.realWorkId),
            Discount: Number(i.discount || 0)
          }))
        ];
        setInvoices(flatInvoices);
        setPayments([]);
      }
    } catch (err) {
      console.error("Failed to fetch invoices/payments:", err);
    } finally {
      setInvoiceLoading(false);
    }
  };

  const getInvoicePayments = (invoiceId) => {
    const id = Number(invoiceId);
    for (const c of billingData.cases) {
      if (c.diagnosisInvoice && Number(c.diagnosisInvoice.invoiceId) === id)
        return c.diagnosisInvoice.payments || [];
      for (const rw of c.realWorkInvoices || [])
        if (rw.invoiceId != null && Number(rw.invoiceId) === id)
          return rw.payments || [];
    }
    for (const s of billingData.sessionInvoices || [])
      if (Number(s.invoiceId) === id) return s.payments || [];
    for (const rw of billingData.standaloneRealWorkInvoices || [])
      if (rw.invoiceId != null && Number(rw.invoiceId) === id)
        return rw.payments || [];
    return [];
  };

  const fetchInvoiceInstallments = async (invoiceId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/invoices/${invoiceId}/installments`);
      if (res.ok) {
        const data = await res.json();
        setInvoiceInstallments(data || []);
      }
    } catch (err) {
      console.error("Failed to fetch installments:", err);
    }
  };

  const handlePayInstallment = async (installmentId, invoiceId, typeOfPayment = 'Cash') => {
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/installments/${installmentId}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ TypeOfPayment: typeOfPayment })
      });
      if (res.ok) {
        setInstallmentPayPopup(null);
        setInstallmentPayType('Cash');
        setActionMessage(lang === 'fr' ? 'Échéance payée avec succès !' : 'Installment paid successfully!');
        setTimeout(() => setActionMessage(''), 3000);
        fetchInvoiceInstallments(invoiceId);
        if (selectedPatient) {
          fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
        }
      }
    } catch (err) {
      console.error("Failed to pay installment:", err);
    }
  };

  const handleSaveInstallments = async (invoiceId) => {
    const _saveBal = Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0)
      - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s,p) => s+(Number(p.amountPaid)||0), 0));
    if (splitAmountPerInstallment >= _saveBal) {
      alert(lang === 'fr' ? 'Le montant par échéance doit être inférieur au solde restant.' : 'Installment amount must be less than the remaining balance.');
      return;
    }
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/invoices/${invoiceId}/installments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ installments: splitsList })
      });
      if (res.ok) {
        setActionMessage(lang === 'fr' ? 'Échéances enregistrées avec succès !' : 'Installments saved successfully!');
        setTimeout(() => setActionMessage(''), 3000);
        setShowSplitsConfig(false);
        fetchInvoiceInstallments(invoiceId);
        if (selectedPatient) {
          fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
        }
      } else {
        const errorData = await res.json();
        alert(errorData.message || 'Failed to save installments');
      }
    } catch (err) {
      console.error("Failed to save installments:", err);
    }
  };

  const fetchPaceOfPhotoPlaces = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/places`);
      if (res.ok) {
        const data = await res.json();
        setPaceOfPhotoPlaces(data || []);
      }
    } catch (err) {
      console.error("Failed to fetch Pace_Of_Photo places:", err);
    }
  };

  const fetchPhotoTypes = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/photo-types`);
      if (res.ok) {
        const data = await res.json();
        setPhotoTypes(data || []);
      }
    } catch (err) {
      console.error("Failed to fetch photo types:", err);
    }
  };

  const handleCreatePhotoType = async () => {
    if (!newPhotoTypeVal.trim()) {
      alert('Photo type name is required.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/photo-types`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: newPhotoTypeVal.trim() })
      });
      if (res.ok) {
        const created = await res.json();
        setPhotoTypes(prev => [...prev, created]);
        const defaultPlaceId = paceOfPhotoPlaces[0]?.Pace_Of_PhotoID || '';
        setSelectedLabRequests(prev => [
          ...prev,
          { photoOfPresecreptionId: created.PhotoOfPresecreptionID ?? created.id, paceOfPhotoId: defaultPlaceId }
        ]);
        setShowNewPhotoTypeForm(false);
        setNewPhotoTypeVal('');
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to create photo type');
      }
    } catch (err) {
      alert('Error creating photo type');
    }
  };

  const fetchMedicationsDb = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/medications`);
      if (res.ok) {
        const data = await res.json();
        setMedicationsDb(data || []);
      }
    } catch (err) {
      console.error("Failed to fetch medications database list:", err);
    }
  };

  const handleCreateMedicationDb = async () => {
    if (!newMedicationVal.trim()) {
      alert('Medication name is required.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/medications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: newMedicationVal.trim() })
      });
      if (res.ok) {
        const created = await res.json();
        setMedicationsDb(prev => [...prev, created]);
        setNewPrescription(prev => ({
          ...prev,
          medications: [
            ...prev.medications,
            {
              Name: created.Name,
              NumberOfCapsuleInDay: 1,
              NumberOfDay: 7,
              Note: ''
            }
          ]
        }));
        setShowNewMedicationForm(false);
        setNewMedicationVal('');
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to create medication');
      }
    } catch (err) {
      alert('Error creating medication');
    }
  };

  const fetchPatientPrescriptions = async (patientId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/${patientId}/prescriptions`);
      if (res.ok) {
        const data = await res.json();
        setPrescriptionsList(data || []);
      }
    } catch (err) {
      console.error("Failed to fetch prescriptions:", err);
    }
  };

  const fetchPatientTretSessions = async (patientId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/${patientId}/tret-sessions`);
      if (res.ok) {
        const data = await res.json();
        const today = new Date().toLocaleDateString('sv'); // YYYY-MM-DD
        const normalized = (data || []).map(s => ({
          ...s,
          TretSessionsId:     Number(s.TretSessionsId),
          DiagnosesPatientID: s.DiagnosesPatientID != null ? Number(s.DiagnosesPatientID) : null,
        }));
        // Auto-archive any session whose date is before today and is not yet archived.
        // Optimistically update local state immediately; fire PATCH calls in the background.
        const toArchive = normalized.filter(
          s => s.Date && s.Date.split('T')[0] < today && s.Status !== 0
        );
        if (toArchive.length > 0) {
          setTretSessions(normalized.map(s =>
            toArchive.some(a => a.TretSessionsId === s.TretSessionsId)
              ? { ...s, Status: 0 }
              : s
          ));
          toArchive.forEach(s =>
            authFetch(`${BACKEND_URL}/dental/tret-sessions/${s.TretSessionsId}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 0 })
            }).catch(() => {})
          );
        } else {
          setTretSessions(normalized);
        }
      }
    } catch (err) {
      console.error('Failed to fetch treatment sessions:', err);
    }
  };

  const fetchDiagnosesPatient = async (patientId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/${patientId}/diagnoses-patient`);
      if (res.ok) { const d = await res.json(); setDiagnosesPatientList(d || []); }
    } catch (err) {
      console.error('Failed to fetch DiagnosesPatient:', err);
    }
  };

  const fetchLabs = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/labs`);
      if (res.ok) { const d = await res.json(); setLabs(d || []); }
    } catch {}
  };

  const fetchMaterials = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/materials`);
      if (res.ok) { const d = await res.json(); setMaterials(d || []); }
    } catch {}
  };

  const fetchTreatmentLab = async (realWorkId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/dental/treatments/${realWorkId}/lab`);
      if (res.ok) {
        const d = await res.json();
        setTreatmentLabInfo(prev => ({ ...prev, [realWorkId]: d }));
      }
    } catch {}
  };

  const handleCreateTretSession = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !newSessionForm.Date) return;
    setSessionActionLoading(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Date: newSessionForm.Date,
          Price: newSessionForm.Price ? Number(newSessionForm.Price) : 0,
          realWorkIds: newSessionForm.realWorkIds
        })
      });
      if (res.ok) {
        setShowNewSessionForm(false);
        setNewSessionForm({ Date: new Date().toISOString().split('T')[0], Price: '', realWorkIds: [] });
          await fetchPatientTretSessions(selectedPatient.PatientID);
          await fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
        setActionMessage(lang === 'fr' ? 'Session créée avec succès !' : 'Session created successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const d = await res.json();
        alert(d.message || 'Failed to create session');
      }
    } catch (err) { console.error(err); }
    finally { setSessionActionLoading(false); }
  };

  const handleCreateManualSession = async () => {
    if (!selectedPatient) return;
    setSessionActionLoading(true);
    try {
      const todayStr = new Date().toLocaleDateString('sv');
      const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Date: todayStr, Price: manualSessionPrice ? Number(manualSessionPrice) : 0, realWorkIds: [] })
      });
      if (res.ok) {
        setShowManualSessionPopup(false);
        setManualSessionPrice('');
        await fetchPatientTretSessions(selectedPatient.PatientID);
        await fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
        setActionMessage(lang === 'fr' ? 'Séance créée avec succès !' : 'Session created successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const d = await res.json();
        alert(d.message || 'Failed to create session');
      }
    } catch (err) { console.error(err); }
    finally { setSessionActionLoading(false); }
  };

  const handleArchiveSession = async (sessionId, currentStatus) => {
    const newStatus = currentStatus === 0 ? 1 : 0;
    try {
      await authFetch(`${BACKEND_URL}/dental/tret-sessions/${sessionId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      setTretSessions(prev => prev.map(s =>
        s.TretSessionsId === sessionId ? { ...s, Status: newStatus } : s
      ));
    } catch (err) {
      console.error('Failed to update session status:', err);
    }
  };

  const handlePrintSession = (session) => {
    const patient   = selectedPatient;
    const doctorN   = doctorInfo?.FullName || doctorName || '';
    const clinicN   = workplaceInfo?.Name || '';
    const clinicLoc = workplaceInfo?.Location || '';

    const treatments          = session.treatments || [];
    const diagnoses           = session.diagnoses  || [];
    const sessionPrice        = Number(session.Price) || 0;
    const sessDateStr         = session.Date ? session.Date.substring(0, 10) : '';
    const completedTreatments = treatments.filter(t => {
      if (t.StatusID !== 3) return false;
      const created = t.CreatedAt ? new Date(t.CreatedAt).toLocaleDateString('sv') : null;
      return created === sessDateStr;
    });
    const continuedTreatments = treatments.filter(t => {
      if (t.StatusID !== 3) return false;
      const created = t.CreatedAt ? new Date(t.CreatedAt).toLocaleDateString('sv') : null;
      return created !== sessDateStr;
    });
    const pendingTreatments   = treatments.filter(t => t.StatusID !== 3);
    const completedServTotal  = completedTreatments
      .reduce((s, t) => s + (Number(t.InvoiceTotal || t.ServicePrice) || 0), 0);
    const sessionDP           = diagnosesPatientList.find(dp => dp.Date && dp.Date.split('T')[0] === sessDateStr);
    const dpVisitPrice        = sessionDP ? (Number(sessionDP.Price) || 0) : 0;
    const dpNote              = sessionDP?.Note || '';
    const grandTotal          = sessionPrice + dpVisitPrice + completedServTotal;
    const printedAt           = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    const sessionDateFmt      = new Date(session.Date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const fmtTooth = (n) => n===51?'Upper':n===52?'Lower':n===53?'All':(n||'—');

    const diagRowsHtml = diagnoses.map((d, i) =>
      `<tr>
        <td style="color:#94a3b8;font-size:11px">${i + 1}</td>
        <td><strong style="color:#b45309">${d.DiagnosisName || '—'}</strong></td>
        <td>${fmtTooth(d.ToothNumber)}</td>
        <td>${d.SideNumber || '—'}</td>
        <td style="color:#64748b">${d.ServiceName || '—'}</td>
        <td style="text-align:right;font-weight:600;color:#92400e">${d.ServicePrice ? Number(d.ServicePrice).toFixed(2) + ' Dhs' : '—'}</td>
      </tr>`
    ).join('');

    const doneRowsHtml = completedTreatments.map((t, i) =>
      `<tr>
        <td style="color:#94a3b8;font-size:11px">${i + 1}</td>
        <td>
          <strong>${t.ServiceName || '—'}</strong>
          ${t.ServiceCode ? `<br/><span style="font-size:10px;color:#94a3b8">${t.ServiceCode}</span>` : ''}
          ${t.Note ? `<br/><span style="font-size:10.5px;color:#64748b;font-style:italic">${t.Note}</span>` : ''}
        </td>
        <td>${fmtTooth(t.ToothNumber)}</td>
        <td>${t.SideNumber || '—'}</td>
        <td style="font-size:10px;color:#94a3b8">${t.NbrOfInvoice || '—'}</td>
        <td style="text-align:right;font-weight:700;color:#15803d">${Number(t.InvoiceTotal || t.ServicePrice || 0).toFixed(2)} Dhs</td>
      </tr>`
    ).join('');

    const pendRowsHtml = pendingTreatments.map((t, i) =>
      `<tr style="opacity:0.75">
        <td style="color:#94a3b8;font-size:11px">${i + 1}</td>
        <td>
          <strong style="color:#64748b">${t.ServiceName || '—'}</strong>
          ${t.ServiceCode ? `<br/><span style="font-size:10px;color:#94a3b8">${t.ServiceCode}</span>` : ''}
        </td>
        <td>${fmtTooth(t.ToothNumber)}</td>
        <td>${t.SideNumber || '—'}</td>
        <td><span style="display:inline-block;padding:2px 8px;background:#f1f5f9;color:#64748b;border-radius:4px;font-size:10px;font-weight:700">${t.StatusName || 'Pending'}</span></td>
      </tr>`
    ).join('');

    const contRowsHtml = continuedTreatments.map((t, i) =>
      `<tr style="opacity:0.7">
        <td style="color:#94a3b8;font-size:11px">${i + 1}</td>
        <td>
          <strong style="color:#0369a1">${t.ServiceName || '—'}</strong>
          ${t.ServiceCode ? `<br/><span style="font-size:10px;color:#94a3b8">${t.ServiceCode}</span>` : ''}
        </td>
        <td>${fmtTooth(t.ToothNumber)}</td>
        <td>${t.SideNumber || '—'}</td>
        <td><span style="display:inline-block;padding:2px 8px;background:#e0f2fe;color:#0369a1;border-radius:4px;font-size:10px;font-weight:700">${t.EndAt ? t.EndAt.substring(0,10) : 'Later'}</span></td>
      </tr>`
    ).join('');

    const totalBreakdown = [
      dpVisitPrice > 0 ? `Consultation: ${dpVisitPrice.toFixed(2)} Dhs` : '',
      completedServTotal > 0 ? `Treatments: ${completedServTotal.toFixed(2)} Dhs` : '',
      sessionPrice > 0 ? `Session fee: ${sessionPrice.toFixed(2)} Dhs` : ''
    ].filter(Boolean).join(' + ') || 'No billable items';

    const win = window.open('', '_blank', 'width=920,height=820');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/>
      <title>Session #${session.SessionNumber} — ${patient?.FullName || ''}</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#111;padding:36px 40px;font-size:13px;line-height:1.5}
        .hdr{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:20px;margin-bottom:24px;border-bottom:3px solid #0ea5e9}
        .brand{font-size:20px;font-weight:800;color:#0ea5e9;letter-spacing:-0.4px}
        .brand small{display:block;font-size:11px;font-weight:400;color:#64748b;margin-top:2px}
        .pat{text-align:right}
        .pat-name{font-size:17px;font-weight:700;color:#1e293b}
        .pat-meta{font-size:11.5px;color:#64748b;margin-top:4px;line-height:1.7}
        .sess-banner{display:flex;align-items:center;gap:16px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:14px 20px;margin-bottom:24px}
        .sess-num{background:#0ea5e9;color:#fff;border-radius:8px;padding:8px 14px;font-size:18px;font-weight:800;white-space:nowrap}
        .sess-date{font-size:13px;font-weight:600;color:#0369a1}
        .sess-date small{display:block;font-size:11px;font-weight:400;color:#64748b;margin-top:2px}
        .sec-title{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;padding:6px 0;border-bottom:2px solid #e5e7eb;margin:20px 0 10px;display:flex;align-items:center;gap:8px}
        .sec-title.diag{color:#b45309;border-color:#fde68a}
        .sec-title.done{color:#166534;border-color:#86efac}
        .sec-title.cont{color:#0369a1;border-color:#bae6fd}
        .sec-title.pend{color:#94a3b8;border-color:#e2e8f0}
        table{width:100%;border-collapse:collapse;margin-bottom:10px}
        th{padding:8px 12px;text-align:left;font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;background:#f8fafc;border-bottom:2px solid #e2e8f0;color:#475569}
        td{padding:9px 12px;border-bottom:1px solid #f1f5f9;font-size:12.5px;color:#374151;vertical-align:middle}
        tr:last-child td{border-bottom:none}
        .fee-row{display:flex;justify-content:space-between;align-items:center;padding:9px 14px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;margin:10px 0}
        .fee-label{font-size:12px;color:#92400e;font-weight:600}
        .fee-label small{display:block;font-size:10px;font-weight:400;color:#b45309;margin-top:1px}
        .fee-val{font-size:13px;font-weight:700;color:#92400e}
        .notes-box{background:#f8fafc;border-left:3px solid #94a3b8;border-radius:0 8px 8px 0;padding:11px 15px;margin:10px 0 18px}
        .notes-box h4{font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:5px}
        .notes-box p{font-size:12.5px;color:#374151;line-height:1.6}
        .pend-note{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;padding:9px 14px;font-size:10.5px;color:#64748b;text-align:center;margin-top:6px;font-style:italic}
        .total-bar{display:flex;justify-content:space-between;align-items:center;background:#f0fdf4;border:2px solid #86efac;border-radius:10px;padding:14px 22px;margin-top:16px}
        .total-lbl{font-size:12px;font-weight:700;color:#166534;text-transform:uppercase;letter-spacing:0.5px}
        .total-lbl small{display:block;font-size:10px;font-weight:400;color:#4ade80;margin-top:2px}
        .total-amt{font-size:26px;font-weight:800;color:#15803d;letter-spacing:-0.5px}
        .footer{margin-top:36px;padding-top:12px;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:flex-end;font-size:10.5px;color:#94a3b8}
        .footer-sig{text-align:right}
        .footer-sig strong{display:block;font-size:12.5px;font-weight:700;color:#1e293b}
        @media print{body{padding:16px 20px}}
      </style>
    </head><body>

      <div class="hdr">
        <div>
          <div class="brand">${clinicN || 'Dental Clinic'}<small>${clinicLoc || 'Visit Report'}</small></div>
          ${doctorN ? `<div style="font-size:11.5px;color:#475569;margin-top:6px">Dr. ${doctorN}</div>` : ''}
        </div>
        <div class="pat">
          <div class="pat-name">${patient?.FullName || ''}</div>
          <div class="pat-meta">
            ${patient?.PhoneNumber ? patient.PhoneNumber + '<br/>' : ''}
            ${patient?.DateOfBirth ? 'DOB: ' + new Date(patient.DateOfBirth).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) : ''}
          </div>
        </div>
      </div>

      <div class="sess-banner">
        <div class="sess-num">Session #${session.SessionNumber}</div>
        <div class="sess-date">${sessionDateFmt}<small>Printed: ${printedAt}</small></div>
      </div>

      ${diagnoses.length > 0 ? `
      <div class="sec-title diag">Diagnoses &nbsp;(${diagnoses.length})</div>
      <table>
        <thead><tr><th>#</th><th>Diagnosis</th><th>Tooth</th><th>Side</th><th>Service</th><th style="text-align:right">Price</th></tr></thead>
        <tbody>
          ${diagRowsHtml}
        </tbody>
      </table>` : ''}

      ${dpVisitPrice > 0 ? `
      <div class="fee-row">
        <div class="fee-label">Consultation Fee <small>Diagnosis visit price</small></div>
        <div class="fee-val">${dpVisitPrice.toFixed(2)} Dhs</div>
      </div>` : ''}

      ${dpNote ? `
      <div class="notes-box">
        <h4>Consultation Notes</h4>
        <p>${dpNote}</p>
      </div>` : ''}

      ${completedTreatments.length > 0 ? `
      <div class="sec-title done">Completed Treatments &nbsp;(${completedTreatments.length})</div>
      <table>
        <thead><tr><th>#</th><th>Service</th><th>Tooth</th><th>Side</th><th>Invoice</th><th style="text-align:right">Amount</th></tr></thead>
        <tbody>
          ${doneRowsHtml}
          ${completedServTotal > 0 ? `<tr style="background:#f0fdf4"><td colspan="5" style="text-align:right;font-weight:700;font-size:11px;color:#166534;padding:8px 12px">Treatments Subtotal</td><td style="text-align:right;font-weight:800;color:#166534">${completedServTotal.toFixed(2)} Dhs</td></tr>` : ''}
        </tbody>
      </table>` : ''}

      ${sessionPrice > 0 ? `
      <div class="fee-row">
        <div class="fee-label">Session Fee <small>Custom session price</small></div>
        <div class="fee-val">${sessionPrice.toFixed(2)} Dhs</div>
      </div>` : ''}

      ${continuedTreatments.length > 0 ? `
      <div class="sec-title cont">Completed in Later Session &nbsp;(${continuedTreatments.length}) &mdash; Not Counted Here</div>
      <table>
        <thead><tr><th>#</th><th>Service</th><th>Tooth</th><th>Side</th><th>Completed On</th></tr></thead>
        <tbody>${contRowsHtml}</tbody>
      </table>
      <div class="pend-note" style="border-color:#bae6fd;color:#0369a1">These treatments were started in this session and completed in a later visit. They are counted in their completion session.</div>` : ''}

      ${pendingTreatments.length > 0 ? `
      <div class="sec-title pend">Pending / In-Progress &nbsp;(${pendingTreatments.length}) &mdash; Not Counted</div>
      <table>
        <thead><tr><th>#</th><th>Service</th><th>Tooth</th><th>Side</th><th>Status</th></tr></thead>
        <tbody>${pendRowsHtml}</tbody>
      </table>
      <div class="pend-note">Pending treatments are not included in the session total until completed.</div>` : ''}

      <div class="total-bar">
        <div class="total-lbl">Session Total <small>${totalBreakdown}</small></div>
        <div class="total-amt">${grandTotal.toFixed(2)} Dhs</div>
      </div>

      <div class="footer">
        <div>This report was generated by the Dental Clinic Management System.<br/>Generated: ${printedAt}</div>
        ${doctorN ? `<div class="footer-sig"><strong>Dr. ${doctorN}</strong><small>${clinicN || ''}</small></div>` : ''}
      </div>

      <script>window.onload=()=>{setTimeout(()=>window.print(),400)}</script>
    </body></html>`);
    win.document.close();
  };

  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm(lang === 'fr' ? 'Supprimer cette session ?' : 'Delete this session?')) return;
    try {
      await authFetch(`${BACKEND_URL}/dental/tret-sessions/${sessionId}`, { method: 'DELETE' });
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      if (selectedPatient) {
        fetchPatientTretSessions(selectedPatient.PatientID);
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
      }
    } catch {}
  };

  const handleLinkTreatmentToSession = async (sessionId, realWorkId, link) => {
    // Get current linked treatment IDs
    const session = tretSessions.find(s => s.TretSessionsId === sessionId);
    if (!session) return;
    let currentIds = (session.treatments || []).map(t => t.Real_WorkID);
    let newIds;
    if (link) {
      newIds = [...new Set([...currentIds, realWorkId])];
    } else {
      newIds = currentIds.filter(id => id !== realWorkId);
    }
    try {
      await authFetch(`${BACKEND_URL}/dental/tret-sessions/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ realWorkIds: newIds })
      });
      if (selectedPatient) fetchPatientTretSessions(selectedPatient.PatientID);
    } catch {}
  };

  const handleUpdateTreatmentStatusInSession = async (realWorkId, statusId) => {
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/treatments/${realWorkId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ StatusID: statusId })
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(lang === 'fr' ? (d.messageFr || d.message || 'Erreur') : (d.message || 'Error'));
        return;
      }
      if (selectedPatient) {
        fetchPatientDentalRecords(selectedPatient.PatientID);
        fetchPatientTretSessions(selectedPatient.PatientID);
      }
    } catch {}
  };

  const handleSaveLabInfo = async (realWorkId) => {
    if (!labFormData.LabID || !labFormData.Type_Of_MaterialID) {
      alert(lang === 'fr' ? 'Laboratoire et matériau requis' : 'Lab and material are required');
      return;
    }
    if (labFormData.Status === 'Completed' && (!labFormData.SendAt || !labFormData.ReceivedAt)) {
      alert(lang === 'fr'
        ? 'La date d\'envoi et la date de réception sont obligatoires avant de marquer une demande de laboratoire comme terminée.'
        : 'Send date and received date are required before marking a lab request as completed.');
      return;
    }
    if (labFormData.SendAt && labFormData.ReceivedAt && labFormData.ReceivedAt < labFormData.SendAt) {
      alert(lang === 'fr' ? `La date de réception ne peut pas être antérieure à la date d'envoi` : 'Received date cannot be earlier than sent date');
      return;
    }
    const _today = new Date().toISOString().split('T')[0];
    const _sendPayload = { ...labFormData, Status: (labFormData.Status === 'Received' && labFormData.ReceivedAt && labFormData.ReceivedAt > _today) ? 'Sent' : labFormData.Status };
    setLabSaving(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/treatments/${realWorkId}/lab`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(_sendPayload)
      });
      if (res.ok) {
        setShowLabForm(null);
        setEditingLabTreatmentId(null);
        if (labReturnContext?.fromDashboard) { setLabReturnContext(null); navigate('/doctor-dashboard'); return; }
        if (labReturnContext) { setActiveWorkspaceTab(labReturnContext.tab); setLabReturnContext(null); }
        if (selectedPatient) fetchPatientDentalRecords(selectedPatient.PatientID);
        setActionMessage(lang === 'fr' ? 'Info lab enregistrée !' : 'Lab info saved!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const d = await res.json();
        alert(d.message || 'Failed to save lab info');
      }
    } catch {} finally { setLabSaving(false); }
  };

  const handleDeleteLabInfo = async (realWorkId) => {
    if (!window.confirm(lang === 'fr' ? 'Retirer le lab de ce traitement ?' : 'Remove lab from this treatment?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/treatments/${realWorkId}/lab`, { method: 'DELETE' });
      if (res.ok) {
        setShowLabForm(null);
        setEditingLabTreatmentId(null);
        if (selectedPatient) fetchPatientDentalRecords(selectedPatient.PatientID);
      }
    } catch {}
  };

  const handleEditLabClick = (treatment) => {
    const existing = dentalRecords.labWorks?.find(l => l.Real_WorkID === treatment.Real_WorkID);
    if (existing) {
      setLabFormData({
        LabID: existing.LabID || '',
        Type_Of_MaterialID: existing.Type_Of_MaterialID || '',
        SendAt: existing.SendAt ? existing.SendAt.split('T')[0] : '',
        ReceivedAt: existing.ReceivedAt ? existing.ReceivedAt.split('T')[0] : '',
        Status: existing.LabStatus || 'Pending',
        Note: existing.LabNote || ''
      });
    } else {
      setLabFormData({
        LabID: '',
        Type_Of_MaterialID: '',
        SendAt: '',
        ReceivedAt: '',
        Status: 'Pending',
        Note: ''
      });
    }
    setEditingLabTreatmentId(treatment.Real_WorkID);
  };

  const handleCreateLab = async () => {
    if (!newLabForm.Name.trim()) { alert('Lab name is required'); return; }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/labs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLabForm)
      });
      if (res.ok) {
        const d = await res.json();
        setLabs(prev => [...prev, d]);
        setLabFormData(prev => ({ ...prev, LabID: d.LabID }));
        setNewLabForm({ Name: '', Location: '', PhoneNumber: '' });
        setShowNewLabForm(false);
      }
    } catch {}
  };

  const handleCreateMaterialType = async () => {
    if (!newMaterialForm.Name.trim()) { alert('Material name is required'); return; }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/materials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMaterialForm)
      });
      if (res.ok) {
        const d = await res.json();
        setMaterials(prev => [...prev, d]);
        setLabFormData(prev => ({ ...prev, Type_Of_MaterialID: d.Type_Of_MaterialID }));
        setNewMaterialForm({ Name: '', Code: '' });
        setShowNewMaterialForm(false);
      }
    } catch {}
  };

  const handleAddNewDiagnosis = async () => {
    if (!newDiagForm.Name.trim()) { alert(lang==='fr'?'Nom requis':'Name is required'); return; }
    setCatalogAddLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/services/diagnoses/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: newDiagForm.Name.trim(), Code: newDiagForm.Code || '', Description: newDiagForm.Description || '', Icon: newDiagForm.Icon || '' })
      });
      if (res.ok) {
        const d = await res.json();
        setDiagnosesCatalog(prev => [...prev, d]);
        setNewDiagForm({ Name: '', Code: '', Description: '', Icon: '' });
        setShowAddDiagModal(false);
      }
    } catch {} finally { setCatalogAddLoading(false); }
  };

  const handleAddNewService = async () => {
    if (!newServiceForm.Name.trim()) { alert(lang==='fr'?'Nom requis':'Name is required'); return; }
    if (!newServiceForm.CategoryID) { alert(lang==='fr'?'Catégorie requise':'Category is required'); return; }
    setCatalogAddLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: newServiceForm.Name.trim(), Code: newServiceForm.Code || '', Price: newServiceForm.Price ? Number(newServiceForm.Price) : 0, Icon: newServiceForm.Icon || '', CategoryID: newServiceForm.CategoryID })
      });
      if (res.ok) {
        await fetchDentalCatalogs();
        setNewServiceForm({ Name: '', Code: '', Price: '', Icon: '', CategoryID: '' });
        setShowAddServiceModal(false);
      }
    } catch {} finally { setCatalogAddLoading(false); }
  };

  const fetchDentalCatalogs = async () => {
    try {
      const resSrv = await fetch(`${BACKEND_URL}/services`);
      if (resSrv.ok) {
        const srvData = await resSrv.json();
        setServicesCatalog(srvData);
      }
      const resDiag = await fetch(`${BACKEND_URL}/services/diagnoses/list`);
      if (resDiag.ok) {
        const diagData = await resDiag.json();
        setDiagnosesCatalog(diagData);
      }
      const resOffers = await authFetch(`${BACKEND_URL}/offers?active=true`);
      if (resOffers.ok) {
        const offersData = await resOffers.json();
        const map = {};
        offersData.forEach(o => { map[String(o.ServicesID)] = o.DiscountPercent; });
        setActiveOffers(map);
      }
    } catch (err) {
      console.error("Failed to fetch catalogs:", err);
    }
  };

  const handleSelectPatient = async (p) => {
    setSelectedPatient(p);
    setSelectedPatientMedical(null);
    setSelectedTeeth([]);
    setPopupTooth(null);
    setActiveChartMode(null);
    setActiveWorkspaceTab('chart');
    setSelectedRecordForPhotos(null);
    setStagedWorkList([]);
    setSelectedCatalogItem(null);
    setSavedDiagIds([]);
    setSelectedInvoice(null);
    setInvoiceInstallments([]);
    setDentalRecords({ diagnoses: [], treatments: [], photos: [] });
    setInvoices([]);
    setPayments([]);
    setBillingData({ cases: [], sessionInvoices: [], standaloneRealWorkInvoices: [] });
    setIsDrawerOpen(false); // Close the Patients drawer panel when a patient is selected
    
    setSelectedLabRequests([]);
    setAddingPlaceForTypeId(null);
    setInlineNewPlace({ Name: '', Location: '', PhoneNumber: '' });
    setLabTypeSearchQuery('');
    setLabRequestGlobalNote('');
    
    await Promise.all([
      fetchSelectedPatientMedical(p.PatientID),
      fetchPatientDentalRecords(p.PatientID),
      fetchPatientInvoicesAndPayments(p.PatientID),
      fetchPatientPrescriptions(p.PatientID),
      fetchPatientTretSessions(p.PatientID),
      fetchDiagnosesPatient(p.PatientID),
      fetchPaceOfPhotoPlaces(),
      fetchPhotoTypes(),
      fetchLabs(),
      fetchMaterials()
    ]);
    setSelectedSessionId(null);
    setTreatmentLabInfo({});
    setToothDetailTab('records');
    setSelectedSessionDetail(null);
    setSessSubTab('active');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!showPaymentModal || !paymentForm.Value) return;
    const _pmTotal = Number(showPaymentModal.Total || showPaymentModal.Amount || 0);
    const _pmPaid = getInvoicePayments(showPaymentModal.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
    const _pmRemaining = Math.max(0, _pmTotal - _pmPaid);
    if (Number(paymentForm.Value) > _pmRemaining + 0.001) {
      alert(lang === 'fr' ? `Montant supérieur au solde restant (${_pmRemaining.toFixed(2)} Dhs)` : `Amount exceeds remaining balance (${_pmRemaining.toFixed(2)} Dhs)`);
      return;
    }

    try {
      const res = await authFetch(`${BACKEND_URL}/dental/invoices/${showPaymentModal.InvoiceID}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Value: Number(paymentForm.Value),
          TypeOfPayment: paymentForm.TypeOfPayment
        })
      });

      if (res.ok) {
        await fetchPatientInvoicesAndPayments(selectedPatient.PatientID);
        setShowPaymentModal(null);
        setPaymentForm({ Value: '', TypeOfPayment: 'Cash' });
        setActionMessage(lang === 'fr' ? 'Paiement enregistré avec succès !' : 'Payment recorded successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to record payment');
      }
    } catch (err) {
      console.error(err);
      alert('Error recording payment');
    }
  };

  const handlePhotoUpload = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadLoading(true);
    let anyUploaded = false;
    const pType = activeChartMode === 'diagnosis' ? 'Before' : 'After';

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const _stagedMatch = stagedPhotos.find(p => p._origName === file.name && p._origSize === file.size);
        if (_stagedMatch) {
          const _t = _stagedMatch.Type;
          setActionMessage(lang === 'fr'
            ? `Cette photo est déjà importée comme ${_t === 'Before' ? 'Avant' : 'Après'} pour cette dent.`
            : `This picture is already uploaded as ${_t} for this tooth.`);
          setTimeout(() => setActionMessage(''), 4000);
          continue;
        }
        const _savedMatch = (dentalRecords.photos || []).find(p => p.Name === file.name);
        if (_savedMatch) {
          const _sType = _savedMatch.DiagnosisID ? 'Before' : 'After';
          const _sTooth = _savedMatch.DiagnosisID
            ? (dentalRecords.diagnoses || []).find(d => d.DiagnosisID === _savedMatch.DiagnosisID)?.ToothNumber ?? null
            : (dentalRecords.treatments || []).find(t => t.Real_WorkID === _savedMatch.Real_WorkID)?.ToothNumber ?? null;
          const _curTooth = selectedTeeth[0]?.tooth ?? null;
          if (_sTooth != null && _curTooth != null && _sTooth === _curTooth) {
            setActionMessage(lang === 'fr'
              ? `Cette photo est déjà importée comme ${_sType === 'Before' ? 'Avant' : 'Après'} pour cette dent.`
              : `This picture is already uploaded as ${_sType} for this tooth.`);
          } else {
            setActionMessage(lang === 'fr' ? 'Cette photo existe déjà pour une autre dent.' : 'This picture already exists for another tooth.');
          }
          setTimeout(() => setActionMessage(''), 4000);
          continue;
        }
        const formData = new FormData();
        formData.append('photo', file);
        formData.append('type', pType);
        formData.append('name', file.name);
        if (activeChartMode === 'realwork' && editingRealWorkId) {
          formData.append('realWorkId', String(editingRealWorkId));
        }

        const res = await fetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/photos`, {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          const data = await res.json();
          setStagedPhotos(prev => [...prev, { PhotoID: data.PhotoID, Path: data.Path, Type: pType, _origName: file.name, _origSize: file.size }]);
          anyUploaded = true;
        } else {
          const data = await res.json();
          alert(data.message || 'Failed to upload photo');
        }
      }
      if (anyUploaded) {
        setActionMessage(lang === 'fr' ? 'Photos téléchargées avec succès !' : 'Photos uploaded successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading photo');
    } finally {
      setUploadLoading(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleDeleteStagedPhoto = async (photoId) => {
    if (!window.confirm(lang === 'fr' ? 'Supprimer cette photo temporaire ?' : 'Delete this temporary photo?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/photos/${photoId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setStagedPhotos(prev => prev.filter(p => p.PhotoID !== photoId));
        setActionMessage(lang === 'fr' ? 'Photo supprimée !' : 'Photo deleted!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete photo');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting photo');
    }
  };

  const handlePhotoDelete = async (photoId) => {
    if (!window.confirm(lang === 'fr' ? 'Êtes-vous sûr de vouloir supprimer cette photo ?' : 'Are you sure you want to delete this photo?')) return;

    try {
      const res = await authFetch(`${BACKEND_URL}/dental/photos/${photoId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        await fetchPatientDentalRecords(selectedPatient.PatientID);
        setActionMessage(lang === 'fr' ? 'Photo supprimée avec succès !' : 'Photo deleted successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to delete photo');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting photo');
    }
  };


  const handleUploadPrescriptionPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadLoading(true);
    const fd = new FormData();
    fd.append('photo', file);
    fd.append('type', 'Prescription');
    fd.append('name', file.name);

    try {
      const res = await fetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/photos`, {
        method: 'POST',
        body: fd
      });

      if (res.ok) {
        const data = await res.json();
        setNewPrescription(prev => ({
          ...prev,
          photoIds: [...prev.photoIds, data.PhotoID],
          photos: [...(prev.photos || []), { PhotoID: data.PhotoID, Path: data.Path, Name: file.name }]
        }));
        setActionMessage(lang === 'fr' ? 'Photo d\'ordonnance téléchargée !' : 'Prescription photo uploaded!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to upload photo');
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading prescription photo');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleDeletePrescriptionStagedPhoto = (photoId) => {
    setNewPrescription(prev => ({
      ...prev,
      photoIds: prev.photoIds.filter(id => id !== photoId),
      photos: (prev.photos || []).filter(p => p.PhotoID !== photoId)
    }));
  };

  const toggleMedicationSelection = (med) => {
    const isSelected = newPrescription.medications.some(m => m.Name === med.Name);
    if (isSelected) {
      setNewPrescription(prev => ({
        ...prev,
        medications: prev.medications.filter(m => m.Name !== med.Name)
      }));
    } else {
      setNewPrescription(prev => ({
        ...prev,
        medications: [
          ...prev.medications,
          {
            Name: med.Name,
            NumberOfCapsuleInDay: 1,
            NumberOfDay: 7,
            Note: '',
            UsageName: '1 capsule(s) per day'
          }
        ]
      }));
    }
  };

  const updateSelectedMedication = (name, field, val) => {
    setNewPrescription(prev => ({
      ...prev,
      medications: prev.medications.map(m => {
        if (m.Name === name) {
          if (field === 'NumberOfCapsuleInDay') {
            return { ...m, [field]: val, UsageName: `${val} capsule(s) per day` };
          }
          return { ...m, [field]: val };
        }
        return m;
      })
    }));
  };

  const toggleLabRequestSelection = (typeId) => {
    const isSelected = selectedLabRequests.some(r => r.photoOfPresecreptionId === typeId);
    if (isSelected) {
      setSelectedLabRequests(prev => prev.filter(r => r.photoOfPresecreptionId !== typeId));
    } else {
      const defaultPlaceId = paceOfPhotoPlaces[0]?.Pace_Of_PhotoID || '';
      setSelectedLabRequests(prev => [
        ...prev,
        { photoOfPresecreptionId: typeId, paceOfPhotoId: defaultPlaceId }
      ]);
    }
  };

  const handleSelectPlaceForRequest = (typeId, placeId) => {
    setSelectedLabRequests(prev => prev.map(r => {
      if (r.photoOfPresecreptionId === typeId) {
        return { ...r, paceOfPhotoId: placeId };
      }
      return r;
    }));
  };

  const handleCreatePlaceForTypeInline = async (typeId) => {
    if (!inlineNewPlace.Name || !inlineNewPlace.Name.trim()) {
      alert('Place Name is required.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/places`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inlineNewPlace)
      });
      if (res.ok) {
        const created = await res.json();
        setPaceOfPhotoPlaces(prev => [...prev, created]);
        setSelectedLabRequests(prev => prev.map(r => {
          if (r.photoOfPresecreptionId === typeId) {
            return { ...r, paceOfPhotoId: created.Pace_Of_PhotoID };
          }
          return r;
        }));
        setInlineNewPlace({ Name: '', Location: '', PhoneNumber: '' });
        setAddingPlaceForTypeId(null);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to create place');
      }
    } catch (err) {
      console.error('Error creating place inline:', err);
      alert('Error creating place');
    }
  };

  const handleRemoveMedicationRow = (index) => {
    setNewPrescription(prev => ({
      ...prev,
      medications: prev.medications.filter((_, idx) => idx !== index)
    }));
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (newPrescription.medications.length === 0 && !newPrescription.Note.trim()) {
      alert(lang === 'fr' ? 'Veuillez ajouter au moins un médicament ou une note.' : 'Please add at least one medication or a note.');
      return;
    }
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/prescriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Note: newPrescription.Note,
          Type: newPrescription.Type,
          medications: newPrescription.medications,
          photoIds: newPrescription.photoIds
        })
      });
      if (res.ok) {
        await fetchPatientPrescriptions(selectedPatient.PatientID);
        setShowPrescriptionWizard(false);
        setNewPrescription({ Note: '', Type: 'Standard', medications: [], photoIds: [], photos: [] });
        setMedicationSearchQuery('');
        setActionMessage(lang === 'fr' ? 'Ordonnance enregistrée avec succès !' : 'Prescription saved successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to save prescription');
      }
    } catch (err) {
      console.error("Failed to save prescription:", err);
      alert('Error saving prescription');
    }
  };

  const handleSaveLabRequest = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (selectedLabRequests.length === 0) {
      alert(lang === 'fr' ? 'Veuillez sélectionner au moins un type de demande.' : 'Please select at least one request type.');
      return;
    }
    const missingPlace = selectedLabRequests.some(r => !r.paceOfPhotoId);
    if (missingPlace) {
      alert(lang === 'fr' ? 'Veuillez sélectionner un établissement pour chaque demande.' : 'Please select a place for each request.');
      return;
    }

    setLabRequestSaving(true);
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/lab-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: selectedLabRequests,
          note: labRequestGlobalNote
        })
      });
      if (res.ok) {
        await fetchPatientPrescriptions(selectedPatient.PatientID);
        setShowLabRequestModal(false);
        setSelectedLabRequests([]);
        setLabRequestGlobalNote('');
        setLabTypeSearchQuery('');
        setAddingPlaceForTypeId(null);
        setInlineNewPlace({ Name: '', Location: '', PhoneNumber: '' });
        setActionMessage(lang === 'fr' ? 'Demande d\'imagerie/labo enregistrée !' : 'Lab/Image request saved successfully!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to save lab request');
      }
    } catch (err) {
      console.error('Failed to save lab request:', err);
      alert('Error saving lab request');
    } finally {
      setLabRequestSaving(false);
    }
  };

  const handleDeleteMedication = async (id) => {
    if (!window.confirm(lang==='fr'?'Supprimer ce médicament ?':'Delete this medication?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/medications/${id}`, { method:'DELETE' });
      if (res.ok) setMedicationsDb(prev => prev.filter(m => m.MedicationsID !== id));
    } catch {}
  };

  const handleDeletePhotoType = async (id) => {
    if (!window.confirm(lang==='fr'?'Supprimer ce type ?':'Delete this type?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/photo-types/${id}`, { method:'DELETE' });
      if (res.ok) setPhotoTypes(prev => prev.filter(pt => (pt.PhotoOfPresecreptionID ?? pt.id) !== id));
    } catch {}
  };

  const handleDeletePlace = async (id) => {
    if (!window.confirm(lang==='fr'?'Supprimer cet établissement ?':'Delete this place?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/places/${id}`, { method:'DELETE' });
      if (res.ok) setPaceOfPhotoPlaces(prev => prev.filter(pl => pl.Pace_Of_PhotoID !== id));
    } catch {}
  };

  const handleUploadLabPhoto = async (prescriptionId, photoOfPresecreptionId, file) => {
    const key = `${prescriptionId}_${photoOfPresecreptionId}`;
    setLabPhotoUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await authFetch(`${BACKEND_URL}/dental/lab-photos/${prescriptionId}/${photoOfPresecreptionId}`, {
        method: 'POST',
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        setPrescriptionsList(prev => prev.map(p => {
          if (p.PrescriptionID !== prescriptionId) return p;
          return {
            ...p,
            labRequests: (p.labRequests || []).map(r => {
              if (r.PhotoOfPresecreptionID !== photoOfPresecreptionId) return r;
              return { ...r, PhotoUploaded: data.PhotoUploaded, WhenUploadedPhoto: data.WhenUploadedPhoto };
            })
          };
        }));
      }
    } catch {}
    setLabPhotoUploadingKey(null);
  };

  const handleDeletePrescription = async (prescriptionId) => {
    if (!window.confirm(lang==='fr'?'Supprimer cette ordonnance ?':'Delete this prescription?')) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/prescriptions/${prescriptionId}`, { method:'DELETE' });
      if (res.ok) {
        setPrescriptionsList(prev => prev.filter(p => p.PrescriptionID !== prescriptionId));
        setActionMessage(lang==='fr'?'Ordonnance supprimée':'Prescription deleted');
        setTimeout(() => setActionMessage(''), 3000);
      }
    } catch {}
  };

  const handleCreateNewPlace = async () => {
    if (!newPlaceForm.Name.trim()) {
      alert('Place name is required.');
      return;
    }
    try {
      const res = await fetch(`${BACKEND_URL}/dental/places`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPlaceForm)
      });
      if (res.ok) {
        const created = await res.json();
        setPaceOfPhotoPlaces(prev => [...prev, created]);
        setShowNewPlaceForm(false);
        setNewPlaceForm({ Name: '', Location: '', PhoneNumber: '' });
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to create place');
      }
    } catch (err) {
      alert('Error creating place');
    }
  };

  const handleSendLabRequestWhatsApp = (pres, patient, doctor, workplace) => {
    const isLegacy = pres.Note && pres.Note.trim().startsWith('{');
    const clinicName = workplace?.Name || 'Our Clinic';
    const clinicLocation = workplace?.Location || '';
    
    let reqSection = [];
    if (isLegacy) {
      let parsed = {};
      try { parsed = JSON.parse(pres.Note); } catch(e) {}
      const place = pres.place || {};
      reqSection = [
        parsed.requestType ? `*Type:* ${parsed.requestType}` : '',
        parsed.requestName ? `*Request:* ${parsed.requestName}` : '',
        parsed.note ? `*Notes:* ${parsed.note}` : '',
        ``,
        place.Name ? `📍 *Place:* ${place.Name}` : '',
        place.Location ? `🗺️ *Location:* ${place.Location}` : '',
        place.PhoneNumber ? `📞 *Phone:* ${place.PhoneNumber}` : '',
      ].filter(Boolean);
    } else {
      reqSection = (pres.labRequests || []).map((req, idx) => {
        return [
          `📍 *Request #${idx + 1}:* ${req.RequestTypeName || 'Lab/Image Request'}`,
          req.PlaceName ? `  📍 *Place:* ${req.PlaceName}` : '',
          req.PlaceLocation ? `  🗺️ *Location:* ${req.PlaceLocation}` : '',
          req.PlacePhone ? `  📞 *Phone:* ${req.PlacePhone}` : '',
        ].filter(Boolean).join('\n');
      });
      if (pres.Note && pres.Note.trim()) {
        reqSection.push(``, `📝 *Instructions:* ${pres.Note}`);
      }
    }

    const msg = [
      `🏥 *${clinicName}*${clinicLocation ? ` - ${clinicLocation}` : ''}`,
      `👤 *Patient:* ${patient?.FullName || ''}`,
      `🩺 *Doctor:* ${doctor?.FullName || ''}`,
      ``,
      `📋 *Lab/Image Request*`,
      ...reqSection
    ].filter(Boolean).join('\n');

    const phone = (patient?.PhoneNumber || '').replace(/\D/g, '');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handlePrintLabRequest = (pres, patient, doctor, workplace) => {
    const isLegacy = pres.Note && pres.Note.trim().startsWith('{');
    const clinicName = workplace?.Name || 'Our Clinic';
    const clinicLocation = workplace?.Location || '';
    const date = new Date(pres.CreatedAt).toLocaleDateString();

    let requestContentHtml = '';
    if (isLegacy) {
      let parsed = {};
      try { parsed = JSON.parse(pres.Note); } catch(e) {}
      const place = pres.place || {};
      requestContentHtml = `
        <div class="request-box">
          ${parsed.requestType ? `<div class="request-type">${parsed.requestType}</div>` : ''}
          <div class="request-name">${parsed.requestName || 'Lab / Image Request'}</div>
          ${parsed.note ? `<div class="note-box" style="margin-top:10px;">📝 ${parsed.note}</div>` : ''}
        </div>
        ${place.Name ? `
        <div class="section">
          <div class="section-title">Imaging / Lab Place</div>
          <div class="place-box">
            <div class="place-name">📍 ${place.Name}</div>
            ${place.Location ? `<div class="place-detail">🗺️ ${place.Location}</div>` : ''}
            ${place.PhoneNumber ? `<div class="place-detail">📞 ${place.PhoneNumber}</div>` : ''}
          </div>
        </div>` : ''}
      `;
    } else {
      requestContentHtml = `
        <div class="section">
          <div class="section-title">Requested Examinations</div>
          <div style="display: flex; flex-direction: column; gap: 14px; margin: 15px 0;">
            ${(pres.labRequests || []).map((req, idx) => `
              <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; background: #f8fafc;">
                <div style="font-size: 15px; font-weight: 700; color: #0369a1;">📍 ${req.RequestTypeName || 'Lab / Image Request'}</div>
                ${req.PlaceName ? `
                  <div style="font-size: 13px; margin-top: 6px; color: #334155;">
                    <strong>Place:</strong> ${req.PlaceName}
                    ${req.PlaceLocation ? ` &middot; 🗺️ ${req.PlaceLocation}` : ''}
                    ${req.PlacePhone ? ` &middot; 📞 ${req.PlacePhone}` : ''}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </div>
        ${pres.Note && pres.Note.trim() ? `
        <div class="section">
          <div class="section-title">${lang==='fr'?'Instructions g\u00E9n\u00E9rales':'General Instructions'}</div>
          <div class="note-box">📝 ${pres.Note}</div>
        </div>` : ''}
      `;
    }

    const printWindow = window.open('', '_blank', 'width=700,height=900');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${lang==='fr'?'Demande Labo/Imagerie':'Lab/Image Request'}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #111; }
          .header { border-bottom: 3px solid #0ea5e9; padding-bottom: 18px; margin-bottom: 24px; }
          .clinic-name { font-size: 22px; font-weight: 700; color: #0ea5e9; }
          .clinic-info { font-size: 12px; color: #555; margin-top: 4px; }
          .section { margin-bottom: 20px; }
          .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #888; margin-bottom: 8px; font-weight: 600; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .info-row { margin-bottom: 8px; }
          .info-label { font-size: 11px; color: #888; text-transform: uppercase; }
          .info-value { font-size: 14px; font-weight: 600; color: #111; }
          .request-box { border: 2px solid #0ea5e9; border-radius: 10px; padding: 20px; margin: 20px 0; background: #f0f9ff; }
          .request-name { font-size: 18px; font-weight: 700; color: #0369a1; margin-bottom: 6px; }
          .request-type { display: inline-block; background: #0ea5e9; color: #fff; font-size: 11px; padding: 3px 10px; border-radius: 20px; margin-bottom: 10px; }
          .note-box { background: #f8f8f8; border-left: 3px solid #ccc; padding: 10px 14px; border-radius: 4px; font-size: 13px; color: #444; }
          .place-box { border: 1px solid #ddd; border-radius: 8px; padding: 14px; margin-top: 12px; }
          .place-name { font-size: 15px; font-weight: 700; }
          .place-detail { font-size: 12px; color: #555; margin-top: 3px; }
          .signature-area { margin-top: 60px; border-top: 1px solid #ccc; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
          .signature-box { text-align: center; }
          .signature-line { width: 180px; border-bottom: 1.5px solid #111; margin-bottom: 6px; height: 48px; }
          .signature-label { font-size: 11px; color: #888; }
          .doctor-name-print { font-size: 13px; font-weight: 600; }
          .date-print { font-size: 11px; color: #888; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">${clinicName}</div>
          <div class="clinic-info">${clinicLocation}</div>
        </div>

        <div class="section">
          <div class="section-title">${lang==='fr'?'Informations Patient':'Patient Information'}</div>
          <div class="info-grid">
            <div class="info-row"><div class="info-label">${lang==='fr'?'Nom Complet':'Full Name'}</div><div class="info-value">${patient?.FullName || ''}</div></div>
            <div class="info-row"><div class="info-label">${lang==='fr'?'T\u00E9l\u00E9phone':'Phone'}</div><div class="info-value">${patient?.PhoneNumber || ''}</div></div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">${lang==='fr'?'M\u00E9decin':'Doctor'}</div>
          <div class="info-row"><div class="info-value">${doctor?.FullName || ''}</div></div>
        </div>

        ${requestContentHtml}

        <div class="signature-area">
          <div class="date-print">${lang==='fr'?'Date :':'Date:'} ${date}</div>
          <div class="signature-box">
            <div class="signature-line"></div>
            <div class="doctor-name-print">Dr. ${doctor?.FullName || ''}</div>
            <div class="signature-label">${lang==='fr'?'Signature du M\u00E9decin':'Doctor\u0027s Signature'}</div>
          </div>
        </div>

        <script>window.onload = () => window.print();<\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleSendMedicationWhatsApp = (pres, patient, doctor, workplace) => {
    const clinicName = workplace?.Name || 'Our Clinic';
    const clinicLocation = workplace?.Location || '';
    const medLines = (pres.medications || []).map(med => {
      let line = `💊 *${med.Name}*`;
      if (med.UsageName) line += ` - ${med.UsageName}`;
      if (med.NbrOfDays) line += ` (${med.NbrOfDays} days)`;
      if (med.Note) line += ` [Note: ${med.Note}]`;
      return line;
    });
    
    const msg = [
      `🏥 *${clinicName}*${clinicLocation ? ` - ${clinicLocation}` : ''}`,
      `👤 *Patient:* ${patient?.FullName || ''}`,
      `🩺 *Doctor:* ${doctor?.FullName || ''}`,
      ``,
      `📋 *Medication Prescription*`,
      ...medLines,
      pres.Note ? `*Instructions:* ${pres.Note}` : '',
    ].filter(Boolean).join('\n');
    const phone = (patient?.PhoneNumber || '').replace(/\D/g, '');
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handlePrintMedication = (pres, patient, doctor, workplace) => {
    const clinicName = workplace?.Name || 'Our Clinic';
    const clinicLocation = workplace?.Location || '';
    const date = new Date(pres.CreatedAt).toLocaleDateString();

    const printWindow = window.open('', '_blank', 'width=700,height=900');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>${lang==='fr'?'Ordonnance m\u00E9dicale':'Medication Prescription'}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #111; }
          .header { border-bottom: 3px solid #0ea5e9; padding-bottom: 18px; margin-bottom: 24px; }
          .clinic-name { font-size: 22px; font-weight: 700; color: #0ea5e9; }
          .clinic-info { font-size: 12px; color: #555; margin-top: 4px; }
          .section { margin-bottom: 20px; }
          .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #888; margin-bottom: 8px; font-weight: 600; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
          .info-row { margin-bottom: 8px; }
          .info-label { font-size: 11px; color: #888; text-transform: uppercase; }
          .info-value { font-size: 14px; font-weight: 600; color: #111; }
          .meds-list { margin: 20px 0; display: flex; flex-direction: column; gap: 12px; }
          .med-item { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; background: #f8fafc; }
          .med-name { font-size: 15px; font-weight: 700; color: #0f172a; }
          .med-details { font-size: 13px; color: #475569; margin-top: 4px; }
          .med-note { font-size: 12px; color: #64748b; font-style: italic; margin-top: 4px; border-left: 2px solid #cbd5e1; padding-left: 8px; }
          .note-box { background: #f8f8f8; border-left: 3px solid #ccc; padding: 10px 14px; border-radius: 4px; font-size: 13px; color: #444; margin-top: 20px; }
          .signature-area { margin-top: 60px; border-top: 1px solid #ccc; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; }
          .signature-box { text-align: center; }
          .signature-line { width: 180px; border-bottom: 1.5px solid #111; margin-bottom: 6px; height: 48px; }
          .signature-label { font-size: 11px; color: #888; }
          .doctor-name-print { font-size: 13px; font-weight: 600; }
          .date-print { font-size: 11px; color: #888; }
          @media print { body { padding: 20px; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="clinic-name">${clinicName}</div>
          <div class="clinic-info">${clinicLocation}</div>
        </div>

        <div class="section">
          <div class="section-title">${lang==='fr'?'Informations Patient':'Patient Information'}</div>
          <div class="info-grid">
            <div class="info-row"><div class="info-label">${lang==='fr'?'Nom Complet':'Full Name'}</div><div class="info-value">${patient?.FullName || ''}</div></div>
            <div class="info-row"><div class="info-label">${lang==='fr'?'T\u00E9l\u00E9phone':'Phone'}</div><div class="info-value">${patient?.PhoneNumber || ''}</div></div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">${lang==='fr'?'M\u00E9decin':'Doctor'}</div>
          <div class="info-row"><div class="info-value">${doctor?.FullName || ''}</div></div>
        </div>

        <div class="section">
          <div class="section-title">${lang==='fr'?'M\u00E9dicaments prescrits':'Prescribed Medications'}</div>
          <div class="meds-list">
            ${(pres.medications || []).map(med => `
              <div class="med-item">
                <div class="med-name">💊 ${med.Name}</div>
                <div class="med-details">${med.UsageName} &middot; ${med.NbrOfDays} Days</div>
                ${med.Note ? `<div class="med-note">Note: ${med.Note}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        ${pres.Note ? `
        <div class="section">
          <div class="section-title">${lang==='fr'?'Instructions g\u00E9n\u00E9rales':'General Instructions'}</div>
          <div class="note-box">📝 ${pres.Note}</div>
        </div>` : ''}

        <div class="signature-area">
          <div class="date-print">${lang==='fr'?'Date :':'Date:'} ${date}</div>
          <div class="signature-box">
            <div class="signature-line"></div>
            <div class="doctor-name-print">Dr. ${doctor?.FullName || ''}</div>
            <div class="signature-label">${lang==='fr'?'Signature du M\u00E9decin':'Doctor\u0027s Signature'}</div>
          </div>
        </div>

        <script>window.onload = () => window.print();<\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Form State
  const [formData, setFormData] = useState({
    Username: '',
    Password: '',
    FullName: '',
    PhoneNumber: '',
    Avatar: '',
    Gender: 'Male',
    DateOfBirth: '',
    Group: 'Normal',
    Status: '1',
    CityID: '',
    CityName: ''
  });

  useEffect(() => {
    fetchPatients();
    fetchCities();
    fetchDentalCatalogs();

    getDoctorProfile()
      .then((data) => {
        if (data) {
          setDoctorName(data.FullName || '');
          setDoctorAvatar(data.Avatar || '');
          setDoctorInfo(data);
        }
      })
      .catch((err) => console.error('Failed to fetch doctor profile:', err));

    // Fetch first workplace for use as clinic name in print/WhatsApp
    getWorkplaces().then(data => {
      if (Array.isArray(data) && data.length > 0) {
        setWorkplaceInfo(data[0]);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => { selectedPatientRef.current = selectedPatient; }, [selectedPatient]);

  useEffect(() => {
    const handlePatientChanged = () => fetchPatients();
    const handleDentalChanged = ({ PatientID }) => {
      const current = selectedPatientRef.current;
      if (!current) return;
      const pid = current.PatientID;
      if (PatientID === null || String(pid) === String(PatientID)) {
        fetchPatientDentalRecords(pid);
        fetchPatientTretSessions(pid);
        fetchPatientInvoicesAndPayments(pid);
        fetchPatientPrescriptions(pid);
        fetchDiagnosesPatient(pid);
      }
    };
    socket.on('patient:created', handlePatientChanged);
    socket.on('patient:updated', handlePatientChanged);
    socket.on('patient:deleted', handlePatientChanged);
    socket.on('dental:changed', handleDentalChanged);
    return () => {
      socket.off('patient:created', handlePatientChanged);
      socket.off('patient:updated', handlePatientChanged);
      socket.off('patient:deleted', handlePatientChanged);
      socket.off('dental:changed', handleDentalChanged);
    };
  }, []);

  const fetchCities = () => {
    fetch(`${API_BASE}/cities`)
      .then(res => res.json())
      .then(data => Array.isArray(data) ? setCities(data) : setCities([]))
      .catch(() => setCities([]));
  };

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await fetch(API_BASE);
      const data = await res.json();
      const newPatients = Array.isArray(data) ? data : [];
      setPatients(newPatients);
      
      // Sync selectedPatient with fresh data. Use functional form so we read the
      // current (not stale closure) value — prevents archive race where fetchPatients
      // overwrites a just-cleared selectedPatient with the now-archived record.
      setSelectedPatient(prev => {
        if (!prev) return null;
        const updated = newPatients.find(p => String(p.PatientID) === String(prev.PatientID));
        return updated ?? prev;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPatients = [...patients]
    .filter(p => {
      const q = search.trim().toLowerCase();
      let matchesSearch = true;
      if (q) {
        switch (searchField) {
          case 'id':       matchesSearch = String(p.PatientID).includes(q); break;
          case 'name':     matchesSearch = (p.FullName || '').toLowerCase().includes(q); break;
          case 'phone':    matchesSearch = (p.PhoneNumber || '').includes(q); break;
          case 'birthday': {
            const s = p.DateOfBirth ? p.DateOfBirth.split('T')[0] : '';
            matchesSearch = s.includes(q) || formatDate(p.DateOfBirth).toLowerCase().includes(q);
            break;
          }
          case 'age': {
            const age = getAgeYears(p.DateOfBirth);
            matchesSearch = age !== null && String(age).includes(q);
            break;
          }
          case 'created': {
            const cs = p.CreatedAt ? p.CreatedAt.split('T')[0] : '';
            matchesSearch = cs.includes(q) || formatDate(p.CreatedAt).toLowerCase().includes(q);
            break;
          }
          default: matchesSearch = true;
        }
      }
      if (activeListTab === 'Active')   return matchesSearch && String(p.Status) === '1';
      if (activeListTab === 'Archived') return matchesSearch && String(p.Status) === '0';
      return matchesSearch;
    })
    .sort((a, b) => {
      const aVal = getSortValue(a, searchField);
      const bVal = getSortValue(b, searchField);
      if (aVal < bVal) return sortDir === 'asc' ? -1 :  1;
      if (aVal > bVal) return sortDir === 'asc' ?  1 : -1;
      return 0;
    });

  const handleOpenAdd = () => {
    setEditingId(null);
    setIsReadOnly(false);
    setFormData({
      Username: '', Password: '', FullName: '', PhoneNumber: '', 
      Avatar: '/avatars/male.svg', Gender: 'Male', DateOfBirth: '', Group: 'Normal', Status: '1', CityID: '', CityName: ''
    });
    setTempMedicalRecords({
      allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
    });
    setTempUnselectedNewItems({
      allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
    });
    setPhoneError('');
    setUsernameError('');
    setUsernameAvailable(null);
    clearTimeout(usernameCheckTimer.current);
    setOriginalUsername('');
    fetchAllDictionaries();
    setActiveModalTab('profile');
    setShowDrawer(true);
  };

  const handleOpenEdit = async (p) => {
    setEditingId(p.PatientID);
    setIsReadOnly(String(p.Status) === '0');
    setOriginalUsername(p.Username || '');
    setFormData({
      Username: p.Username || '', Password: '', FullName: p.FullName || '', 
      PhoneNumber: p.PhoneNumber || '', 
      Avatar: p.Avatar || (p.Gender === 'Female' ? '/avatars/female.svg' : '/avatars/male.svg'), 
      Gender: p.Gender || 'Male', DateOfBirth: p.DateOfBirth ? p.DateOfBirth.split('T')[0] : '', 
      Group: p.Group || 'Normal', Status: p.Status || '1', CityID: p.CityID || '', CityName: ''
    });

    setTempMedicalRecords({
      allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
    });
    setTempUnselectedNewItems({
      allergies: [], chronic: [], medications: [], infectious: [], surgical: [], lifestyle: []
    });
    setPhoneError('');
    setUsernameError('');
    setUsernameAvailable(null);
    clearTimeout(usernameCheckTimer.current);
    fetchAllDictionaries();

    try {
      const res = await fetch(`${BACKEND_URL}/medical/patient/${p.PatientID}`);
      if (res.ok) {
        const data = await res.json();
        setTempMedicalRecords({
          allergies: data.allergies || [],
          chronic: data.chronic || [],
          medications: data.medications || [],
          infectious: data.infectious || [],
          surgical: data.surgical || [],
          lifestyle: data.lifestyle || []
        });
      }
    } catch (err) {
      console.error("Failed to load patient medical records:", err);
    }

    setActiveModalTab('profile');
    setShowDrawer(true);
  };

  const handleGenderToggle = (gender) => {
    const avatar = gender === 'Female' ? '/avatars/female.svg' : '/avatars/male.svg';
    setFormData({ ...formData, Gender: gender, Avatar: avatar });
  };

  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const handlePrintCredentials = () => {
    const formattedDate = new Date().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    const docTitle = lang === 'fr' ? "Fiche d'identification du patient" : 'Patient Credentials Pass';
    const bodyDirection = 'ltr';
    const textAlignment = 'left';
    const cardTitle = lang === 'fr' ? "Identifiants d'accès du patient" : 'Patient Access Credentials Pass';
    
    const labelPatientName = lang === 'fr' ? "Nom du patient" : 'Patient Name';
    const labelPatientId = lang === 'fr' ? "ID du patient" : 'Patient ID';
    const labelPhoneNumber = lang === 'fr' ? "Numéro de téléphone" : 'Phone Number';
    const labelDate = lang === 'fr' ? 'Date' : 'Date';
    const labelUsername = lang === 'fr' ? "Nom d'utilisateur" : 'Username';
    const labelPassword = lang === 'fr' ? 'Mot de passe' : 'Password';
    const labelPortalLink = lang === 'fr' ? 'Lien du portail patient' : 'Patient Portal Link';
    const warningText = lang === 'fr' 
      ? "Veuillez conserver cette fiche en toute sécurité. La clinique ne sera pas en mesure de récupérer votre mot de passe une fois cette fenêtre fermée." 
      : 'Please keep this card secure. The clinic will not be able to recover your password once this window is closed.';

    const portalLink = window.location.origin;

    const printWindow = window.open('', '_blank');
    printWindow.document.write('<html><head><title>' + docTitle + '</title>' +
      '<style>' +
      '  body {' +
      '    font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;' +
      '    padding: 40px;' +
      '    color: #1e293b;' +
      '    display: flex;' +
      '    justify-content: center;' +
      '    align-items: center;' +
      '    height: 90vh;' +
      '    margin: 0;' +
      '    background-color: #ffffff;' +
      '    direction: ' + bodyDirection + ';' +
      '  }' +
      '  .card {' +
      '    border: 2px dashed #0ea5e9;' +
      '    border-radius: 16px;' +
      '    padding: 40px;' +
      '    max-width: 500px;' +
      '    width: 100%;' +
      '    text-align: center;' +
      '    background-color: #ffffff;' +
      '    box-shadow: 0 4px 20px rgba(0,0,0,0.05);' +
      '  }' +
      '  .logo {' +
      '    font-size: 28px;' +
      '    font-weight: 800;' +
      '    color: #0ea5e9;' +
      '    margin-bottom: 4px;' +
      '    letter-spacing: 1px;' +
      '  }' +
      '  .subtitle {' +
      '    font-size: 14px;' +
      '    color: #64748b;' +
      '    margin-bottom: 24px;' +
      '    font-weight: 500;' +
      '    text-transform: uppercase;' +
      '    letter-spacing: 0.5px;' +
      '  }' +
      '  .portal-link-container {' +
      '    background: #f0f9ff;' +
      '    border: 1px solid #bae6fd;' +
      '    border-radius: 8px;' +
      '    padding: 12px;' +
      '    margin-bottom: 24px;' +
      '    text-align: center;' +
      '  }' +
      '  .portal-label {' +
      '    font-size: 11px;' +
      '    color: #0369a1;' +
      '    font-weight: 600;' +
      '    text-transform: uppercase;' +
      '    margin-bottom: 4px;' +
      '    letter-spacing: 0.5px;' +
      '  }' +
      '  .portal-value {' +
      '    font-size: 15px;' +
      '    color: #0284c7;' +
      '    font-weight: 700;' +
      '    word-break: break-all;' +
      '    text-decoration: none;' +
      '  }' +
      '  .info-grid {' +
      '    display: grid;' +
      '    grid-template-columns: 1fr 1fr;' +
      '    gap: 16px;' +
      '    margin-bottom: 32px;' +
      '    border-bottom: 1px solid #e2e8f0;' +
      '    padding-bottom: 24px;' +
      '    text-align: ' + textAlignment + ';' +
      '  }' +
      '  .info-item {' +
      '    display: flex;' +
      '    flex-direction: column;' +
      '    gap: 4px;' +
      '  }' +
      '  .info-label {' +
      '    font-size: 11px;' +
      '    color: #64748b;' +
      '    font-weight: 600;' +
      '    text-transform: uppercase;' +
      '  }' +
      '  .info-value {' +
      '    font-size: 14px;' +
      '    color: #0f172a;' +
      '    font-weight: 600;' +
      '  }' +
      '  .creds-container {' +
      '    background: #f8fafc;' +
      '    border: 1px solid #e2e8f0;' +
      '    border-radius: 12px;' +
      '    padding: 24px;' +
      '    margin-bottom: 24px;' +
      '  }' +
      '  .field-group {' +
      '    margin-bottom: 20px;' +
      '    text-align: ' + textAlignment + ';' +
      '  }' +
      '  .field-group:last-child {' +
      '    margin-bottom: 0;' +
      '  }' +
      '  .field-label {' +
      '    font-size: 12px;' +
      '    color: #64748b;' +
      '    font-weight: 600;' +
      '    text-transform: uppercase;' +
      '    letter-spacing: 0.5px;' +
      '    margin-bottom: 6px;' +
      '  }' +
      '  .field-value {' +
      '    background: #ffffff;' +
      '    border: 1px solid #cbd5e1;' +
      '    border-radius: 8px;' +
      '    padding: 12px 16px;' +
      '    font-family: "Courier New", Courier, monospace;' +
      '    font-size: 18px;' +
      '    font-weight: 700;' +
      '    color: #0f172a;' +
      '    letter-spacing: 1px;' +
      '  }' +
      '  .warning {' +
      '    font-size: 11px;' +
      '    color: #ca8a04;' +
      '    background: #fef9c3;' +
      '    border: 1px solid #fef08a;' +
      '    border-radius: 8px;' +
      '    padding: 12px;' +
      '    line-height: 1.5;' +
      '    text-align: center;' +
      '  }' +
      '  @media print {' +
      '    body {' +
      '      padding: 0;' +
      '      height: auto;' +
      '    }' +
      '    .card {' +
      '      border: 2px dashed #000000;' +
      '      box-shadow: none;' +
      '    }' +
      '  }' +
      '</style>' +
      '</head>' +
      '<body>' +
      '  <div class="card">' +
      '    <div class="logo">DCMS PORTAL</div>' +
      '    <div class="subtitle">' + cardTitle + '</div>' +
      '    ' +
      '    <div class="portal-link-container">' +
      '      <div class="portal-label">' + labelPortalLink + '</div>' +
      '      <a class="portal-value" href="' + portalLink + '" target="_blank">' + portalLink + '</a>' +
      '    </div>' +
      '    ' +
      '    <div class="info-grid">' +
      '      <div class="info-item">' +
      '        <span class="info-label">' + labelPatientName + '</span>' +
      '        <span class="info-value">' + newCredentials.fullName + '</span>' +
      '      </div>' +
      '      <div class="info-item">' +
      '        <span class="info-label">' + labelPatientId + '</span>' +
      '        <span class="info-value">#' + newCredentials.patientId + '</span>' +
      '      </div>' +
      '      <div class="info-item">' +
      '        <span class="info-label">' + labelPhoneNumber + '</span>' +
      '        <span class="info-value">' + (newCredentials.phoneNumber || '-') + '</span>' +
      '      </div>' +
      '      <div class="info-item">' +
      '        <span class="info-label">' + labelDate + '</span>' +
      '        <span class="info-value">' + formattedDate + '</span>' +
      '      </div>' +
      '    </div>' +
      '    <div class="creds-container">' +
      '      <div class="field-group">' +
      '        <div class="field-label">' + labelUsername + '</div>' +
      '        <div class="field-value">' + newCredentials.username + '</div>' +
      '      </div>' +
      '      ' +
      '      <div class="field-group">' +
      '        <div class="field-label">' + labelPassword + '</div>' +
      '        <div class="field-value">' + newCredentials.password + '</div>' +
      '      </div>' +
      '    </div>' +
      '    ' +
      '    <div class="warning">' + warningText + '</div>' +
      '  </div>' +
      '  <script>' +
      '    window.onload = function() {' +
      '      window.print();' +
      '      setTimeout(function() { window.close(); }, 500);' +
      '    };' +
      '  </script>' +
      '</body>' +
      '</html>');
    printWindow.document.close();
  };

  const handleSendWhatsApp = () => {
    if (!newCredentials.phoneNumber) {
      alert(lang === 'fr' ? "Le numéro de téléphone du patient est manquant !" : 'Patient phone number is missing!');
      return;
    }
    
    const formattedPhone = formatLebaneseWhatsAppPhone(newCredentials.phoneNumber);
    if (!formattedPhone) {
      alert(lang === 'fr' ? "Le numéro de téléphone du patient n'est pas valide pour WhatsApp !" : 'Patient phone number is invalid for WhatsApp!');
      return;
    }

    const formattedDate = new Date().toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });

    const textMsg = lang === 'fr'
      ? `*PORTAIL DCMS - Identifiants d'accès du patient*\n\n` +
        `*Nom du patient :* ${newCredentials.fullName}\n` +
        `*ID du patient :* #${newCredentials.patientId}\n` +
        `*Date :* ${formattedDate}\n\n` +
        `---------------------------\n` +
        `*Nom d'utilisateur :* ${newCredentials.username}\n` +
        `*Mot de passe :* ${newCredentials.password}\n` +
        `---------------------------\n\n` +
        `_Veuillez conserver cette fiche en toute sécurité. La clinique ne sera pas en mesure de récupérer votre mot de passe une fois cette fenêtre fermée._`
      : `*DCMS PORTAL - Patient Access Credentials Pass*\n\n` +
        `*Patient Name:* ${newCredentials.fullName}\n` +
        `*Patient ID:* #${newCredentials.patientId}\n` +
        `*Date:* ${formattedDate}\n\n` +
        `---------------------------\n` +
        `*Username:* ${newCredentials.username}\n` +
        `*Password:* ${newCredentials.password}\n` +
        `---------------------------\n\n` +
        `_Please keep these credentials secure. The clinic will not be able to recover your password once this window is closed._`;

    const url = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(textMsg)}`;
    window.open(url, '_blank');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    const valErrors = [];
    if (!formData.FullName || !formData.FullName.trim()) {
      valErrors.push(lang === 'fr' ? 'Le nom complet est requis.' : 'Full Name is required.');
    }
    if (!formData.PhoneNumber || !formData.PhoneNumber.trim()) {
      valErrors.push(lang === 'fr' ? 'Le numéro de téléphone est requis.' : 'Phone Number is required.');
    }
    if (!formData.Gender || !['Male', 'Female'].includes(formData.Gender)) {
      valErrors.push(lang === 'fr' ? 'Le genre est requis.' : 'Gender is required.');
    }
    if (!formData.DateOfBirth || !formData.DateOfBirth.trim()) {
      valErrors.push(lang === 'fr' ? 'La date de naissance est requise.' : 'Date of Birth is required.');
    }
    if (!formData.Group || !['Normal', 'VIP'].includes(formData.Group)) {
      valErrors.push(lang === 'fr' ? 'Le groupe est requis.' : 'Group is required.');
    }

    const hasCityID = formData.CityID !== undefined && formData.CityID !== null && formData.CityID !== '';
    const hasCityName = formData.CityName && formData.CityName.trim() !== '';
    if (!hasCityID && !hasCityName) {
      valErrors.push(lang === 'fr' ? 'La ville est requise.' : 'City is required.');
    }

    if (valErrors.length > 0) {
      alert(valErrors.join('\n'));
      return;
    }

    if (formData.PhoneNumber && !validateLebanesePhone(formData.PhoneNumber)) {
      alert(lang === 'fr' ? 'Numéro de mobile libanais invalide. Préfixes acceptés : 03, 70, 71, 76, 78, 79, 81' : 'Invalid Lebanese mobile number. Accepted prefixes: 03, 70, 71, 76, 78, 79, 81');
      return;
    }
    if (dobError) {
      alert(dobError);
      return;
    }
    if (formData.DateOfBirth) {
      const ageMs = Date.now() - new Date(formData.DateOfBirth).getTime();
      const ageYears = ageMs / (1000 * 60 * 60 * 24 * 365.25);
      if (ageYears < 1) {
        const msg = lang === 'fr' ? "L'âge ne peut pas être inférieur à 1 an" : 'Age cannot be less than 1 year';
        setDobError(msg);
        alert(msg);
        return;
      }
    }
    if (usernameError) { alert(usernameError); return; }
    try {
      const url = editingId ? `${API_BASE}/${editingId}` : API_BASE;
      const method = editingId ? 'PUT' : 'POST';
      
      const payload = { ...formData };
      if (editingId && !payload.Password) {
        delete payload.Password;
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        let errData = null;
        try { errData = await res.json(); } catch (_) {}
        if (errData && errData.error === 'Validation error') {
          const msg = lang === 'fr' 
            ? (errData.messageEn && errData.messageEn.includes('Username') ? "Nom d'utilisateur existe déjà." : errData.messageEn)
            : errData.messageEn;
          alert(msg);
          return;
        }
        if (errData && errData.error === 'Invalid credentials') {
          const msg = lang === 'fr'
            ? "Identifiants invalides."
            : errData.messageEn;
          alert(msg);
          if (errData.errorsEn.some(e => e.startsWith('Username'))) setUsernameError(lang === 'fr' ? "Nom d'utilisateur invalide" : errData.errorsEn.filter(e => e.startsWith('Username')).join(' '));
          if (errData.errorsEn.some(e => e.startsWith('Password'))) setPasswordError(lang === 'fr' ? "Mot de passe invalide" : errData.errorsEn.filter(e => e.startsWith('Password')).join(' '));
          return;
        }
        if (res.status === 409) {
          const msg409 = errData ? (lang === 'fr' ? (errData.errorAr || errData.errorEn || 'Erreur') : (errData.errorEn || 'Error')) : 'Error';
          if (errData && errData.error === 'Username already taken') setUsernameError(lang === 'fr' ? "Nom d'utilisateur déjà pris" : 'Username already taken');
          alert(msg409);
          return;
        }
        throw new Error('Request failed');
      }
      const data = await res.json();

      const targetPatientID = editingId || data.PatientID;

      if (targetPatientID) {
        const categories = ['allergies', 'chronic', 'medications', 'infectious', 'surgical', 'lifestyle'];
        for (const cat of categories) {
          const items = tempMedicalRecords[cat] || [];
          const unselected = tempUnselectedNewItems[cat] || [];
          await fetch(`${BACKEND_URL}/medical/patient/${targetPatientID}/${cat}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              items: items,
              unselectedNewItems: unselected
            })
          });
        }
      }

      setShowDrawer(false);
      fetchPatients();
      fetchCities();
      if (!editingId) {
        handleSelectPatient({ ...formData, PatientID: data.PatientID });
      }
      if (!editingId && data.Username && data.Password) {
        setNewCredentials({
          username: data.Username,
          password: data.Password,
          patientId: data.PatientID,
          fullName: formData.FullName,
          phoneNumber: formData.PhoneNumber
        });
        setShowCredsPassword(false);
        setCopiedField(null);
        setShowCredentials(true);
      } else if (editingId) {
        const passwordChanged = !!(formData.Password && formData.Password.trim() !== '');
        setNewCredentials({
          username: formData.Username,
          password: passwordChanged ? formData.Password : (lang === 'fr' ? '(inchangé)' : '(unchanged)'),
          patientId: editingId,
          fullName: formData.FullName,
          phoneNumber: formData.PhoneNumber
        });
        setShowCredsPassword(false);
        setCopiedField(null);
        setShowCredentials(true);
        setActionMessage(passwordChanged
          ? (lang === 'fr' ? "Nom d'utilisateur et mot de passe mis à jour avec succès" : 'Username and password updated successfully')
          : getTr('updateSuccess'));
        setTimeout(() => setActionMessage(''), 4000);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleArchive = async (id) => {
    if (!window.confirm(lang === 'fr' ? "Archiver ce patient ?" : "Archive this patient?")) return;
    try {
      await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
      setActionMessage(getTr('deleteSuccess'));
      if (selectedPatient && String(selectedPatient.PatientID) === String(id)) {
        setSelectedPatient(null);
      }
      fetchPatients();
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRestore = async (p) => {
    try {
      const payload = { ...p, Status: '1', DateOfBirth: p.DateOfBirth ? p.DateOfBirth.split('T')[0] : null };
      const res = await fetch(`${API_BASE}/${p.PatientID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Restore failed');
      setActionMessage(getTr('restoreSuccess'));
      fetchPatients();
      setTimeout(() => setActionMessage(''), 3000);

      if (selectedPatient && String(selectedPatient.PatientID) === String(p.PatientID)) {
        setSelectedPatient(prev => ({ ...prev, Status: '1' }));
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddCity = async () => {
    if (!formData.CityName || formData.CityName.trim() === '') return;
    try {
      const res = await fetch(`${API_BASE}/cities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Name: formData.CityName })
      });
      if (!res.ok) throw new Error('Failed to add city');
      const newCity = await res.json();
      setCities(prev => [...prev.filter(c => c.CityID !== newCity.CityID), newCity].sort((a,b) => a.Name.localeCompare(b.Name)));
      setFormData({ ...formData, CityID: newCity.CityID, CityName: '' });
      setActionMessage('City added successfully!');
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePrint = async (patientId) => {
    const id = (patientId && typeof patientId !== 'object') ? patientId : editingId;
    if (!id) return;
    try {
      const profileRes = await fetch(`${API_BASE}/${id}`);
      if (!profileRes.ok) throw new Error("Failed to fetch patient profile details");
      const profile = await profileRes.json();

      const medicalRes = await fetch(`${BACKEND_URL}/medical/patient/${id}`);
      if (!medicalRes.ok) throw new Error("Failed to fetch patient medical details");
      const medical = await medicalRes.json();
      
      const printWindow = window.open('', '_blank');
      const isFr = lang === 'fr';
      
      const printLabels = {
        title: isFr ? 'Dossier Médical du Patient' : 'Patient Medical Profile',
        patientInfo: isFr ? 'Informations du Patient' : 'Patient Information',
        medicalRecord: isFr ? 'Dossier Médical Détaillé' : 'Detailed Medical Record',
        fullName: isFr ? 'Nom Complet' : 'Full Name',
        phone: isFr ? 'Numéro de Téléphone' : 'Phone Number',
        gender: isFr ? 'Genre' : 'Gender',
        dob: isFr ? 'Date de Naissance' : 'Date of Birth',
        group: isFr ? 'Groupe' : 'Group',
        city: isFr ? 'Ville' : 'City',
        username: isFr ? "Nom d'utilisateur" : 'Username',
        allergies: isFr ? 'Allergies' : 'Allergies',
        chronic: isFr ? 'Maladies Chroniques' : 'Chronic Conditions',
        medications: isFr ? 'Médicaments' : 'Medications',
        infectious: isFr ? 'Maladies Infectieuses' : 'Infectious Diseases',
        surgical: isFr ? 'Antécédents Chirurgicaux' : 'Surgical History',
        lifestyle: isFr ? 'Style de Vie' : 'Lifestyle Factors',
        none: isFr ? 'Aucun dossier enregistré' : 'No records registered',
        signature: isFr ? 'Signature du Patient : ____________________' : 'Patient Signature: ____________________',
        male: isFr ? 'Homme' : 'Male',
        female: isFr ? 'Femme' : 'Female',
        vip: 'VIP',
        normal: isFr ? 'Normal' : 'Normal',
        datePrinted: isFr ? "Date d'Impression" : 'Date Printed'
      };

      const formattedDOB = profile.DateOfBirth ? new Date(profile.DateOfBirth).toLocaleDateString(isFr ? 'fr-FR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : (isFr ? 'Non spécifié' : 'N/A');
      const formattedGender = profile.Gender === 'Female' ? printLabels.female : printLabels.male;
      const formattedGroup = profile.Group === 'VIP' ? printLabels.vip : printLabels.normal;
      const formattedCity = profile.CityName || (isFr ? 'Non spécifié' : 'N/A');

      const formatCategoryList = (list) => {
        if (!list || list.length === 0) return `<span class="no-records">${printLabels.none}</span>`;
        return `<ul class="medical-list">` + list.map(item => `<li>${item.Name}</li>`).join('') + `</ul>`;
      };

      const htmlContent = `
        <html dir="ltr" lang="${isFr ? 'fr' : 'en'}">
          <head>
            <meta charset="utf-8" />
            <title>${printLabels.title} - ${profile.FullName}</title>
            <style>
              @media print {
                @page {
                  size: A4;
                  margin: 12mm;
                }
                body {
                  margin: 0;
                  padding: 0;
                  font-size: 11px;
                  line-height: 1.35;
                  color: #0f172a;
                  background: #fff;
                }
              }
              body {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                margin: 20px;
                color: #0f172a;
                line-height: 1.35;
                background: #fff;
              }
              header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 2px solid #0ea5e9;
                padding-bottom: 10px;
                margin-bottom: 16px;
              }
              header h1 {
                margin: 0;
                font-size: 18px;
                color: #0f172a;
                font-weight: 700;
              }
              .meta-mrn {
                font-size: 11px;
                font-weight: 600;
                color: #0ea5e9;
                background: rgba(14, 165, 233, 0.08);
                padding: 3px 6px;
                border-radius: 4px;
                margin-top: 4px;
                display: inline-block;
              }
              .meta-date {
                font-size: 10px;
                color: #64748b;
                text-align: right;
              }
              .section {
                margin-bottom: 16px;
                page-break-inside: avoid;
              }
              .section-title {
                font-size: 12px;
                font-weight: 700;
                color: #0ea5e9;
                text-transform: uppercase;
                border-bottom: 1px solid #e2e8f0;
                padding-bottom: 4px;
                margin-bottom: 10px;
                display: flex;
                align-items: center;
              }
              .grid-info {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 10px 14px;
              }
              .info-item {
                display: flex;
                flex-direction: column;
              }
              .info-item .label {
                font-size: 9px;
                color: #64748b;
                font-weight: 600;
                margin-bottom: 2px;
                text-transform: uppercase;
              }
              .info-item .value {
                font-size: 11px;
                font-weight: 500;
                color: #0f172a;
              }
              .grid-medical {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
              }
              .med-card {
                background: #fff;
                border: 1px solid #e2e8f0;
                border-radius: 6px;
                padding: 10px;
                display: flex;
                flex-direction: column;
                min-height: 80px;
              }
              .med-card h3 {
                margin: 0 0 6px 0;
                font-size: 11px;
                color: #0f172a;
                font-weight: 700;
                border-bottom: 1px solid #e2e8f0;
                padding-bottom: 3px;
              }
              .medical-list {
                margin: 0;
                padding-left: 12px;
                padding-right: 0;
                font-size: 10px;
                color: #334155;
              }
              .medical-list li {
                margin-bottom: 1px;
              }
              .no-records {
                font-size: 10px;
                color: #94a3b8;
                font-style: italic;
              }
              .signature-section {
                margin-top: 30px;
                padding-top: 12px;
                border-top: 1px solid #e2e8f0;
                display: flex;
                justify-content: space-between;
                align-items: center;
                page-break-inside: avoid;
              }
              .signature-box {
                font-size: 11px;
                color: #475569;
                font-weight: 600;
              }
            </style>
          </head>
          <body>
            <header>
              <div>
                <h1>${printLabels.title}</h1>
                <div class="meta-mrn">MRN: ${profile.PatientID}</div>
              </div>
              <div class="meta-date">
                <strong>${printLabels.datePrinted}:</strong> ${new Date().toLocaleDateString(isFr ? 'fr-FR' : 'en-US')}<br/>
                <strong>Status:</strong> ${profile.Status === 1 || String(profile.Status) === '1' ? 'Active' : 'Archived'}
              </div>
            </header>

            <div class="section">
              <div class="section-title">${printLabels.patientInfo}</div>
              <div class="grid-info">
                <div class="info-item">
                  <span class="label">${printLabels.fullName}</span>
                  <span class="value">${profile.FullName}</span>
                </div>
                <div class="info-item">
                  <span class="label">${printLabels.phone}</span>
                  <span class="value">${profile.PhoneNumber || 'N/A'}</span>
                </div>
                <div class="info-item">
                  <span class="label">${printLabels.gender}</span>
                  <span class="value">${formattedGender}</span>
                </div>
                <div class="info-item">
                  <span class="label">${printLabels.dob}</span>
                  <span class="value">${formattedDOB}</span>
                </div>
                <div class="info-item">
                  <span class="label">${printLabels.group}</span>
                  <span class="value">${formattedGroup}</span>
                </div>
                <div class="info-item">
                  <span class="label">${printLabels.city}</span>
                  <span class="value">${formattedCity}</span>
                </div>
              </div>
            </div>

            <div class="section">
              <div class="section-title">${printLabels.medicalRecord}</div>
              <div class="grid-medical">
                <div class="med-card">
                  <h3>${printLabels.allergies}</h3>
                  ${formatCategoryList(medical.allergies)}
                </div>
                <div class="med-card">
                  <h3>${printLabels.chronic}</h3>
                  ${formatCategoryList(medical.chronic)}
                </div>
                <div class="med-card">
                  <h3>${printLabels.medications}</h3>
                  ${formatCategoryList(medical.medications)}
                </div>
                <div class="med-card">
                  <h3>${printLabels.infectious}</h3>
                  ${formatCategoryList(medical.infectious)}
                </div>
                <div class="med-card">
                  <h3>${printLabels.surgical}</h3>
                  ${formatCategoryList(medical.surgical)}
                </div>
                <div class="med-card">
                  <h3>${printLabels.lifestyle}</h3>
                  ${formatCategoryList(medical.lifestyle)}
                </div>
              </div>
            </div>

            <div class="signature-section">
              <div class="signature-box">
                ${isFr ? 'Signature du médecin traitant : ____________________' : 'Treating Physician Signature: ____________________'}
              </div>
              <div class="signature-box">
                ${printLabels.signature}
              </div>
            </div>

            <script>
              window.onload = function() {
                window.print();
                setTimeout(() => window.close(), 500);
              };
            </script>
          </body>
        </html>
      `;

      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();

    } catch (err) {
      console.error(err);
      alert("Error printing patient details: " + err.message);
    }
  };

  const handleFullNameChange = (e) => {
    const newName = e.target.value;
    setFormData(prev => {
      const oldGeneratedUsername = (prev.FullName || '').replace(/\s+/g, '').toLowerCase();
      const shouldUpdateUsername = !prev.Username || prev.Username === oldGeneratedUsername;
      return {
        ...prev,
        FullName: newName,
        Username: (!editingId && shouldUpdateUsername) ? newName.replace(/\s+/g, '').toLowerCase() : prev.Username
      };
    });
  };

  const handlePhoneChange = (e) => {
    const cleanPhone = e.target.value.replace(/[^0-9]/g, '');
    setFormData(prev => {
      const oldGeneratedPassword = prev.PhoneNumber || '';
      const shouldUpdatePassword = !prev.Password || prev.Password === oldGeneratedPassword;
      return {
        ...prev,
        PhoneNumber: cleanPhone,
        Password: (!editingId && shouldUpdatePassword) ? cleanPhone : prev.Password
      };
    });

    if (cleanPhone && !validateLebanesePhone(cleanPhone)) {
      setPhoneError(lang === 'fr' ? 'Numéro de mobile invalide. Préfixes acceptés : 03, 70, 71, 76, 78, 79, 81' : 'Invalid mobile number. Accepted prefixes: 03, 70, 71, 76, 78, 79, 81');
    } else {
      setPhoneError('');
    }
  };

  const fetchAllDictionaries = async () => {
    const categories = ['allergies', 'chronic', 'medications', 'infectious', 'surgical', 'lifestyle'];
    const newDicts = {};
    for (const cat of categories) {
      try {
        const res = await fetch(`${BACKEND_URL}/medical/dict/${cat}`);
        if (res.ok) {
          newDicts[cat] = await res.json();
        } else {
          newDicts[cat] = [];
        }
      } catch (err) {
        console.error(`Failed to fetch dictionary for ${cat}:`, err);
        newDicts[cat] = [];
      }
    }
    setMedDicts(newDicts);
  };

  const toggleMedItemInCat = (category, item) => {
    if (isReadOnly) return;
    setTempMedicalRecords(prev => {
      const currentList = prev[category] || [];
      const exists = currentList.find(p => p.Name.toLowerCase() === item.Name.toLowerCase());
      if (exists) {
        const filtered = currentList.filter(p => p.Name.toLowerCase() !== item.Name.toLowerCase());
        if (!item.ID) {
          setTempUnselectedNewItems(prevUn => ({
            ...prevUn,
            [category]: prevUn[category].some(p => p.Name.toLowerCase() === item.Name.toLowerCase())
              ? prevUn[category]
              : [...prevUn[category], item]
          }));
        }
        return { ...prev, [category]: filtered };
      } else {
        if (!item.ID) {
          setTempUnselectedNewItems(prevUn => ({
            ...prevUn,
            [category]: prevUn[category].filter(p => p.Name.toLowerCase() !== item.Name.toLowerCase())
          }));
        }
        return { ...prev, [category]: [...currentList, item] };
      }
    });
  };

  const handleAddNewMedItemInCat = (category) => {
    if (isReadOnly) return;
    const text = medSearches[category]?.trim();
    if (!text) return;
    
    const currentDict = medDicts[category] || [];
    const currentSelections = tempMedicalRecords[category] || [];
    const currentUnselected = tempUnselectedNewItems[category] || [];

    const existsInDict = currentDict.some(d => d.Name.toLowerCase() === text.toLowerCase());
    const existsInSelections = currentSelections.some(d => d.Name.toLowerCase() === text.toLowerCase());
    const existsInUnselected = currentUnselected.some(d => d.Name.toLowerCase() === text.toLowerCase());

    if (existsInDict || existsInSelections || existsInUnselected) {
      alert(lang === 'fr' ? 'Cette option existe déjà.' : 'This option already exists.');
      return;
    }

    const newItem = { Name: text };

    setMedDicts(prev => ({
      ...prev,
      [category]: [...(prev[category] || []), newItem]
    }));

    setTempUnselectedNewItems(prev => ({
      ...prev,
      [category]: [...(prev[category] || []), newItem]
    }));

    setMedSearches(prev => ({
      ...prev,
      [category]: ''
    }));
  };

  const saveSingleCategory = async (category) => {
    if (!editingId) return;
    try {
      const items = tempMedicalRecords[category] || [];
      const unselected = tempUnselectedNewItems[category] || [];
      const res = await fetch(`${BACKEND_URL}/medical/patient/${editingId}/${category}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          items,
          unselectedNewItems: unselected
        })
      });
      if (!res.ok) throw new Error('Failed to save category');
      
      const catTitle = medCategories.find(c => c.id === category)?.title || category;
      setActionMessage(lang === 'fr' ? `La section ${catTitle} a été enregistrée avec succès !` : `${catTitle} section saved successfully!`);
      setTimeout(() => setActionMessage(''), 3000);

      if (selectedPatient && String(selectedPatient.PatientID) === String(editingId)) {
        fetchSelectedPatientMedical(editingId);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDownload = () => {
    const headers = ["Patient ID (MRN)", "Full Name", "Phone Number", "Gender", "Date of Birth", "Group", "Status", "Created At"];
    const rows = filteredPatients.map(p => [
      p.PatientID,
      p.FullName,
      p.PhoneNumber || '',
      p.Gender || '',
      p.DateOfBirth ? p.DateOfBirth.split('T')[0] : '',
      p.Group || 'Normal',
      String(p.Status) === '1' ? 'Active' : 'Archived',
      p.CreatedAt ? p.CreatedAt.split('T')[0] : ''
    ]);
    
    const csvContent = [headers.join(","), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `patients_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Dental Action Handlers ---

  // Returns the set of DiagnosisIDs that belong to the "current" DiagnosesPatient only.
  // Scope: if activeWorkDPId is set (doctor clicked Work on a specific DP card), use that DP.
  // Otherwise fall back to the active DP (Status=1) whose date matches today.
  // An empty Set means no current DP → existingDiag checks return null → doctor can add freely.
  const getCurrentDPDiagnosisIds = () => {
    if (activeWorkDPId) {
      const dp = diagnosesPatientList.find(d => Number(d.DiagnosesPatientID) === Number(activeWorkDPId));
      if (dp) return new Set((dp.diagnoses || []).map(d => Number(d.DiagnosisID)));
    }
    const today = new Date().toLocaleDateString('sv');
    const todaysDP = diagnosesPatientList.find(dp =>
      Number(dp.Status) === 1 && dp.Date && dp.Date.split('T')[0] === today
    );
    return todaysDP ? new Set((todaysDP.diagnoses || []).map(d => Number(d.DiagnosisID))) : new Set();
  };

  const selectSpecialTooth = (type) => {
    setSelectedTeeth([{ tooth: type, surface: null }]);
    setToothPhotoPreview(null);
    setSelectedServiceCategory(null);
    setStagedPhotos([]);
    setShowStagedLabFields(false);
    setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });

    setPopupTooth({ tooth: type, surface: null, x: null, y: null });

    const toothDiags = dentalRecords.diagnoses.filter(d => d.ToothNumber === type);
    const toothTreatments = dentalRecords.treatments.filter(t => t.ToothNumber === type);
    if (toothDiags.length > 0) {
      setSelectedRecordForPhotos({ type: 'diagnosis', id: toothDiags[0].DiagnosisID });
    } else if (toothTreatments.length > 0) {
      setSelectedRecordForPhotos({ type: 'treatment', id: toothTreatments[0].Real_WorkID });
    } else {
      setSelectedRecordForPhotos(null);
    }

    if (activeChartMode === 'diagnosis') {
      const specialLabel = type === 51 ? 'Upper' : type === 52 ? 'Lower' : 'All';
      const currentDPDiagIds = getCurrentDPDiagnosisIds();
      const existingDiag = dentalRecords.diagnoses.find(d =>
        currentDPDiagIds.has(Number(d.DiagnosisID)) &&
        d.ToothNumber === specialLabel && d.SideNumber == null
      );
      if (existingDiag) {
        setEditingDiagnosisId(existingDiag.DiagnosisID);
        setDentalForm({
          Status_Of_DiagnosisID: String(existingDiag.Status_Of_DiagnosisID || ''),
          ServicesID: existingDiag.ServicesID ? String(existingDiag.ServicesID) : '',
          Price: existingDiag.ServicePrice || '',
          Note: existingDiag.Note || '',
          activeForm: 'diagnosis'
        });
      } else {
        setEditingDiagnosisId(null);
        setDentalForm({
          Status_Of_DiagnosisID: '',
          ServicesID: '',
          Price: '',
          Note: '',
          activeForm: 'diagnosis'
        });
      }
    } else {
      setEditingDiagnosisId(null);
      setDentalForm({
        Status_Of_DiagnosisID: '',
        ServicesID: '',
        Price: '',
        Note: '',
        activeForm: activeChartMode === 'realwork' ? 'treatment' : 'diagnosis'
      });
    }
  };

  const selectAllTeeth = () => {
    selectSpecialTooth(53);
  };

  const selectUpperTeeth = () => {
    selectSpecialTooth(51);
  };

  const selectLowerTeeth = () => {
    selectSpecialTooth(52);
  };

  const clearSelection = () => {
    setSelectedTeeth([]);
    setPopupTooth(null);
  };
  
  const getToothState = (tNum) => {
    // Check if tooth is missing in saved records
    const isMissingSaved = dentalRecords.treatments.some(t => 
      t.ToothNumber === tNum && 
      t.ServiceName && 
      /extraction|arrachage|missing/i.test(t.ServiceName)
    );
    // Check if tooth is missing in staged work list
    const isMissingStaged = stagedWorkList.some(w =>
      w.tooth === tNum &&
      w.type === 'service' &&
      w.name &&
      /extraction|arrachage|missing/i.test(w.name)
    );
    if (isMissingSaved || isMissingStaged) return 'missing';

    // Check if tooth has a crown in saved records
    const isCrownSaved = dentalRecords.treatments.some(t => 
      t.ToothNumber === tNum && 
      t.ServiceName && 
      /crown|couronne|telbiiss/i.test(t.ServiceName)
    );
    // Check if tooth has a crown in staged work list
    const isCrownStaged = stagedWorkList.some(w =>
      w.tooth === tNum &&
      w.type === 'service' &&
      w.name &&
      /crown|couronne|telbiiss/i.test(w.name)
    );
    if (isCrownSaved || isCrownStaged) return 'crown';

    return 'normal';
  };

  const getSurfaceState = (tNum, sNum) => {
    const toothState = getToothState(tNum);
    if (toothState === 'missing') return 'missing';

    // Look for completed fillings/restorations on this specific surface (saved)
    const hasRestorationSaved = dentalRecords.treatments.some(t => 
      t.ToothNumber === tNum && 
      (t.SideNumber || null) === (sNum || null) && 
      t.ServiceName && 
      /filling|plombage|composite|restaur/i.test(t.ServiceName)
    );
    // Look for completed fillings/restorations on this specific surface (staged)
    const hasRestorationStaged = stagedWorkList.some(w => 
      w.tooth === tNum && 
      (w.surface || null) === (sNum || null) && 
      w.type === 'service' && 
      w.name && 
      /filling|plombage|composite|restaur/i.test(w.name)
    );
    if (hasRestorationSaved || hasRestorationStaged) return 'filled';

    // Active diagnoses only: standalone or belongs to an active DiagnosesPatient (Status=1).
    const hasDecaySaved = dentalRecords.diagnoses.some(d => {
      if (d.ToothNumber !== tNum || (d.SideNumber || null) !== (sNum || null)) return false;
      const ownerDp = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      if (ownerDp && Number(ownerDp.Status) !== 1) return false; // restored DP → not active

      // Check if there is any active or completed treatment covering this diagnosis on this surface/tooth
      const linkedTrts = ownerDp
        ? dentalRecords.treatments.filter(t =>
            t.ToothNumber === tNum &&
            (t.SideNumber || null) === (d.SideNumber || null) &&
            (d.ServicesID == null || Number(t.ServicesID) === Number(d.ServicesID)) &&
            Number(t.DiagnosesPatientID) === Number(ownerDp.DiagnosesPatientID)
          )
        : [];
      const linkedStaged = stagedWorkList.some(w =>
        w.tooth === tNum &&
        (w.surface || null) === (d.SideNumber || null) &&
        w.type === 'service' &&
        (d.ServicesID == null || Number(w.id) === Number(d.ServicesID))
      );

      const hasSiblingTrt = d.SideNumber != null && !!ownerDp && dentalRecords.treatments.some(t =>
        t.ToothNumber === tNum &&
        t.SideNumber != null &&
        t.SideNumber !== d.SideNumber &&
        (d.ServicesID == null || Number(t.ServicesID) === Number(d.ServicesID)) &&
        Number(t.DiagnosesPatientID) === Number(ownerDp.DiagnosesPatientID) &&
        (t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID)) &&
        invoices.some(inv => Number(inv.Real_WorkID) === Number(t.Real_WorkID))
      );
      if (linkedTrts.length > 0 || linkedStaged || hasSiblingTrt) return false; // suppressed by started/completed work or sibling group
      return true;
    });

    if (hasDecaySaved) return 'decay';

    return 'healthy';
  };

  const handleSelectCatalogItem = (item, type) => {
    if (selectedTeeth.length > 0) {
      const isDiag = type === 'diagnosis';
      const newItems = selectedTeeth.map(t => ({
        key: `staged-${Date.now()}-${t.tooth}-${t.surface || 'whole'}-${Math.random()}`,
        tooth: t.tooth,
        surface: t.surface,
        type: type,
        id: isDiag ? (item.DiagnosisID ?? item.Status_Of_DiagnosisID) : item.ServicesID,
        name: item.Name,
        price: isDiag ? 0 : (item.Price || 0),
        note: ''
      }));
      setStagedWorkList(prev => {
        // Filter out existing duplicates
        const filtered = newItems.filter(newItem => 
          !prev.some(w => w.tooth === newItem.tooth && w.surface === newItem.surface && w.type === newItem.type && w.id === newItem.id)
        );
        return [...prev, ...filtered];
      });
      setSelectedTeeth([]);
    } else {
      setSelectedCatalogItem(prev => {
        if (prev && prev.type === type && (type === 'diagnosis' ? (prev.item.DiagnosisID ?? prev.item.Status_Of_DiagnosisID) === (item.DiagnosisID ?? item.Status_Of_DiagnosisID) : prev.item.ServicesID === item.ServicesID)) {
          return null;
        }
        return { type, item };
      });
    }
  };

  const handleToothClick = (e, tNum, sNum) => {
    e.stopPropagation();
    if (isSecretary) return;

    // In Real Work mode, surface clicks are controlled automatically via Work button
    if (activeChartMode === 'realwork' && sNum !== null) return;

    const _todayForSession = new Date().toLocaleDateString('sv');
    const _sessionExistsToday = tretSessions.some(s => s.Date && s.Date.split('T')[0] === _todayForSession && Number(s.Status) !== 0);
    if (!_sessionExistsToday) {
      setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
      setTimeout(() => setActionMessage(''), 4000);
      return;
    }

    // Check if we have an active brush/catalog item selected
    if (selectedCatalogItem) {
      const type = selectedCatalogItem.type;
      const item = selectedCatalogItem.item;
      const isDiag = type === 'diagnosis';
      const key = `staged-${Date.now()}-${tNum}-${sNum || 'whole'}-${Math.random()}`;
      
      const newItem = {
        key,
        tooth: tNum,
        surface: sNum,
        type,
        id: isDiag ? (item.DiagnosisID ?? item.Status_Of_DiagnosisID) : item.ServicesID,
        name: item.Name,
        price: isDiag ? 0 : (item.Price || 0),
        note: ''
      };
      
      setStagedWorkList(prev => {
        const exists = prev.some(w => w.tooth === tNum && w.surface === sNum && w.type === type && w.id === newItem.id);
        if (exists) return prev;
        return [...prev, newItem];
      });
      return;
    }

    // Require mode selection before opening the detail panel
    if (!activeChartMode) {
      // Still toggle visual selection on the chart
      setSelectedTeeth(prev => {
        const alreadySelected = prev.some(t => t.tooth === tNum && t.surface === sNum);
        if (alreadySelected) return prev.filter(t => !(t.tooth === tNum && t.surface === sNum));
        return [...prev, { tooth: tNum, surface: sNum }];
      });
      return;
    }

    // If the panel is open for this exact tooth (same tooth number)
    if (popupTooth && popupTooth.tooth === tNum) {
      setSelectedTeeth(prev => {
        const isWholeClicked = (sNum === null);
        let nextSelected;
        
        if (isWholeClicked) {
          nextSelected = prev.filter(t => !(t.tooth === tNum && t.surface !== null));
          const isWholeSelected = prev.some(t => t.tooth === tNum && t.surface === null);
          if (isWholeSelected) {
            nextSelected = nextSelected.filter(t => !(t.tooth === tNum && t.surface === null));
          } else {
            nextSelected = [...nextSelected, { tooth: tNum, surface: null }];
          }
        } else {
          nextSelected = prev.filter(t => !(t.tooth === tNum && t.surface === null));
          const isSurfaceSelected = prev.some(t => t.tooth === tNum && t.surface === sNum);
          if (isSurfaceSelected) {
            nextSelected = nextSelected.filter(t => !(t.tooth === tNum && t.surface === sNum));
          } else {
            nextSelected = [...nextSelected, { tooth: tNum, surface: sNum }];
          }
          
          const remainingSurfaces = nextSelected.filter(t => t.tooth === tNum && t.surface !== null);
          if (remainingSurfaces.length === 0) {
            nextSelected = [...nextSelected, { tooth: tNum, surface: null }];
          }
        }

        const remainingForThisTooth = nextSelected.filter(t => t.tooth === tNum);
        if (remainingForThisTooth.length === 0) {
          setTimeout(() => closeToothPopup(), 0);
        }
        return nextSelected;
      });
      return;
    }

    // Different tooth — replace selection with only this tooth, then open panel

    // Block Real Work only if tooth has zero history (no diagnosis or treatment)
    if (activeChartMode === 'realwork' && !toothHasAnyHistory(tNum)) {
      setNoDiagPopup(true);
      return;
    }

    setSelectedTeeth([{ tooth: tNum, surface: sNum }]);
    setEditingRealWorkId(null);
    setWorkForDiagnosis(null);
    setDiagSyncRef(null);
    setActiveWorkDPId(null);
    setToothPhotoPreview(null);
    setSelectedServiceCategory(null);
    setStagedPhotos([]);
    setShowStagedLabFields(false);
    setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });

    // Calculate coordinates for the popup menu
    const rect = e.currentTarget.getBoundingClientRect();
    const rightPanel = e.currentTarget.closest('.patients-right-panel') || document.body;
    const parentRect = rightPanel.getBoundingClientRect();

    const posX = rect.left - parentRect.left + rect.width / 2;
    const posY = rect.top - parentRect.top + rect.height;

    setPopupTooth({ tooth: tNum, surface: sNum, x: posX, y: posY });

    // Auto-select latest diagnosis or treatment for this tooth for photo management
    const toothDiags = dentalRecords.diagnoses.filter(d => d.ToothNumber === tNum);
    const toothTreatments = dentalRecords.treatments.filter(t => t.ToothNumber === tNum);
    if (toothDiags.length > 0) {
      setSelectedRecordForPhotos({ type: 'diagnosis', id: toothDiags[0].DiagnosisID });
    } else if (toothTreatments.length > 0) {
      setSelectedRecordForPhotos({ type: 'treatment', id: toothTreatments[0].Real_WorkID });
    } else {
      setSelectedRecordForPhotos(null);
    }

    if (activeChartMode === 'diagnosis') {
      const currentDPDiagIds = getCurrentDPDiagnosisIds();
      const existingDiag = dentalRecords.diagnoses.find(d =>
        currentDPDiagIds.has(Number(d.DiagnosisID)) &&
        String(d.ToothNumber) === String(tNum) &&
        (sNum == null ? d.SideNumber == null : String(d.SideNumber) === String(sNum))
      );
      if (existingDiag) {
        setEditingDiagnosisId(existingDiag.DiagnosisID);
        setDentalForm({
          Status_Of_DiagnosisID: String(existingDiag.Status_Of_DiagnosisID || ''),
          ServicesID: existingDiag.ServicesID ? String(existingDiag.ServicesID) : '',
          Price: existingDiag.ServicePrice || '',
          Note: existingDiag.Note || '',
          activeForm: 'diagnosis'
        });
      } else {
        setEditingDiagnosisId(null);
        setDentalForm({
          Status_Of_DiagnosisID: '',
          ServicesID: '',
          Price: '',
          Note: '',
          activeForm: 'diagnosis'
        });
      }
    } else {
      setEditingDiagnosisId(null);
      setDentalForm({
        Status_Of_DiagnosisID: '',
        ServicesID: '',
        Price: '',
        Note: '',
        activeForm: activeChartMode === 'realwork' ? 'treatment' : 'diagnosis'
      });
    }
  };

  // Returns true if the tooth has at least one diagnosis belonging to an active (Status=1) DP,
  // or a diagnosis not yet linked to any DP (newly staged).
  const toothHasActiveDiagnosis = (tNum) =>
    dentalRecords.diagnoses.some(d => {
      if (d.ToothNumber !== tNum) return false;
      const ownerDp = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      return !ownerDp || Number(ownerDp.Status) === 1;
    });

  const toothHasAnyHistory = (tNum) =>
    (dentalRecords.diagnoses || []).some(d => d.ToothNumber === tNum) ||
    (dentalRecords.treatments || []).some(t => t.ToothNumber === tNum);

  // Returns true if a diagnosis already has at least one completed or archived Real Work record.
  // Used to block the "Work" button on old cycle diagnoses after DP reactivation.
  const diagHasCompletedWork = (d) => {
    const ownerDP = diagnosesPatientList.find(dp =>
      (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
    );
    if (!ownerDP) return false;
    return dentalRecords.treatments.some(t =>
      t.ToothNumber === d.ToothNumber &&
      (d.SideNumber != null ? t.SideNumber === d.SideNumber : true) &&
      (d.ServicesID  != null ? Number(t.ServicesID) === Number(d.ServicesID) : true) &&
      Number(t.DiagnosesPatientID) === Number(ownerDP.DiagnosesPatientID) &&
      (t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID))
    );
  };

  const diagHasPendingWork = (d) => {
    const ownerDP = diagnosesPatientList.find(dp =>
      (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
    );
    if (!ownerDP) return false;
    return dentalRecords.treatments.some(t =>
      t.ToothNumber === d.ToothNumber &&
      (d.SideNumber != null ? t.SideNumber === d.SideNumber : true) &&
      (d.ServicesID  != null ? Number(t.ServicesID) === Number(d.ServicesID) : true) &&
      Number(t.DiagnosesPatientID) === Number(ownerDP.DiagnosesPatientID) &&
      (t.StatusID === 1 || t.StatusID === 2)
    );
  };

    const diagHasSiblingCompletedWork = (d) => {
      if (d.SideNumber == null) return false;
      const ownerDP = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      if (!ownerDP) return false;
      const dpId = Number(ownerDP.DiagnosesPatientID);
      return dentalRecords.treatments.some(t =>
        t.ToothNumber === d.ToothNumber &&
        t.SideNumber != null &&
        t.SideNumber !== d.SideNumber &&
        (d.ServicesID != null ? Number(t.ServicesID) === Number(d.ServicesID) : true) &&
        Number(t.DiagnosesPatientID) === dpId &&
        (t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID)) &&
        invoices.some(inv => Number(inv.Real_WorkID) === Number(t.Real_WorkID))
      );
    };

  // True when the diagnosis's owning DiagnosesPatient already has a Completed Real Work
  // for this same tooth — viewing is allowed but all editing is blocked.
  const isDiagnosisLocked = (diagnosisId) => {
    const ownerDP = diagnosesPatientList.find(dp =>
      (dp.diagnoses || []).some(d => Number(d.DiagnosisID) === Number(diagnosisId))
    );
    if (!ownerDP) return false;
    const diag = dentalRecords.diagnoses.find(d => Number(d.DiagnosisID) === Number(diagnosisId));
    if (!diag) return false;
    return dentalRecords.treatments.some(t =>
      Number(t.DiagnosesPatientID) === Number(ownerDP.DiagnosesPatientID) &&
      t.ToothNumber === diag.ToothNumber &&
      (diag.SideNumber == null ? t.SideNumber == null : t.SideNumber === diag.SideNumber) &&
      t.StatusID === 3
    );
  };

  const diagnosisIsLocked = !!editingDiagnosisId && isDiagnosisLocked(editingDiagnosisId);

  const speechSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const startVoice = (fieldKey) => {
    if (!speechSupported) return;
    if (activeVoiceField === fieldKey) {
      recognitionRef.current?.stop();
      setActiveVoiceField(null);
      return;
    }
    if (recognitionRef.current) recognitionRef.current.stop();
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (fieldKey === 'diagNote' || fieldKey === 'treatNote') {
        setDentalForm(prev => ({ ...prev, Note: (prev.Note ? prev.Note + ' ' : '') + transcript.trim() }));
      } else if (fieldKey === 'dpNote') {
        setDiagPatientForm(p => ({ ...p, Note: (p.Note ? p.Note + ' ' : '') + transcript.trim() }));
      } else if (fieldKey === 'rxNote') {
        setNewPrescription(prev => ({ ...prev, Note: (prev.Note ? prev.Note + ' ' : '') + transcript.trim() }));
      }
    };
    rec.onend = () => setActiveVoiceField(null);
    rec.onerror = () => setActiveVoiceField(null);
    recognitionRef.current = rec;
    setActiveVoiceField(fieldKey);
    rec.start();
  };

  const handleModeButtonClick = (mode) => {
    if (activeChartMode === mode) {
      // Toggle off
      setActiveChartMode(null);
      setPopupTooth(null);
      setSelectedTeeth([]);
      return;
    }

    const uniqueTeeth = [...new Set(selectedTeeth.map(t => t.tooth))];

    if (uniqueTeeth.length > 1) {
      alert(lang === 'fr' ? 'Veuillez sélectionner une seule dent.' : 'Please select only one tooth.');
      return;
    }

    if (uniqueTeeth.length === 1) {
      const tNum = uniqueTeeth[0];

      // Block Real Work only if tooth has zero history (no diagnosis or treatment)
      if (mode === 'realwork' && !toothHasAnyHistory(tNum)) {
        setNoDiagPopup(true);
        return;
      }

      const toothEl = document.querySelector(`[title="Tooth ${tNum} (Body)"]`);
      let posX = 300, posY = 300;
      if (toothEl) {
        const rect = toothEl.getBoundingClientRect();
        const rightPanel = toothEl.closest('.patients-right-panel') || document.body;
        const parentRect = rightPanel.getBoundingClientRect();
        posX = rect.left - parentRect.left + rect.width / 2;
        posY = rect.top - parentRect.top + rect.height;
      }

      const firstSurf = selectedTeeth.find(t => t.tooth === tNum)?.surface || null;

      setToothPhotoPreview(null);
      setSelectedServiceCategory(null);
      setStagedPhotos([]);
      setShowStagedLabFields(false);
      setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });

      const toothDiags = dentalRecords.diagnoses.filter(d => d.ToothNumber === tNum);
      const toothTreatments = dentalRecords.treatments.filter(t => t.ToothNumber === tNum);
      if (toothDiags.length > 0) {
        setSelectedRecordForPhotos({ type: 'diagnosis', id: toothDiags[0].DiagnosisID });
      } else if (toothTreatments.length > 0) {
        setSelectedRecordForPhotos({ type: 'treatment', id: toothTreatments[0].Real_WorkID });
      } else {
        setSelectedRecordForPhotos(null);
      }

      if (mode === 'diagnosis') {
        const currentDPDiagIds = getCurrentDPDiagnosisIds();
        const existingDiag = dentalRecords.diagnoses.find(d =>
          currentDPDiagIds.has(Number(d.DiagnosisID)) &&
          String(d.ToothNumber) === String(tNum) &&
          (firstSurf == null ? d.SideNumber == null : String(d.SideNumber) === String(firstSurf))
        );
        if (existingDiag) {
          setEditingDiagnosisId(existingDiag.DiagnosisID);
          setDentalForm({
            Status_Of_DiagnosisID: String(existingDiag.Status_Of_DiagnosisID || ''),
            ServicesID: existingDiag.ServicesID ? String(existingDiag.ServicesID) : '',
            Price: existingDiag.ServicePrice || '',
            Note: existingDiag.Note || '',
            activeForm: 'diagnosis'
          });
        } else {
          setEditingDiagnosisId(null);
          setDentalForm({ Status_Of_DiagnosisID: '', ServicesID: '', Price: '', Note: '', activeForm: 'diagnosis' });
        }
      } else {
        setEditingDiagnosisId(null);
        setDentalForm({ Status_Of_DiagnosisID: '', ServicesID: '', Price: '', Note: '', activeForm: 'treatment' });
      }

      setActiveChartMode(mode);
      setPopupTooth({ tooth: tNum, surface: firstSurf, x: posX, y: posY });
    } else {
      setActiveChartMode(mode);
      setPopupTooth(null);
      setSelectedTeeth([]);
    }
  };

  const handleAddDiagnosisSubmit = async (e, bypassDuplicateCheck = false) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedPatient || selectedTeeth.length === 0) return;
    setDiagValidationError('');
    if (!dentalForm.Status_Of_DiagnosisID) {
      setDiagValidationError(lang === 'fr' ? 'Veuillez sélectionner un diagnostic.' : 'Please select a diagnosis.');
      return;
    }
    if (!dentalForm.ServicesID) {
      setDiagValidationError(lang === 'fr' ? 'Veuillez sélectionner un service.' : 'Please select a service.');
      return;
    }

    // UPDATE path — editing an existing diagnosis
    if (editingDiagnosisId) {
      const existingPhotos = (dentalRecords.photos || []).filter(p => p.DiagnosisID === editingDiagnosisId);
      if (stagedPhotos.length === 0 && existingPhotos.length === 0) {
        setDiagValidationError(lang === 'fr' ? 'Veuillez télécharger une photo de diagnostic.' : 'Please upload a diagnosis photo.');
        return;
      }
      setDiagSaving(true);
      try {
        const res = await authFetch(`${BACKEND_URL}/dental/diagnoses/${editingDiagnosisId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            Status_Of_DiagnosisID: dentalForm.Status_Of_DiagnosisID,
            ServicesID: dentalForm.ServicesID || null,
            Note: dentalForm.Note || '',
            photoIds: stagedPhotos.map(p => p.PhotoID)
          })
        });
        if (!res.ok) throw new Error('server error');
        const ownerDP = diagnosesPatientList.find(dp =>
          (dp.diagnoses || []).some(d => Number(d.DiagnosisID) === Number(editingDiagnosisId))
        );
        await Promise.all([
          fetchPatientDentalRecords(selectedPatient.PatientID),
          fetchDiagnosesPatient(selectedPatient.PatientID)
        ]);
        setStagedPhotos([]);
        setActionMessage(lang === 'fr' ? 'Diagnostic mis à jour.' : 'Diagnosis updated.');
        setTimeout(() => setActionMessage(''), 3000);
        if (ownerDP) await handleAutoRestoreCheck(ownerDP.DiagnosesPatientID);
      } catch (err) {
        console.error('Failed to update diagnosis:', err);
        alert(lang === 'fr' ? "Erreur lors de la mise à jour." : 'Failed to update diagnosis.');
      } finally {
        setDiagSaving(false);
      }
      return;
    }

    // CREATE path — new diagnosis
    if (stagedPhotos.length === 0) {
      setDiagValidationError(lang === 'fr' ? 'Veuillez télécharger une photo de diagnostic.' : 'Please upload a diagnosis photo.');
      return;
    }
    const _td = new Date().toLocaleDateString('sv');
    if (!tretSessions.some(s => s.Date && s.Date.split('T')[0] === _td && s.Status !== 0)) {
      setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
      setTimeout(() => setActionMessage(''), 4000);
      return;
    }
    if (!bypassDuplicateCheck) {
      const _toothStr = (t) => t === 51 ? 'Upper' : t === 52 ? 'Lower' : t === 53 ? 'All' : t;
      const hasDuplicate = selectedTeeth.some(item =>
        (dentalRecords.diagnoses || []).some(d =>
          d.ToothNumber === _toothStr(item.tooth) &&
          (item.surface == null ? d.SideNumber == null : String(d.SideNumber) === String(item.surface)) &&
          Number(d.Status_Of_DiagnosisID) === Number(dentalForm.Status_Of_DiagnosisID) &&
          Number(d.ServicesID) === Number(dentalForm.ServicesID)
        )
      );
      if (hasDuplicate) { setDiagDuplicateWarning(true); return; }
    }
    setDiagSaving(true);
    try {
      const toothNumForApiLocal = (t) => {
        if (t === 51) return 'Upper';
        if (t === 52) return 'Lower';
        if (t === 53) return 'All';
        return t;
      };
      for (const item of selectedTeeth) {
        const body = {
          ToothNumber: toothNumForApiLocal(item.tooth),
          SideNumber: item.surface,
          Status_Of_DiagnosisID: dentalForm.Status_Of_DiagnosisID,
          ServicesID: dentalForm.ServicesID || null,
          Price: parseFloat(dentalForm.Price) || null,
          Note: dentalForm.Note || '',
          photoIds: stagedPhotos.map(p => p.PhotoID)
        };
        await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/diagnoses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      }
      const [freshRecords] = await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID)
      ]);
      setStagedPhotos([]);
      setSelectedCatalogItem(null);
      // Find the newly saved diagnosis and switch the panel to edit mode immediately
      const targetTooth = selectedTeeth.length === 1 ? selectedTeeth[0] : null;
      const newDiag = targetTooth && freshRecords
        ? (freshRecords.diagnoses || []).find(d =>
            d.ToothNumber === targetTooth.tooth &&
            (targetTooth.surface == null ? d.SideNumber == null : d.SideNumber === targetTooth.surface)
          )
        : null;
      if (newDiag) {
        setEditingDiagnosisId(newDiag.DiagnosisID);
        setDentalForm({
          Status_Of_DiagnosisID: String(newDiag.Status_Of_DiagnosisID || ''),
          ServicesID: newDiag.ServicesID ? String(newDiag.ServicesID) : '',
          Price: newDiag.ServicePrice || dentalForm.Price,
          Note: newDiag.Note || '',
          activeForm: 'diagnosis'
        });
      } else {
        setDentalForm(prev => ({ ...prev, Status_Of_DiagnosisID: '', ServicesID: '', Price: '', Note: '' }));
      }
      setActionMessage(lang === 'fr' ? 'Diagnostic enregistré.' : 'Diagnosis saved.');
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      console.error('Failed to save diagnosis:', err);
      alert(lang === 'fr' ? "Erreur lors de l'enregistrement." : 'Failed to save diagnosis.');
    } finally {
      setDiagSaving(false);
    }
  };

  const handleAutoRestoreCheck = async (dpId) => {
    if (!dpId || !selectedPatient) return;
    try {
      const [dpRes, recRes] = await Promise.all([
        fetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/diagnoses-patient`),
        fetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}`)
      ]);
      if (!dpRes.ok || !recRes.ok) return;
      const freshDPList = await dpRes.json();
      const freshRecords = await recRes.json();
      const freshTreatments = freshRecords.treatments || [];

      const dp = freshDPList.find(d => d.DiagnosesPatientID === dpId);
      if (!dp) return;
      if (Number(dp.Status) !== 1) return;
      if (!dp.diagnoses || dp.diagnoses.length === 0) return;

      // Gate 1: Only DP-linked (DiagnosesPatientID = dpId) pending/in-progress work blocks
      // restore. Orphaned Real_Work rows left behind by deleted diagnoses have a different
      // or null DiagnosesPatientID and must not prevent archiving.
      const activeDPWork = freshTreatments.filter(
        t => Number(t.DiagnosesPatientID) === Number(dpId) &&
             (t.StatusID === 1 || t.StatusID === 2)
      );
      if (activeDPWork.length > 0) return;

      // Gate 2: Every remaining diagnosis must have at least one Completed treatment for
      // its tooth/side (broad match — handles treatments where DiagnosesPatientID is null).
      const canRestore = dp.diagnoses.every(diag => {
        const matched = freshTreatments.filter(
          t => String(t.ToothNumber) === String(diag.ToothNumber) &&
               (diag.SideNumber == null ? t.SideNumber == null : String(t.SideNumber) === String(diag.SideNumber))
        );
        return matched.some(t => t.StatusID === 3);
      });
      if (!canRestore) return;

      const restoreRes = await authFetch(`${BACKEND_URL}/dental/diagnoses-patient/${dpId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Status: 0 })
      });
      if (restoreRes.ok) {
        await fetchDiagnosesPatient(selectedPatient.PatientID);
        setActionMessage(lang === 'fr' ? 'Dossier diagnostic complété et archivé.' : 'Diagnosis record completed and archived.');
        setTimeout(() => setActionMessage(''), 4000);
      }
    } catch (err) {
      console.error('AutoRestoreCheck failed:', err);
    }
  };

  const handleDeleteDiagnosis = async (diagnosisId) => {
    if (!diagnosisId || !selectedPatient) return;
    const confirmed = window.confirm(
      lang === 'fr'
        ? 'Supprimer ce diagnostic ? Cette action est irréversible.'
        : 'Delete this diagnosis? This cannot be undone.'
    );
    if (!confirmed) return;
    const ownerDP = diagnosesPatientList.find(dp =>
      (dp.diagnoses || []).some(d => Number(d.DiagnosisID) === Number(diagnosisId))
    );
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/diagnoses/${diagnosisId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('server error');
      setDentalRecords(prev => ({
        ...prev,
        diagnoses: prev.diagnoses.filter(d => d.DiagnosisID !== diagnosisId),
        photos: prev.photos.filter(p => p.DiagnosisID !== diagnosisId)
      }));
      if (editingDiagnosisId === diagnosisId) {
        setEditingDiagnosisId(null);
        setDentalForm(prev => ({ ...prev, Status_Of_DiagnosisID: '', ServicesID: '', Price: '', Note: '' }));
        setStagedPhotos([]);
      }
      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
      ]);
      setActionMessage(lang === 'fr' ? 'Diagnostic supprimé.' : 'Diagnosis deleted.');
      setTimeout(() => setActionMessage(''), 3000);
      if (ownerDP) await handleAutoRestoreCheck(ownerDP.DiagnosesPatientID);
    } catch (err) {
      console.error('Failed to delete diagnosis:', err);
      alert(lang === 'fr' ? 'Erreur lors de la suppression.' : 'Failed to delete diagnosis.');
    }
  };

  const handleSaveDiagnosesPatient = async (formOverride = null) => {
    if (!selectedPatient) return;
    const _sdpToday = new Date().toLocaleDateString('sv');
    if (!tretSessions.some(s => s.Date && s.Date.split('T')[0] === _sdpToday && s.Status !== 0)) {
      setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
      setTimeout(() => setActionMessage(''), 4000);
      return;
    }
    const form = formOverride || diagPatientForm;
    const todayStr = new Date().toDateString();
    const todayDiags = dentalRecords.diagnoses.filter(d => d.CreatedAt && new Date(d.CreatedAt).toDateString() === todayStr);
    // Combine local session tracking + server list for the most up-to-date linked set
    const allLinkedIds = new Set([
      ...savedDiagIds.map(Number),
      ...diagnosesPatientList.flatMap(dp => (dp.diagnoses || []).map(d => Number(d.DiagnosisID)))
    ]);
    const pendingDiags = todayDiags.filter(d => !allLinkedIds.has(Number(d.DiagnosisID)));
    if (pendingDiags.length === 0) {
      alert(lang === 'fr' ? 'Aucun nouveau diagnostic à enregistrer aujourd\'hui.' : 'No new diagnoses to save today.');
      return;
    }
    setDiagPatientSaving(true);
    try {
      const body = {
        Date: new Date().toLocaleDateString('sv'),
        Price: parseFloat(form.Price) || 0,
        Note: form.Note || '',
        diagnosisIds: pendingDiags.map(d => d.DiagnosisID)
      };
      const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/diagnoses-patient`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        // Mark these IDs as saved immediately — synchronous state update so the
        // session box filters them out as soon as the popup closes, without waiting
        // for the async DB re-fetch.
        setSavedDiagIds(prev => [...prev, ...pendingDiags.map(d => d.DiagnosisID)]);
        await Promise.all([
          fetchPatientDentalRecords(selectedPatient.PatientID),
          fetchPatientTretSessions(selectedPatient.PatientID),
          fetchDiagnosesPatient(selectedPatient.PatientID),
          fetchPatientInvoicesAndPayments(selectedPatient.PatientID)
        ]);
        setDiagPatientPopup(false);
        setDiagPatientForm({ Price: '', Note: '' });
        setActionMessage(lang === 'fr' ? 'Dossier diagnostic enregistré !' : 'Diagnosis record saved!');
        setTimeout(() => setActionMessage(''), 3000);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to save.');
      }
    } catch (err) {
      console.error('Failed to save DiagnosesPatient:', err);
      alert(lang === 'fr' ? "Erreur lors de l'enregistrement." : 'Failed to save.');
    } finally {
      setDiagPatientSaving(false);
    }
  };

  // Reactivates a same-day restored DiagnosesPatient and optionally appends pending diagnoses.
  const handleReactivateDP = async (dp, pendingDiags) => {
    if (!selectedPatient) return;
    try {
      const res = await authFetch(`${BACKEND_URL}/dental/diagnoses-patient/${dp.DiagnosesPatientID}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Status: 1 }),
      });
      if (!res.ok) { alert(lang === 'fr' ? 'Échec de la réactivation.' : 'Reactivation failed.'); return; }

      setDiagnosesPatientList(prev => prev.map(x =>
        x.DiagnosesPatientID === dp.DiagnosesPatientID ? { ...x, Status: 1 } : x
      ));
      setReactivatedDPIds(prev => new Set([...prev, dp.DiagnosesPatientID]));
      setSameDayDPPopup(null);

      // If there are new pending diagnoses, append them to the now-active DP
      if (pendingDiags && pendingDiags.length > 0) {
        await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/diagnoses-patient`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            Date: new Date().toLocaleDateString('sv'),
            Price: dp.Price ?? 0,
            Note: dp.Note ?? '',
            diagnosisIds: pendingDiags.map(d => d.DiagnosisID),
          }),
        });
        setSavedDiagIds(prev => [...prev, ...pendingDiags.map(d => d.DiagnosisID)]);
      }

      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
      ]);
      setActionMessage(lang === 'fr' ? 'Dossier réactivé !' : 'Session reactivated!');
      setTimeout(() => setActionMessage(''), 3000);
    } catch (err) {
      console.error('Failed to reactivate DiagnosesPatient:', err);
    }
  };

  const handlePrintDiagnosisRecord = (dp) => {
    if (!selectedPatient) return;
    const patientName  = selectedPatient.FullName || '';
    const patientPhone = selectedPatient.PhoneNumber || '';
    const patientDOB   = selectedPatient.DateOfBirth
      ? new Date(selectedPatient.DateOfBirth).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })
      : '';
    const doctorN      = doctorInfo?.FullName || doctorName || '';
    const clinicN      = workplaceInfo?.Name || '';
    const clinicLoc    = workplaceInfo?.Location || '';
    const recordDate   = dp.Date
      ? new Date(dp.Date).toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })
      : '';
    const totalPrice   = Number(dp.Price || 0);
    const diagList     = dp.diagnoses || [];
    const printedAt    = new Date().toLocaleString('en-US', { dateStyle:'medium', timeStyle:'short' });

    const servicesSubtotal = diagList.reduce((sum, d) => sum + (Number(d.ServicePrice) || 0), 0);
    const grandTotal = totalPrice + servicesSubtotal;

    const diagRows = diagList.map(d => {
      const tooth = (() => {
        const n = Number(d.ToothNumber);
        if (n === 51) return 'Upper';
        if (n === 52) return 'Lower';
        if (n === 53) return 'All Teeth';
        return d.ToothNumber ? `Tooth ${d.ToothNumber}` : '—';
      })();
      const svcPrice = d.ServicePrice != null && Number(d.ServicePrice) > 0 ? `${Number(d.ServicePrice).toFixed(2)} Dhs` : '—';
      return `
        <tr>
          <td>${d.DiagnosisName || '—'}</td>
          <td>${tooth}${d.SideNumber ? ` / Side ${d.SideNumber}` : ''}</td>
          <td>${d.ServiceName || '—'}</td>
          <td style="text-align:right">${svcPrice}</td>
          <td>${d.Note || '—'}</td>
        </tr>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Diagnosis Report — ${patientName}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: #fff; font-size: 13px; }
  .page { max-width: 800px; margin: 0 auto; padding: 36px 40px; }
  /* Header */
  .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 2px solid #1d4ed8; margin-bottom: 24px; }
  .clinic-block h1 { font-size: 20px; font-weight: 800; color: #1d4ed8; letter-spacing: -0.02em; }
  .clinic-block p  { font-size: 11.5px; color: #64748b; margin-top: 3px; }
  .report-title { text-align: right; }
  .report-title h2 { font-size: 15px; font-weight: 700; color: #334155; }
  .report-title p  { font-size: 11px; color: #94a3b8; margin-top: 4px; }
  /* Patient / Record meta */
  .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
  .meta-box h3 { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; margin-bottom: 8px; }
  .meta-row { display: flex; justify-content: space-between; font-size: 12.5px; margin-bottom: 5px; }
  .meta-row .label { color: #64748b; }
  .meta-row .value { font-weight: 600; color: #1e293b; text-align: right; }
  /* Summary bar */
  .summary-bar { background: linear-gradient(135deg, #1d4ed8, #3b82f6); border-radius: 10px; padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; color: #fff; }
  .summary-bar .sb-label { font-size: 10px; opacity: 0.8; letter-spacing: 0.06em; text-transform: uppercase; }
  .summary-bar .sb-value { font-size: 16px; font-weight: 800; }
  .summary-bar .sb-divider { width: 1px; background: rgba(255,255,255,0.25); align-self: stretch; margin: 0 4px; }
  /* Grand Total bar */
  .grand-total-bar { background: linear-gradient(135deg, #065f46, #059669); border-radius: 10px; padding: 14px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; color: #fff; }
  .grand-total-bar .gt-label { font-size: 11px; opacity: 0.85; letter-spacing: 0.06em; text-transform: uppercase; }
  .grand-total-bar .gt-value { font-size: 22px; font-weight: 800; }
  .grand-total-bar .gt-formula { font-size: 11px; opacity: 0.7; margin-top: 2px; }
  /* Diagnoses table */
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  thead tr { background: #1d4ed8; color: #fff; }
  thead th { padding: 10px 12px; text-align: left; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
  thead th:last-child { text-align: left; }
  tbody tr { border-bottom: 1px solid #f1f5f9; }
  tbody tr:nth-child(even) { background: #f8fafc; }
  tbody td { padding: 10px 12px; font-size: 12.5px; color: #334155; vertical-align: top; }
  tbody td:nth-child(4) { font-weight: 700; color: #1d4ed8; white-space: nowrap; }
  /* Note block */
  .notes-block { background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px; }
  .notes-block h3 { font-size: 11px; font-weight: 700; color: #92400e; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.06em; }
  .notes-block p { font-size: 12.5px; color: #451a03; }
  /* Footer */
  .footer { border-top: 1px solid #e2e8f0; padding-top: 14px; display: flex; justify-content: space-between; align-items: center; }
  .footer p { font-size: 10.5px; color: #94a3b8; }
  .footer .doctor-sig { text-align: right; }
  .footer .doctor-sig strong { font-size: 12.5px; color: #334155; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .page { padding: 20px 28px; }
  }
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div class="clinic-block">
      <h1>${clinicN || 'Dental Clinic'}</h1>
      ${clinicLoc ? `<p>${clinicLoc}</p>` : ''}
    </div>
    <div class="report-title">
      <h2>Diagnosis Report</h2>
      <p>Printed: ${printedAt}</p>
    </div>
  </div>

  <div class="meta-grid">
    <div class="meta-box">
      <h3>Patient Information</h3>
      <div class="meta-row"><span class="label">Full Name</span><span class="value">${patientName}</span></div>
      ${patientDOB ? `<div class="meta-row"><span class="label">Date of Birth</span><span class="value">${patientDOB}</span></div>` : ''}
      ${patientPhone ? `<div class="meta-row"><span class="label">Phone</span><span class="value">${patientPhone}</span></div>` : ''}
    </div>
    <div class="meta-box">
      <h3>Record Information</h3>
      <div class="meta-row"><span class="label">Session Date</span><span class="value">${recordDate}</span></div>
      <div class="meta-row"><span class="label">Session Price</span><span class="value" style="color:#d97706;font-size:14px">${totalPrice > 0 ? `${totalPrice.toFixed(2)} Dhs` : '—'}</span></div>
      <div class="meta-row"><span class="label">Diagnoses Count</span><span class="value">${diagList.length}</span></div>
      ${doctorN ? `<div class="meta-row"><span class="label">Doctor</span><span class="value">Dr. ${doctorN}</span></div>` : ''}
      ${dp.Note ? `<div class="meta-row" style="margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;flex-direction:column;align-items:flex-start;gap:3px"><span class="label">Session Note</span><span style="font-size:12px;color:#374151;font-style:italic">${dp.Note}</span></div>` : ''}
    </div>
  </div>

  <div class="summary-bar">
    <div>
      <div class="sb-label">Session Price</div>
      <div class="sb-value">${totalPrice > 0 ? `${totalPrice.toFixed(2)} Dhs` : '—'}</div>
    </div>
    <div class="sb-divider"></div>
    <div style="text-align:center">
      <div class="sb-label">Services Total</div>
      <div class="sb-value">${servicesSubtotal > 0 ? `${servicesSubtotal.toFixed(2)} Dhs` : '—'}</div>
    </div>
    <div class="sb-divider"></div>
    <div style="text-align:right">
      <div class="sb-label">Diagnoses</div>
      <div class="sb-value">${diagList.length}</div>
    </div>
  </div>

  ${diagList.length > 0 ? `
  <table>
    <thead>
      <tr>
        <th>Diagnosis</th>
        <th>Tooth / Side</th>
        <th>Service</th>
        <th style="text-align:right">Service Price</th>
        <th>Note</th>
      </tr>
    </thead>
    <tbody>
      ${diagRows}
      ${servicesSubtotal > 0 ? `
      <tr style="background:#eff6ff;border-top:2px solid #bfdbfe">
        <td colspan="3" style="text-align:right;color:#475569;font-weight:700;font-size:12px;padding:10px 12px">Services Subtotal</td>
        <td style="text-align:right;font-weight:800;color:#1d4ed8;font-size:13px;padding:10px 12px">${servicesSubtotal.toFixed(2)} Dhs</td>
        <td></td>
      </tr>` : ''}
    </tbody>
  </table>` : '<p style="color:#94a3b8;font-style:italic;margin-bottom:20px">No diagnoses linked to this record.</p>'}

  <div class="grand-total-bar">
    <div>
      <div class="gt-label">Grand Total</div>
      <div class="gt-formula">${totalPrice > 0 ? `${totalPrice.toFixed(2)} Dhs (session)` : '0.00 Dhs (session)'}${servicesSubtotal > 0 ? ` + ${servicesSubtotal.toFixed(2)} Dhs (services)` : ''}</div>
    </div>
    <div class="gt-value">${grandTotal.toFixed(2)} Dhs</div>
  </div>

  ${dp.Note ? `
  <div class="notes-block">
    <h3>Session Notes</h3>
    <p>${dp.Note}</p>
  </div>` : ''}

  <div class="footer">
    <p>This report was generated by the Dental Clinic Management System.<br/>Generated on ${printedAt}</p>
    <div class="doctor-sig">
      ${doctorN ? `<strong>Dr. ${doctorN}</strong><br/>` : ''}
      <p>${clinicN || ''}</p>
    </div>
  </div>
</div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=860,height=700');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  };

  const handlePrintInvoice = (invoice, payments, installments) => {
    if (!invoice || !selectedPatient) return;
    const isFr     = lang === 'fr';
    const clinicN   = workplaceInfo?.Name || '';
    const clinicLoc = workplaceInfo?.Location || '';
    const doctorN   = doctorInfo?.FullName || doctorName || '';
    const patientN  = selectedPatient.FullName || '';
    const patientPh = selectedPatient.PhoneNumber || '';
    const totalAmount = Number(invoice.Total || invoice.Amount || 0);
    const totalPaid   = (payments || []).reduce((s, p) => s + Number(p.amountPaid || 0), 0);
    const balance     = Math.max(0, totalAmount - totalPaid);
    const isPaid      = balance <= 0.01;
    const _today      = new Date(); _today.setHours(0,0,0,0);
    const _dueObj     = invoice.DueDate ? new Date(invoice.DueDate) : null;
    const isExpired   = !isPaid && _dueObj != null && _dueObj < _today;
    const isPartial   = !isPaid && !isExpired && totalPaid > 0.01;
    const statusColor = isPaid ? '#16a34a' : isExpired ? '#dc2626' : '#d97706';
    const statusLabel = isPaid ? (isFr ? 'Payé' : 'Paid') : isExpired ? (isFr ? 'Expiré' : 'Expired') : isPartial ? (isFr ? 'Partiel' : 'Partial') : (isFr ? 'Impayé' : 'Unpaid');
    const typeLabel   = invoice.Type === 'Diagnosis' ? (isFr ? 'Diagnostic' : 'Diagnosis') : invoice.Type === 'Session' ? (isFr ? 'Séance' : 'Session') : (isFr ? 'Traitement' : 'Treatment');
    const invoiceDate = invoice.InvoiceDate ? new Date(invoice.InvoiceDate).toLocaleDateString(isFr ? 'fr-FR' : 'en-US') : '—';
    const printedAt   = new Date().toLocaleString(isFr ? 'fr-FR' : 'en-US', { dateStyle:'medium', timeStyle:'short' });
    let displayDue = invoice.DueDate ? new Date(invoice.DueDate).toLocaleDateString(isFr ? 'fr-FR' : 'en-US') : '—';
    if (installments && installments.length > 0) {
      const latest = installments.slice().sort((a, b) => new Date(b.CreateOfPayment) - new Date(a.CreateOfPayment))[0];
      if (latest?.CreateOfPayment) displayDue = new Date(latest.CreateOfPayment).toLocaleDateString(isFr ? 'fr-FR' : 'en-US');
    }
    const payRows = (payments || []).map((p, i) =>
      `<tr><td>${i+1}</td><td>${p.paymentDate ? new Date(p.paymentDate).toLocaleDateString(isFr ? 'fr-FR' : 'en-US') : '—'}</td><td>${p.typeOfPayment || '—'}</td><td style="text-align:right;color:#16a34a;font-weight:700">+${Number(p.amountPaid||0).toFixed(2)} Dhs</td></tr>`
    ).join('');
    const instRows = (installments || []).map(inst => {
      const ip = inst.Status === 'Paid'; const ic = ip ? '#16a34a' : '#d97706';
      return `<tr><td>#${inst.NbrOfPayment}</td><td>${inst.CreateOfPayment ? new Date(inst.CreateOfPayment).toLocaleDateString(isFr ? 'fr-FR' : 'en-US') : '—'}</td><td>${inst.Note || '—'}</td><td style="color:${ic};font-weight:600">${ip ? (isFr?'Payé':'Paid') : (isFr?'Dû':'Due')}</td><td style="text-align:right;font-weight:700">${Number(inst.Price||0).toFixed(2)} Dhs</td></tr>`;
    }).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${isFr?'Facture':'Invoice'} ${invoice.NbrOfInvoice||''}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Segoe UI',sans-serif;font-size:13px;color:#1e293b;padding:32px 40px}.hdr{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;border-bottom:2px solid #e2e8f0;padding-bottom:18px}.hdr h1{font-size:18px;font-weight:700}.hdr p{font-size:11px;color:#64748b;margin-top:3px}.inv-meta{text-align:right}.inv-meta h2{font-size:16px;font-weight:700}.inv-meta .num{font-size:13px;color:#3b82f6;font-weight:600;margin-top:4px}.badge{display:inline-block;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;margin-top:6px}.grid2{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px}.blk h3{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#64748b;margin-bottom:8px;font-weight:600}.row{display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid #f1f5f9}.row .lbl{color:#64748b}.row .val{font-weight:600}.sec{margin-bottom:20px}.sec-ttl{font-size:13px;font-weight:700;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #e2e8f0}table{width:100%;border-collapse:collapse;font-size:11.5px}th{background:#f8fafc;color:#64748b;font-size:10px;text-transform:uppercase;padding:6px 8px;text-align:left;border-bottom:1px solid #e2e8f0}td{padding:7px 8px;border-bottom:1px solid #f8fafc}.footer{margin-top:28px;padding-top:14px;border-top:1px solid #e2e8f0;font-size:10px;color:#94a3b8;text-align:center}@media print{body{padding:20px 28px}}</style>
</head><body>
<div class="hdr"><div><h1>${clinicN||'Dental Clinic'}</h1>${clinicLoc?`<p>${clinicLoc}</p>`:''}<p>Dr. ${doctorN}</p><p>DCMS — Dental Clinic Management System</p></div>
<div class="inv-meta"><h2>${isFr?'FACTURE':'INVOICE'}</h2><div class="num">${invoice.NbrOfInvoice||'—'}</div><div class="badge" style="background:${statusColor}1a;color:${statusColor};border:1px solid ${statusColor}33">${statusLabel}</div></div></div>
<div class="grid2"><div class="blk"><h3>${isFr?'Patient':'Patient'}</h3>
<div class="row"><span class="lbl">${isFr?'Nom':'Name'}</span><span class="val">${patientN}</span></div>
<div class="row"><span class="lbl">${isFr?'Téléphone':'Phone'}</span><span class="val">${patientPh||'—'}</span></div>
<div class="row"><span class="lbl">Dr.</span><span class="val">${doctorN}</span></div>
</div><div class="blk"><h3>${isFr?'Facture':'Invoice'}</h3>
<div class="row"><span class="lbl">${isFr?'Numéro':'Number'}</span><span class="val">${invoice.NbrOfInvoice||'—'}</span></div>
<div class="row"><span class="lbl">${isFr?'Type':'Type'}</span><span class="val">${typeLabel}</span></div>
<div class="row"><span class="lbl">${isFr?'Statut':'Status'}</span><span class="val" style="color:${statusColor}">${statusLabel}</span></div>
<div class="row"><span class="lbl">${isFr?'Date':'Created'}</span><span class="val">${invoiceDate}</span></div>
<div class="row"><span class="lbl">${isFr?'Échéance':'Due Date'}</span><span class="val">${displayDue}</span></div>
</div></div>
<div class="sec"><div class="sec-ttl">${isFr?'Récapitulatif':'Financial Summary'}</div>
${Number(invoice.Discount||0)>0?`<div class="row"><span class="lbl">${isFr?'Montant brut':'Gross'}</span><span class="val">${Number(invoice.Amount||0).toFixed(2)} Dhs</span></div><div class="row"><span class="lbl">${isFr?'Remise':'Discount'}</span><span class="val" style="color:#d97706">−${Number(invoice.Discount||0).toFixed(2)} Dhs</span></div>`:''}
<div class="row"><span class="lbl">Total</span><span class="val" style="font-size:14px">${totalAmount.toFixed(2)} Dhs</span></div>
<div class="row"><span class="lbl">${isFr?'Payé':'Paid'}</span><span class="val" style="color:#16a34a">+${totalPaid.toFixed(2)} Dhs</span></div>
<div class="row"><span class="lbl">${isFr?'Reste à payer':'Remaining'}</span><span class="val" style="color:${balance>0.01?'#dc2626':'#16a34a'}">${balance.toFixed(2)} Dhs</span></div></div>
${(payments||[]).length>0?`<div class="sec"><div class="sec-ttl">${isFr?'Historique des paiements':'Payment History'}</div><table><thead><tr><th>#</th><th>Date</th><th>${isFr?'Mode':'Method'}</th><th style="text-align:right">${isFr?'Montant':'Amount'}</th></tr></thead><tbody>${payRows}</tbody></table></div>`:''}
${(installments||[]).length>0?`<div class="sec"><div class="sec-ttl">${isFr?'Échéancier':'Installment Schedule'}</div><table><thead><tr><th>#</th><th>${isFr?'Échéance':'Due Date'}</th><th>Note</th><th>${isFr?'Statut':'Status'}</th><th style="text-align:right">${isFr?'Montant':'Amount'}</th></tr></thead><tbody>${instRows}</tbody></table></div>`:''}
<div class="footer">DCMS — Dental Clinic Management System | ${isFr?'Imprimé le':'Printed'}: ${printedAt}</div>
<script>window.onload=()=>setTimeout(()=>window.print(),400);<\/script>
</body></html>`;
    const win = window.open('', '_blank', 'width=860,height=800');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
  };

  const handlePrintBillingReport = () => {
    if (!selectedPatient) return;
    const isFr     = lang === 'fr';
    const clinicN   = workplaceInfo?.Name || '';
    const clinicLoc = workplaceInfo?.Location || '';
    const doctorN   = doctorInfo?.FullName || doctorName || '';
    const patientN  = selectedPatient.FullName || '';
    const patientPh = selectedPatient.PhoneNumber || '';
    const printedAt = new Date().toLocaleString(isFr ? 'fr-FR' : 'en-US', { dateStyle:'medium', timeStyle:'short' });
    const allGroups = [
      { label: isFr?'Factures Diagnostic':'Diagnosis Invoices', color:'#a855f7', items: billingData.cases.flatMap(c => c.diagnosisInvoice ? [{ ...c.diagnosisInvoice, _service: isFr?'Diagnostic':'Diagnosis', _date: c.caseDate }] : []) },
      { label: isFr?'Factures de Séance':'Session Invoices', color:'#38bdf8', items: billingData.sessionInvoices.map(inv => ({ ...inv, _service: isFr?'Séance':'Session', _date: inv.sessionDate })) },
      { label: isFr?'Factures de Traitement':'Treatment Invoices', color:'#f59e0b', items: [ ...billingData.cases.flatMap(c => (c.realWorkInvoices||[]).filter(i=>i.invoiceId!=null).map(i=>({...i,_service:i.serviceName||'Treatment',_date:null}))), ...billingData.standaloneRealWorkInvoices.filter(i=>i.invoiceId!=null).map(i=>({...i,_service:i.serviceName||'Treatment',_date:null})) ] }
    ].filter(g => g.items.length > 0);
    const allItems   = allGroups.flatMap(g => g.items);
    const grandTotal = allItems.reduce((s,i) => s + Number(i.total??i.amount??0), 0);
    const grandPaid  = allItems.reduce((s,i) => s + (i.payments||[]).reduce((ps,p) => ps+Number(p.amountPaid||0), 0), 0);
    const grandBal   = Math.max(0, grandTotal - grandPaid);
    const renderGroup = (g) => {
      const gTotal = g.items.reduce((s,i)=>s+Number(i.total??i.amount??0),0);
      const gPaid  = g.items.reduce((s,i)=>s+(i.payments||[]).reduce((ps,p)=>ps+Number(p.amountPaid||0),0),0);
      const gBal   = Math.max(0, gTotal-gPaid);
      const rows = g.items.map(inv => {
        const tot = Number(inv.total??inv.amount??0);
        const pd  = (inv.payments||[]).reduce((s,p)=>s+Number(p.amountPaid||0),0);
        const bl  = Math.max(0,tot-pd);
        const ip  = bl<=0.01;
        const _td = new Date(); _td.setHours(0,0,0,0);
        const _dO = inv.dueDate?new Date(inv.dueDate):null;
        const exp = !ip&&_dO!=null&&_dO<_td;
        const prt = !ip&&!exp&&pd>0.01;
        const sc  = ip?'#16a34a':exp?'#dc2626':'#d97706';
        const sl  = ip?(isFr?'Payé':'Paid'):exp?(isFr?'Expiré':'Expired'):prt?(isFr?'Partiel':'Partial'):(isFr?'Impayé':'Unpaid');
        const ds  = inv._date?new Date(inv._date).toLocaleDateString(isFr?'fr-FR':'en-US'):'—';
        const _lastInstDueBr = inv.installments?.length > 0 ? ([...inv.installments].sort((a,b)=>new Date(b.createOfPayment)-new Date(a.createOfPayment))[0]?.createOfPayment||null) : null;
        const dd  = _lastInstDueBr ? new Date(_lastInstDueBr).toLocaleDateString(isFr?'fr-FR':'en-US') : (inv.dueDate?new Date(inv.dueDate).toLocaleDateString(isFr?'fr-FR':'en-US'):'—');
        const disc = Number(inv.discount||0);
        const payR = (inv.payments||[]).map(p=>`<tr style="background:#fafafa"><td></td><td colspan="2" style="color:#64748b;font-size:10.5px;padding-left:18px">↳ ${p.paymentDate?new Date(p.paymentDate).toLocaleDateString(isFr?'fr-FR':'en-US'):'—'} — ${p.typeOfPayment||'—'}</td><td></td><td></td><td style="text-align:right;color:#16a34a;font-size:10.5px">+${Number(p.amountPaid||0).toFixed(2)}</td><td></td></tr>`).join('');
        return `<tr><td>${inv.nbrOfInvoice||'—'}</td><td>${inv._service}</td><td>${ds}</td><td>${dd}</td><td style="text-align:right">${disc>0?`<s style="color:#94a3b8;font-size:10px">${Number(inv.amount||0).toFixed(2)}</s> `:''}<strong>${tot.toFixed(2)}</strong></td><td style="text-align:right;color:#16a34a">${pd.toFixed(2)}</td><td style="text-align:right;color:${bl>0.01?(exp?'#dc2626':'#d97706'):'#16a34a'}">${bl.toFixed(2)}</td><td><span style="background:${sc}1a;color:${sc};border:1px solid ${sc}33;padding:1px 6px;border-radius:4px;font-size:9.5px;font-weight:700">${sl}</span></td></tr>${payR}`;
      }).join('');
      return `<div style="margin-bottom:22px"><div style="display:flex;align-items:center;gap:8px;background:#f8fafc;padding:8px 12px;border-radius:6px;border-left:3px solid ${g.color};margin-bottom:8px;font-weight:700;font-size:13px"><span>${g.label}</span><span style="font-size:10px;background:#e2e8f0;color:#64748b;padding:1px 6px;border-radius:9px">${g.items.length}</span><span style="margin-left:auto;font-size:11px;color:#64748b;font-weight:500">Total: ${gTotal.toFixed(2)} | ${isFr?'Payé':'Paid'}: ${gPaid.toFixed(2)} | ${isFr?'Reste':'Bal'}: ${gBal.toFixed(2)} Dhs</span></div><table><thead><tr><th>${isFr?'N°':'No.'}</th><th>Type</th><th>Date</th><th>${isFr?'Échéance':'Due'}</th><th style="text-align:right">Total (Dhs)</th><th style="text-align:right">${isFr?'Payé':'Paid'}</th><th style="text-align:right">${isFr?'Reste':'Bal.'}</th><th>Statut</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    };
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${isFr?'Rapport de facturation':'Billing Report'} — ${patientN}</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Segoe UI',sans-serif;font-size:12px;color:#1e293b;padding:28px 36px}.hdr{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:22px;border-bottom:2px solid #e2e8f0;padding-bottom:16px}.hdr h1{font-size:17px;font-weight:700}.hdr p{font-size:11px;color:#64748b;margin-top:3px}.meta{text-align:right}.meta h2{font-size:15px;font-weight:700}.meta p{font-size:11px;color:#64748b;margin-top:3px}.summ{display:flex;gap:16px;margin-bottom:22px}.s-card{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px}.s-card .lbl{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#64748b;font-weight:600}.s-card .val{font-size:17px;font-weight:700;margin-top:4px}table{width:100%;border-collapse:collapse;font-size:11px}th{background:#f8fafc;color:#64748b;font-size:9.5px;text-transform:uppercase;letter-spacing:.4px;padding:6px 8px;text-align:left;border-bottom:1px solid #e2e8f0}td{padding:6px 8px;border-bottom:1px solid #f8fafc}.footer{margin-top:24px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:10px;color:#94a3b8;text-align:center}@media print{body{padding:16px 24px}}</style>
</head><body>
<div class="hdr"><div><h1>${clinicN||'Dental Clinic'}</h1>${clinicLoc?`<p>${clinicLoc}</p>`:''}<p>Dr. ${doctorN}</p><p>DCMS — Dental Clinic Management System</p></div>
<div class="meta"><h2>${isFr?'RAPPORT DE FACTURATION':'BILLING REPORT'}</h2><p>${isFr?'Patient':'Patient'}: <strong>${patientN}</strong></p><p>${isFr?'Téléphone':'Phone'}: ${patientPh||'—'}</p><p>${isFr?'Imprimé le':'Printed'}: ${printedAt}</p></div></div>
<div class="summ"><div class="s-card"><div class="lbl">${isFr?'Total Facturé':'Total Invoiced'}</div><div class="val">${grandTotal.toFixed(2)} Dhs</div></div><div class="s-card"><div class="lbl">${isFr?'Total Payé':'Total Paid'}</div><div class="val" style="color:#16a34a">${grandPaid.toFixed(2)} Dhs</div></div><div class="s-card"><div class="lbl">${isFr?'Solde Dû':'Outstanding'}</div><div class="val" style="color:${grandBal>0?'#dc2626':'#16a34a'}">${grandBal.toFixed(2)} Dhs</div></div></div>
${allGroups.map(renderGroup).join('')}
<div class="footer">DCMS — Dental Clinic Management System | Dr. ${doctorN} | ${isFr?'Imprimé le':'Printed'}: ${printedAt}</div>
<script>window.onload=()=>setTimeout(()=>window.print(),400);<\/script>
</body></html>`;
    const win = window.open('', '_blank', 'width=1000,height=900');
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
  };

  const handleAddTreatmentSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedPatient || selectedTeeth.length === 0 || !dentalForm.ServicesID) return;

    if (showStagedLabFields && (!stagedLabForm.LabID || !stagedLabForm.Type_Of_MaterialID)) {
      alert(lang === 'fr' ? 'Laboratoire et matériau requis pour la demande de labo' : 'Lab and material are required for the lab request');
      return;
    }

    setTreatValidationError('');
    const existingRwPhotos = editingRealWorkId
      ? (dentalRecords.photos || []).filter(p => p.Real_WorkID === editingRealWorkId)
      : [];
    if (stagedPhotos.length === 0 && existingRwPhotos.length === 0 && (dentalForm.StatusID === '3' || dentalForm.StatusID === 3)) {
      setTreatValidationError(lang === 'fr' ? "Veuillez télécharger une photo de l'acte." : 'Please upload a Real Work photo.');
      return;
    }
    if (!dentalForm.StatusID) {
      setTreatValidationError(lang === 'fr' ? 'Veuillez sélectionner un statut.' : 'Please select a status.');
      return;
    }

    // Resolve service change if pending
    const currentServicesID = changeServiceConfirm?.newServicesID ?? dentalForm.ServicesID;
    if (changeServiceConfirm) {
      setChangeServiceConfirm(null);
      setProposedServiceId(null);
    }

    const statusId = dentalForm.StatusID || '3';
    const isCompleted = statusId === '3';

    // Block duplicate: same DiagnosesPatientID + Tooth + Side + Service, any status
    if (!editingRealWorkId && activeWorkDPId) {
      const hasDuplicate = (selectedTeeth || []).some(item => {
        const apiTooth = item.tooth === 51 ? 'Upper' : item.tooth === 52 ? 'Lower' : item.tooth === 53 ? 'All' : String(item.tooth);
        const apiSide = item.surface ?? null;
        return (dentalRecords.treatments || []).some(t =>
          Number(t.DiagnosesPatientID) === Number(activeWorkDPId) &&
          String(t.ToothNumber) === apiTooth &&
          (apiSide == null ? t.SideNumber == null : String(t.SideNumber) === String(apiSide)) &&
          Number(t.ServicesID) === Number(currentServicesID)
        );
      });
      if (hasDuplicate) {
        setTreatValidationError(lang === 'fr'
          ? 'Cet acte existe déjà pour ce cas.'
          : 'This treatment already exists for this case.');
        return;
      }
    }

    // Compute popup display info
    const srv = servicesCatalog.find(s => String(s.ServicesID) === String(currentServicesID));
    const originalPrice = srv ? (parseFloat(dentalForm.Price) || srv.Price || 0) : 0;
    const toothNum = selectedTeeth[0]?.tooth;
    const toothLabel = toothNum === 51 ? (lang === 'fr' ? 'Supérieur' : 'Upper')
      : toothNum === 52 ? (lang === 'fr' ? 'Inférieur' : 'Lower')
      : toothNum === 53 ? (lang === 'fr' ? 'Tous' : 'All')
      : toothNum ? `${lang === 'fr' ? 'Dent' : 'Tooth'} ${toothNum}` : '';

    // Preload existing discount when editing a pending record
    const existingInvoice = editingRealWorkId
      ? invoices.find(inv => Number(inv.Real_WorkID) === Number(editingRealWorkId))
      : null;
    const offerPct = activeOffers[String(currentServicesID)];
    const preloadDiscount = existingInvoice
      ? (Number(existingInvoice.Discount) || 0)
      : offerPct
        ? Math.round(originalPrice * offerPct / 100)
        : 0;

    // Build popup object once; skip the popup if invoice already exists for this RealWork
    const popupObj = {
      originalPrice,
      discount: preloadDiscount,
      isCompleted,
      serviceName: srv?.Name || 'Treatment',
      toothLabel,
      capturedData: {
        currentServicesID,
        statusId,
        isCompleted,
        capturedDiagSync: diagSyncRef,
        capturedDPId: activeWorkDPId,
        todayStr: new Date().toLocaleDateString('sv'),
        capturedEditingRealWorkId: editingRealWorkId,
        capturedTeeth: [...selectedTeeth],
        capturedGroupedItems: groupedPendingRealWorkIds,
        note: dentalForm.Note || '',
        photoIds: stagedPhotos.map(p => p.PhotoID),
        labInfo: showStagedLabFields ? { ...stagedLabForm } : null,
        srvName: srv?.Name || 'Treatment',
        srvPrice: originalPrice,
      },
    };
    if (existingInvoice) {
      proceedSaveWithDiscount(preloadDiscount, popupObj);
      return;
    }
    setInvoiceConfirmPopup(popupObj);
  };

  const proceedSaveWithDiscount = async (discount, overridePopup = null) => {
    const popup = overridePopup ?? invoiceConfirmPopup;
    setInvoiceConfirmPopup(null);
    if (!popup) return;

    const {
      currentServicesID, statusId, isCompleted, capturedDiagSync, capturedDPId,
      todayStr, capturedEditingRealWorkId, capturedTeeth, note, photoIds, labInfo,
      srvName, srvPrice, capturedGroupedItems,
    } = popup.capturedData;

    const discountVal = Number(discount) >= 0 ? Number(discount) : 0;

    // ââ Path A: completing an EXISTING pending record (UPDATE, not INSERT) ââ
    if (capturedEditingRealWorkId && isCompleted) {
      setSessionActionLoading(true);
      try {
        const allGrouped = capturedGroupedItems && capturedGroupedItems.length > 0
          ? capturedGroupedItems
          : [{ realWorkId: capturedEditingRealWorkId, surface: capturedTeeth[0]?.surface ?? null }];
        for (const grp of allGrouped) {
          await authFetch(`${BACKEND_URL}/dental/treatments/${grp.realWorkId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ StatusID: 3, Note: note, ServicesID: currentServicesID || undefined, Discount: discountVal })
          });
        }
        const existingItems = allGrouped.map(grp => ({
          key: `existing-${grp.realWorkId}`,
          isExistingRecord: true,
          realWorkId: grp.realWorkId,
          tooth: capturedTeeth[0]?.tooth,
          surface: grp.surface,
          id: currentServicesID,
          note,
          StatusID: 3,
          photoIds,
          labInfo: null,
          diagnosisId: capturedDiagSync?.diagnosisId ?? null,
          originalServicesID: capturedDiagSync?.originalServicesID ?? null,
          diagnosesPatientId: capturedDPId ?? null,
        }));
        setDiagSyncRef(null);
        const existingSession = tretSessions.find(s => s.Date && s.Date.split('T')[0] === todayStr && s.Status !== 0);
        if (existingSession) {
          await handleSaveCompletedWithSession(existingItems);
        } else {
          setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
          setTimeout(() => setActionMessage(''), 4000);
          closeToothPopup();
        }
      } catch (err) {
        console.error(err);
        alert(lang === 'fr' ? 'Erreur lors de la complétion.' : 'Failed to complete treatment.');
      } finally {
        setSessionActionLoading(false);
      }
      return;
    }

    // â"€â"€ Path B: re-opening a pending record — persist any service/note/discount changes â"€â"€
    if (capturedEditingRealWorkId && !isCompleted) {
      setSessionActionLoading(true);
      const sessionToday = tretSessions.find(s => s.Date && s.Date.split('T')[0] === todayStr && s.Status !== 0);
      try {
        await authFetch(`${BACKEND_URL}/dental/treatments/${capturedEditingRealWorkId}/status`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ StatusID: Number(statusId), Note: note, ServicesID: currentServicesID || undefined, Discount: discountVal })
        });
        if (capturedDiagSync?.diagnosisId && String(currentServicesID) !== String(capturedDiagSync.originalServicesID)) {
          try {
            await authFetch(`${BACKEND_URL}/dental/diagnoses/${capturedDiagSync.diagnosisId}/service`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ServicesID: currentServicesID })
            });
          } catch {}
        }
        setDiagSyncRef(null);
        if (capturedDPId) {
          if (sessionToday) {
            await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ Date: todayStr, Price: 0, realWorkIds: [capturedEditingRealWorkId] })
            });
            setActionMessage(lang === 'fr' ? 'Acte en attente mis à jour !' : 'Pending treatment updated!');
            setTimeout(() => setActionMessage(''), 3000);
            await Promise.all([
              fetchPatientDentalRecords(selectedPatient.PatientID),
              fetchPatientTretSessions(selectedPatient.PatientID),
              fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
            ]);
            closeToothPopup();
          } else {
            await Promise.all([
              fetchPatientDentalRecords(selectedPatient.PatientID),
              fetchPatientTretSessions(selectedPatient.PatientID),
              fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
            ]);
            setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
            setTimeout(() => setActionMessage(''), 4000);
            closeToothPopup();
          }
        } else {
          setActionMessage(lang === 'fr' ? 'Acte en attente mis à jour !' : 'Pending treatment updated!');
          setTimeout(() => setActionMessage(''), 3000);
          await Promise.all([
            fetchPatientDentalRecords(selectedPatient.PatientID),
            fetchPatientTretSessions(selectedPatient.PatientID),
            fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
          ]);
          closeToothPopup();
        }
      } catch (err) {
        console.error(err);
        alert(lang === 'fr' ? 'Erreur lors de la mise à jour.' : 'Failed to update pending treatment.');
        closeToothPopup();
      } finally {
        setSessionActionLoading(false);
      }
      return;
    }

    // â"€â"€ Path C: new record â"€â"€
    const newItems = capturedTeeth.map(item => ({
      key: `staged-${Date.now()}-${item.tooth}-${item.surface || 'whole'}-${Math.random()}`,
      tooth: item.tooth,
      surface: item.surface,
      type: 'service',
      id: currentServicesID,
      name: srvName,
      price: srvPrice,
      note,
      StatusID: Number(statusId),
      photoIds,
      labInfo,
      diagnosisId: capturedDiagSync?.diagnosisId ?? null,
      originalServicesID: capturedDiagSync?.originalServicesID ?? null,
      diagnosesPatientId: capturedDPId ?? null,
    }));
    setDiagSyncRef(null);

    const existingSession = tretSessions.find(s => s.Date && s.Date.split('T')[0] === todayStr && s.Status !== 0);

    if (isCompleted) {
      if (existingSession) {
        await handleSaveCompletedWithSession(newItems, discountVal);
      } else {
        setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
        setTimeout(() => setActionMessage(''), 4000);
      }
    } else {
      const reuseItems = newItems.map(item => {
        const apiTooth = item.tooth === 51 ? 'Upper' : item.tooth === 52 ? 'Lower' : item.tooth === 53 ? 'All' : item.tooth;
        const existingPending = dentalRecords.treatments.find(t =>
          (t.ToothNumber == apiTooth) &&
          (item.surface == null || t.SideNumber === item.surface) &&
          Number(t.ServicesID) === Number(item.id) &&
          (t.StatusID === 1 || t.StatusID === 2)
        );
        if (existingPending) {
          return { ...item, isExistingRecord: true, realWorkId: existingPending.Real_WorkID };
        }
        return item;
      });
      if (reuseItems.some(item =>
        item.isExistingRecord &&
        existingSession &&
        (existingSession.treatments || []).some(t => Number(t.Real_WorkID) === Number(item.realWorkId))
      )) {
        setActionMessage(lang === 'fr' ? 'Cet acte est déjà en attente dans cette séance.' : 'This work is already Pending in this session.');
        setTimeout(() => setActionMessage(''), 4000);
        return;
      }
      if (existingSession) {
        await handleSavePendingWithSession(reuseItems, capturedDPId, discountVal);
      } else {
        setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
        setTimeout(() => setActionMessage(''), 4000);
      }
    }
  };

  const handleSaveCompletedWithSession = async (directItems = null, discount = 0) => {
    const workItems = Array.isArray(directItems)
      ? directItems
      : Array.isArray(pendingRealWorkItem)
        ? pendingRealWorkItem
        : pendingRealWorkItem
          ? [pendingRealWorkItem]
          : [];
    if (!selectedPatient || workItems.length === 0) {
      console.error('handleSaveCompletedWithSession: no work items to save');
      return;
    }
    setSessionActionLoading(true);
    const dpId = workItems[0]?.diagnosesPatientId ?? null;
    const toothNumForApi = (t) => {
      if (t === 51) return 'Upper';
      if (t === 52) return 'Lower';
      if (t === 53) return 'All';
      return t;
    };
    try {
      const savedIds = [];
      const savedItems = []; // { realWorkId, toothNum, sideNum, servicesId, diagnosisId }
      for (const item of workItems) {
        if (item.isExistingRecord) {
          // Completing a previously-pending record — status already updated; just collect the ID
          const rwId = item.realWorkId ?? item.Real_WorkID;
          if (rwId) {
            savedIds.push(rwId);
            savedItems.push({ realWorkId: rwId, toothNum: item.tooth, sideNum: item.surface ?? null, servicesId: item.id, diagnosisId: item.diagnosisId ?? null });
          }
        } else {
          const body = {
            ToothNumber: toothNumForApi(item.tooth),
            SideNumber: item.surface,
            ServicesID: item.id,
            StatusID: 3,
            Note: item.note || '',
            photoIds: item.photoIds || [],
            DiagnosesPatientID: dpId || null,
            Discount: Number(discount) >= 0 ? Number(discount) : 0
          };
          console.log('[SAVE-TREATMENT] dpId:', dpId, 'DiagnosesPatientID in body:', body.DiagnosesPatientID);
          const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/treatments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (res.ok) {
            const data = await res.json();
            savedIds.push(data.Real_WorkID);
            savedItems.push({ realWorkId: data.Real_WorkID, toothNum: item.tooth, sideNum: item.surface ?? null, servicesId: item.id, diagnosisId: item.diagnosisId ?? null });
            if (item.labInfo) {
              await authFetch(`${BACKEND_URL}/dental/treatments/${data.Real_WorkID}/lab`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(item.labInfo)
              });
            }
          }
        }
      }
      // Sync diagnosis service if the doctor used a different service than originally proposed
      const diagToSync = new Map();
      for (const item of workItems) {
        if (item.diagnosisId && String(item.id) !== String(item.originalServicesID) && !diagToSync.has(item.diagnosisId)) {
          diagToSync.set(item.diagnosisId, item.id);
        }
      }
      for (const [diagId, newSrvId] of diagToSync) {
        try {
          await authFetch(`${BACKEND_URL}/dental/diagnoses/${diagId}/service`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ServicesID: newSrvId })
          });
        } catch {}
      }

      await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          Date: new Date().toLocaleDateString('sv'),
          Price: directItems ? 0 : (sessionPopupPrice ? Number(sessionPopupPrice) : 0),
          realWorkIds: savedIds,
        })
      });
      // Restore DiagnosesPatient records only when ALL their linked Real_Works are now Completed.
      // Newly saved items (savedIds) are complete by definition; check only pre-existing treatments.
      const dpToRestoreSession = diagnosesPatientList.filter(dp => {
        if (Number(dp.Status) !== 1) return false;
        const diags = dp.diagnoses || [];
        if (diags.length === 0) return false;
        // Every diagnosis in this DP must have its Real_Work started AND all completed.
        // Newly saved items (in savedItems) count as completed even though not in dentalRecords.treatments yet.
        return diags.every(dpDiag => {
          const fullDiag = dentalRecords.diagnoses.find(d => Number(d.DiagnosisID) === Number(dpDiag.DiagnosisID));
          if (!fullDiag) return true; // no data to verify → don't block
          const linkedWorks = dentalRecords.treatments.filter(
            t => t.ToothNumber === fullDiag.ToothNumber &&
                 (fullDiag.SideNumber != null ? t.SideNumber === fullDiag.SideNumber : true) &&
                 (fullDiag.ServicesID != null ? Number(t.ServicesID) === Number(fullDiag.ServicesID) : true)
          );
          const coveredByNewSave = savedItems.some(si =>
            si.toothNum === fullDiag.ToothNumber &&
            (fullDiag.SideNumber == null || si.sideNum === fullDiag.SideNumber) &&
            (
              (fullDiag.ServicesID == null || Number(si.servicesId) === Number(fullDiag.ServicesID)) ||
              (si.diagnosisId != null && Number(si.diagnosisId) === Number(fullDiag.DiagnosisID))
            )
          );
          // No pre-existing Real_Work AND not covered by new save → not started → block
          if (linkedWorks.length === 0) return coveredByNewSave;
          // Pre-existing works must all be Completed. savedIds entries are complete even though
          // dentalRecords.treatments is still stale (isExistingRecord path updates status in DB
          // before this check, but the local cache hasn't refreshed yet).
          return linkedWorks.every(t =>
            t.StatusID === 3 ||
            isTreatmentSessionArchived(t.Real_WorkID) ||
            savedIds.some(id => Number(id) === Number(t.Real_WorkID))
          );
        });
      });
      const restoredInSession = [];
      for (const dp of dpToRestoreSession) {
        try {
          const res = await authFetch(`${BACKEND_URL}/dental/diagnoses-patient/${dp.DiagnosesPatientID}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ Status: 0 }),
          });
          if (res.ok) restoredInSession.push(dp);
        } catch {}
      }
      if (restoredInSession.length > 0) {
        setDiagnosesPatientList(prev => prev.map(dp =>
          restoredInSession.some(r => r.DiagnosesPatientID === dp.DiagnosesPatientID) ? { ...dp, Status: 0 } : dp
        ));
      }
      // Only clear popup state when triggered from the popup (not from direct call)
      if (!directItems) {
        setShowSessionPopup(false);
        setPendingRealWorkItem(null);
        setSessionPopupPrice('');
      }
      setActionMessage(lang === 'fr' ? 'Acte complété avec session !' : 'Treatment completed with session!');
      setTimeout(() => setActionMessage(''), 3000);
      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
      ]);
      setDentalForm(prev => ({ ...prev, ServicesID: '', Price: '', Note: '', StatusID: '3' }));
      setSelectedCatalogItem(null);
      setStagedPhotos([]);
      setShowStagedLabFields(false);
      setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });
      closeToothPopup();
    } catch (err) {
      console.error(err);
      alert(lang === 'fr' ? "Erreur lors de l'enregistrement." : 'Failed to save treatment with session.');
    } finally {
      setSessionActionLoading(false);
    }
  };

  // Save pending (StatusID=2) treatment(s) and create/link a TretSession (not archived)
  const handleSavePendingWithSession = async (items, capturedDPId, discount = 0) => {
    const workItems = items ?? (Array.isArray(pendingRealWorkItem) ? pendingRealWorkItem : pendingRealWorkItem ? [pendingRealWorkItem] : []);
    if (!selectedPatient || workItems.length === 0) return;
    setSessionActionLoading(true);
    const toothNumForApi = (t) => { if (t === 51) return 'Upper'; if (t === 52) return 'Lower'; if (t === 53) return 'All'; return t; };
    const dpId = capturedDPId ?? workItems[0]?.diagnosesPatientId ?? null;
    const discountVal = Number(discount) >= 0 ? Number(discount) : 0;
    try {
      const savedIds = [];
      for (const item of workItems) {
        if (item.isExistingRecord) {
          // Reuse the existing Real_Work row — collect its ID and update its invoice discount.
          const rwId = item.realWorkId ?? item.Real_WorkID;
          if (rwId) {
            savedIds.push(rwId);
            if (discountVal > 0) {
              try {
                await authFetch(`${BACKEND_URL}/dental/treatments/${rwId}/status`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ StatusID: item.StatusID || 2, Discount: discountVal })
                });
              } catch {}
            }
          }
        } else {
          const body = {
            ToothNumber: toothNumForApi(item.tooth),
            SideNumber: item.surface,
            ServicesID: item.id,
            StatusID: item.StatusID || 2,
            Note: item.note || '',
            photoIds: item.photoIds || [],
            DiagnosesPatientID: dpId || null,
            Discount: discountVal
          };
          const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/treatments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (res.ok) {
            const data = await res.json();
            if (data.Real_WorkID) savedIds.push(data.Real_WorkID);
            if (item.labInfo) {
              await authFetch(`${BACKEND_URL}/dental/treatments/${data.Real_WorkID}/lab`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(item.labInfo)
              });
            }
          }
        }
      }
      // Sync diagnosis service if the doctor used a different service than originally proposed
      const diagToSyncPending = new Map();
      for (const item of workItems) {
        if (item.diagnosisId && String(item.id) !== String(item.originalServicesID) && !diagToSyncPending.has(item.diagnosisId)) {
          diagToSyncPending.set(item.diagnosisId, item.id);
        }
      }
      for (const [diagId, newSrvId] of diagToSyncPending) {
        try {
          await authFetch(`${BACKEND_URL}/dental/diagnoses/${diagId}/service`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ServicesID: newSrvId })
          });
        } catch {}
      }

      if (savedIds.length > 0) {
        const todayStr = new Date().toLocaleDateString('sv');
        await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            Date: todayStr,
            Price: sessionPopupPrice ? Number(sessionPopupPrice) : 0,
            realWorkIds: savedIds,
          })
        });
      }
      setShowSessionPopup(false);
      setSessionPopupIsForPending(false);
      setPendingRealWorkItem(null);
      setSessionPopupPrice('');
      setShowNextApptPrompt(true);
      setActionMessage(lang === 'fr' ? 'Acte en attente enregistré !' : 'Pending treatment saved!');
      setTimeout(() => setActionMessage(''), 3000);
      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID),
      ]);
      setDentalForm(prev => ({ ...prev, ServicesID: '', Price: '', Note: '', StatusID: '3' }));
      setStagedPhotos([]);
      setShowStagedLabFields(false);
      setStagedLabForm({ LabID: '', Type_Of_MaterialID: '', SendAt: '', ReceivedAt: '', Status: 'Pending', Note: '' });
      closeToothPopup();
    } catch (err) {
      console.error(err);
      alert(lang === 'fr' ? "Erreur lors de l'enregistrement." : 'Failed to save pending treatment.');
    } finally {
      setSessionActionLoading(false);
    }
  };


  // Cancel the upcoming appointment for the selected patient
  const handleDeleteUpcomingAppt = async (appt) => {
    if (!appt) return;
    const confirmed = window.confirm(
      lang === 'fr'
        ? 'Annuler ce rendez-vous ? Cette action est irréversible.'
        : 'Cancel this appointment? This cannot be undone.'
    );
    if (!confirmed) return;
    try {
      await deleteBooking(appt.BookID);
      setUpcomingAppts(prev => prev.filter(b => b.BookID !== appt.BookID));
      setActionMessage(lang === 'fr' ? 'Rendez-vous annulé.' : 'Appointment cancelled.');
    } catch {
      setActionMessage(lang === 'fr' ? 'Erreur lors de l\'annulation.' : 'Failed to cancel appointment.');
    }
  };

  // Save first, then optionally prompt about next appointment
  const saveStagedWork = async () => {
    if (!selectedPatient || stagedWorkList.length === 0) return;
    const _sswToday = new Date().toLocaleDateString('sv');
    if (!tretSessions.some(s => s.Date && s.Date.split('T')[0] === _sswToday && s.Status !== 0)) {
      setActionMessage(lang === 'fr' ? "Veuillez d'abord créer la séance d'aujourd'hui." : "Please create today's session first.");
      setTimeout(() => setActionMessage(''), 4000);
      return;
    }
    const hasPending = stagedWorkList.some(item => item.type === 'service' && item.StatusID !== 3);
    await _doSaveStagedWork();  // always save first
    if (hasPending) {
      setShowNextApptPrompt(true);  // prompt is optional follow-up only
    }
  };

  const _doSaveStagedWork = async () => {
    if (!selectedPatient || stagedWorkList.length === 0) return;
    setLoading(true);
    // Map UI special-tooth IDs (51/52/53) back to the DB Tooth.Number strings
    const toothNumForApi = (t) => {
      if (t === 51) return 'Upper';
      if (t === 52) return 'Lower';
      if (t === 53) return 'All';
      return t;
    };
    try {
      const syncedDiagIds = new Set();
      // Track all saved Real_WorkIDs for session linking
      const allSavedRwIds = [];

      for (const item of stagedWorkList) {
        if (item.type === 'diagnosis') {
          const body = {
            ToothNumber: toothNumForApi(item.tooth),
            SideNumber: item.surface,
            Status_Of_DiagnosisID: item.id,
            ServicesID: item.servicesId,
            Price: item.price > 0 ? item.price : null,
            Note: item.note || '',
            photoIds: item.photoIds || []
          };
          await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/diagnoses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
        } else if (item.type === 'service') {
          const body = {
            ToothNumber: toothNumForApi(item.tooth),
            SideNumber: item.surface,
            ServicesID: item.id,
            StatusID: item.StatusID || 3,
            Note: item.note || '',
            photoIds: item.photoIds || []
          };
          const res = await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/treatments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (res.ok) {
            const data = await res.json();
            const rwId = data.Real_WorkID;
            if (rwId) {
              if (item.labInfo) {
                await authFetch(`${BACKEND_URL}/dental/treatments/${rwId}/lab`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(item.labInfo)
                });
              }
              allSavedRwIds.push(rwId);
            }
          }
          // Sync diagnosis service if changed
          if (item.diagnosisId && String(item.id) !== String(item.originalServicesID) && !syncedDiagIds.has(item.diagnosisId)) {
            syncedDiagIds.add(item.diagnosisId);
            try {
              await authFetch(`${BACKEND_URL}/dental/diagnoses/${item.diagnosisId}/service`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ServicesID: item.id })
              });
            } catch {}
          }
        }
      }

      // Link all saved Real_Work entries to today's patient session (one session per patient per day)
      if (allSavedRwIds.length > 0) {
        const today = new Date().toLocaleDateString('sv');
        try {
          await authFetch(`${BACKEND_URL}/dental/${selectedPatient.PatientID}/tret-sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              Date: today,
              Price: 0,
              realWorkIds: allSavedRwIds,
            })
          });
        } catch {}
      }

      setActionMessage(lang === 'fr' ? 'Actes enregistrés avec succès !' : 'Staged work saved successfully!');
      setTimeout(() => setActionMessage(''), 3000);
      setStagedWorkList([]);
      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID)
      ]);
    } catch (err) {
      console.error(err);
      alert(lang === 'fr' ? "Erreur lors de l'enregistrement." : "Failed to save staged items.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTreatment = async (tretId) => {
    if (!window.confirm(lang === 'fr' ? 'Supprimer ce traitement ?' : 'Delete this treatment?')) return;
    try {
      await authFetch(`${BACKEND_URL}/dental/treatments/${tretId}`, { method: 'DELETE' });
      setSelectedRecordForPhotos(null);
      await Promise.all([
        fetchPatientDentalRecords(selectedPatient.PatientID),
        fetchPatientTretSessions(selectedPatient.PatientID),
        fetchDiagnosesPatient(selectedPatient.PatientID),
        fetchPatientInvoicesAndPayments(selectedPatient.PatientID)
      ]);
      setPopupTooth(null);
    } catch (err) {
      console.error(err);
    }
  };

  const getToothShading = (tNum, isSel) => {
    const state = getToothState(tNum);
    const isCrown = state === 'crown';

    const activeDiags = dentalRecords.diagnoses.filter(d => {
      if (d.ToothNumber !== tNum) return false;
      const ownerDp = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      return !ownerDp || Number(ownerDp.Status) === 1;
    });

    const toothTrts = dentalRecords.treatments.filter(t => t.ToothNumber === tNum);

    const hasActiveUnstartedDiag = activeDiags.some(d => {
      const linkedTrts = toothTrts.filter(t =>
        (d.SideNumber == null || t.SideNumber === d.SideNumber) &&
        (d.ServicesID == null || Number(t.ServicesID) === Number(d.ServicesID))
      );
      const linkedStaged = stagedWorkList.some(w =>
        w.tooth === tNum &&
        (d.SideNumber == null || w.surface === d.SideNumber) &&
        w.type === 'service' &&
        (d.ServicesID == null || Number(w.id) === Number(d.ServicesID))
      );
      return linkedTrts.length === 0 && !linkedStaged;
    });

    const hasPendingWork = toothTrts.some(t => t.StatusID === 1 || t.StatusID === 2) ||
                           stagedWorkList.some(w => w.tooth === tNum && w.type === 'service' && (w.StatusID === 1 || w.StatusID === 2));

    if (isSel) {
      return (
        <>
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="30%" stopColor="#bae6fd" />
          <stop offset="70%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </>
      );
    }
    if (hasPendingWork) {
      return (
        <>
          <stop offset="0%" stopColor="#bbf7d0" />
          <stop offset="30%" stopColor="#86efac" />
          <stop offset="70%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#16a34a" />
        </>
      );
    }
    if (hasActiveUnstartedDiag) {
      return (
        <>
          <stop offset="0%" stopColor="#dc2626" stopOpacity="0.85" />
          <stop offset="35%" stopColor="#ef4444" stopOpacity="0.7" />
          <stop offset="70%" stopColor="#fee2e2" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#1e293b" stopOpacity="0.1" />
        </>
      );
    }
    if (isCrown) {
      return (
        <>
          <stop offset="0%" stopColor="#ea580c" />
          <stop offset="35%" stopColor="#f59e0b" />
          <stop offset="50%" stopColor="#ffedd5" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </>
      );
    }
    return (
      <>
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="40%" stopColor="#f8fafc" />
        <stop offset="70%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </>
    );
  };

  const getToothStrokeColor = (tNum, isSel) => {
    const state = getToothState(tNum);
    const isMissing = state === 'missing';
    const isCrown = state === 'crown';

    const activeDiags = dentalRecords.diagnoses.filter(d => {
      if (d.ToothNumber !== tNum) return false;
      const ownerDp = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      return !ownerDp || Number(ownerDp.Status) === 1;
    });
    const toothTrts = dentalRecords.treatments.filter(t => t.ToothNumber === tNum);

    const hasActiveUnstartedDiagStroke = activeDiags.some(d => {
      const linkedTrts = toothTrts.filter(t =>
        (d.SideNumber == null || t.SideNumber === d.SideNumber) &&
        (d.ServicesID == null || Number(t.ServicesID) === Number(d.ServicesID))
      );
      const linkedStaged = stagedWorkList.some(w =>
        w.tooth === tNum &&
        (d.SideNumber == null || w.surface === d.SideNumber) &&
        w.type === 'service' &&
        (d.ServicesID == null || Number(w.id) === Number(d.ServicesID))
      );
      return linkedTrts.length === 0 && !linkedStaged;
    });

    const hasPendingWork = toothTrts.some(t => t.StatusID === 1 || t.StatusID === 2) ||
                           stagedWorkList.some(w => w.tooth === tNum && w.type === 'service' && (w.StatusID === 1 || w.StatusID === 2));

    const hasCompletedWork = toothTrts.length > 0 && toothTrts.every(t => t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID)) && !hasActiveUnstartedDiagStroke && !hasPendingWork;

    if (isSel) return '#38bdf8';
    if (isMissing) return 'rgba(239,68,68,0.35)';
    if (isCrown) return 'rgba(245,158,11,0.75)';
    if (hasPendingWork) return 'rgba(34,197,94,0.85)';
    if (hasActiveUnstartedDiagStroke) return 'rgba(239,68,68,0.7)';
    if (hasCompletedWork) return 'rgba(34,197,94,0.4)';
    if (toothTrts.length > 0) return 'rgba(140,155,185,0.5)';
    return 'rgba(255,255,255,0.14)';
  };

  // Premium Tooth SVG — FDI notation, realistic shapes & shading
  const renderToothSVG = (tNum) => {
    const isUpper  = tNum < 30;
    const isSel    = selectedTeeth.some(t => t.tooth === tNum && t.surface === null);
    const state    = getToothState(tNum);
    const isMissing = state === 'missing';
    const isCrown   = state === 'crown';
    const activeDiagsForTooth = dentalRecords.diagnoses.filter(d => {
      if (d.ToothNumber !== tNum) return false;
      const ownerDp = diagnosesPatientList.find(dp =>
        (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
      );
      return !ownerDp || Number(ownerDp.Status) === 1;
    });
    const diagCount = activeDiagsForTooth.length;
    const toothTreatments = dentalRecords.treatments.filter(t => t.ToothNumber === tNum);
    const trtCount  = toothTreatments.length;
    const hasRecord = diagCount > 0 || trtCount > 0;
    const hasPendingWork = toothTreatments.some(t => t.StatusID === 1 || t.StatusID === 2) ||
                           stagedWorkList.some(w => w.tooth === tNum && w.type === 'service' && (w.StatusID === 1 || w.StatusID === 2));
    const hasCompletedWorkHistory = toothTreatments.some(t => t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID));

    // Check if there is an active/completed root canal treatment
    const hasRootCanal = dentalRecords.treatments.some(t =>
      t.ToothNumber === tNum &&
      t.ServiceName &&
      /root canal|endodontic|canal|dévitalisation/i.test(t.ServiceName)
    ) || stagedWorkList.some(w =>
      w.tooth === tNum &&
      w.type === 'service' &&
      w.name &&
      /root canal|endodontic|canal|dévitalisation/i.test(w.name)
    );

    const bodyClass = [
      'tooth-body-path',
      isSel ? 'body-selected' : '',
      (getSurfaceState(tNum, null) === 'decay') ? 'body-decay' : '',
      (getToothState(tNum) === 'crown') ? 'body-crown' : '',
      (getToothState(tNum) === 'missing') ? 'body-missing' : ''
    ].filter(Boolean).join(' ');

    const wrapperClass = [
      'tooth-interactive-wrapper',
      isUpper ? 'tooth-upper' : 'tooth-lower',
      isSel ? 'tooth-selected' : '',
      isMissing ? 'tooth-missing' : ''
    ].filter(Boolean).join(' ');

    // Tooth dimensions by FDI last-digit type
    const last = tNum % 10;
    const W =
      (last === 7 || last === 8) ? 38
      : last === 6               ? 42
      : last === 4 || last === 5 ? 32
      : last === 3               ? 28
      : last === 1               ? 32
      :                            26;
    const H_sil = Math.round(W * 1.34);
    const H_occ = 16;

    const strokeC = getToothStrokeColor(tNum, isSel);
    const numC = isSel ? '#38bdf8' : hasRecord ? '#cbd5e1' : '#64748b';

    const gId = `tg-${tNum}`;
    const fId = `tf-${tNum}`;

    const getToothGradStops = () => getToothShading(tNum, isSel);

    // Render the root canal green lines inside the root
    const renderRootCanal = () => {
      const isDoubleRoot = (last === 7 || last === 8 || last === 6 || (isUpper && (last === 4 || last === 5)));
      if (isDoubleRoot) {
        return (
          <path d="M 50,45 C 48,70 38,90 32,125 M 52,45 C 52,70 62,90 68,125"
            stroke="#22c55e" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.9" />
        );
      } else {
        return (
          <path d="M 50,45 C 50,65 50,85 50,135"
            stroke="#22c55e" strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.9" />
        );
      }
    };

    // Occlusal Surface configuration
    const cx1 = W * 0.32;
    const cx2 = W * 0.68;
    const cy1 = 4.5;
    const cy2 = 11.5;
    const SURFS = [
      { id: 1, pts: `0,0 ${W},0 ${cx2},${cy1} ${cx1},${cy1}` }, // Buccal (Top)
      { id: 2, pts: `0,${H_occ} ${W},${H_occ} ${cx2},${cy2} ${cx1},${cy2}` }, // Lingual (Bottom)
      { id: 3, pts: `0,0 0,${H_occ} ${cx1},${cy2} ${cx1},${cy1}` }, // Mesial (Left)
      { id: 4, pts: `${W},0 ${W},${H_occ} ${cx2},${cy2} ${cx2},${cy1}` }, // Distal (Right)
      { id: 5, pts: `${cx1},${cy1} ${cx2},${cy1} ${cx2},${cy2} ${cx1},${cy2}` }, // Occlusal (Center)
    ];

    const sFill = (id) => {
      const st = getSurfaceState(tNum, id);
      const ss = selectedTeeth.some(t => t.tooth === tNum && t.surface === id);
      if (ss)             return 'rgba(239, 68, 68, 0.45)'; // Soft red selection highlight for surface!
      if (st === 'decay') return 'rgba(239, 68, 68, 0.65)'; // Soft red diagnosed highlight for surface!
      if (st === 'filled') return 'rgba(234,179,8,0.82)';
      if (st === 'missing') return 'rgba(8,12,20,0.9)';
      return 'rgba(255,255,255,0.035)';
    };

    const sStroke = (id) => {
      const st = getSurfaceState(tNum, id);
      const ss = selectedTeeth.some(t => t.tooth === tNum && t.surface === id);
      if (ss || st === 'decay') return 'rgba(239, 68, 68, 0.85)'; // Red stroke outline
      if (st === 'filled') return 'rgba(234,179,8,0.45)';
      return 'rgba(255,255,255,0.08)';
    };

    const toothSilhouetteEl = (
      <svg width={W} height={H_sil} viewBox="0 10 100 134"
        style={{ display:'block', overflow:'visible', cursor:'pointer' }}
        onClick={e => handleToothClick(e, tNum, null)}
        title={`Tooth ${tNum} (Body)`}>
        <defs>
          <linearGradient id={gId} x1="0" y1="0" x2="0" y2="1">
            {getToothGradStops()}
          </linearGradient>
          <filter id={fId} x="-28%" y="-28%" width="156%" height="156%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="b"/>
            <feColorMatrix in="b" type="matrix"
              values="0 0 0 0 0.22  0 0 0 0 0.74  0 0 0 0 0.98  0 0 0 0 0.8 0" result="g"/>
            <feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        {/* Tooth Body Path */}
        <path 
          className={bodyClass}
          d={getToothPath(tNum)}
          fill={`url(#${gId})`}
          stroke={strokeC} 
          strokeWidth={isSel ? 2 : 0.75}
          filter={isSel ? `url(#${fId})` : undefined}
          style={{ cursor:'pointer' }}
        />

        {/* Root Canal Green Filling */}
        {hasRootCanal && !isMissing && renderRootCanal()}

        {/* Missing X */}
        {isMissing && (
          <>
            <line x1="15" y1="15" x2="85" y2="135" stroke="rgba(239,68,68,0.55)" strokeWidth="5" strokeLinecap="round"/>
            <line x1="85" y1="15" x2="15" y2="135" stroke="rgba(239,68,68,0.55)" strokeWidth="5" strokeLinecap="round"/>
          </>
        )}
      </svg>
    );

    const toothOcclusalEl = !isMissing && (
      <svg width={W} height={H_occ} viewBox={`0 0 ${W} ${H_occ}`}
        style={{ display:'block', overflow:'visible', cursor:'pointer' }}
        title={`Tooth ${tNum} (Surfaces)`}>
        <clipPath id={`clip-${tNum}`}><rect width={W} height={H_occ} rx="4" ry="4" /></clipPath>
        <g clipPath={`url(#clip-${tNum})`}>
          {SURFS.map(s => {
            const isSurfSel = selectedTeeth.some(t => t.tooth === tNum && t.surface === s.id);
            const surfState = getSurfaceState(tNum, s.id);
            const polyClass = [
              'tooth-surface-polygon',
              isSurfSel ? 'surf-selected' : '',
              surfState === 'decay' ? 'surf-decay' : '',
              surfState === 'filled' ? 'surf-filled' : '',
              surfState === 'missing' ? 'surf-missing' : ''
            ].filter(Boolean).join(' ');
            return (
              <polygon 
                key={s.id} 
                className={polyClass}
                points={s.pts}
                fill={sFill(s.id)} 
                stroke={sStroke(s.id)} 
                strokeWidth="0.55"
                onClick={e => { e.stopPropagation(); handleToothClick(e, tNum, s.id); }}
                style={{ cursor:'pointer' }}
              />
            );
          })}
        </g>
        <rect width={W} height={H_occ} rx="4" ry="4" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" style={{ pointerEvents: 'none' }} />
      </svg>
    );

    const defaultTransform = (isSel && !isMissing)
      ? (isUpper ? 'translateY(-3px)' : 'translateY(3px)')
      : 'translateY(0)';
    const hoverTransform = isMissing
      ? 'translateY(0)'
      : (isUpper ? 'translateY(-6px) scale(1.05)' : 'translateY(6px) scale(1.05)');

    const handleToothMouseEnter = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top;
      const above = y > 160;
      clearTimeout(tooltipTimerRef.current);
      tooltipTimerRef.current = setTimeout(() => {
        setHoveredTooth({ tooth: tNum, x, y, above });
      }, 200);
    };
    const handleToothMouseLeave = () => {
      clearTimeout(tooltipTimerRef.current);
      setHoveredTooth(null);
    };

    return (
      <div
        className="tooth-group-container"
        onMouseEnter={handleToothMouseEnter}
        onMouseLeave={handleToothMouseLeave}
        style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        height: '88px',
        opacity: isMissing ? 0.45 : 1,
        position: 'relative',
        boxSizing: 'border-box'
      }}>

        {isUpper && (
          <span className="tooth-number-label" style={{
            fontSize: '10px',
            fontWeight: 700,
            color: numC,
            lineHeight: 1,
            userSelect: 'none',
            letterSpacing: '0.3px',
            transition: 'color 0.15s',
            marginBottom: 'auto'
          }}>{tNum}</span>
        )}

        <div 
          className={wrapperClass}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px'
          }}
        >
          {isUpper ? (
            <>
              {toothSilhouetteEl}
              {toothOcclusalEl}
            </>
          ) : (
            <>
              {toothOcclusalEl}
              {toothSilhouetteEl}
            </>
          )}
        </div>

        {/* Completed-work dot — small green pulse at bottom-center */}
        {hasCompletedWorkHistory && !hasPendingWork && !isSel && (
          <span style={{
            position: 'absolute',
            bottom: isUpper ? '10px' : '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            zIndex: 5,
            background: '#22c55e',
            border: '1.5px solid #080a10',
            boxShadow: '0 0 6px rgba(34,197,94,0.85)',
          }} />
        )}


        {!isUpper && (
          <span className="tooth-number-label" style={{
            fontSize: '10px',
            fontWeight: 700,
            color: numC,
            lineHeight: 1,
            userSelect: 'none',
            letterSpacing: '0.3px',
            transition: 'color 0.15s',
            marginTop: 'auto'
          }}>{tNum}</span>
        )}
      </div>
    );
  };

  // Arch line renderer for Upper (tNum=51) and Lower (tNum=52) virtual teeth.
  // Color aggregates state for the specific arch (51 or 52) plus tNum=53 (All),
  // so "All" records appear on both lines.
  const renderArchLine = (tNum) => {
    const types = [tNum, 53];
    const isSel = types.some(n => selectedTeeth.some(t => t.tooth === n && t.surface === null));

    const allDiags = types.flatMap(n =>
      dentalRecords.diagnoses.filter(d => {
        if (d.ToothNumber !== n) return false;
        const ownerDp = diagnosesPatientList.find(dp =>
          (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
        );
        return !ownerDp || Number(ownerDp.Status) === 1;
      })
    );

    const allTrts = types.flatMap(n => dentalRecords.treatments.filter(t => t.ToothNumber === n));
    const allStaged = stagedWorkList.filter(w => types.includes(w.tooth));

    const hasActiveUnstartedDiag = allDiags.some(d => {
      const n = d.ToothNumber;
      const linked = allTrts.filter(t =>
        t.ToothNumber === n &&
        (d.SideNumber == null || t.SideNumber === d.SideNumber) &&
        (d.ServicesID == null || Number(t.ServicesID) === Number(d.ServicesID))
      );
      const linkedStaged = allStaged.some(w =>
        w.tooth === n &&
        (d.SideNumber == null || w.surface === d.SideNumber) &&
        w.type === 'service' &&
        (d.ServicesID == null || Number(w.id) === Number(d.ServicesID))
      );
      return linked.length === 0 && !linkedStaged;
    });

    const hasPendingWork = allTrts.some(t => t.StatusID === 1 || t.StatusID === 2) ||
                           allStaged.some(w => w.type === 'service' && (w.StatusID === 1 || w.StatusID === 2));

    const hasCompletedWork = allTrts.length > 0 &&
      allTrts.every(t => t.StatusID === 3 || isTreatmentSessionArchived(t.Real_WorkID)) &&
      !hasPendingWork && !hasActiveUnstartedDiag;

    const hasAnyRecord = allDiags.length > 0 || allTrts.length > 0 || allStaged.length > 0;

    let bg, shadow;
    if (isSel) {
      bg = '#38bdf8'; shadow = '0 0 0 1px rgba(56,189,248,0.5)';
    } else if (hasPendingWork) {
      bg = 'rgba(34,197,94,0.85)'; shadow = 'none';
    } else if (hasActiveUnstartedDiag) {
      bg = '#ef4444'; shadow = '0 0 10px #ef444499, 0 0 4px #ef4444cc';
    } else if (hasCompletedWork) {
      bg = '#e0f2fe'; shadow = '0 0 14px #bae6fdcc, 0 0 6px #38bdf8ff, 0 0 2px #ffffff99';
    } else if (hasAnyRecord) {
      bg = 'rgba(140,155,185,0.35)'; shadow = 'none';
    } else {
      bg = 'rgba(255,255,255,0.08)'; shadow = 'none';
    }

    const label = tNum === 51 ? (lang === 'fr' ? 'Haut' : 'Upper') : (lang === 'fr' ? 'Bas' : 'Lower');

    return (
      <div
        key={`arch-line-${tNum}`}
        onClick={() => selectSpecialTooth(tNum)}
        title={label}
        style={{
          width: '88%', height: '5px', borderRadius: '3px',
          background: bg, boxShadow: shadow,
          cursor: 'pointer', transition: 'all 0.2s',
          margin: '3px auto', flexShrink: 0,
        }}
      />
    );
  };

const medCategories = [
    { id: 'allergies', title: getTr('allergies'), icon: <AlertTriangle color="#ef4444" size={20} /> },
    { id: 'chronic', title: getTr('chronic'), icon: <Heart color="#d946ef" size={20} /> },
    { id: 'medications', title: getTr('medications'), icon: <Pill color="#3b82f6" size={20} /> },
    { id: 'infectious', title: getTr('infectious'), icon: <Target color="#eab308" size={20} /> },
    { id: 'surgical', title: getTr('surgical'), icon: <Activity color="#22c55e" size={20} /> },
    { id: 'lifestyle', title: getTr('lifestyle'), icon: <Sun color="#2dd4bf" size={20} /> },
  ];

  // Tooth hover tooltip — full history timeline (all cycles, all work)
  const renderToothTooltip = () => {
    if (!hoveredTooth) return null;
    const { tooth, x, y, above } = hoveredTooth;

    // ALL diagnoses and treatments for this tooth, across every cycle
    const allDiagsForTooth = dentalRecords.diagnoses.filter(d => d.ToothNumber === tooth);
    const allTrtsForTooth  = dentalRecords.treatments.filter(t => t.ToothNumber === tooth);

    // DP cycles that contain at least one diagnosis for this tooth, newest first
    const cyclesForTooth = diagnosesPatientList
      .filter(dp => (dp.diagnoses || []).some(dd =>
        allDiagsForTooth.some(d => Number(d.DiagnosisID) === Number(dd.DiagnosisID))
      ))
      .sort((a, b) => new Date(b.Date || 0) - new Date(a.Date || 0));

    // Track which treatment IDs have been linked to a DP cycle
    const linkedTrtIds = new Set();

    // Build per-cycle data
    const cycles = cyclesForTooth.map(dp => {
      const dpDiagIds = new Set((dp.diagnoses || []).map(dd => Number(dd.DiagnosisID)));
      const diagsInCycle = allDiagsForTooth.filter(d => dpDiagIds.has(Number(d.DiagnosisID)));
      const trtsInCycle = [];
      for (const diag of diagsInCycle) {
        const linked = allTrtsForTooth.filter(t =>
          (diag.SideNumber != null ? t.SideNumber === diag.SideNumber : true) &&
          (diag.ServicesID  != null ? Number(t.ServicesID) === Number(diag.ServicesID) : true)
        );
        for (const w of linked) {
          if (!linkedTrtIds.has(w.Real_WorkID)) {
            linkedTrtIds.add(w.Real_WorkID);
            trtsInCycle.push(w);
          }
        }
      }
      return { dp, diags: diagsInCycle, trts: trtsInCycle };
    });

    // Treatments not linked to any DP cycle diagnosis
    const unlinkedTrts = allTrtsForTooth.filter(t => !linkedTrtIds.has(t.Real_WorkID));

    const hasContent = allDiagsForTooth.length > 0 || allTrtsForTooth.length > 0;

    const getTrtStatus = (t) => {
      if (isTreatmentSessionArchived(t.Real_WorkID)) return { label: lang === 'fr' ? 'Archiv\u00E9' : 'Archived', color: '#38bdf8' };
      if (t.StatusID === 3) return { label: lang === 'fr' ? 'Compl\u00E9t\u00E9' : 'Completed', color: '#22c55e' };
      if (t.StatusID === 2) return { label: lang === 'fr' ? 'En cours' : 'In Progress', color: '#f59e0b' };
      return { label: lang === 'fr' ? 'Planifi\u00E9' : 'Planned', color: '#64748b' };
    };

    return (
      <div style={{
        position: 'fixed',
        left: `${x}px`,
        top: above ? `${y - 12}px` : `${y + 88}px`,
        transform: above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
        background: 'rgba(8, 12, 22, 0.97)',
        backdropFilter: 'blur(14px)',
        border: '1px solid rgba(56,189,248,0.2)',
        borderRadius: '10px',
        padding: '10px 12px',
        zIndex: 9999,
        pointerEvents: 'none',
        minWidth: '200px',
        maxWidth: '264px',
        boxShadow: '0 6px 24px rgba(0,0,0,0.55)',
        animation: 'fadeIn 0.15s ease',
      }}>
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'7px', paddingBottom:'6px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
          <span style={{ fontSize:'12px', fontWeight:800, color:'#f8fafc' }}>{getToothDisplayName(tooth)}</span>
          <span style={{ fontSize:'9px', fontWeight:700, color:'#64748b', textTransform:'uppercase', letterSpacing:'0.05em' }}>History</span>
        </div>

        {/* Healthy tooth — no records */}
        {!hasContent && (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', padding:'6px 0 2px' }}>
            <span style={{ fontSize:'16px' }}>🦷</span>
            <span style={{ fontSize:'11px', fontWeight:700, color:'#22c55e' }}>Healthy tooth</span>
            <span style={{ fontSize:'9px', color:'#475569' }}>No diagnosis or work found</span>
          </div>
        )}

        {/* DP Cycles */}
        {cycles.map(({ dp, diags, trts }, idx) => {
          const isActive  = Number(dp.Status) === 1;
          const cycleColor = isActive ? '#22c55e' : '#38bdf8';
          const cycleLabel = isActive ? 'Active' : 'Restored';
          const dateStr = dp.Date
            ? new Date(dp.Date).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })
            : '—';
          return (
            <div key={dp.DiagnosesPatientID} style={{ marginBottom: idx < cycles.length - 1 || unlinkedTrts.length > 0 ? '8px' : '0' }}>
              {/* Cycle header row */}
              <div style={{ display:'flex', alignItems:'center', gap:'6px', marginBottom:'5px' }}>
                <span style={{
                  fontSize:'8px', fontWeight:800, textTransform:'uppercase', letterSpacing:'0.05em',
                  background:`${cycleColor}1a`, color: cycleColor,
                  border:`1px solid ${cycleColor}33`, borderRadius:'4px', padding:'1px 5px', flexShrink:0
                }}>{cycleLabel}</span>
                <span style={{ fontSize:'10px', color:'#64748b', fontWeight:500 }}>{dateStr}</span>
              </div>

              {/* DIAG items */}
              {diags.map(d => (
                <div key={d.DiagnosisID} style={{ display:'flex', gap:'5px', marginBottom:'3px', paddingLeft:'6px', alignItems:'flex-start' }}>
                  <span style={{ fontSize:'8px', fontWeight:800, color:'#ef4444', flexShrink:0, minWidth:'30px', paddingTop:'1px' }}>DIAG</span>
                  <span style={{ fontSize:'10px', color:'#fca5a5', lineHeight:'1.35', wordBreak:'break-word' }}>
                    {d.DiagnosisName || 'Caries'}{d.SideNumber ? ` · ${getSurfaceName(d.SideNumber)}` : ''}
                  </span>
                </div>
              ))}

              {/* WORK items */}
              {trts.map(t => {
                const { label: stLabel, color: stColor } = getTrtStatus(t);
                return (
                  <div key={t.Real_WorkID} style={{ display:'flex', gap:'5px', marginBottom:'3px', paddingLeft:'6px', alignItems:'flex-start' }}>
                    <span style={{ fontSize:'8px', fontWeight:800, color:'#3b82f6', flexShrink:0, minWidth:'30px', paddingTop:'1px' }}>WORK</span>
                    <span style={{ fontSize:'10px', color:'#93c5fd', lineHeight:'1.35', flex:1, wordBreak:'break-word' }}>{t.ServiceName || 'Treatment'}</span>
                    <span style={{ fontSize:'8px', fontWeight:700, color: stColor, flexShrink:0, paddingTop:'1px' }}>{stLabel}</span>
                  </div>
                );
              })}

              {diags.length === 0 && trts.length === 0 && (
                <div style={{ fontSize:'9px', color:'#334155', paddingLeft:'6px', fontStyle:'italic' }}>No linked records</div>
              )}
            </div>
          );
        })}

        {/* Unlinked / standalone treatments */}
        {unlinkedTrts.length > 0 && (
          <div style={{ borderTop: cycles.length > 0 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingTop: cycles.length > 0 ? '7px' : '0' }}>
            <div style={{ fontSize:'8px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.05em', color:'#475569', marginBottom:'5px' }}>
              Standalone Work
            </div>
            {unlinkedTrts.map(t => {
              const { label: stLabel, color: stColor } = getTrtStatus(t);
              return (
                <div key={t.Real_WorkID} style={{ display:'flex', gap:'5px', marginBottom:'3px', alignItems:'flex-start' }}>
                  <span style={{ fontSize:'8px', fontWeight:800, color:'#3b82f6', flexShrink:0, minWidth:'30px', paddingTop:'1px' }}>WORK</span>
                  <span style={{ fontSize:'10px', color:'#93c5fd', lineHeight:'1.35', flex:1, wordBreak:'break-word' }}>{t.ServiceName || 'Treatment'}</span>
                  <span style={{ fontSize:'8px', fontWeight:700, color: stColor, flexShrink:0, paddingTop:'1px' }}>{stLabel}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Tooltip arrow */}
        {above && <div style={{ position:'absolute', bottom:'-5px', left:'50%', transform:'translateX(-50%)', width:0, height:0, borderLeft:'5px solid transparent', borderRight:'5px solid transparent', borderTop:'5px solid rgba(8,12,22,0.97)' }} />}
        {!above && <div style={{ position:'absolute', top:'-5px', left:'50%', transform:'translateX(-50%)', width:0, height:0, borderLeft:'5px solid transparent', borderRight:'5px solid transparent', borderBottom:'5px solid rgba(8,12,22,0.97)' }} />}
      </div>
    );
  };

  return (
    <div className="portal-layout dp-page">
      {/* Hover tooltip */}
      {renderToothTooltip()}
      {/* Sidebar navigation */}
      <Sidebar onPatientsClick={() => setIsDrawerOpen(prev => !prev)} />
      
      {/* Sliding Drawer Backdrop */}
      <div 
        className={`drawer-backdrop ${isDrawerOpen ? 'open' : ''}`} 
        onClick={() => setIsDrawerOpen(false)} 
      />

      {/* Sliding Patients Drawer Panel */}
      <div className={`drawer-panel ${isDrawerOpen ? 'open' : ''}`}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Title */}
          <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <Users size={18} color="#38bdf8" style={{ flexShrink: 0 }} />
            {getTr('patients')}
          </h2>

          {/* Add Patient */}
          <button
            onClick={() => { setIsDrawerOpen(false); handleOpenAdd(); }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #0ea5e9 0%, #38bdf8 100%)', border: 'none', color: '#fff', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '12.5px', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(14,165,233,0.25)', flexShrink: 0, transition: 'opacity 0.2s' }}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          >
            <Plus size={14} /> {getTr('createPatient')}
          </button>

          {/* Download CSV */}
          <button
            onClick={handleDownload}
            title="Download CSV"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', width: '34px', height: '34px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#94a3b8'; }}
          >
            <Download size={15} />
          </button>

          {/* Close */}
          <button
            onClick={() => setIsDrawerOpen(false)}
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.color = '#94a3b8'; }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Drawer Search & Filters */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              placeholder={getTr('searchPatients')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', background: 'rgba(15, 23, 42, 0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '12px 12px 12px 40px', color: '#fff', fontSize: '14px', outline: 'none', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }}
              onFocus={e => e.target.style.borderColor = '#38bdf8'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
            />
          </div>

          {/* Search Fields Filter Selector */}
          <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
            {[
              { key: 'name',     labelEn: 'Name',     labelFr: 'Nom',       icon: <User size={12} /> },
              { key: 'phone',    labelEn: 'Phone',    labelFr: 'Téléphone', icon: <Phone size={12} /> },
              { key: 'id',       labelEn: 'MRN',      labelFr: 'MRN',       icon: <FileText size={12} /> },
              { key: 'username', labelEn: 'Identity', labelFr: 'Identité',  icon: <Key size={12} /> },
            ].map(f => {
              const active = searchField === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setSearchField(f.key)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    border: active ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.06)',
                    background: active ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255,255,255,0.02)',
                    color: active ? '#38bdf8' : '#94a3b8',
                    fontSize: '12px',
                    fontWeight: active ? 600 : 400,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    outline: 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  {f.icon}
                  {lang === 'fr' ? f.labelFr : f.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Result count label */}
        {filteredPatients.length > 0 && (
          <div style={{ padding: '6px 20px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}>
              {filteredPatients.length} {lang === 'fr' ? 'patient(s)' : 'patient(s)'}
            </span>
          </div>
        )}

        {/* Patients Drawer Card List */}
        <div className="scroll-custom" style={{ flex: 1, overflowY: 'auto', padding: '6px 20px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredPatients.map(p => {
            const isSelected = selectedPatient && String(selectedPatient.PatientID) === String(p.PatientID);
            const initials = (p.FullName || '')
              .split(' ')
              .slice(0, 2)
              .map(part => part.charAt(0))
              .join('')
              .toUpperCase() || 'P';

            return (
              <div
                key={p.PatientID}
                onClick={() => handleSelectPatient(p)}
                className="hover-elevate"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '14px 18px',
                  background: isSelected ? 'rgba(56, 189, 248, 0.08)' : 'rgba(255,255,255,0.02)',
                  border: isSelected ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.06)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
                onMouseEnter={(e) => { if (!isSelected) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor = 'rgba(56,189,248,0.2)'; } }}
                onMouseLeave={(e) => { if (!isSelected) { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; } }}
              >
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.15), rgba(168, 85, 247, 0.15))',
                    border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#38bdf8',
                    fontWeight: '600',
                    fontSize: '13px',
                    overflow: 'hidden',
                    flexShrink: 0
                  }}>
                    {p.Avatar ? (
                      <img src={getListAvatar(p)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      initials
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <h4 style={{ margin: 0, fontSize: '13.5px', color: '#fff', fontWeight: 600 }}>{p.FullName}</h4>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 600, background: 'rgba(56, 189, 248, 0.08)', padding: '1px 4px', borderRadius: '4px' }}>
                        MRN #{p.PatientID}
                      </span>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>{getAge(p.DateOfBirth)} y.o.</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {String(p.Status) === '1' ? (
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#22c55e' }} title="Active" />
                  ) : (
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }} title="Archived" />
                  )}
                  <ChevronRight size={14} style={{ color: isSelected ? '#38bdf8' : 'rgba(255,255,255,0.2)' }} />
                </div>
              </div>
            );
          })}
          {filteredPatients.length === 0 && !loading && (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
              {getTr('noData')}
            </div>
          )}
        </div>

        {/* Drawer Footer Tabs */}
        <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(15,23,42,0.2)' }}>
          <button
            className={`bottom-tab ${activeListTab === 'Active' ? 'active' : ''}`}
            onClick={() => setActiveListTab('Active')}
            style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', borderBottom: activeListTab === 'Active' ? '2px solid #38bdf8' : 'none', color: activeListTab === 'Active' ? '#fff' : '#64748b', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
          >
            {lang === 'fr' ? 'Actifs' : 'Active'} ({patients.filter(p => String(p.Status) === '1').length})
          </button>
          <button
            className={`bottom-tab ${activeListTab === 'Archived' ? 'active' : ''}`}
            onClick={() => setActiveListTab('Archived')}
            style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', borderBottom: activeListTab === 'Archived' ? '2px solid #38bdf8' : 'none', color: activeListTab === 'Archived' ? '#fff' : '#64748b', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
          >
            {getTr('archived')} ({patients.filter(p => String(p.Status) === '0').length})
          </button>
        </div>
      </div>

      {/* Portal Main Workspace */}
      <div className="portal-main">
        <Navbar />

        {/* Toast Action Alert Notification Banner */}
        {actionMessage && (
          <div style={{ position:'fixed', top:'16px', left:'50%', transform:'translateX(-50%)', maxWidth:'calc(100vw - 48px)', minWidth:'320px', padding:'12px 18px', background:'rgba(52,211,153,0.15)', border:'1px solid rgba(52,211,153,0.25)', color:'#34d399', borderRadius:'10px', display:'flex', alignItems:'center', gap:'10px', fontSize:'14px', zIndex:10000, animation:'fadeIn 0.2s ease', boxShadow:'0 4px 20px rgba(0,0,0,0.3)' }}>
            <CheckCircle size={16} /> {actionMessage}
            <button onClick={() => setActionMessage('')} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#34d399', cursor: 'pointer' }}><X size={14} /></button>
          </div>
        )}

        {selectedPatient ? (
          <div className="workspace-panels-container" style={{ position: 'relative' }}>

            {/* Archived patient — show restore card only, no panels */}
            {String(selectedPatient.Status) === '0' ? (
              <div style={{ position: 'absolute', inset: 0, zIndex: 50, background: 'rgba(9,10,15,0.97)', backdropFilter: 'blur(8px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px', textAlign: 'center', padding: '40px' }}>
                {/* Close / deselect */}
                <button
                  onClick={() => setSelectedPatient(null)}
                  style={{ position: 'absolute', top: '18px', right: '18px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#64748b', padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#f1f5f9'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                  title={lang === 'fr' ? 'Fermer' : 'Close'}
                >
                  <X size={14} />
                </button>

                {/* Avatar ring */}
                <div style={{ width: '76px', height: '76px', borderRadius: '50%', background: 'rgba(239,68,68,0.08)', border: '2px solid rgba(239,68,68,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <User size={32} color="#ef4444" />
                </div>

                {/* Name + badge */}
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: '19px', color: '#f1f5f9', fontWeight: 700 }}>{selectedPatient.FullName}</h3>
                  <span style={{ fontSize: '11.5px', color: '#ef4444', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', padding: '4px 12px', borderRadius: '20px', fontWeight: 700, letterSpacing: '0.3px' }}>
                    {lang === 'fr' ? 'Patient archivé' : 'Archived Patient'}
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '13.5px', color: '#64748b', lineHeight: 1.7, maxWidth: '320px' }}>
                  {lang === 'fr'
                    ? 'Ce patient est archivé. Restaurez-le pour accéder à son dossier complet.'
                    : 'This patient is archived. Restore them to access their full records.'}
                </p>

                <button
                  onClick={() => handleRestore(selectedPatient)}
                  style={{ display: 'flex', alignItems: 'center', gap: '9px', background: 'linear-gradient(135deg, rgba(56,189,248,0.15), rgba(99,102,241,0.15))', border: '1px solid rgba(56,189,248,0.35)', borderRadius: '12px', color: '#38bdf8', padding: '13px 32px', fontSize: '14px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', letterSpacing: '0.2px' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(56,189,248,0.25), rgba(99,102,241,0.25))'; e.currentTarget.style.borderColor = 'rgba(56,189,248,0.6)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(56,189,248,0.15), rgba(99,102,241,0.15))'; e.currentTarget.style.borderColor = 'rgba(56,189,248,0.35)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  <RotateCcw size={15} /> {lang === 'fr' ? 'Restaurer le patient' : 'Restore Patient'}
                </button>
              </div>
            ) : null}

            {/* PANEL 1: Profile Demographics & Medical Summary */}
            <div className="profile-panel-1 glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)', position: 'relative', flexShrink: 0 }}>

                {/* Avatar */}
                <div style={{ position: 'relative', width: '72px', height: '72px', marginBottom: '10px' }}>
                  <div style={{ width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', border: '2px solid rgba(56, 189, 248, 0.3)', background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(168, 85, 247, 0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#38bdf8', fontSize: '20px', fontWeight: 700 }}>
                    {selectedPatient.Avatar ? (
                      <img src={getListAvatar(selectedPatient)} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      (selectedPatient.FullName || 'P').split(' ').slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase()
                    )}
                  </div>
                  <button
                    onClick={() => handleOpenEdit(selectedPatient)}
                    style={{ position: 'absolute', bottom: '0', right: '0', background: '#38bdf8', color: '#fff', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.3)', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                    title="Edit Patient"
                  >
                    <Edit2 size={11} />
                  </button>
                </div>

                <h3 style={{ margin: '0 0 6px', fontSize: '15.5px', color: '#fff', fontWeight: 700, textAlign: 'center', lineHeight: 1.3 }}>{selectedPatient.FullName}</h3>

                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <span style={{ fontSize: '10.5px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)', padding: '2px 7px', borderRadius: '10px', fontWeight: 600 }}>
                    MRN #{selectedPatient.PatientID}
                  </span>
                  <span style={{ fontSize: '10.5px', color: selectedPatient.Group === 'VIP' ? '#facc15' : '#94a3b8', background: selectedPatient.Group === 'VIP' ? 'rgba(250,204,21,0.1)' : 'rgba(255,255,255,0.03)', border: `1px solid ${selectedPatient.Group === 'VIP' ? 'rgba(250,204,21,0.2)' : 'rgba(255,255,255,0.06)'}`, padding: '2px 7px', borderRadius: '10px', fontWeight: 600 }}>
                    {selectedPatient.Group}
                  </span>
                </div>

                {/* Call / Text */}
                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                  <a
                    href={`tel:${selectedPatient.PhoneNumber || ''}`}
                    className="hover-elevate"
                    style={{ flex: 1, textDecoration: 'none', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: '8px', color: '#38bdf8', padding: '7px', textAlign: 'center', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.15)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)'}
                  >
                    <Phone size={13} /> {lang === 'fr' ? 'Appeler' : 'Call'}
                  </a>
                  <a
                    href={`https://wa.me/${(selectedPatient.PhoneNumber || '').replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover-elevate"
                    style={{ flex: 1, textDecoration: 'none', background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.2)', borderRadius: '8px', color: '#22c55e', padding: '7px', textAlign: 'center', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(34, 197, 94, 0.15)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(34, 197, 94, 0.1)'}
                  >
                    <Send size={13} /> Text
                  </a>
                </div>

                {/* Booking + Button */}
                <button
                  onClick={() => navigate('/doctor-calendar', {
                    state: {
                      prefillPatientId:   selectedPatient.PatientID,
                      prefillPatientName: selectedPatient.FullName,
                      returnTo:           '/doctor-patients',
                      returnPatientId:    selectedPatient.PatientID,
                    }
                  })}
                  style={{ marginTop: '8px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(99,102,241,0.15))', border: '1px solid rgba(99,102,241,0.35)', borderRadius: '8px', color: '#818cf8', padding: '8px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59,130,246,0.25), rgba(99,102,241,0.25))'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.6)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(99,102,241,0.15))'; e.currentTarget.style.borderColor = 'rgba(99,102,241,0.35)'; }}
                  title={lang === 'fr' ? 'Réserver un rendez-vous' : 'Book an Appointment'}
                >
                  <Calendar size={13} /> {lang === 'fr' ? 'Réserver +' : 'Booking +'}
                </button>

                {/* + Session Button */}
                <button
                  onClick={() => {
                    const _btnToday = new Date().toLocaleDateString('sv');
                    const _already = tretSessions.some(s => s.Date && s.Date.split('T')[0] === _btnToday && s.Status !== 0);
                    if (_already) {
                      setActionMessage(lang === 'fr' ? 'Une séance existe déjà pour aujourd\'hui.' : 'A session already exists for today.');
                      setTimeout(() => setActionMessage(''), 3000);
                      return;
                    }
                    setManualSessionPrice('');
                    setShowManualSessionPopup(true);
                  }}
                  style={{ marginTop: '6px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.15))', border: '1px solid rgba(16,185,129,0.35)', borderRadius: '8px', color: '#10b981', padding: '8px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16,185,129,0.25), rgba(5,150,105,0.25))'; e.currentTarget.style.borderColor = 'rgba(16,185,129,0.6)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.15))'; e.currentTarget.style.borderColor = 'rgba(16,185,129,0.35)'; }}
                  title={lang === 'fr' ? 'Créer la séance du jour' : 'Create today\'s session'}
                >
                  <BadgeCheck size={13} /> {lang === 'fr' ? '+ Séance' : '+ Session'}
                </button>

              </div>

              {/* Upcoming Appointments — below header, above scroll area */}
              {upcomingApptLoading ? (
                <div style={{ padding: '6px 16px', fontSize: '11px', color: '#64748b', textAlign: 'center', flexShrink: 0 }}>
                  {lang === 'fr' ? 'Chargement...' : 'Loading...'}
                </div>
              ) : upcomingAppts.length > 0 ? (
                <div style={{ padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: '5px', flexShrink: 0, maxHeight: '160px', overflowY: 'auto', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    {lang === 'fr' ? 'Prochains RDV' : 'Upcoming'}
                  </span>
                  {upcomingAppts.map(appt => {
                    // Parse date as local (year, month-1, day) — avoids UTC shift and epoch fallback
                    const dateParts = (appt.Date || '').split('T')[0].split('-').map(Number);
                    const [y, mo, d] = dateParts;
                    const dateObj = (y && mo && d) ? new Date(y, mo - 1, d) : null;
                    const dateLabel = dateObj
                      ? dateObj.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                      : '—';

                    // Format TIME value → HH:MM AM/PM
                    // mssql serialises SQL Server TIME as a full ISO string "1970-01-01T08:30:00.000Z"
                    const fmtTime = (raw) => {
                      if (raw === null || raw === undefined || raw === '') return '';
                      let hh, mm;
                      if (raw instanceof Date) {
                        hh = raw.getUTCHours();
                        mm = raw.getUTCMinutes();
                      } else if (typeof raw === 'object') {
                        hh = raw.hours ?? 0;
                        mm = raw.minutes ?? 0;
                      } else {
                        const str = raw.toString();
                        // If ISO datetime, take the time portion after "T"
                        const timePart = str.includes('T') ? str.split('T')[1] : str;
                        const hhmm = timePart.split('.')[0].slice(0, 5);
                        const parts = hhmm.split(':').map(Number);
                        hh = parts[0]; mm = parts[1] ?? 0;
                        if (isNaN(hh)) return '';
                      }
                      const ampm = hh >= 12 ? 'PM' : 'AM';
                      const h12 = hh % 12 || 12;
                      return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ampm}`;
                    };

                    return (
                    <div key={appt.BookID} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.18)', borderRadius: '7px', padding: '7px 8px' }}>
                      <Calendar size={11} style={{ color: '#818cf8', flexShrink: 0, marginTop: '1px', alignSelf: 'flex-start' }} />
                      <span style={{ flex: 1, fontSize: '11px', color: '#c7d2fe', fontWeight: 600, lineHeight: 1.5 }}>
                        <span style={{ display: 'block' }}>{dateLabel}</span>
                        <span style={{ display: 'block', color: '#94a3b8', fontWeight: 500, fontSize: '10.5px' }}>
                          {fmtTime(appt.StartTime)}{appt.EndTime ? ` — ${fmtTime(appt.EndTime)}` : ''}
                        </span>
                      </span>
                      <button
                        onClick={() => handleDeleteUpcomingAppt(appt)}
                        style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '2px', display: 'flex', alignItems: 'center', borderRadius: '4px', transition: 'background 0.15s', flexShrink: 0 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        title={lang === 'fr' ? 'Annuler le rendez-vous' : 'Cancel appointment'}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                    );
                  })}
                </div>
              ) : null}

              {/* Panel 1 content — Records or Profile */}
              <div className="scroll-custom" style={{ flex: 1, overflowY: 'auto', padding: '14px 14px 18px' }}>
                {panel1Tab === 'Records' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {[
                      { label: getTr('allergies'),  list: selectedPatientMedical?.allergies  || [], accent: '#f87171', bg: 'rgba(239,68,68,0.07)',   border: 'rgba(239,68,68,0.18)',   text: '#f87171', icon: <Heart size={12} /> },
                      { label: getTr('chronic'),     list: selectedPatientMedical?.chronic    || [], accent: '#f472b6', bg: 'rgba(217,70,239,0.07)',  border: 'rgba(217,70,239,0.18)',  text: '#f472b6', icon: <Activity size={12} /> },
                      { label: getTr('medications'), list: selectedPatientMedical?.medications|| [], accent: '#60a5fa', bg: 'rgba(59,130,246,0.07)',  border: 'rgba(59,130,246,0.18)',  text: '#60a5fa', icon: <Pill size={12} /> },
                      { label: getTr('infectious'),  list: selectedPatientMedical?.infectious || [], accent: '#facc15', bg: 'rgba(234,179,8,0.07)',   border: 'rgba(234,179,8,0.18)',   text: '#facc15', icon: <ShieldAlert size={12} /> },
                      { label: getTr('surgical'),    list: selectedPatientMedical?.surgical   || [], accent: '#4ade80', bg: 'rgba(34,197,94,0.07)',   border: 'rgba(34,197,94,0.18)',   text: '#4ade80', icon: <Code size={12} /> },
                      { label: getTr('lifestyle'),   list: selectedPatientMedical?.lifestyle  || [], accent: '#2dd4bf', bg: 'rgba(20,184,166,0.07)',  border: 'rgba(20,184,166,0.18)',  text: '#2dd4bf', icon: <Sun size={12} /> }
                    ].map((cat, idx) => (
                      <div key={idx} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderLeft: `3px solid ${cat.accent}`, borderRadius: '9px', padding: '10px 12px 10px 11px', transition: 'background 0.15s' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '7px' }}>
                          <span style={{ color: cat.accent, display: 'flex', alignItems: 'center' }}>{cat.icon}</span>
                          <span style={{ fontSize: '10px', color: cat.accent, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px' }}>{cat.label}</span>
                          {cat.list.length > 0 && (
                            <span style={{ marginLeft: 'auto', fontSize: '10px', color: cat.accent, background: cat.bg, border: `1px solid ${cat.border}`, borderRadius: '10px', padding: '1px 7px', fontWeight: 700 }}>{cat.list.length}</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                          {cat.list.length > 0 ? (
                            cat.list.map((item, keyIdx) => (
                              <span
                                key={item?.ID ?? keyIdx}
                                style={{ fontSize: '11.5px', background: cat.bg, border: `1px solid ${cat.border}`, color: cat.text, padding: '4px 10px', borderRadius: '20px', fontWeight: 600, lineHeight: 1.3, letterSpacing: '0.1px' }}
                              >
                                {item?.Name ?? item}
                              </span>
                            ))
                          ) : (
                            <span style={{ fontSize: '11px', color: '#334155', fontStyle: 'italic' }}>
                              — {lang === 'fr' ? 'Aucun signalé' : 'None reported'}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                    {[
                      { label: getTr('fullName'), value: selectedPatient.FullName },
                      { label: getTr('phone'),    value: selectedPatient.PhoneNumber || '—' },
                      { label: getTr('dob'),      value: formatDate(selectedPatient.DateOfBirth) },
                      { label: getTr('gender'),   value: selectedPatient.Gender || '—' },
                      { label: getTr('city'),     value: selectedPatient.CityName || '—' },
                      { label: getTr('address'),  value: selectedPatient.Address  || '—' },
                      { label: getTr('username'), value: selectedPatient.Username || '—' }
                    ].map((item, idx, arr) => (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '9px 4px', borderBottom: idx < arr.length - 1 ? '1px solid rgba(255,255,255,0.045)' : 'none' }}>
                        <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.45px', flexShrink: 0 }}>{item.label}</span>
                        <span style={{ fontSize: '12.5px', color: '#e2e8f0', fontWeight: 600, textAlign: 'right', wordBreak: 'break-word', maxWidth: '58%' }}>{item.value}</span>
                      </div>
                    ))}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                      <button
                        onClick={() => handleOpenEdit(selectedPatient)}
                        style={{ flex: 1, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#e2e8f0', padding: '10px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                      >
                        <Edit2 size={13} /> {lang === 'fr' ? 'Modifier' : 'Edit'}
                      </button>
                      <button
                        onClick={() => handleArchive(selectedPatient.PatientID)}
                        style={{ flex: 1, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', borderRadius: '10px', color: '#f87171', padding: '10px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.14)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.35)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.22)'; }}
                      >
                        <Trash2 size={13} /> {lang === 'fr' ? 'Archiver' : 'Archive'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom 2-tab strip */}
              <div style={{ display: 'flex', borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(15,23,42,0.25)', flexShrink: 0 }}>
                {[
                  { key: 'Records', labelEn: 'Records', labelFr: 'Antécédents', icon: <Clipboard size={14} /> },
                  { key: 'Profile', labelEn: 'Profile', labelFr: 'Profil', icon: <User size={14} /> }
                ].map(tab => {
                  const isActive = panel1Tab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setPanel1Tab(tab.key)}
                      style={{
                        flex: 1,
                        padding: '11px 8px',
                        background: 'transparent',
                        border: 'none',
                        borderTop: isActive ? '2px solid #38bdf8' : '2px solid transparent',
                        color: isActive ? '#38bdf8' : '#64748b',
                        cursor: 'pointer',
                        fontWeight: 600,
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = '#94a3b8'; }}
                      onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = '#64748b'; }}
                    >
                      {tab.icon}
                      {lang === 'fr' ? tab.labelFr : tab.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* PANEL 3: Workspace Treatment Tabs (Dental Chart, Invoices, Photos) */}
            <div className="chart-panel-3 glass-panel">
              
              {/* Premium Tab Selector Bar */}
              <div className="workspace-tabs" style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(15,23,42,0.25)', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
                {[
                  { id: 'chart', labelEn: 'Dental Chart', labelFr: 'Schéma Dentaire', icon: <Activity size={14} /> },
                  { id: 'billing', labelEn: 'Billing', labelFr: 'Factures', icon: <FileText size={14} /> },
                  { id: 'sessions', labelEn: 'Sessions', labelFr: 'Séances', icon: <BadgeCheck size={14} />, badge: tretSessions.length || null },
                  { id: 'diagnoses-patient', labelEn: 'Diag. Records', labelFr: 'Dossiers Diag.', icon: <Clipboard size={14} /> },
                  { id: 'prescriptions', labelEn: 'Lab/Prescription', labelFr: 'Labo/Ordonnance', icon: <Pill size={14} /> }
                ].map(tab => {
                  const active = activeWorkspaceTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveWorkspaceTab(tab.id)}
                      style={{
                        flex: 1,
                        padding: '14px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderBottom: active ? '3px solid #38bdf8' : '3px solid transparent',
                        color: active ? '#fff' : '#64748b',
                        fontWeight: active ? 700 : 500,
                        fontSize: '12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px',
                        transition: 'all 0.2s ease',
                        letterSpacing: '0.2px',
                        position: 'relative',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {tab.icon}
                      {lang === 'fr' ? tab.labelFr : tab.labelEn}
                      {tab.badge ? (
                        <span style={{ background: active ? '#38bdf8' : 'rgba(148,163,184,0.2)', color: active ? '#0f172a' : '#94a3b8', fontSize: '10px', fontWeight: 700, borderRadius: '9px', padding: '0 5px', minWidth: '16px', textAlign: 'center', lineHeight: '16px' }}>
                          {tab.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Tab Render Content */}
              <div className="scroll-custom chart-tab-content" style={{
                flex: 1,
                overflowY: 'auto',
                padding: activeWorkspaceTab === 'chart' ? '0px 12px 12px' : '16px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: activeWorkspaceTab === 'chart' ? '4px' : '16px'
              }}>
                
                {/* TAB 1: DENTAL CHART */}
                {activeWorkspaceTab === 'chart' && (
                  <div className="dp-chart-flex" style={{ display:'flex', gap:'16px', alignItems:'flex-start' }}>

                    {/* â"€â"€ LEFT: chart area â"€â"€ */}
                    <div className="dp-chart-left" style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', gap:'4px' }}>

                    {/* â"€â"€ OLD Catalog removed — now in right panel â"€â"€ */}
                    {false && <div style={{ display:'none' }}>
                      {[
                        { type:'diagnoses', label: lang==='fr'?'Diagnostics':'Diagnoses', icon:<AlertTriangle size={14}/>, accent:'#ef4444', accentBg:'rgba(239,68,68,0.08)', accentBorder:'rgba(239,68,68,0.18)', items: diagnosesCatalog },
                        { type:'services',  label: lang==='fr'?'Actes / Soins':'Services',  icon:<Clipboard size={14}/>,      accent:'#3b82f6', accentBg:'rgba(59,130,246,0.08)',  accentBorder:'rgba(59,130,246,0.18)',  items: servicesCatalog  },
                      ].map(({ type, label, icon, accent, accentBg, accentBorder, items }) => {
                        const isDiag = type === 'diagnoses';
                        return (
                          <div key={type} style={{ background:'rgba(10,13,22,0.8)', border:`1px solid ${accentBorder}`, borderRadius:'14px', overflow:'hidden', display:'flex', flexDirection:'column' }}>
                            {/* Card header */}
                            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'11px 14px', background: accentBg, borderBottom:`1px solid ${accentBorder}` }}>
                              <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
                                <span style={{ color: accent }}>{icon}</span>
                                <span style={{ fontSize:'12.5px', fontWeight:700, color: accent }}>{label}</span>
                                <span style={{ fontSize:'10px', color: accent, background: accentBg, border:`1px solid ${accentBorder}`, padding:'1px 6px', borderRadius:'8px', fontWeight:600 }}>{items.length}</span>
                              </div>
                              <button
                                onClick={() => { setShowCatalogModal(type); setCatalogModalSearch(''); }}
                                style={{ background: accent, border:'none', color:'#fff', width:'22px', height:'22px', borderRadius:'6px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', boxShadow:`0 2px 8px ${accent}50`, flexShrink:0 }}
                                title={isDiag ? (lang==='fr'?'Ajouter un diagnostic':'Add diagnosis') : (lang==='fr'?'Ajouter un acte':'Add service')}
                              >
                                <Plus size={13}/>
                              </button>
                            </div>
                            {/* Items list */}
                            <div style={{ maxHeight:'128px', overflowY:'auto', padding:'6px' }}>
                              {items.length === 0 ? (
                                <span style={{ fontSize:'11px', color:'#475569', fontStyle:'italic', padding:'8px', display:'block' }}>
                                  {lang==='fr'?'Catalogue vide':'No items in catalog'}
                                </span>
                              ) : items.map(item => {
                                const itemId = isDiag ? (item.DiagnosisID ?? item.Status_Of_DiagnosisID) : item.ServicesID;
                                const isSel2 = selectedCatalogItem?.type === (isDiag?'diagnosis':'service') &&
                                  (isDiag ? (selectedCatalogItem?.item?.DiagnosisID ?? selectedCatalogItem?.item?.Status_Of_DiagnosisID) === itemId : selectedCatalogItem?.item?.ServicesID===itemId);
                                return (
                                  <div key={itemId}
                                    onClick={() => handleSelectCatalogItem(item, isDiag?'diagnosis':'service')}
                                    style={{ display:'flex', alignItems:'center', gap:'8px', padding:'6px 8px', borderRadius:'8px', cursor:'pointer', marginBottom:'2px',
                                      background: isSel2 ? accentBg : 'transparent',
                                      border:`1px solid ${isSel2 ? accent : 'transparent'}`,
                                      transition:'all 0.12s' }}
                                    onMouseEnter={e => { if(!isSel2) e.currentTarget.style.background='rgba(255,255,255,0.04)'; }}
                                    onMouseLeave={e => { if(!isSel2) e.currentTarget.style.background='transparent'; }}
                                  >
                                    <span style={{ flexShrink:0 }}>{isDiag ? getDiagnosisIcon(item.Name) : getServiceIcon(item.Name)}</span>
                                    <div style={{ flex:1, minWidth:0 }}>
                                      <span style={{ fontSize:'12px', fontWeight:600, color: isSel2?(isDiag?'#fca5a5':'#93c5fd'):'#e2e8f0', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.Name}</span>
                                      {!isDiag && item.Price>0 && <span style={{ fontSize:'10px', color:'#64748b' }}>{item.Price} Dhs</span>}
                                    </div>
                                    {isSel2 && <CheckCircle size={12} style={{ color: accent, flexShrink:0 }}/>}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>}

                    {/* Brush mode hint */}
                    {selectedCatalogItem && (
                      <div style={{ padding:'9px 14px', background:'rgba(56,189,248,0.06)', border:'1px solid rgba(56,189,248,0.12)', borderRadius:'10px',
                        display:'flex', alignItems:'center', gap:'8px', fontSize:'12px', color:'#38bdf8' }}>
                        <Activity size={13}/>
                        <span style={{ fontWeight:600 }}>
                          {lang==='fr'?'Mode pinceau actif — cliquez sur une dent ou une face':'Brush mode — click a tooth or surface to apply'}
                        </span>
                        <button onClick={() => setSelectedCatalogItem(null)}
                          style={{ marginLeft:'auto', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'6px', color:'#ef4444', padding:'3px 8px', fontSize:'11px', fontWeight:600, cursor:'pointer' }}>
                          {lang==='fr'?'Annuler':'Cancel'}
                        </button>
                      </div>
                    )}

                    {/* â"€â"€ Interactive Adult Dental Chart â"€â"€ */}
                    <div style={{
                      background: 'linear-gradient(180deg, rgba(8,11,20,0.97) 0%, rgba(10,14,24,0.93) 100%)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      borderRadius: '18px',
                      padding: '0 0 14px',
                      display: 'flex', flexDirection: 'column', gap: '0',
                      alignItems: 'center', overflowX: 'auto',
                      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                      position: 'relative',
                    }}>

                      {/* Chart title bar */}
                      <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 18px', borderBottom:'1px solid rgba(255,255,255,0.06)', flexShrink:0, boxSizing:'border-box' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                          <Activity size={15} color="#38bdf8"/>
                          <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc', letterSpacing:'0.2px' }}>
                            {lang==='fr'?'Schéma Dentaire':'Dental Chart'}
                          </span>
                          <span style={{ width:'16px', height:'16px', borderRadius:'50%', border:'1px solid rgba(100,116,139,0.5)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'9px', color:'#64748b', cursor:'default', userSelect:'none', fontWeight:700 }}>i</span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                          {/* Inline Selection controls */}
                          <div style={{ display:'flex', alignItems:'center', gap:'4px' }}>
                            {[
                              { label: lang === 'fr' ? 'Toutes' : 'All',  fn: selectAllTeeth },
                              { label: lang === 'fr' ? 'Haut' : 'Upper',  fn: selectUpperTeeth },
                              { label: lang === 'fr' ? 'Bas' : 'Lower',  fn: selectLowerTeeth },
                            ].map(btn => (
                              <button key={btn.label} onClick={btn.fn}
                                style={{ padding:'4px 8px', background:'rgba(255,255,255,0.03)',
                                  border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px',
                                  color:'#94a3b8', fontSize:'11px', fontWeight:600, cursor:'pointer',
                                  transition:'all 0.15s', fontFamily:'Inter,sans-serif' }}
                                onMouseEnter={e => { e.currentTarget.style.color='#e2e8f0'; e.currentTarget.style.borderColor='rgba(255,255,255,0.2)'; }}
                                onMouseLeave={e => { e.currentTarget.style.color='#94a3b8'; e.currentTarget.style.borderColor='rgba(255,255,255,0.08)'; }}>
                                {btn.label}
                              </button>
                            ))}
                          </div>
                          
                          {selectedTeeth.length > 0 && (
                            <div style={{ display:'flex', alignItems:'center', gap:'6px', background:'rgba(56,189,248,0.06)', border:'1px solid rgba(56,189,248,0.15)', borderRadius:'6px', padding:'3px 8px', marginLeft:'4px' }}>
                              <span style={{ fontSize:'11px', color:'#38bdf8', fontWeight:700 }}>
                                {selectedTeeth.length}
                              </span>
                              <button onClick={clearSelection}
                                style={{ background:'transparent', border:'none', color:'#f87171', fontSize:'11px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:'2px', padding:0, fontFamily:'Inter,sans-serif' }}
                                onMouseEnter={e => e.currentTarget.style.color='#fca5a5'}
                                onMouseLeave={e => e.currentTarget.style.color='#f87171'}>
                                <X size={10} /> {lang === 'fr' ? 'Effacer' : 'Clear'}
                              </button>
                            </div>
                          )}

                          <button onClick={() => fetchPatientDentalRecords(selectedPatient?.PatientID)} style={{ background:'transparent', border:'none', color:'#475569', cursor:'pointer', padding:'3px', display:'flex', alignItems:'center', transition:'color 0.15s', marginLeft:'6px' }}
                            onMouseEnter={e=>e.currentTarget.style.color='#38bdf8'} onMouseLeave={e=>e.currentTarget.style.color='#475569'} title="Refresh">
                            <RotateCcw size={14}/>
                          </button>
                        </div>
                      </div>

                      {/* Status legend */}
                      <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', flexWrap:'nowrap', padding:'6px 18px 4px', boxSizing:'border-box', overflowX:'auto' }} className="scroll-custom">
                        <div style={{ display:'flex', alignItems:'center', gap:'4px', padding:'2px 6px', borderRadius:'6px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.04)', flexShrink:0 }}>
                          <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'#22c55e', flexShrink:0, boxShadow:'0 0 4px #22c55e66' }}/>
                          <span style={{ fontSize:'9.5px', color:'#94a3b8', fontWeight:600, whiteSpace:'nowrap', textTransform:'uppercase', letterSpacing:'0.2px' }}>{lang==='fr'?'Complété / Historique':'Completed / History'}</span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:'4px', padding:'2px 6px', borderRadius:'6px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.04)', flexShrink:0 }}>
                          <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'#ef4444', flexShrink:0, boxShadow:'0 0 4px #ef444466' }}/>
                          <span style={{ fontSize:'9.5px', color:'#94a3b8', fontWeight:600, whiteSpace:'nowrap', textTransform:'uppercase', letterSpacing:'0.2px' }}>{lang==='fr'?'Diagnostic actif':'Active Diagnosis'}</span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:'4px', padding:'2px 6px', borderRadius:'6px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.04)', flexShrink:0 }}>
                          <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'rgba(34,197,94,0.85)', flexShrink:0, boxShadow:'0 0 4px rgba(34,197,94,0.4)' }}/>
                          <span style={{ fontSize:'9.5px', color:'#94a3b8', fontWeight:600, whiteSpace:'nowrap', textTransform:'uppercase', letterSpacing:'0.2px' }}>{lang==='fr'?'En attente / En cours':'Pending / In-Progress'}</span>
                        </div>
                        <div style={{ display:'flex', alignItems:'center', gap:'4px', padding:'2px 6px', borderRadius:'6px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.04)', flexShrink:0 }}>
                          <span style={{ width:'18px', height:'4px', borderRadius:'2px', background:'#e0f2fe', flexShrink:0, boxShadow:'0 0 6px #bae6fdcc, 0 0 3px #38bdf8ff' }}/>
                          <span style={{ fontSize:'9.5px', color:'#94a3b8', fontWeight:600, whiteSpace:'nowrap', textTransform:'uppercase', letterSpacing:'0.2px' }}>{lang==='fr'?'Arc complété':'Arch Completed'}</span>
                        </div>
                      </div>

                      {/* Upper arch line */}
                      {renderArchLine(51)}

                      {/* UPPER ARCH */}
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'2px', width:'100%', paddingTop:'0px' }}>
                        {/* Upper teeth row with quadrant labels */}
                        <div style={{ display:'flex', alignItems:'flex-end', gap:'0' }}>
                          {/* Q1 label */}
                          <span style={{ fontSize:'8px', color:'rgba(56,189,248,0.25)', fontWeight:700,
                            writingMode:'vertical-rl', textOrientation:'mixed', marginRight:'4px',
                            letterSpacing:'1px', alignSelf:'center' }}>Q1</span>

                          <div style={{ display:'flex', gap:'3px', flexWrap:'nowrap', alignItems:'flex-end' }}>
                            {[18,17,16,15,14,13,12,11].map(t => <React.Fragment key={t}>{renderToothSVG(t)}</React.Fragment>)}
                          </div>

                          {/* Midline */}
                          <div style={{ width:'2px', height:'60px', margin:'0 6px', alignSelf:'flex-end',
                            background:'linear-gradient(180deg, transparent, rgba(56,189,248,0.35), rgba(56,189,248,0.2), transparent)',
                            borderRadius:'1px' }} />

                          <div style={{ display:'flex', gap:'3px', flexWrap:'nowrap', alignItems:'flex-end' }}>
                            {[21,22,23,24,25,26,27,28].map(t => <React.Fragment key={t}>{renderToothSVG(t)}</React.Fragment>)}
                          </div>

                          {/* Q2 label */}
                          <span style={{ fontSize:'8px', color:'rgba(56,189,248,0.25)', fontWeight:700,
                            writingMode:'vertical-rl', textOrientation:'mixed', marginLeft:'4px',
                            letterSpacing:'1px', alignSelf:'center' }}>Q2</span>
                        </div>
                      </div>

                      {/* Horizontal midline */}
                      <div style={{ width:'88%', margin:'4px 0', height:'1px',
                        background:'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.15) 20%, rgba(56,189,248,0.25) 50%, rgba(56,189,248,0.15) 80%, transparent 100%)',
                        position:'relative' }}>
                        <div style={{ position:'absolute', left:'50%', top:'-4px', transform:'translateX(-50%)',
                          width:'8px', height:'8px', borderRadius:'50%',
                          background:'rgba(56,189,248,0.3)', border:'1px solid rgba(56,189,248,0.2)' }} />
                      </div>

                      {/* LOWER ARCH */}
                      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'2px', width:'100%' }}>
                        <div style={{ display:'flex', alignItems:'flex-start', gap:'0' }}>
                          {/* Q4 label */}
                          <span style={{ fontSize:'8px', color:'rgba(56,189,248,0.25)', fontWeight:700,
                            writingMode:'vertical-rl', textOrientation:'mixed', marginRight:'4px',
                            letterSpacing:'1px', alignSelf:'center' }}>Q4</span>

                          <div style={{ display:'flex', gap:'3px', flexWrap:'nowrap', alignItems:'flex-start' }}>
                            {[48,47,46,45,44,43,42,41].map(t => <React.Fragment key={t}>{renderToothSVG(t)}</React.Fragment>)}
                          </div>

                          {/* Midline */}
                          <div style={{ width:'2px', height:'60px', margin:'0 6px', alignSelf:'flex-start',
                            background:'linear-gradient(180deg, rgba(56,189,248,0.2), rgba(56,189,248,0.35), transparent)',
                            borderRadius:'1px' }} />

                          <div style={{ display:'flex', gap:'3px', flexWrap:'nowrap', alignItems:'flex-start' }}>
                            {[31,32,33,34,35,36,37,38].map(t => <React.Fragment key={t}>{renderToothSVG(t)}</React.Fragment>)}
                          </div>

                          {/* Q3 label */}
                          <span style={{ fontSize:'8px', color:'rgba(56,189,248,0.25)', fontWeight:700,
                            writingMode:'vertical-rl', textOrientation:'mixed', marginLeft:'4px',
                            letterSpacing:'1px', alignSelf:'center' }}>Q3</span>
                        </div>
                      </div>

                      {/* Lower arch line */}
                      {renderArchLine(52)}

                      {/* Hint text */}
                      <div style={{ width:'100%', padding:'10px 18px 4px', boxSizing:'border-box', display:'flex', alignItems:'center', gap:'6px' }}>
                        <span style={{ width:'15px', height:'15px', borderRadius:'50%', border:'1px solid rgba(56,189,248,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'8px', color:'rgba(56,189,248,0.5)', flexShrink:0, fontWeight:700 }}>i</span>
                        <span style={{ fontSize:'11px', color:'#334155', fontStyle:'italic' }}>
                          {lang==='fr'?'Cliquez sur une dent pour voir les détails, ajouter un diagnostic ou un traitement.':'Click on any tooth to view details, add diagnosis or treatment.'}
                        </span>
                      </div>
                      {/* Sync status */}
                      <div style={{ width:'100%', padding:'4px 18px 10px', boxSizing:'border-box', display:'flex', alignItems:'center', gap:'5px' }}>
                        <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'#22c55e', boxShadow:'0 0 6px #22c55e88', flexShrink:0 }}/>
                        <span style={{ fontSize:'10.5px', color:'#334155' }}>
                          {lang==='fr'?'Toutes les données sont synchronisées et sauvegardées automatiquement.':'All data is synchronized and saved automatically.'}
                        </span>
                      </div>
                    </div>

                    {/* â"€â"€ Staged Work List â"€â"€ */}
                    {stagedWorkList.length > 0 && (
                      <div style={{ background: 'rgba(14,165,233,0.04)', border: '1px solid rgba(56,189,248,0.14)', borderRadius: '14px', padding: '16px 18px' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center',
                          marginBottom:'14px', paddingBottom:'10px', borderBottom:'1px solid rgba(56,189,248,0.1)' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:'7px' }}>
                            <Activity size={15} color="#38bdf8" />
                            <span style={{ fontSize:'13.5px', fontWeight:700, color:'#38bdf8' }}>
                              {lang === 'fr' ? 'Actes en attente' : 'Pending Dental Acts'}
                            </span>
                            <span style={{ fontSize:'11px', background:'rgba(56,189,248,0.12)', color:'#38bdf8',
                              padding:'2px 7px', borderRadius:'10px', fontWeight:600 }}>
                              {stagedWorkList.length}
                            </span>
                          </div>
                          <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                            <span style={{ fontSize:'12.5px', color:'#94a3b8' }}>
                              {lang === 'fr' ? 'Total : ' : 'Total: '}
                              <strong style={{ color:'#38bdf8', fontSize:'14px' }}>
                                {stagedWorkList.reduce((a, c) => a + (Number(c.price)||0), 0)} Dhs
                              </strong>
                            </span>
                            <button onClick={saveStagedWork}
                              style={{ background:'linear-gradient(135deg,#0ea5e9,#38bdf8)', border:'none',
                                color:'#0f172a', padding:'7px 16px', borderRadius:'8px', fontSize:'12px',
                                fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center',
                                gap:'5px', boxShadow:'0 3px 10px rgba(14,165,233,0.25)',
                                transition:'all 0.2s', fontFamily:'Inter,sans-serif' }}
                              onMouseEnter={e => e.currentTarget.style.background = '#0ea5e9'}
                              onMouseLeave={e => e.currentTarget.style.background = '#38bdf8'}
                            >
                              <CheckCircle size={14} />
                              {lang === 'fr' ? 'Enregistrer Tout' : 'Save All Items'}
                            </button>
                          </div>
                        </div>

                        {/* Cart List Items Grid */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {stagedWorkList.map((item, idx) => (
                            <div key={item.key || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '10px', padding: '12px 16px' }}>
                              {/* Left Section: Tooth Number Badge & Details */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                  border: `1px solid ${item.type === 'diagnosis' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(59, 130, 246, 0.2)'}`,
                                  borderRadius: '8px',
                                  width: '42px',
                                  height: '42px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  background: item.type === 'diagnosis' ? 'rgba(239, 68, 68, 0.05)' : 'rgba(59, 130, 246, 0.05)'
                                }}>
                                  <span style={{ fontSize: '9px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>
                                    {[51,52,53].includes(item.tooth) ? (lang === 'fr' ? 'Zone' : 'Zone') : (lang === 'fr' ? 'Dent' : 'Tooth')}
                                  </span>
                                  <span style={{ fontSize: '14px', fontWeight: 700, color: item.type === 'diagnosis' ? '#fca5a5' : '#93c5fd', marginTop: '-2px' }}>
                                    {getToothDisplayName(item.tooth)}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>{item.name}</span>
                                    {item.surface && (
                                      <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: '4px', color: '#38bdf8', fontWeight: 600 }}>
                                        {item.surface}
                                      </span>
                                    )}
                                  </div>
                                  <span style={{ fontSize: '10px', color: item.type === 'diagnosis' ? '#ef4444' : '#3b82f6', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.5px', marginTop: '2px' }}>
                                    {item.type === 'diagnosis' ? (lang === 'fr' ? 'Diagnostic' : 'Diagnosis') : (lang === 'fr' ? 'Acte' : 'Treatment')}
                                  </span>
                                </div>
                              </div>

                              {/* Right Section: Note Field, Price Field, and Trash Button */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                {/* Note Input */}
                                <input 
                                  type="text"
                                  placeholder={lang === 'fr' ? 'Note...' : 'Note...'}
                                  value={item.note || ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setStagedWorkList(prev => prev.map(w => w.key === item.key ? { ...w, note: val } : w));
                                  }}
                                  style={{
                                    width: '150px',
                                    background: 'rgba(15,23,42,0.4)',
                                    border: '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: '6px',
                                    padding: '6px 10px',
                                    color: '#fff',
                                    fontSize: '12px',
                                    outline: 'none'
                                  }}
                                />

                                {/* Price Input & Currency Label */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <input 
                                    type="number"
                                    value={item.price || 0}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setStagedWorkList(prev => prev.map(w => w.key === item.key ? { ...w, price: val } : w));
                                    }}
                                    style={{
                                      width: '80px',
                                      background: 'rgba(15,23,42,0.4)',
                                      border: '1px solid rgba(255,255,255,0.08)',
                                      borderRadius: '6px',
                                      padding: '6px 10px',
                                      color: '#fff',
                                      fontSize: '12px',
                                      textAlign: 'right',
                                      outline: 'none'
                                    }}
                                  />
                                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>Dhs</span>
                                </div>

                                {/* Remove button */}
                                <button 
                                  onClick={() => setStagedWorkList(prev => prev.filter(w => w.key !== item.key))}
                                  style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center', borderRadius: '6px', transition: 'all 0.2s' }}
                                  title={lang === 'fr' ? 'Retirer' : 'Remove item'}
                                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          ))}
                              </div>
                            </div>
                          )}

                          {/* â"€â"€ Mode selection buttons â"€â"€ */}
                          {selectedPatient && (
                            <div style={{ display:'flex', flexDirection:'column', gap:'8px', margin:'8px 0' }}>
                              {!isSecretary && (
                              <div style={{ display:'flex', gap:'12px' }}>
                                {/* Diagnosis button */}
                                <button
                                  type="button"
                                  onClick={() => handleModeButtonClick('diagnosis')}
                                  style={{
                                    flex:1, padding:'15px 20px',
                                    background: activeChartMode === 'diagnosis'
                                      ? 'linear-gradient(135deg,#dc2626,#ef4444)'
                                      : 'rgba(239,68,68,0.07)',
                                    border: activeChartMode === 'diagnosis'
                                      ? '2px solid #ef4444'
                                      : '2px solid rgba(239,68,68,0.3)',
                                    borderRadius:'14px',
                                    color: activeChartMode === 'diagnosis' ? '#fff' : '#fca5a5',
                                    fontSize:'15px', fontWeight:700, cursor:'pointer',
                                    display:'flex', alignItems:'center', justifyContent:'center', gap:'9px',
                                    transition:'all 0.18s',
                                    boxShadow: activeChartMode === 'diagnosis' ? '0 4px 18px rgba(239,68,68,0.4)' : 'none',
                                    letterSpacing:'0.2px'
                                  }}
                                  onMouseEnter={e => { if (activeChartMode !== 'diagnosis') { e.currentTarget.style.background='rgba(239,68,68,0.14)'; e.currentTarget.style.borderColor='rgba(239,68,68,0.55)'; } }}
                                  onMouseLeave={e => { if (activeChartMode !== 'diagnosis') { e.currentTarget.style.background='rgba(239,68,68,0.07)'; e.currentTarget.style.borderColor='rgba(239,68,68,0.3)'; } }}
                                >
                                  <AlertTriangle size={18}/>
                                  {lang==='fr'?'Diagnostic':'Diagnosis'}
                                  {activeChartMode === 'diagnosis' && <span style={{ fontSize:'11px', background:'rgba(255,255,255,0.22)', padding:'2px 7px', borderRadius:'10px', marginLeft:'4px' }}>✓ Active</span>}
                                </button>

                                {/* Real Work button */}
                                <button
                                  type="button"
                                  onClick={() => handleModeButtonClick('realwork')}
                                  style={{
                                    flex:1, padding:'15px 20px',
                                    background: activeChartMode === 'realwork'
                                      ? 'linear-gradient(135deg,#1d4ed8,#3b82f6)'
                                      : 'rgba(59,130,246,0.07)',
                                    border: activeChartMode === 'realwork'
                                      ? '2px solid #3b82f6'
                                      : '2px solid rgba(59,130,246,0.3)',
                                    borderRadius:'14px',
                                    color: activeChartMode === 'realwork' ? '#fff' : '#93c5fd',
                                    fontSize:'15px', fontWeight:700, cursor:'pointer',
                                    display:'flex', alignItems:'center', justifyContent:'center', gap:'9px',
                                    transition:'all 0.18s',
                                    boxShadow: activeChartMode === 'realwork' ? '0 4px 18px rgba(59,130,246,0.4)' : 'none',
                                    letterSpacing:'0.2px'
                                  }}
                                  onMouseEnter={e => { if (activeChartMode !== 'realwork') { e.currentTarget.style.background='rgba(59,130,246,0.14)'; e.currentTarget.style.borderColor='rgba(59,130,246,0.55)'; } }}
                                  onMouseLeave={e => { if (activeChartMode !== 'realwork') { e.currentTarget.style.background='rgba(59,130,246,0.07)'; e.currentTarget.style.borderColor='rgba(59,130,246,0.3)'; } }}
                                >
                                  <Activity size={18}/>
                                  {lang==='fr'?'Acte Clinique':'Real Work'}
                                  {activeChartMode === 'realwork' && <span style={{ fontSize:'11px', background:'rgba(255,255,255,0.22)', padding:'2px 7px', borderRadius:'10px', marginLeft:'4px' }}>✓ Active</span>}
                                </button>
                              </div>
                              )}

                              {/* Hint line / Diagnosis Session Box */}
                              {activeChartMode === 'diagnosis' ? (() => {
                                const todayStr = new Date().toDateString();
                                const todayDiags = dentalRecords.diagnoses.filter(d => d.CreatedAt && new Date(d.CreatedAt).toDateString() === todayStr);
                                const linkedIds = new Set([
                                  ...savedDiagIds.map(Number),
                                  ...diagnosesPatientList.flatMap(dp => (dp.diagnoses || []).map(d => Number(d.DiagnosisID)))
                                ]);
                                const pendingDiags = todayDiags.filter(d => !linkedIds.has(Number(d.DiagnosisID)));
                                const allSaved = todayDiags.length > 0 && pendingDiags.length === 0;
                                return (
                                <div style={{ background:'rgba(13,17,28,0.7)', border:`1px solid ${allSaved ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.2)'}`, borderRadius:'12px', padding:'10px 12px', display:'flex', gap:'10px', alignItems:'flex-start', minHeight:'52px', transition:'border-color 0.25s' }}>
                                  <div style={{ flex:1, maxHeight:'130px', overflowY:'auto' }} className="scroll-custom">
                                    {pendingDiags.length === 0 ? (
                                      <div style={{ fontSize:'11.5px', color: allSaved ? '#22c55e' : '#38bdf8', fontStyle:'italic', textAlign:'center', padding:'10px 0' }}>
                                        {allSaved
                                          ? (lang==='fr' ? 'Tous les diagnostics d\'aujourd\'hui sont enregistrés ✓' : 'All today\'s diagnoses are saved ✓')
                                          : (lang==='fr' ? 'Aucun diagnostic aujourd\'hui — sélectionnez une dent et enregistrez' : 'No diagnoses today — select a tooth and save')}
                                      </div>
                                    ) : (
                                      pendingDiags.map(d => (
                                        <div key={d.DiagnosisID} style={{ display:'flex', alignItems:'center', gap:'8px', padding:'5px 8px', borderRadius:'7px', background:'rgba(239,68,68,0.06)', border:'1px solid rgba(239,68,68,0.12)', marginBottom:'4px' }}>
                                          <span style={{ flexShrink:0, fontSize:'13px' }}>{getDiagnosisIcon(d.DiagnosisName||'')}</span>
                                          <div style={{ flex:1, minWidth:0 }}>
                                            <div style={{ display:'flex', alignItems:'center', gap:'5px', flexWrap:'wrap' }}>
                                              <span style={{ fontSize:'11.5px', fontWeight:700, color:'#fca5a5', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{d.DiagnosisName||'Diagnosis'}</span>
                                              <span style={{ fontSize:'9.5px', background:'rgba(56,189,248,0.1)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.2)', padding:'1px 5px', borderRadius:'4px', fontWeight:600, flexShrink:0 }}>{getToothDisplayName(d.ToothNumber)}</span>
                                            </div>
                                            <div style={{ display:'flex', gap:'6px', alignItems:'center', flexWrap:'wrap', marginTop:'1px' }}>
                                              {d.ServiceName && <span style={{ fontSize:'10px', color:'#94a3b8' }}>{d.ServiceName}</span>}
                                              {d.Price != null && Number(d.Price) > 0 && <span style={{ fontSize:'10px', color:'#fbbf24', fontWeight:600 }}>{Number(d.Price).toFixed(0)} Dhs</span>}
                                              <span style={{ fontSize:'10px', color:'#64748b' }}>{new Date(d.CreatedAt).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                            </div>
                                          </div>
                                          {!isSecretary && <button onClick={(e)=>{ e.stopPropagation(); handleDeleteDiagnosis(d.DiagnosisID); }} style={{ background:'transparent', border:'none', color:'#ef4444', cursor:'pointer', padding:'3px', flexShrink:0 }}><Trash2 size={12}/></button>}
                                        </div>
                                      ))
                                    )}
                                  </div>
                                  {!allSaved && (
                                    <button type="button"
                                      onClick={()=>{
                                        const todayDateStr = new Date().toLocaleDateString('sv');
                                        const todayRecord = diagnosesPatientList.find(dp => dp.Date && dp.Date.split('T')[0] === todayDateStr);
                                        if (todayRecord && Number(todayRecord.Status) === 0) {
                                          // Same-day record exists but is Restored → prompt reactivation
                                          setSameDayDPPopup(todayRecord);
                                        } else if (todayRecord && Number(todayRecord.Status) === 1) {
                                          // Active record exists → append new diagnoses directly
                                          handleSaveDiagnosesPatient({ Price: todayRecord.Price ?? 0, Note: todayRecord.Note ?? '' });
                                        } else {
                                          setDiagPatientForm({ Price: '', Note: '' });
                                          setDiagPatientPopup(true);
                                        }
                                      }}
                                      style={{ flexShrink:0, alignSelf:'center', background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px 14px', fontSize:'12px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:'5px', boxShadow:'0 2px 10px rgba(59,130,246,0.3)', whiteSpace:'nowrap' }}>
                                      <FileText size={13}/>{lang==='fr'?'Enregistrer Dossier':'Save Session'}
                                      {pendingDiags.length > 0 && <span style={{ background:'rgba(255,255,255,0.25)', borderRadius:'8px', padding:'1px 6px', fontSize:'10px', fontWeight:700 }}>{pendingDiags.length}</span>}
                                    </button>
                                  )}
                                </div>
                                );
                              })() : (
                                <div style={{ fontSize:'11.5px', color: activeChartMode ? '#38bdf8' : '#475569', textAlign:'center', fontStyle:'italic', paddingBottom:'2px' }}>
                                  {activeChartMode
                                    ? (lang==='fr'
                                        ? `Mode Acte Clinique actif — cliquez sur une dent`
                                        : `Real Work mode active — now click a tooth`)
                                    : (lang==='fr'
                                        ? 'Choisissez un mode ci-dessus, puis cliquez sur une dent'
                                        : 'Choose a mode above, then click a tooth')}
                                </div>
                              )}
                            </div>
                          )}

                          {/* â"€â"€ Inline Tooth Detail Card â"€â"€ */}
                          {popupTooth && (
                            <div className="tooth-popup-container" style={{ background:'rgba(13,17,28,0.97)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'16px', overflow:'hidden', animation:'fadeIn 0.2s ease', display:'flex', boxShadow:'0 6px 28px rgba(0,0,0,0.4)' }}>

                              {/* LEFT: Tooth info panel */}
                              <div className="tooth-popup-left" style={{ width:'152px', flexShrink:0, padding:'18px 13px', borderRight:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', alignItems:'center', gap:'10px', background:'rgba(0,0,0,0.15)' }}>
                                {/* Tooth SVG visual */}
                                <div style={{
                                  width: '72px',
                                  height: '80px',
                                  background: 'rgba(15, 23, 42, 0.6)',
                                  border: `1px solid ${selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null) ? 'rgba(56, 189, 248, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                                  borderRadius: '12px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  boxShadow: selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null)
                                    ? 'inset 0 2px 4px rgba(0,0,0,0.3), 0 0 12px rgba(56,189,248,0.25)'
                                    : 'inset 0 2px 4px rgba(0,0,0,0.3)',
                                  position: 'relative',
                                  transition: 'all 0.3s ease'
                                }}>
                                  <svg width="52" height="70" viewBox="0 10 100 134" style={{ display: 'block', overflow: 'visible' }}>
                                    <defs>
                                      <linearGradient id="detail-tooth-grad" x1="0" y1="0" x2="0" y2="1">
                                        {getToothShading(popupTooth.tooth, selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null))}
                                      </linearGradient>
                                    </defs>
                                    <path
                                      d={getToothPath(popupTooth.tooth === 51 ? 11 : popupTooth.tooth === 52 ? 41 : popupTooth.tooth === 53 ? 11 : popupTooth.tooth)}
                                      fill="url(#detail-tooth-grad)"
                                      stroke={getToothStrokeColor(popupTooth.tooth, selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null))}
                                      strokeWidth={selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null) ? '2' : '1.5'}
                                    />
                                  </svg>
                                </div>
                                {/* Title + badge */}
                                <div style={{ textAlign:'center' }}>
                                  <div style={{ fontSize:'14px', fontWeight:800, color:'#f8fafc', marginBottom:'5px' }}>{getToothDisplayName(popupTooth.tooth)}</div>
                                  {getToothState(popupTooth.tooth) !== 'healthy' && (
                                    <span style={{ fontSize:'10px', background:getToothState(popupTooth.tooth)==='crown'?'rgba(245,158,11,0.15)':'rgba(239,68,68,0.12)', color:getToothState(popupTooth.tooth)==='crown'?'#f59e0b':'#fca5a5', border:`1px solid ${getToothState(popupTooth.tooth)==='crown'?'rgba(245,158,11,0.3)':'rgba(239,68,68,0.25)'}`, padding:'2px 9px', borderRadius:'10px', fontWeight:700, textTransform:'capitalize', display:'inline-block' }}>
                                      {getToothState(popupTooth.tooth)}
                                    </span>
                                  )}
                                </div>
                                {/* Info rows */}
                                <div style={{ width:'100%', display:'flex', flexDirection:'column', gap:'7px' }}>
                                  {[
                                     ![51,52,53].includes(popupTooth.tooth) && { label: lang === 'fr' ? 'Surface' : 'Surface', value: (() => {
                                       const surfs = selectedTeeth.filter(t => t.tooth === popupTooth.tooth && t.surface !== null).map(t => {
                                         const found = [{id:1,l:'B'},{id:2,l:'L'},{id:3,l:'M'},{id:4,l:'D'},{id:5,l:'O'}].find(x => x.id === t.surface);
                                         return found ? found.l : '';
                                       }).filter(Boolean);
                                       const hasWhole = selectedTeeth.some(t => t.tooth === popupTooth.tooth && t.surface === null);
                                       if (hasWhole) return lang === 'fr' ? 'Entière' : 'Whole';
                                       if (surfs.length > 0) return surfs.join(', ');
                                       return lang === 'fr' ? 'Aucune' : 'None';
                                     })() },
                                    { label:'Status', value: lang==='fr'?'Actif':'Active' },
                                    { label:lang==='fr'?'Dernière visite':'Last Visit', value: (() => { const ds=dentalRecords.diagnoses.filter(d=>d.ToothNumber===popupTooth.tooth); return ds.length>0?new Date(ds[0].Date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—'; })() },
                                  ].filter(Boolean).map(item => (
                                    <div key={item.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', gap:'4px' }}>
                                      <span style={{ fontSize:'10px', color:'#475569', fontWeight:500, flexShrink:0 }}>{item.label}</span>
                                      <span style={{ fontSize:'10.5px', color:'#94a3b8', fontWeight:600, textAlign:'right', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'78px' }}>{item.value}</span>
                                    </div>
                                  ))}
                                </div>
                                {/* Surface pills */}
                                {![51,52,53].includes(popupTooth.tooth) && (
                                <div style={{ width:'100%', display:'flex', gap:'3px', flexWrap:'wrap', justifyContent:'center' }}>
                                  {[{id:1,l:'B'},{id:2,l:'L'},{id:3,l:'M'},{id:4,l:'D'},{id:5,l:'O'}].map(s => {
                                    const isSurfSel = selectedTeeth.some(t => t.tooth===popupTooth.tooth && t.surface===s.id);
                                    return (
                                      <button key={s.id} type="button" title={getSurfaceName(s.id)}
                                         onClick={() => {
                                           if (activeChartMode === 'realwork') return;
                                           setSelectedTeeth(prev => {
                                             let nextSelected = prev.filter(t => !(t.tooth === popupTooth.tooth && t.surface === null));
                                             const exists = prev.some(t => t.tooth === popupTooth.tooth && t.surface === s.id);
                                             if (exists) {
                                               nextSelected = nextSelected.filter(t => !(t.tooth === popupTooth.tooth && t.surface === s.id));
                                             } else {
                                               nextSelected = [...nextSelected, { tooth: popupTooth.tooth, surface: s.id }];
                                             }
                                             const remaining = nextSelected.filter(t => t.tooth === popupTooth.tooth && t.surface !== null);
                                             if (remaining.length === 0) {
                                               nextSelected = [...nextSelected, { tooth: popupTooth.tooth, surface: null }];
                                             }
                                             return nextSelected;
                                           });
                                         }}
                                        style={{ width:'25px', height:'25px', borderRadius:'6px', border:`1px solid ${isSurfSel?'rgba(56,189,248,0.6)':'rgba(255,255,255,0.1)'}`, background:isSurfSel?'rgba(56,189,248,0.18)':'rgba(255,255,255,0.03)', color:isSurfSel?'#38bdf8':'#64748b', fontSize:'10px', fontWeight:700, cursor:activeChartMode==='realwork'?'default':'pointer', opacity:activeChartMode==='realwork'?0.45:1, transition:'all 0.12s', display:'flex', alignItems:'center', justifyContent:'center' }}>
                                        {s.l}
                                      </button>
                                    );
                                  })}
                                </div>
                                )}
                                {/* Close */}
                                <button onClick={() => setPopupTooth(null)} style={{ width:'100%', marginTop:'auto', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'8px', color:'#64748b', padding:'7px', fontSize:'11.5px', fontWeight:600, cursor:'pointer' }}
                                  onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.08)';e.currentTarget.style.color='#94a3b8';}}
                                  onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.04)';e.currentTarget.style.color='#64748b';}}>
                                  {lang==='fr'?'Fermer':'Close'}
                                </button>
                              </div>

                              {/* RIGHT: form + records + photos */}
                              <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column' }}>
                              {/* 3-column content */}
                              <div style={{ display:'grid', gridTemplateColumns:'1.2fr 1fr', gap:'0', flex:1 }}>

                                {/* Col 1: Add form / Lab form */}
                                <div style={{ padding:'16px', borderRight:'1px solid rgba(255,255,255,0.05)', overflowY:'auto' }}>
                                  {showLabForm !== null ? (
                                    /* â"€â"€ Lab Form â"€â"€ */
                                    <div style={{ display:'flex', flexDirection:'column', gap:'9px' }}>
                                      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'2px' }}>
                                        <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
                                          <Activity size={12} color="#a855f7"/>
                                          <span style={{ fontSize:'11px', color:'#c084fc', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>Lab Work</span>
                                        </div>
                                        <button type="button" onClick={() => setShowLabForm(null)}
                                          style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'5px', color:'#64748b', cursor:'pointer', fontSize:'10px', display:'flex', alignItems:'center', gap:'3px', padding:'3px 6px' }}
                                          onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.08)';e.currentTarget.style.color='#94a3b8';}}
                                          onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,0.04)';e.currentTarget.style.color='#64748b';}}>
                                          <X size={10}/>{lang==='fr'?'Retour':'Back'}
                                        </button>
                                      </div>
                                      <div>
                                        <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Laboratoire *':'Laboratory *'}</span>
                                        <select value={labFormData.LabID} onChange={e=>setLabFormData(p=>({...p,LabID:e.target.value}))}
                                          style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 7px', color:labFormData.LabID?'#f1f5f9':'#475569', fontSize:'11px', outline:'none', cursor:'pointer', boxSizing:'border-box' }}>
                                          <option value="">{lang==='fr'?'Choisir un lab...':'Select lab...'}</option>
                                          {labs.map(l=><option key={l.LabID} value={l.LabID}>{l.Name}{l.Location?` · ${l.Location}`:''}</option>)}
                                        </select>
                                      </div>
                                      <div>
                                        <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Mat\u00E9riau *':'Material *'}</span>
                                        <select value={labFormData.Type_Of_MaterialID} onChange={e=>setLabFormData(p=>({...p,Type_Of_MaterialID:e.target.value}))}
                                          style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 7px', color:labFormData.Type_Of_MaterialID?'#f1f5f9':'#475569', fontSize:'11px', outline:'none', cursor:'pointer', boxSizing:'border-box' }}>
                                          <option value="">{lang==='fr'?'Choisir un matériau...':'Select material...'}</option>
                                          {materials.map(m=><option key={m.Type_Of_MaterialID} value={m.Type_Of_MaterialID}>{m.Name}{m.Code?` (${m.Code})`:''}</option>)}
                                        </select>
                                      </div>
                                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px' }}>
                                        <div>
                                          <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Date d\u0027envoi':'Send Date'}</span>
                                          <input type="date" value={labFormData.SendAt||''} onChange={e=>setLabFormData(p=>({...p,SendAt:e.target.value}))}
                                            style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 6px', color:'#f1f5f9', fontSize:'10px', outline:'none', boxSizing:'border-box', colorScheme:'dark' }}/>
                                        </div>
                                        <div>
                                          <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Re\u00E7u':'Received'}</span>
                                          <input type="date" value={labFormData.ReceivedAt||''} onChange={e=>setLabFormData(p=>({...p,ReceivedAt:e.target.value}))}
                                            style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 6px', color:'#f1f5f9', fontSize:'10px', outline:'none', boxSizing:'border-box', colorScheme:'dark' }}/>
                                        </div>
                                      </div>
                                      <div>
                                        <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Statut':'Status'}</span>
                                        <div style={{ display:'flex', gap:'3px', flexWrap:'wrap' }}>
                                          {['Pending','Sent','In Progress','Received','Completed'].map(s=>(
                                            <button key={s} type="button" onClick={()=>setLabFormData(p=>({...p,Status:s}))}
                                              style={{ padding:'3px 6px', borderRadius:'5px', border:`1px solid ${labFormData.Status===s?'rgba(168,85,247,0.5)':'rgba(255,255,255,0.07)'}`, background:labFormData.Status===s?'rgba(168,85,247,0.15)':'rgba(255,255,255,0.02)', color:labFormData.Status===s?'#c084fc':'#64748b', fontSize:'9.5px', fontWeight:600, cursor:'pointer', transition:'all 0.1s' }}>
                                              {lang==='fr'?{'Pending':'En attente','Sent':'Envoy\u00E9','In Progress':'En cours','Received':'Re\u00E7u','Completed':'Termin\u00E9'}[s]||s:s}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                      <textarea value={labFormData.Note} onChange={e=>setLabFormData(p=>({...p,Note:e.target.value}))}
                                        placeholder={lang==='fr'?'Notes lab...':'Lab notes...'}
                                        style={{ width:'100%', height:'36px', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 7px', color:'#fff', fontSize:'11px', resize:'none', outline:'none', boxSizing:'border-box' }}/>
                                      <button type="button" disabled={labSaving} onClick={()=>handleSaveLabInfo(showLabForm)}
                                        style={{ background:'linear-gradient(135deg,#7c3aed,#a855f7)', border:'none', borderRadius:'8px', color:'#fff', padding:'7px', fontSize:'11px', fontWeight:700, cursor:labSaving?'wait':'pointer', boxShadow:'0 2px 8px rgba(168,85,247,0.25)', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', opacity:labSaving?0.7:1 }}>
                                        {labSaving?(lang==='fr'?'Enregistrement...':'Saving...'):<><Send size={11}/>{lang==='fr'?'Enregistrer':'Save Lab Job'}</>}
                                      </button>
                                      {(dentalRecords.labWorks||[]).find(lw=>lw.Real_WorkID===showLabForm) && (
                                        <button type="button" onClick={()=>handleDeleteLabInfo(showLabForm)}
                                          style={{ background:'transparent', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'7px', color:'#ef4444', padding:'5px', fontSize:'10px', fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px' }}>
                                          <Trash2 size={10}/>{lang==='fr'?'Retirer Lab':'Remove Lab'}
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    /* â"€â"€ Diagnosis & Service circular pickers â"€â"€ */
                                    <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>

                                      {/* Mode label */}
                                      <div style={{ display:'flex', alignItems:'center', gap:'7px', padding:'6px 10px', borderRadius:'8px', background: activeChartMode==='diagnosis'?'rgba(239,68,68,0.1)':'rgba(59,130,246,0.1)', border:`1px solid ${activeChartMode==='diagnosis'?'rgba(239,68,68,0.25)':'rgba(59,130,246,0.25)'}` }}>
                                        {activeChartMode==='diagnosis'
                                          ? (diagnosisIsLocked ? <Lock size={13} color="#f59e0b"/> : <AlertTriangle size={13} color="#ef4444"/>)
                                          : <Activity size={13} color="#3b82f6"/>}
                                        <span style={{ fontSize:'11px', fontWeight:700, color: activeChartMode==='diagnosis'?'#fca5a5':'#93c5fd', textTransform:'uppercase', letterSpacing:'0.4px' }}>
                                          {activeChartMode==='diagnosis'
                                            ? (diagnosisIsLocked
                                                ? (lang==='fr'?'Diagnostic Verrouillé':'Diagnosis Locked')
                                                : editingDiagnosisId
                                                  ? (lang==='fr'?'Modifier le Diagnostic':'Editing Diagnosis')
                                                  : (lang==='fr'?'Ajouter un Diagnostic':'Adding a Diagnosis'))
                                            : (lang==='fr'?'Ajouter un Acte Clinique':'Adding Real Work')}
                                        </span>
                                      </div>

                                      {/* Work-for-diagnosis context banner */}
                                      {activeChartMode === 'realwork' && workForDiagnosis && (
                                        <div style={{ display:'flex', alignItems:'center', gap:'8px', padding:'7px 10px', borderRadius:'8px', background:'rgba(56,189,248,0.06)', border:'1px solid rgba(56,189,248,0.2)' }}>
                                          <Target size={12} color="#38bdf8" style={{ flexShrink:0 }}/>
                                          <div style={{ flex:1, minWidth:0 }}>
                                            <div style={{ display:'flex', gap:'5px', flexWrap:'wrap', alignItems:'center' }}>
                                              <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.14)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.25)', padding:'1px 6px', borderRadius:'4px', fontWeight:700, flexShrink:0 }}>
                                                {getToothDisplayName(workForDiagnosis.ToothNumber)}
                                              </span>
                                              {workForDiagnosis.SideNumber ? (
                                                <span style={{ fontSize:'10px', background:'rgba(168,85,247,0.14)', color:'#c084fc', border:'1px solid rgba(168,85,247,0.25)', padding:'1px 6px', borderRadius:'4px', fontWeight:700, flexShrink:0 }}>
                                                  {getSurfaceName(workForDiagnosis.SideNumber)}
                                                </span>
                                              ) : (
                                                <span style={{ fontSize:'10px', background:'rgba(100,116,139,0.1)', color:'#64748b', border:'1px solid rgba(100,116,139,0.2)', padding:'1px 6px', borderRadius:'4px', fontWeight:600, flexShrink:0 }}>
                                                  {lang==='fr'?'Entière':'Whole'}
                                                </span>
                                              )}
                                            </div>
                                            <span style={{ fontSize:'10px', color:'#94a3b8', display:'block', marginTop:'2px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                              {lang==='fr'?'Soin pour':'Working on'}: <strong style={{ color:'#fca5a5' }}>{workForDiagnosis.DiagnosisName}</strong>
                                            </span>
                                          </div>
                                        </div>
                                      )}

                                      {/* Placeholder shown in realwork mode before Work button is clicked */}
                                      {activeChartMode === 'realwork' && !workForDiagnosis && (
                                        <div style={{ textAlign: 'center', padding: '24px 12px 16px', color: '#475569', fontSize: '11.5px', lineHeight: 1.6 }}>
                                          <Target size={20} color="#3b82f6" style={{ opacity: 0.35, marginBottom: '8px', display: 'block', margin: '0 auto 8px' }}/>
                                          {lang === 'fr'
                                            ? <span>Cliquez sur <strong style={{ color: '#3b82f6' }}>Traiter</strong> sur un diagnostic ci-dessous pour commencer.</span>
                                            : <span>Click <strong style={{ color: '#3b82f6' }}>Work</strong> on a diagnosis row below to begin.</span>}
                                        </div>
                                      )}

                                      {/* â"€â"€ Diagnosis section â"€â"€ */}
                                      {activeChartMode === 'diagnosis' && (
                                        <div>
                                          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'7px' }}>
                                            <span style={{ fontSize:'10px', color:'#ef4444', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>{lang==='fr'?'Diagnostic':'Diagnosis'}</span>
                                            {!!dentalForm.Status_Of_DiagnosisID && !diagnosisIsLocked && (
                                              <button type="button" onClick={()=>setDentalForm(p=>({...p,Status_Of_DiagnosisID:''}))}
                                                style={{ background:'transparent', border:'none', color:'#475569', fontSize:'9px', cursor:'pointer', display:'flex', alignItems:'center', gap:'2px' }}>
                                                <X size={9}/>{lang==='fr'?'Effacer':'Clear'}
                                              </button>
                                            )}
                                          </div>
                                          <div style={{ display:'flex', gap:'7px', flexWrap:'wrap', pointerEvents: diagnosisIsLocked ? 'none' : 'auto', opacity: diagnosisIsLocked ? 0.6 : 1 }}>
                                            {diagnosesCatalog.map(d => {
                                              const dId = String(d.DiagnosisID ?? d.Status_Of_DiagnosisID ?? '');
                                              const isDSel = !!dId && !!dentalForm.Status_Of_DiagnosisID && dentalForm.Status_Of_DiagnosisID === dId;
                                              return (
                                                <div key={dId || d.Name}
                                                  onClick={()=>setDentalForm(p=>({...p,Status_Of_DiagnosisID:isDSel?'':dId}))}
                                                  style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', width:'52px', cursor:'pointer' }}>
                                                  <div style={{ width:'44px', height:'44px', borderRadius:'50%', background:isDSel?'rgba(239,68,68,0.18)':'rgba(255,255,255,0.04)', border:`2px solid ${isDSel?'#ef4444':'rgba(255,255,255,0.08)'}`, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', boxShadow:isDSel?'0 0 12px rgba(239,68,68,0.35)':'none' }}
                                                    onMouseEnter={e=>{if(!isDSel){e.currentTarget.style.background='rgba(255,255,255,0.09)';e.currentTarget.style.borderColor='rgba(239,68,68,0.3)';e.currentTarget.style.transform='translateY(-1px) scale(1.04)';}}}
                                                    onMouseLeave={e=>{if(!isDSel){e.currentTarget.style.background='rgba(255,255,255,0.04)';e.currentTarget.style.borderColor='rgba(255,255,255,0.08)';e.currentTarget.style.transform='none';}}}>
                                                    {renderCatalogIcon(d, 'diagnosis')}
                                                  </div>
                                                  <span style={{ fontSize:'8.5px', color:isDSel?'#fca5a5':'#64748b', fontWeight:isDSel?700:400, textAlign:'center', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', width:'52px', display:'block', lineHeight:1.2 }}>{d.Name}</span>
                                                </div>
                                              );
                                            })}
                                            {/* + Add Diagnosis */}
                                            {!diagnosisIsLocked && !isSecretary && <div onClick={()=>setShowAddDiagModal(true)}
                                              style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', width:'52px', cursor:'pointer' }}>
                                              <div style={{ width:'44px', height:'44px', borderRadius:'50%', background:'rgba(239,68,68,0.03)', border:'2px dashed rgba(239,68,68,0.2)', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s' }}
                                                onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(239,68,68,0.5)';e.currentTarget.style.background='rgba(239,68,68,0.08)';e.currentTarget.style.transform='scale(1.05)';}}
                                                onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(239,68,68,0.2)';e.currentTarget.style.background='rgba(239,68,68,0.03)';e.currentTarget.style.transform='none';}}>
                                                <Plus size={15} color="#ef4444" style={{opacity:0.7}}/>
                                              </div>
                                              <span style={{ fontSize:'8.5px', color:'rgba(239,68,68,0.7)', textAlign:'center', display:'block' }}>{lang==='fr'?'Ajouter':'Add'}</span>
                                            </div>}
                                          </div>
                                        </div>
                                      )}

                                      {/* â"€â"€ Service section â"€â"€ */}
                                      {(activeChartMode === 'diagnosis' || (activeChartMode === 'realwork' && !!workForDiagnosis)) && (
                                        <div>
                                          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px' }}>
                                            <span style={{ fontSize:'10px', color:'#3b82f6', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px' }}>
                                              {activeChartMode === 'diagnosis'
                                                ? (lang==='fr'?'Soin Recommandé':'Recommended Service')
                                                : (lang==='fr'?'Acte / Soin':'Service')}
                                            </span>
                                            {!!dentalForm.ServicesID && !(activeChartMode === 'diagnosis' && diagnosisIsLocked) && !(activeChartMode === 'realwork' && !!editingRealWorkId) && (
                                              <button type="button" onClick={()=>{setDentalForm(p=>({...p,ServicesID:'',Price:''}));setProposedServiceId(null);setWorkForDiagnosis(null);}}
                                                style={{ background:'transparent', border:'none', color:'#475569', fontSize:'9px', cursor:'pointer', display:'flex', alignItems:'center', gap:'2px' }}>
                                                <X size={9}/>{lang==='fr'?'Effacer':'Clear'}
                                              </button>
                                            )}
                                          </div>

                                          {/* Outer: categories (horizontal row) on the left, services on the right */}
                                          <div style={{ display:'flex', flexDirection:'column', gap:'10px', pointerEvents: (activeChartMode === 'diagnosis' && diagnosisIsLocked) || (activeChartMode === 'realwork' && !!editingRealWorkId) ? 'none' : 'auto', opacity: (activeChartMode === 'diagnosis' && diagnosisIsLocked) || (activeChartMode === 'realwork' && !!editingRealWorkId) ? 0.6 : 1 }}>

                                            {/* Categories — horizontal row */}
                                            <div style={{ display:'flex', flexDirection:'row', flexWrap:'wrap', gap:'6px' }}>
                                              {[...new Map(
                                                servicesCatalog.filter(s => s.CategoryID).map(s => [s.CategoryID, { id: s.CategoryID, name: s.CategoryName, iconPath: s.CategoryIconPath }])
                                              ).values()].map(cat => {
                                                const isSelCat = selectedServiceCategory === cat.id;
                                                return (
                                                  <div key={cat.id}
                                                    onClick={() => setSelectedServiceCategory(isSelCat ? null : cat.id)}
                                                    style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', width:'50px', cursor:'pointer' }}>
                                                    <div style={{ width:'46px', height:'46px', borderRadius:'50%', background:isSelCat?'rgba(59,130,246,0.22)':'rgba(255,255,255,0.06)', border:`2px solid ${isSelCat?'#3b82f6':'rgba(255,255,255,0.13)'}`, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', boxShadow:isSelCat?'0 0 12px rgba(59,130,246,0.4)':'none' }}
                                                      onMouseEnter={e=>{if(!isSelCat){e.currentTarget.style.background='rgba(255,255,255,0.1)';e.currentTarget.style.borderColor='rgba(59,130,246,0.35)';e.currentTarget.style.transform='scale(1.06)';}}}
                                                      onMouseLeave={e=>{if(!isSelCat){e.currentTarget.style.background='rgba(255,255,255,0.06)';e.currentTarget.style.borderColor='rgba(255,255,255,0.13)';e.currentTarget.style.transform='none';}}}>
                                                      {cat.iconPath ? (
                                                        <img src={`${BACKEND_URL}${cat.iconPath}`} alt={cat.name}
                                                          style={{ width:'22px', height:'22px', objectFit:'contain' }}
                                                          onError={e => { e.currentTarget.style.display='none'; }}/>
                                                      ) : (
                                                        <Clipboard size={20} color={isSelCat?'#3b82f6':'#94a3b8'}/>
                                                      )}
                                                    </div>
                                                    <span style={{ fontSize:'8.5px', color:isSelCat?'#93c5fd':'#8ba3be', fontWeight:isSelCat?700:500, textAlign:'center', maxWidth:'60px', display:'block', lineHeight:1.2, wordBreak:'break-word' }}>{cat.name}</span>
                                                  </div>
                                                );
                                              })}

                                              {/* + Add Service */}
                                              {!(activeChartMode === 'diagnosis' && diagnosisIsLocked) && <div onClick={()=>setShowAddServiceModal(true)}
                                                style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', width:'50px', cursor:'pointer' }}>
                                                <div style={{ width:'46px', height:'46px', borderRadius:'50%', background:'rgba(59,130,246,0.03)', border:'2px dashed rgba(59,130,246,0.18)', display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s' }}
                                                  onMouseEnter={e=>{e.currentTarget.style.borderColor='rgba(59,130,246,0.5)';e.currentTarget.style.background='rgba(59,130,246,0.08)';e.currentTarget.style.transform='scale(1.05)';}}
                                                  onMouseLeave={e=>{e.currentTarget.style.borderColor='rgba(59,130,246,0.18)';e.currentTarget.style.background='rgba(59,130,246,0.03)';e.currentTarget.style.transform='none';}}>
                                                  <Plus size={15} color="#3b82f6" style={{opacity:0.7}}/>
                                                </div>
                                                <span style={{ fontSize:'8.5px', color:'rgba(59,130,246,0.7)', textAlign:'center', display:'block' }}>{lang==='fr'?'Ajouter':'Add'}</span>
                                              </div>}
                                            </div>


                                            {/* Services of selected category — beside the categories */}
                                            {selectedServiceCategory && (
                                              <div style={{ display:'flex', gap:'7px', flexWrap:'wrap', alignContent:'flex-start' }}>
                                                {servicesCatalog.filter(s => s.CategoryID === selectedServiceCategory).map(s => {
                                                  const isSSel = !!dentalForm.ServicesID && String(dentalForm.ServicesID) === String(s.ServicesID);
                                                  return (
                                                    <div key={s.ServicesID}
                                                      onClick={()=>{
                                                        const newId=isSSel?'':String(s.ServicesID);
                                                        const newPrice=isSSel?'':(s?.Price||'');
                                                        if(activeChartMode==='realwork'&&proposedServiceId&&newId&&newId!==proposedServiceId){
                                                          setChangeServiceConfirm({newServicesID:newId,newPrice});
                                                        }else{
                                                          setDentalForm(p=>({...p,ServicesID:newId,Price:newPrice}));
                                                          if(!newId)setProposedServiceId(null);
                                                        }
                                                      }}
                                                      style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', width:'48px', cursor:'pointer', position:'relative' }}>
                                                      <div style={{ width:'42px', height:'42px', borderRadius:'50%', background:isSSel?'rgba(59,130,246,0.18)':'rgba(255,255,255,0.04)', border:`2px solid ${isSSel?'#3b82f6':'rgba(255,255,255,0.08)'}`, display:'flex', alignItems:'center', justifyContent:'center', transition:'all 0.15s', boxShadow:isSSel?'0 0 10px rgba(59,130,246,0.35)':'none' }}
                                                        onMouseEnter={e=>{if(!isSSel){e.currentTarget.style.background='rgba(255,255,255,0.09)';e.currentTarget.style.borderColor='rgba(59,130,246,0.3)';e.currentTarget.style.transform='translateY(-1px) scale(1.05)';}}}
                                                        onMouseLeave={e=>{if(!isSSel){e.currentTarget.style.background='rgba(255,255,255,0.04)';e.currentTarget.style.borderColor='rgba(255,255,255,0.08)';e.currentTarget.style.transform='none';}}}>
                                                        {renderCatalogIcon(s, 'service', 18)}
                                                      </div>
                                                      {activeOffers[String(s.ServicesID)] && (
                                                        <div style={{ position:'absolute', top:'-2px', right:'1px', width:'14px', height:'14px', borderRadius:'50%', background:'#f59e0b', border:'2px solid #0d0e12', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1 }}>
                                                          <span style={{ fontSize:'6px', fontWeight:800, color:'#0d0e12', lineHeight:1 }}>%</span>
                                                        </div>
                                                      )}
                                                      <span style={{ fontSize:'8px', color:isSSel?'#93c5fd':'#64748b', fontWeight:isSSel?700:400, textAlign:'center', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', width:'48px', display:'block', lineHeight:1.2 }}>
                                                        {s.Name}{activeOffers[String(s.ServicesID)]&&<><br/><span style={{color:'#f59e0b',fontSize:'7px',fontWeight:700}}>{activeOffers[String(s.ServicesID)]}% off</span></>}{s.Price>0?<><br/><span style={{color:'#fbbf24',fontSize:'7.5px'}}>{s.Price} Dhs</span></>:''}
                                                      </span>
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      )}

                                      {/* Photo upload + thumbnails + note — hidden in realwork mode until Work is clicked */}
                                      {(activeChartMode === 'diagnosis' || (activeChartMode === 'realwork' && !!workForDiagnosis)) && (
                                        <>
                                          {/* Existing diagnosis photos — visible immediately in edit mode */}
                                          {activeChartMode === 'diagnosis' && editingDiagnosisId && (() => {
                                            const existPics = (dentalRecords.photos || []).filter(p => p.DiagnosisID === editingDiagnosisId);
                                            return existPics.length > 0 ? (
                                              <div>
                                                <span style={{ fontSize:'9.5px', color:'#ef4444', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'5px' }}>
                                                  {lang==='fr'?'Photos existantes':'Existing Photos'}
                                                </span>
                                                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(60px, 1fr))', gap:'6px', width:'100%' }}>
                                                  {existPics.map(photo => {
                                                    const url = `${BACKEND_URL}${photo.Path?.replace(/\\/g,'/')}`;
                                                    return (
                                                      <div key={photo.PhotoID} style={{ position:'relative', borderRadius:'6px', overflow:'hidden', border:'1px solid rgba(239,68,68,0.25)', aspectRatio:'1/1' }}>
                                                        <img src={url} alt="Diagnosis photo" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block', cursor:'pointer' }} onClick={()=>setLightboxPhoto(url)}/>
                                                        <button type="button" onClick={()=>handlePhotoDelete(photo.PhotoID)}
                                                          style={{ position:'absolute', top:'2px', right:'2px', width:'14px', height:'14px', borderRadius:'50%', background:'rgba(239,68,68,0.85)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', padding:0 }}>
                                                          <X size={8} color="#fff"/>
                                                        </button>
                                                      </div>
                                                    );
                                                  })}
                                                </div>
                                              </div>
                                            ) : null;
                                          })()}
                                          {!(activeChartMode === 'diagnosis' && diagnosisIsLocked) && <label style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', width:'100%', padding:'8px 14px', borderRadius:'8px', border:`1px solid ${uploadLoading?'rgba(56,189,248,0.4)':'rgba(255,255,255,0.1)'}`, background: uploadLoading?'rgba(56,189,248,0.06)':'rgba(255,255,255,0.03)', cursor: uploadLoading?'wait':'pointer', transition:'all 0.15s', boxSizing:'border-box' }}
                                            onMouseEnter={e=>{ if(!uploadLoading){ e.currentTarget.style.borderColor='rgba(56,189,248,0.4)'; e.currentTarget.style.background='rgba(56,189,248,0.06)'; } }}
                                            onMouseLeave={e=>{ if(!uploadLoading){ e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'; e.currentTarget.style.background='rgba(255,255,255,0.03)'; } }}>
                                            <input type="file" accept="image/*" multiple style={{ display:'none' }} onChange={handlePhotoUpload} disabled={uploadLoading}/>
                                            <Upload size={12} color={uploadLoading?'#38bdf8':'#64748b'}/>
                                            <span style={{ fontSize:'11px', color: uploadLoading?'#38bdf8':'#94a3b8', fontWeight:500 }}>
                                              {uploadLoading
                                                ? (lang==='fr'?'Envoi...':'Uploading...')
                                                : (activeChartMode === 'diagnosis'
                                                    ? (lang==='fr'?'Avant (Diag)':'Before (Diag)')
                                                    : (lang==='fr'?'Après (Acte)':'After (Work)'))}
                                            </span>
                                          </label>}

                                          {stagedPhotos && stagedPhotos.length > 0 && !(activeChartMode === 'diagnosis' && diagnosisIsLocked) && (
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))', gap: '6px', width: '100%' }}>
                                              {stagedPhotos.map(photo => (
                                                <div key={photo.PhotoID} style={{ position: 'relative', borderRadius: '6px', overflow: 'hidden', border: '1px solid rgba(56,189,248,0.2)', aspectRatio: '1/1' }}>
                                                  <img src={`${BACKEND_URL}${photo.Path?.replace(/\\/g,'/')}`} alt="Staged preview" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }}/>
                                                  <span style={{ position: 'absolute', bottom: '2px', left: '2px', fontSize: '8px', color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '1px 3px', borderRadius: '2px', fontWeight: 600 }}>
                                                    {photo.Type === 'Before' ? (lang === 'fr' ? 'Avant' : 'Before') : (lang === 'fr' ? 'Après' : 'After')}
                                                  </span>
                                                  <button type="button" onClick={() => handleDeleteStagedPhoto(photo.PhotoID)}
                                                    style={{ position: 'absolute', top: '2px', right: '2px', width: '14px', height: '14px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.85)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0' }}>
                                                    <X size={8}/>
                                                  </button>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* Note */}
                                          <div>
                                            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'5px' }}>
                                              <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Note':'Note'}</span>
                                              {speechSupported && !(activeChartMode === 'diagnosis' && diagnosisIsLocked) && (
                                                <button type="button" onClick={() => startVoice('diagNote')}
                                                  title={activeVoiceField === 'diagNote' ? (lang==='fr'?'Arrêter':'Stop recording') : (lang==='fr'?'Dicter une note':'Dictate note')}
                                                  style={{ background:'none', border:'none', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center', opacity: activeVoiceField && activeVoiceField !== 'diagNote' ? 0.3 : 1 }}>
                                                  {activeVoiceField === 'diagNote'
                                                    ? <MicOff size={12} color="#ef4444"/>
                                                    : <Mic size={12} color="#64748b"/>}
                                                </button>
                                              )}
                                            </div>
                                            <textarea value={dentalForm.Note} onChange={e=>setDentalForm({...dentalForm,Note:e.target.value})} placeholder={lang==='fr'?'Note clinique...':'Clinical note...'}
                                              readOnly={activeChartMode === 'diagnosis' && diagnosisIsLocked}
                                              style={{ width:'100%', height:'42px', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'6px 8px', color:'#fff', fontSize:'11px', resize:'none', outline:'none', boxSizing:'border-box', opacity: activeChartMode === 'diagnosis' && diagnosisIsLocked ? 0.6 : 1 }}/>
                                          </div>
                                        </>
                                      )}

                                      {/* Status pills — only for Real Work mode after Work is clicked */}
                                      {activeChartMode === 'realwork' && !!workForDiagnosis && (
                                        <div style={{ display:'flex', gap:'5px' }}>
                                          {[
                                            {v:'3',label:lang==='fr'?'Complété':'Completed',color:'#10b981'},
                                            {v:'2',label:lang==='fr'?'En Attente':'Pending',color:'#3b82f6'}
                                          ].map(st=>(
                                            <button key={st.v} type="button" onClick={()=>setDentalForm(p=>({...p,StatusID:st.v}))}
                                              style={{ flex:1, padding:'5px', borderRadius:'7px', border:`1px solid ${(dentalForm.StatusID||'3')===st.v?st.color+'88':'rgba(255,255,255,0.08)'}`, background:(dentalForm.StatusID||'3')===st.v?st.color+'1a':'rgba(255,255,255,0.02)', color:(dentalForm.StatusID||'3')===st.v?st.color:'#64748b', fontSize:'9.5px', fontWeight:600, cursor:'pointer', transition:'all 0.12s' }}>
                                              {st.label}
                                            </button>
                                          ))}
                                        </div>
                                      )}

                                      {/* Lab Request toggle button & inputs — only for Real Work mode after Work is clicked */}
                                      {activeChartMode === 'realwork' && !!workForDiagnosis && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                          <button type="button"
                                            onClick={()=>{ const _t=editingRealWorkId?(dentalRecords.treatments||[]).find(t=>t.Real_WorkID===editingRealWorkId):null; console.log('LAB FROM REALWORK CLICKED',editingRealWorkId||'new-unsaved'); if(_t){setLabReturnContext({tab:'chart'});setActiveWorkspaceTab('prescriptions');handleEditLabClick(_t);}else{alert(lang==='fr'?`Enregistrez l'acte d'abord pour ajouter une demande labo`:'Save the treatment first, then add a Lab Request.');} }}
                                            style={{
                                              width: '100%',
                                              background: showStagedLabFields ? 'rgba(168,85,247,0.18)' : 'rgba(255,255,255,0.03)',
                                              border: `1px solid ${showStagedLabFields ? 'rgba(168,85,247,0.4)' : 'rgba(255,255,255,0.08)'}`,
                                              borderRadius: '8px',
                                              color: showStagedLabFields ? '#c084fc' : '#94a3b8',
                                              padding: '7px 10px',
                                              fontSize: '11px',
                                              fontWeight: 600,
                                              cursor: 'pointer',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              gap: '6px',
                                              transition: 'all 0.15s'
                                            }}
                                            onMouseEnter={e => {
                                              if (!showStagedLabFields) {
                                                e.currentTarget.style.borderColor = 'rgba(168,85,247,0.3)';
                                                e.currentTarget.style.background = 'rgba(168,85,247,0.06)';
                                              }
                                            }}
                                            onMouseLeave={e => {
                                              if (!showStagedLabFields) {
                                                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                                                e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                                              }
                                            }}
                                          >
                                            <Activity size={12} color="#a855f7" />
                                            {lang === 'fr' ? 'Demande de Labo' : 'Lab Request'}
                                          </button>

                                          {showStagedLabFields && (
                                            <div style={{
                                              display: 'flex',
                                              flexDirection: 'column',
                                              gap: '8px',
                                              padding: '10px',
                                              borderRadius: '8px',
                                              background: 'rgba(168, 85, 247, 0.03)',
                                              border: '1px solid rgba(168, 85, 247, 0.12)'
                                            }}>
                                              <div>
                                                <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '3px' }}>
                                                  {lang === 'fr' ? 'Laboratoire *' : 'Laboratory *'}
                                                </span>
                                                <select value={stagedLabForm.LabID} onChange={e => setStagedLabForm(p => ({ ...p, LabID: e.target.value }))}
                                                  style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '4px 6px', color: stagedLabForm.LabID ? '#f1f5f9' : '#475569', fontSize: '10.5px', outline: 'none', cursor: 'pointer', boxSizing: 'border-box' }}>
                                                  <option value="">{lang === 'fr' ? 'Choisir...' : 'Select lab...'}</option>
                                                  {labs.map(l => <option key={l.LabID} value={l.LabID}>{l.Name}</option>)}
                                                </select>
                                              </div>

                                              <div>
                                                <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '3px' }}>
                                                  {lang === 'fr' ? 'Matériau *' : 'Material *'}
                                                </span>
                                                <select value={stagedLabForm.Type_Of_MaterialID} onChange={e => setStagedLabForm(p => ({ ...p, Type_Of_MaterialID: e.target.value }))}
                                                  style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '4px 6px', color: stagedLabForm.Type_Of_MaterialID ? '#f1f5f9' : '#475569', fontSize: '10.5px', outline: 'none', cursor: 'pointer', boxSizing: 'border-box' }}>
                                                  <option value="">{lang === 'fr' ? 'Choisir...' : 'Select material...'}</option>
                                                  {materials.map(m => <option key={m.Type_Of_MaterialID} value={m.Type_Of_MaterialID}>{m.Name}</option>)}
                                                </select>
                                              </div>

                                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                                                <div>
                                                  <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '3px' }}>
                                                    {lang === 'fr' ? 'Envoyé' : 'Sent'}
                                                  </span>
                                                  <input type="date" value={stagedLabForm.SendAt || ''} onChange={e => setStagedLabForm(p => ({ ...p, SendAt: e.target.value }))}
                                                    style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '4px 5px', color: '#f1f5f9', fontSize: '10px', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
                                                </div>
                                                <div>
                                                  <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '3px' }}>
                                                    {lang === 'fr' ? 'Reçu' : 'Received'}
                                                  </span>
                                                  <input type="date" value={stagedLabForm.ReceivedAt || ''} onChange={e => setStagedLabForm(p => ({ ...p, ReceivedAt: e.target.value }))}
                                                    style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '4px 5px', color: '#f1f5f9', fontSize: '10px', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
                                                </div>
                                              </div>

                                              <div>
                                                <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '4px' }}>{lang==='fr'?'Statut':'Status'}</span>
                                                <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                                                  {['Pending', 'Sent', 'In Progress', 'Received', 'Completed'].map(s => (
                                                    <button key={s} type="button" onClick={() => setStagedLabForm(p => ({ ...p, Status: s }))}
                                                      style={{ padding: '2px 4px', borderRadius: '4px', border: `1px solid ${stagedLabForm.Status === s ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.07)'}`, background: stagedLabForm.Status === s ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.02)', color: stagedLabForm.Status === s ? '#c084fc' : '#64748b', fontSize: '9px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.1s' }}>
                                                      {s}
                                                    </button>
                                                  ))}
                                                </div>
                                              </div>

                                              <div>
                                                <span style={{ fontSize: '9px', color: '#a855f7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '3px' }}>Notes</span>
                                                <textarea value={stagedLabForm.Note} onChange={e => setStagedLabForm(p => ({ ...p, Note: e.target.value }))}
                                                  placeholder={lang === 'fr' ? 'Notes du labo...' : 'Lab notes...'}
                                                  style={{ width: '100%', height: '32px', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', padding: '4px 6px', color: '#fff', fontSize: '10.5px', resize: 'none', outline: 'none', boxSizing: 'border-box' }} />
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      )}

                                      {/* Action button — mode-specific */}
                                      {activeChartMode === 'diagnosis' && (
                                        <>
                                          {diagnosisIsLocked ? (
                                            <div style={{ display:'flex', alignItems:'center', gap:'6px', padding:'8px 10px', borderRadius:'8px', background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.25)' }}>
                                              <Lock size={11} color="#f59e0b"/>
                                              <span style={{ fontSize:'10.5px', color:'#fcd34d', fontWeight:600 }}>
                                                {lang==='fr'?'Ce diagnostic est verrouillé — acte déjà complété.':'This diagnosis is locked — work already completed.'}
                                              </span>
                                            </div>
                                          ) : (
                                            <>
                                              {diagValidationError && (
                                                <div style={{ fontSize:'11.5px', color:'#f87171', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:'7px', padding:'6px 10px', display:'flex', alignItems:'center', gap:'5px' }}>
                                                  <AlertTriangle size={11}/> {diagValidationError}
                                                </div>
                                              )}
                                              {!isSecretary && (
                                              <div style={{ display:'flex', gap:'5px' }}>
                                                <button type="button" onClick={()=>handleAddDiagnosisSubmit()} disabled={diagSaving}
                                                  style={{ flex:1, background:'linear-gradient(135deg,#dc2626,#ef4444)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:diagSaving?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', boxShadow:'0 2px 10px rgba(239,68,68,0.25)', opacity:diagSaving?0.7:1 }}>
                                                  <Plus size={13}/>{diagSaving
                                                    ? (lang==='fr'?'Enregistrement...':'Saving...')
                                                    : editingDiagnosisId
                                                      ? (lang==='fr'?'Mettre à jour':'Update Diagnosis')
                                                      : (lang==='fr'?'Enregistrer Diagnostic':'Save Diagnosis')}
                                                </button>
                                                {!!editingDiagnosisId && (
                                                  <button type="button" onClick={() => handleDeleteDiagnosis(editingDiagnosisId)} disabled={diagSaving}
                                                    style={{ background:'rgba(239,68,68,0.07)', border:'1px solid rgba(239,68,68,0.2)', borderRadius:'9px', color:'#ef4444', padding:'9px 12px', fontSize:'11px', fontWeight:600, cursor:diagSaving?'not-allowed':'pointer', display:'flex', alignItems:'center', gap:'4px', opacity:diagSaving?0.5:1 }}>
                                                    <Trash2 size={12}/>{lang==='fr'?'Supprimer':'Delete'}
                                                  </button>
                                                )}
                                              </div>
                                              )}
                                            </>
                                          )}
                                        </>
                                      )}
                                      {activeChartMode === 'realwork' && !!workForDiagnosis && (
                                        <div style={{ display:'flex', flexDirection:'column', gap:'5px' }}>
                                          {treatValidationError && (
                                            <div style={{ fontSize:'11.5px', color:'#f87171', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:'7px', padding:'6px 10px', display:'flex', alignItems:'center', gap:'5px' }}>
                                              <AlertTriangle size={11}/> {treatValidationError}
                                            </div>
                                          )}
                                          {!isSecretary && (
                                          <div style={{ display:'flex', gap:'5px' }}>
                                            <button type="button" onClick={()=>handleAddTreatmentSubmit()}
                                              style={{ flex:1, background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'4px', boxShadow:'0 2px 10px rgba(59,130,246,0.25)' }}>
                                              <Plus size={13}/>{lang==='fr'?'Enregistrer Acte':'Save Real Work'}
                                            </button>
                                          </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {/* Col 2: Records — active */}
                                <div style={{ padding:'16px', borderRight:'1px solid rgba(255,255,255,0.05)', overflowY:'auto', maxHeight:'420px' }} className="scroll-custom">
                                  <span style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'10px' }}>
                                    {lang==='fr'?'Enregistrements':'Records'}
                                  </span>

                                  {/* Diagnoses — hide those belonging to a restored (Status=0) DiagnosesPatient */}
                                  {dentalRecords.diagnoses.filter(d => {
                                    if (d.ToothNumber !== popupTooth.tooth) return false;
                                    const ownerDp = diagnosesPatientList.find(dp =>
                                      (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
                                    );
                                    return ownerDp && Number(ownerDp.Status) === 1;
                                  }).map(d=>{
                                    return (
                                      <div key={d.DiagnosisID}
                                        style={{ display:'flex', alignItems:'flex-start', gap:'8px', padding:'7px 8px', borderRadius:'8px', background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.1)', marginBottom:'6px', transition: 'all 0.2s' }}>
                                        <span style={{ flexShrink:0, marginTop:'1px' }}>{getDiagnosisIcon(d.DiagnosisName||'')}</span>
                                        <div style={{ flex:1, minWidth:0 }}>
                                          {/* Tooth + Side context badges */}
                                          <div style={{ display:'flex', gap:'4px', flexWrap:'wrap', marginBottom:'3px' }}>
                                            <span style={{ fontSize:'9px', background:'rgba(56,189,248,0.12)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.22)', padding:'1px 5px', borderRadius:'4px', fontWeight:700, flexShrink:0 }}>
                                              {getToothDisplayName(d.ToothNumber)}
                                            </span>
                                            {d.SideNumber ? (
                                              <span style={{ fontSize:'9px', background:'rgba(168,85,247,0.12)', color:'#c084fc', border:'1px solid rgba(168,85,247,0.22)', padding:'1px 5px', borderRadius:'4px', fontWeight:700, flexShrink:0 }}>
                                                {getSurfaceName(d.SideNumber)}
                                              </span>
                                            ) : (
                                              <span style={{ fontSize:'9px', background:'rgba(100,116,139,0.1)', color:'#64748b', border:'1px solid rgba(100,116,139,0.2)', padding:'1px 5px', borderRadius:'4px', fontWeight:600, flexShrink:0 }}>
                                                {lang==='fr'?'Entière':'Whole'}
                                              </span>
                                            )}
                                          </div>
                                          <span style={{ fontSize:'12px', fontWeight:600, color:'#fca5a5', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{d.DiagnosisName||'Diagnosis'}</span>
                                          {d.ServiceName && (
                                            <span style={{ display:'flex', alignItems:'center', gap:'3px', fontSize:'10.5px', color:'#38bdf8', marginTop:'2px' }}>
                                              <Target size={9} color="#38bdf8"/>
                                              {lang === 'fr' ? 'Proposé' : 'Proposed'}: <strong style={{ color:'#93c5fd' }}>{d.ServiceName}</strong>
                                            </span>
                                          )}
                                          {d.Note && <span style={{ display:'block', fontSize:'10px', color:'#94a3b8', fontStyle:'italic', marginTop:'1px' }}>📝 {d.Note}</span>}
                                          
                                          {/* Associated Photos */}
                                          {(() => {
                                            const matchingPhotos = (dentalRecords.photos || []).filter(ph => ph.DiagnosisID === d.DiagnosisID);
                                            return matchingPhotos.length > 0 && (
                                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                                                {matchingPhotos.map(photo => {
                                                  const photoUrl = `${BACKEND_URL}${photo.Path?.replace(/\\/g, '/')}`;
                                                  return (
                                                    <div key={photo.PhotoID}
                                                      style={{ width: '36px', height: '36px', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', overflow: 'hidden', cursor: 'pointer' }}
                                                      onClick={() => setLightboxPhoto(photoUrl)}>
                                                      <img src={photoUrl} alt="Diagnosis" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            );
                                          })()}

                                          <div style={{ display:'flex', gap:'8px', alignItems:'center', marginTop:'4px', flexWrap:'wrap' }}>
                                            <span style={{ fontSize:'10px', color:'#64748b' }}>{new Date(d.Date).toLocaleDateString()}</span>
                                            {d.Price != null && Number(d.Price) > 0 && <span style={{ fontSize:'10px', color:'#fbbf24', fontWeight:600 }}>{Number(d.Price).toFixed(0)} Dhs</span>}
                                          </div>
                                        </div>
                                        <div style={{ display:'flex', flexDirection:'column', gap:'4px', flexShrink:0, alignItems:'flex-end' }}>
                                          {!isSecretary && activeChartMode === 'realwork' && d.ServicesID && ((!diagHasCompletedWork(d) && !diagHasSiblingCompletedWork(d)) || diagHasPendingWork(d)) && (
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                const srv = servicesCatalog.find(s => String(s.ServicesID) === String(d.ServicesID));
                                                setDentalForm(p => ({ ...p, ServicesID: String(d.ServicesID), Price: srv?.Price || '' }));
                                                setProposedServiceId(String(d.ServicesID));
                                                setWorkForDiagnosis({ ToothNumber: d.ToothNumber, SideNumber: d.SideNumber, DiagnosisName: d.DiagnosisName });
                                                setDiagSyncRef({ diagnosisId: d.DiagnosisID, originalServicesID: String(d.ServicesID) });
                                                const ownerDP = diagnosesPatientList.find(dp =>
                                                  (dp.diagnoses || []).some(dd => Number(dd.DiagnosisID) === Number(d.DiagnosisID))
                                                );
                                                setActiveWorkDPId(ownerDP?.DiagnosesPatientID ?? null);
                                                console.log('[WORK-CLICK] diagnosisId:', d.DiagnosisID, 'ownerDP.DiagnosesPatientID:', ownerDP?.DiagnosesPatientID ?? null, 'allDPs:', JSON.stringify(diagnosesPatientList.map(dp=>({dpId:dp.DiagnosesPatientID,status:dp.Status,diagIds:(dp.diagnoses||[]).map(dd=>dd.DiagnosisID)}))));
                                                if (srv?.CategoryID) setSelectedServiceCategory(srv.CategoryID);
                                                // Auto-select all sides with the same diagnosis + service on this tooth
                                                const matching = dentalRecords.diagnoses.filter(
                                                  diag => diag.ToothNumber === popupTooth.tooth &&
                                                          diag.DiagnosisName === d.DiagnosisName &&
                                                          String(diag.ServicesID) === String(d.ServicesID)
                                                );
                                                const autoSides = matching
                                                  .map(diag => ({ tooth: popupTooth.tooth, surface: diag.SideNumber || null }))
                                                  .filter((item, idx, arr) =>
                                                    arr.findIndex(a => a.tooth === item.tooth && a.surface === item.surface) === idx
                                                  );
                                                setSelectedTeeth(autoSides.length > 0 ? autoSides : [{ tooth: popupTooth.tooth, surface: d.SideNumber || null }]);
                                                // Detect existing pending treatments for this diagnosis and pre-fill form
                                                const pendingTreatments = dentalRecords.treatments.filter(t =>
                                                  t.ToothNumber === d.ToothNumber &&
                                                  String(t.ServicesID) === String(d.ServicesID) &&
                                                  t.StatusID !== 3
                                                );
                                                const primaryPending = pendingTreatments.find(t =>
                                                  d.SideNumber == null ? true : t.SideNumber === d.SideNumber
                                                ) || pendingTreatments[0] || null;
                                                if (primaryPending) {
                                                  setDentalForm(p => ({
                                                    ...p,
                                                    ServicesID: primaryPending.ServicesID != null ? String(primaryPending.ServicesID) : p.ServicesID,
                                                    StatusID: String(primaryPending.StatusID || 2),
                                                    Note: primaryPending.Note || '',
                                                  }));
                                                  setEditingRealWorkId(primaryPending.Real_WorkID);
                                                  setGroupedPendingRealWorkIds(pendingTreatments.map(t => ({ realWorkId: t.Real_WorkID, surface: t.SideNumber ?? null })));
                                                } else {
                                                  setDentalForm(p => ({ ...p, StatusID: '3', Note: '' }));
                                                  setEditingRealWorkId(null);
                                                  setGroupedPendingRealWorkIds([]);
                                                }
                                              }}
                                              style={{ background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'6px', color:'#fff', padding:'3px 8px', fontSize:'10px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', gap:'3px', whiteSpace:'nowrap', boxShadow:'0 2px 8px rgba(59,130,246,0.3)' }}>
                                              <Target size={10}/>{lang==='fr'?'Traiter':'Work'}
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}

                                  {/* Treatments in Real Work mode — active (full controls) + historical (green, read-only) */}
                                  {activeChartMode !== 'diagnosis' && (() => {
                                    const allToothTrts = dentalRecords.treatments.filter(t => t.ToothNumber === popupTooth.tooth);
                                    const activeTrts   = allToothTrts.filter(t => isTreatmentActive(t));
                                    const histTrts     = allToothTrts.filter(t => !isTreatmentActive(t));
                                    return (
                                      <>
                                        {/* — Active treatments (editable) — */}
                                        {activeTrts.map(t => {
                                          const toothSessions = (dentalRecords.sessions||[]).filter(s => s.Real_WorkID === t.Real_WorkID);
                                          const labWork = (dentalRecords.labWorks||[]).find(lw => lw.Real_WorkID === t.Real_WorkID);
                                          const labStatusColor = labWork ? (
                                            labWork.LabStatus==='Completed' ? '#10b981' :
                                            labWork.LabStatus==='Received'  ? '#e2e8f0' :
                                            labWork.LabStatus==='In Progress' ? '#a855f7' :
                                            labWork.LabStatus==='Sent'     ? '#a855f7' : '#ef4444'
                                          ) : null;
                                          return (
                                            <div key={t.Real_WorkID} style={{ marginBottom:'8px' }}>
                                              <div style={{ display:'flex', alignItems:'flex-start', gap:'8px', padding:'7px 8px', borderRadius:'8px', background:'rgba(59,130,246,0.05)', border:'1px solid rgba(59,130,246,0.1)', transition:'all 0.2s' }}>
                                                <span style={{ flexShrink:0, marginTop:'1px' }}>{getServiceIcon(t.ServiceName||'')}</span>
                                                <div style={{ flex:1, minWidth:0 }}>
                                                  <div style={{ display:'flex', alignItems:'center', gap:'5px', flexWrap:'wrap' }}>
                                                    <span style={{ fontSize:'12px', fontWeight:600, color:'#93c5fd', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.ServiceName||'Treatment'}</span>
                                                    <span style={{ fontSize:'9px', background:t.StatusID===1?'rgba(234,179,8,0.15)':'rgba(16,185,129,0.15)', color:t.StatusID===1?'#eab308':'#10b981', border:`1px solid ${t.StatusID===1?'rgba(234,179,8,0.25)':'rgba(16,185,129,0.25)'}`, padding:'1px 4px', borderRadius:'4px', fontWeight:600, flexShrink:0 }}>
                                                      {t.StatusID===1?(lang==='fr'?'Planifié':'Planned'):(lang==='fr'?'Complété':'Done')}
                                                    </span>
                                                  </div>
                                                  <div style={{ display:'flex', gap:'8px', alignItems:'center', marginTop:'2px', flexWrap:'wrap' }}>
                                                    <span style={{ fontSize:'10px', color:'#64748b' }}>{new Date(t.CreatedAt).toLocaleDateString()}</span>
                                                    {t.ServicePrice != null && Number(t.ServicePrice) > 0 && <span style={{ fontSize:'10px', color:'#fbbf24', fontWeight:600 }}>{Number(t.ServicePrice).toFixed(0)} Dhs</span>}
                                                  </div>
                                                </div>
                                                {!isSecretary && <button onClick={(e)=>{ e.stopPropagation(); handleDeleteTreatment(t.Real_WorkID); }} style={{ background:'transparent', border:'none', color:'#ef4444', cursor:'pointer', padding:'2px', flexShrink:0 }}><Trash2 size={12}/></button>}
                                              </div>
                                              {toothSessions.length > 0 && (
                                                <div style={{ marginLeft:'12px', marginTop:'4px', paddingLeft:'8px', borderLeft:'2px solid rgba(56,189,248,0.2)' }}>
                                                  <div style={{ fontSize:'9.5px', color:'#475569', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.3px', marginBottom:'3px' }}>
                                                    {toothSessions.length} Session{toothSessions.length>1?'s':''}
                                                  </div>
                                                  {toothSessions.map(s=>(
                                                    <div key={s.TretSessionsId} style={{ display:'flex', alignItems:'center', gap:'5px', marginBottom:'2px' }}>
                                                      <span style={{ width:'5px', height:'5px', borderRadius:'50%', background:'#38bdf8', flexShrink:0, display:'inline-block' }}/>
                                                      <span style={{ fontSize:'10px', color:'#64748b' }}>
                                                        #{s.SessionNumber} · {new Date(s.SessionDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                                                        {s.SessionPrice && Number(s.SessionPrice)>0 && <span style={{ color:'#fbbf24', marginLeft:'4px' }}>{Number(s.SessionPrice).toFixed(0)} Dhs</span>}
                                                      </span>
                                                    </div>
                                                  ))}
                                                </div>
                                              )}
                                              {/* After photos for active treatment */}
                                              {(() => {
                                                const rwPhotos = (dentalRecords.photos||[]).filter(ph => ph.Real_WorkID === t.Real_WorkID);
                                                if (!rwPhotos.length) return null;
                                                return (
                                                  <div style={{ marginLeft:'12px', marginTop:'4px' }}>
                                                    <div style={{ fontSize:'9px', color:'#22c55e', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.3px', marginBottom:'3px' }}>After</div>
                                                    <div style={{ display:'flex', gap:'4px', flexWrap:'wrap' }}>
                                                      {rwPhotos.map(ph => {
                                                        const url = `${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`;
                                                        return (
                                                          <div key={ph.PhotoID} style={{ position:'relative', width:'36px', height:'36px', borderRadius:'5px', overflow:'hidden', border:'1px solid rgba(34,197,94,0.3)' }}>
                                                            <img src={url} alt="After" style={{ width:'100%', height:'100%', objectFit:'cover', cursor:'pointer' }} onClick={()=>setLightboxPhoto(url)}/>
                                                            <button type="button" onClick={()=>handlePhotoDelete(ph.PhotoID)}
                                                              style={{ position:'absolute', top:'1px', right:'1px', width:'13px', height:'13px', borderRadius:'50%', background:'rgba(239,68,68,0.85)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', padding:0 }}>
                                                              <X size={7} color="#fff"/>
                                                            </button>
                                                          </div>
                                                        );
                                                      })}
                                                    </div>
                                                  </div>
                                                );
                                              })()}
                                              {labWork ? (
                                                <div style={{ marginLeft:'12px', marginTop:'4px', background:'rgba(168,85,247,0.05)', border:'1px solid rgba(168,85,247,0.15)', borderRadius:'7px', padding:'6px 8px' }}>
                                                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'3px' }}>
                                                    <div style={{ display:'flex', alignItems:'center', gap:'4px' }}>
                                                      <Activity size={10} color="#a855f7"/>
                                                      <span style={{ fontSize:'10px', fontWeight:700, color:'#c084fc', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'90px' }}>{labWork.LabName||'Lab'}</span>
                                                    </div>
                                                    <span style={{ fontSize:'9px', padding:'2px 5px', borderRadius:'4px', background:`${labStatusColor}22`, color:labStatusColor, border:`1px solid ${labStatusColor}44`, fontWeight:600, flexShrink:0 }}>
                                                      {labWork.LabStatus||'Pending'}
                                                    </span>
                                                  </div>
                                                  <div style={{ fontSize:'10px', color:'#64748b', lineHeight:1.6 }}>
                                                    {labWork.MaterialName && <span style={{ display:'block' }}>{labWork.MaterialName}{labWork.MaterialCode?` (${labWork.MaterialCode})`:''}</span>}
                                                    {labWork.SendAt && <span style={{ display:'block' }}>Sent: {new Date(labWork.SendAt).toLocaleDateString()}</span>}
                                                    {labWork.ReceivedAt && <span style={{ display:'block', color:'#38bdf8' }}>Received: {new Date(labWork.ReceivedAt).toLocaleDateString()}</span>}
                                                    {labWork.LabNote && <span style={{ display:'block', fontStyle:'italic', color:'#475569', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{labWork.LabNote}</span>}
                                                  </div>
                                                  <button type="button"
                                                    onClick={(e)=>{ e.stopPropagation(); setLabReturnContext({tab:'chart'}); setActiveWorkspaceTab('prescriptions'); handleEditLabClick(t); }}
                                                    style={{ marginTop:'5px', background:'transparent', border:'1px solid rgba(168,85,247,0.25)', borderRadius:'5px', color:'#a855f7', fontSize:'9.5px', fontWeight:600, padding:'3px 7px', cursor:'pointer', display:'flex', alignItems:'center', gap:'3px' }}
                                                    onMouseEnter={e=>{e.currentTarget.style.background='rgba(168,85,247,0.1)';}}
                                                    onMouseLeave={e=>{e.currentTarget.style.background='transparent';}}>
                                                    <Activity size={9}/>{lang==='fr'?'Gérer Lab':'Manage Lab'}
                                                  </button>
                                                </div>
                                              ) : (
                                                <div style={{ marginLeft:'12px', marginTop:'4px' }}>
                                                  <button type="button"
                                                    onClick={(e)=>{ e.stopPropagation(); setLabReturnContext({tab:'chart'}); setActiveWorkspaceTab('prescriptions'); handleEditLabClick(t); }}
                                                    style={{ background:'transparent', border:'1px dashed rgba(168,85,247,0.25)', borderRadius:'6px', color:'#6b7280', fontSize:'9.5px', fontWeight:600, padding:'3px 8px', cursor:'pointer', display:'flex', alignItems:'center', gap:'3px', transition:'all 0.15s' }}
                                                    onMouseEnter={e=>{ e.currentTarget.style.borderColor='rgba(168,85,247,0.5)'; e.currentTarget.style.color='#a855f7'; }}
                                                    onMouseLeave={e=>{ e.currentTarget.style.borderColor='rgba(168,85,247,0.25)'; e.currentTarget.style.color='#6b7280'; }}>
                                                    <Send size={9}/>{lang==='fr'?'Envoyer au Lab':'Send to Lab'}
                                                  </button>
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}

                                        {/* — Historical treatments (completed / archived) — green, read-only — */}
                                        {histTrts.length > 0 && (
                                          <>
                                            {activeTrts.length > 0 && (
                                              <div style={{ display:'flex', alignItems:'center', gap:'6px', margin:'6px 0' }}>
                                                <div style={{ flex:1, height:'1px', background:'rgba(34,197,94,0.15)' }}/>
                                                <span style={{ fontSize:'8px', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', color:'#16a34a' }}>
                                                  {lang==='fr'?'Historique':'History'}
                                                </span>
                                                <div style={{ flex:1, height:'1px', background:'rgba(34,197,94,0.15)' }}/>
                                              </div>
                                            )}
                                            {histTrts.map(t => {
                                              const histSessions = (dentalRecords.sessions||[]).filter(s => s.Real_WorkID === t.Real_WorkID);
                                              const isCompleted  = t.StatusID === 3;
                                              return (
                                                <div key={t.Real_WorkID} style={{ marginBottom:'6px', pointerEvents:'none', userSelect:'none' }}>
                                                  <div style={{ display:'flex', alignItems:'flex-start', gap:'8px', padding:'7px 8px', borderRadius:'8px', background:'rgba(34,197,94,0.04)', border:'1px solid rgba(34,197,94,0.18)' }}>
                                                    <span style={{ flexShrink:0, marginTop:'1px', opacity:0.6 }}>{getServiceIcon(t.ServiceName||'')}</span>
                                                    <div style={{ flex:1, minWidth:0 }}>
                                                      <div style={{ display:'flex', alignItems:'center', gap:'5px', flexWrap:'wrap' }}>
                                                        <span style={{ fontSize:'12px', fontWeight:600, color:'#4ade80', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{t.ServiceName||'Treatment'}</span>
                                                        <span style={{ fontSize:'8px', fontWeight:700, background:'rgba(34,197,94,0.12)', color:'#22c55e', border:'1px solid rgba(34,197,94,0.25)', padding:'1px 5px', borderRadius:'4px', flexShrink:0 }}>
                                                          {isCompleted ? (lang==='fr'?'Complété':'Completed') : (lang==='fr'?'Archivé':'Archived')}
                                                        </span>
                                                        <span style={{ fontSize:'8px', fontWeight:600, color:'#374151', background:'rgba(55,65,81,0.15)', border:'1px solid rgba(55,65,81,0.2)', padding:'1px 5px', borderRadius:'4px', flexShrink:0 }}>
                                                          {lang==='fr'?'Lecture seule':'Read-only'}
                                                        </span>
                                                      </div>
                                                      <div style={{ fontSize:'10px', color:'#6ee7b7', fontWeight:500, marginTop:'2px' }}>
                                                        {getToothDisplayName(t.ToothNumber)}{t.SideNumber ? ` — ${getSurfaceName(t.SideNumber).replace(/ \([A-Z]\)/,'')}` : ` — ${lang==='fr'?'Entière':'Full'}`}
                                                      </div>
                                                      <div style={{ display:'flex', gap:'8px', alignItems:'center', marginTop:'2px', flexWrap:'wrap' }}>
                                                        <span style={{ fontSize:'10px', color:'#4b5563' }}>{new Date(t.CreatedAt).toLocaleDateString()}</span>
                                                        {t.ServicePrice != null && Number(t.ServicePrice) > 0 && <span style={{ fontSize:'10px', color:'#a16207', fontWeight:600 }}>{Number(t.ServicePrice).toFixed(0)} Dhs</span>}
                                                      </div>
                                                    </div>
                                                  </div>
                                                  {histSessions.length > 0 && (
                                                    <div style={{ marginLeft:'12px', marginTop:'4px', paddingLeft:'8px', borderLeft:'2px solid rgba(34,197,94,0.2)' }}>
                                                      <div style={{ fontSize:'9px', color:'#374151', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.3px', marginBottom:'3px' }}>
                                                        {histSessions.length} Session{histSessions.length>1?'s':''}
                                                      </div>
                                                      {histSessions.map(s=>(
                                                        <div key={s.TretSessionsId} style={{ display:'flex', alignItems:'center', gap:'5px', marginBottom:'2px' }}>
                                                          <span style={{ width:'5px', height:'5px', borderRadius:'50%', background:'rgba(34,197,94,0.4)', flexShrink:0, display:'inline-block' }}/>
                                                          <span style={{ fontSize:'10px', color:'#4b5563' }}>
                                                            #{s.SessionNumber} · {new Date(s.SessionDate).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                                                            {s.SessionPrice && Number(s.SessionPrice)>0 && <span style={{ color:'#a16207', marginLeft:'4px' }}>{Number(s.SessionPrice).toFixed(0)} Dhs</span>}
                                                          </span>
                                                        </div>
                                                      ))}
                                                    </div>
                                                  )}
                                                  {/* Before/After photos for historical treatment */}
                                                  {(() => {
                                                    const afterPhotos = (dentalRecords.photos||[]).filter(ph => ph.Real_WorkID === t.Real_WorkID);
                                                    const _tDP = t.DiagnosesPatientID
                                                      ? diagnosesPatientList.find(dp => Number(dp.DiagnosesPatientID) === Number(t.DiagnosesPatientID))
                                                      : null;
                                                    const _tDPDiagIds = _tDP
                                                      ? (_tDP.diagnoses || [])
                                                          .map(dd => Number(dd.DiagnosisID))
                                                          .filter(diagId => {
                                                            const fd = dentalRecords.diagnoses.find(d => Number(d.DiagnosisID) === diagId);
                                                            if (!fd) return true;
                                                            return fd.ToothNumber === t.ToothNumber &&
                                                              (t.SideNumber == null || fd.SideNumber == null || fd.SideNumber === t.SideNumber);
                                                          })
                                                      : [];
                                                    const beforePhotos = _tDPDiagIds.length > 0
                                                      ? (dentalRecords.photos||[]).filter(ph => ph.DiagnosisID != null && _tDPDiagIds.includes(Number(ph.DiagnosisID)))
                                                      : [];
                                                    if (!afterPhotos.length && !beforePhotos.length) return null;
                                                    return (
                                                      <div style={{ marginLeft:'12px', marginTop:'4px', display:'flex', flexDirection:'column', gap:'4px', pointerEvents:'auto' }}>
                                                        {beforePhotos.length > 0 && (
                                                          <div>
                                                            <div style={{ fontSize:'9px', color:'#ef4444', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.3px', marginBottom:'3px' }}>Before</div>
                                                            <div style={{ display:'flex', gap:'4px', flexWrap:'wrap' }}>
                                                              {beforePhotos.map(ph => {
                                                                const url = `${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`;
                                                                return (
                                                                  <div key={ph.PhotoID} style={{ width:'36px', height:'36px', borderRadius:'5px', overflow:'hidden', border:'1px solid rgba(239,68,68,0.3)', cursor:'pointer' }} onClick={()=>setLightboxPhoto(url)}>
                                                                    <img src={url} alt="Before" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                                                                  </div>
                                                                );
                                                              })}
                                                            </div>
                                                          </div>
                                                        )}
                                                        {afterPhotos.length > 0 && (
                                                          <div>
                                                            <div style={{ fontSize:'9px', color:'#22c55e', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.3px', marginBottom:'3px' }}>After</div>
                                                            <div style={{ display:'flex', gap:'4px', flexWrap:'wrap' }}>
                                                              {afterPhotos.map(ph => {
                                                                const url = `${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`;
                                                                return (
                                                                  <div key={ph.PhotoID} style={{ width:'36px', height:'36px', borderRadius:'5px', overflow:'hidden', border:'1px solid rgba(34,197,94,0.3)', cursor:'pointer' }} onClick={()=>setLightboxPhoto(url)}>
                                                                    <img src={url} alt="After" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                                                                  </div>
                                                                );
                                                              })}
                                                            </div>
                                                          </div>
                                                        )}
                                                      </div>
                                                    );
                                                  })()}
                                                  {(() => {
                                                    const _hw = (dentalRecords.labWorks||[]).find(lw => lw.Real_WorkID === t.Real_WorkID);
                                                    if (!_hw) return null;
                                                    const _hc = _hw.LabStatus==='Completed'?'#10b981':_hw.LabStatus==='Received'?'#e2e8f0':_hw.LabStatus==='Sent'||_hw.LabStatus==='In Progress'?'#a855f7':'#ef4444';
                                                    return (
                                                      <div style={{ marginLeft:'12px', marginTop:'4px', background:'rgba(168,85,247,0.04)', border:'1px solid rgba(168,85,247,0.12)', borderRadius:'6px', padding:'5px 7px', display:'flex', flexDirection:'column', gap:'3px' }}>
                                                        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                                                          <span style={{ fontSize:'9.5px', fontWeight:700, color:'#a855f7', display:'flex', alignItems:'center', gap:'3px' }}><Activity size={9}/>{lang==='fr'?'Labo':'Lab'}</span>
                                                          <span style={{ fontSize:'8px', fontWeight:700, padding:'1px 5px', borderRadius:'4px', background:`${_hc}22`, color:_hc, border:`1px solid ${_hc}44` }}>{_hw.LabStatus||'Pending'}</span>
                                                        </div>
                                                        <div style={{ fontSize:'9.5px', color:'#64748b', lineHeight:1.5 }}>
                                                          {_hw.LabName && <span style={{ display:'block', color:'#94a3b8' }}>{_hw.LabName}</span>}
                                                          {_hw.MaterialName && <span style={{ display:'block' }}>{_hw.MaterialName}</span>}
                                                        </div>
                                                      </div>
                                                    );
                                                  })()}
                                                </div>
                                              );
                                            })}
                                          </>
                                        )}
                                      </>
                                    );
                                  })()}

                                  {/* Empty state */}
                                  {dentalRecords.diagnoses.filter(d=>{
                                    if(d.ToothNumber!==popupTooth.tooth)return false;
                                    const ownerDp=diagnosesPatientList.find(dp=>(dp.diagnoses||[]).some(dd=>Number(dd.DiagnosisID)===Number(d.DiagnosisID)));
                                    return !ownerDp||Number(ownerDp.Status)===1;
                                  }).length===0 &&
                                   (activeChartMode === 'diagnosis' || dentalRecords.treatments.filter(t=>t.ToothNumber===popupTooth.tooth && isTreatmentActive(t)).length===0) && (
                                    <span style={{ fontSize:'12px', color:'#475569', fontStyle:'italic' }}>{lang==='fr'?'Aucun enregistrement':'No records for this tooth'}</span>
                                  )}
                                </div>
                              </div>
                              </div>{/* end RIGHT section */}
                            </div>
                          )}

                          {/* â"€â"€ OLD Timeline (replaced by tooth detail above) â"€â"€ */}
                          {false && <div style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '14px', padding: '24px' }}>
                            <h3 style={{ margin: '0 0 20px 0', fontSize: '15px', fontWeight: 600, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                              <Clipboard size={16} style={{ color: '#38bdf8' }} />
                              {lang === 'fr' ? 'Dossier Clinique Actuel' : 'Current Clinical Record'}
                              <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 400 }}>({dentalRecords.diagnoses.length} {lang === 'fr' ? 'Diagnostics' : 'Diagnoses'}, {dentalRecords.treatments.length} {lang === 'fr' ? 'Traitements' : 'Treatments'})</span>
                            </h3>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                              
                              {/* Left sub-column: Diagnoses list */}
                              <div>
                                <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#ef4444', fontWeight: 600 }}>{lang === 'fr' ? 'Diagnostics Actifs' : 'Active Diagnoses'}</h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
                                  {dentalRecords.diagnoses.map(d => (
                                    <div key={d.DiagnosisID} style={{ background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.1)', borderRadius: '8px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <div>
                                        <span style={{ fontSize: '12px', color: '#f8fafc', fontWeight: 600 }}>{getToothDisplayName(d.ToothNumber)} {d.SideNumber ? `(${getSurfaceName(d.SideNumber)})` : ''}</span>
                                        <span style={{ fontSize: '12px', color: '#fca5a5', display: 'block', marginTop: '2px' }}>{d.DiagnosisName || 'Caries'} {d.ServiceName ? `· Recommends ${d.ServiceName}` : ''}</span>
                                        <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block', marginTop: '2px' }}>{new Date(d.Date).toLocaleDateString()}</span>
                                      </div>
                                      {!isSecretary && <button onClick={() => handleDeleteDiagnosis(d.DiagnosisID)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="Delete diagnosis"><Trash2 size={14} /></button>}
                                    </div>
                                  ))}
                                  {dentalRecords.diagnoses.length === 0 && (
                                    <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>{lang === 'fr' ? 'Aucun diagnostic actif' : 'No active diagnoses recorded'}</span>
                                  )}
                                </div>
                              </div>

                              {/* Right sub-column: Completed Treatments list */}
                              <div>
                                <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#3b82f6', fontWeight: 600 }}>{lang === 'fr' ? 'Traitements Effectués' : 'Completed Treatments'}</h4>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '250px', overflowY: 'auto' }}>
                                  {dentalRecords.treatments.map(t => (
                                    <div key={t.Real_WorkID} style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.1)', borderRadius: '8px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <div>
                                        <span style={{ fontSize: '12px', color: '#f8fafc', fontWeight: 600 }}>{getToothDisplayName(t.ToothNumber)} {t.SideNumber ? `(${getSurfaceName(t.SideNumber)})` : ''}</span>
                                        <span style={{ fontSize: '12px', color: '#93c5fd', display: 'block', marginTop: '2px' }}>{t.ServiceName || 'Treatment'} {t.Note ? `· ${t.Note}` : ''}</span>
                                        <span style={{ fontSize: '10.5px', color: '#64748b', display: 'block', marginTop: '2px' }}>{new Date(t.CreatedAt).toLocaleDateString()}</span>
                                      </div>
                                      {!isSecretary && <button onClick={() => handleDeleteTreatment(t.Real_WorkID)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }} title="Delete treatment"><Trash2 size={14} /></button>}
                                    </div>
                                  ))}
                                  {dentalRecords.treatments.length === 0 && (
                                    <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>{lang === 'fr' ? 'Aucun traitement effectué' : 'No completed treatments recorded'}</span>
                                  )}
                                </div>
                              </div>

                            </div>
                          </div>}

                          {/* old floating popup removed — replaced by inline tooth detail above */}
                          {false && <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ fontSize: '14px', color: '#f8fafc', fontWeight: 700 }}>Tooth {popupTooth.tooth}</span>
                                  <span style={{ fontSize: '11px', color: '#94a3b8' }}>{getSurfaceName(popupTooth.surface)}</span>
                                </div>
                                <button onClick={() => setPopupTooth(null)} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}>
                                  <X size={16} />
                                </button>
                              </div>

                              {/* Form tabs */}
                              <div style={{ display: 'flex', background: 'rgba(15,23,42,0.4)', borderRadius: '8px', padding: '2px', marginBottom: '16px' }}>
                                <button type="button" onClick={() => setDentalForm(prev => ({ ...prev, activeForm: 'diagnosis' }))} style={{ flex: 1, background: (!dentalForm.activeForm || dentalForm.activeForm === 'diagnosis') ? '#1e293b' : 'transparent', border: 'none', color: '#fff', fontSize: '11.5px', fontWeight: 600, padding: '6px', borderRadius: '6px', cursor: 'pointer' }}>
                                  {lang === 'fr' ? 'Diagnostic' : 'Diagnosis'}
                                </button>
                                <button type="button" onClick={() => setDentalForm(prev => ({ ...prev, activeForm: 'treatment' }))} style={{ flex: 1, background: dentalForm.activeForm === 'treatment' ? '#1e293b' : 'transparent', border: 'none', color: '#fff', fontSize: '11.5px', fontWeight: 600, padding: '6px', borderRadius: '6px', cursor: 'pointer' }}>
                                  {lang === 'fr' ? 'Traitement' : 'Treatment'}
                                </button>
                              </div>

                              {/* Case 1: Diagnosis Form */}
                              {(!dentalForm.activeForm || dentalForm.activeForm === 'diagnosis') && (
                                <form onSubmit={handleAddDiagnosisSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                  <div>
                                    <label style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px' }}>{lang === 'fr' ? 'Diagnostic' : 'Diagnosis Status'}</label>
                                    <select 
                                      required
                                      value={dentalForm.Status_Of_DiagnosisID}
                                      onChange={e => setDentalForm({ ...dentalForm, Status_Of_DiagnosisID: e.target.value })}
                                      style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px' }}
                                    >
                                      <option value="">{lang === 'fr' ? '-- Choisir --' : '-- Choose --'}</option>
                                      {diagnosesCatalog.map(d => (
                                        <option key={d.Status_Of_DiagnosisID} value={d.Status_Of_DiagnosisID}>{d.Name} ({d.Description})</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px' }}>{lang === 'fr' ? 'Traitement Recommandé' : 'Recommended Service (Optional)'}</label>
                                    <select 
                                      value={dentalForm.ServicesID}
                                      onChange={e => {
                                        const val = e.target.value;
                                        const srv = servicesCatalog.find(s => String(s.ServicesID) === String(val));
                                        setDentalForm({ ...dentalForm, ServicesID: val, Price: srv ? srv.Price : '' });
                                      }}
                                      style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px' }}
                                    >
                                      <option value="">{lang === 'fr' ? '-- Aucun --' : '-- None --'}</option>
                                      {servicesCatalog.map(s => (
                                        <option key={s.ServicesID} value={s.ServicesID}>{s.Name} (${s.Price})</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px' }}>{lang === 'fr' ? 'Prix Recommandé' : 'Recommended Price ($)'}</label>
                                    <input 
                                      type="number" 
                                      value={dentalForm.Price} 
                                      onChange={e => setDentalForm({ ...dentalForm, Price: e.target.value })}
                                      style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px' }}
                                    />
                                  </div>

                                  <button type="submit" style={{ background: '#ef4444', border: 'none', borderRadius: '8px', color: '#fff', padding: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: '0.2s', marginTop: '6px' }}>
                                    {lang === 'fr' ? 'Enregistrer le Diagnostic' : 'Log Active Diagnosis'}
                                  </button>
                                </form>
                              )}

                              {/* Case 2: Treatment Form */}
                              {dentalForm.activeForm === 'treatment' && (
                                <form onSubmit={handleAddTreatmentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                  <div>
                                    <label style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px' }}>{lang === 'fr' ? 'Traitement Effectué' : 'Service Performed'}</label>
                                    <select
                                      required
                                      value={dentalForm.ServicesID}
                                      onChange={e => {
                                        const newId = e.target.value;
                                        if (proposedServiceId && newId && newId !== proposedServiceId) {
                                          const srv = servicesCatalog.find(s => String(s.ServicesID) === String(newId));
                                          setChangeServiceConfirm({ newServicesID: newId, newPrice: srv?.Price || '' });
                                        } else {
                                          setDentalForm({ ...dentalForm, ServicesID: newId });
                                          if (!newId) setProposedServiceId(null);
                                        }
                                      }}
                                      style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px' }}
                                    >
                                      <option value="">{lang === 'fr' ? '-- Choisir --' : '-- Choose --'}</option>
                                      {servicesCatalog.map(s => (
                                        <option key={s.ServicesID} value={s.ServicesID}>{s.Name} (${s.Price})</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label style={{ display: 'block', fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '4px' }}>{lang === 'fr' ? 'Statut du Traitement' : 'Treatment Status'}</label>
                                    <select 
                                      value={dentalForm.StatusID || '3'}
                                      onChange={e => setDentalForm({ ...dentalForm, StatusID: e.target.value })}
                                      style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px' }}
                                    >
                                      <option value="3">{lang === 'fr' ? 'Complété (Réalisé)' : 'Completed'}</option>
                                      <option value="1">{lang === 'fr' ? 'Planifié' : 'Planned'}</option>
                                    </select>
                                  </div>

                                  <div>
                                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'4px' }}>
                                      <label style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase' }}>{lang === 'fr' ? 'Note Clinique' : 'Clinical Note / Description'}</label>
                                      {speechSupported && (
                                        <button type="button" onClick={() => startVoice('treatNote')}
                                          title={activeVoiceField === 'treatNote' ? (lang==='fr'?'Arrêter':'Stop recording') : (lang==='fr'?'Dicter une note':'Dictate note')}
                                          style={{ background:'none', border:'none', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center', opacity: activeVoiceField && activeVoiceField !== 'treatNote' ? 0.3 : 1 }}>
                                          {activeVoiceField === 'treatNote'
                                            ? <MicOff size={13} color="#ef4444"/>
                                            : <Mic size={13} color="#64748b"/>}
                                        </button>
                                      )}
                                    </div>
                                    <textarea
                                      value={dentalForm.Note}
                                      onChange={e => setDentalForm({ ...dentalForm, Note: e.target.value })}
                                      placeholder="Tooth restored with composite filling..."
                                      style={{ width: '100%', height: '60px', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px', color: '#fff', fontSize: '13px', resize: 'none' }}
                                    />
                                  </div>

                                  <button type="submit" style={{ background: '#3b82f6', border: 'none', borderRadius: '8px', color: '#fff', padding: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: '0.2s', marginTop: '6px' }}>
                                    {lang === 'fr' ? 'Enregistrer le Traitement' : 'Record Treatment'}
                                  </button>
                                </form>
                              )}

                              {/* Quick actions group */}
                              <div style={{ display: 'flex', gap: '8px', marginTop: '14px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                <button type="button" onClick={handleMarkMissing} style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#ca8a04', padding: '8px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
                                  {lang === 'fr' ? 'Dent Absente' : 'Mark Missing'}
                                </button>
                                <button type="button" onClick={() => setPopupTooth(null)} style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#94a3b8', padding: '8px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>
                                  {lang === 'fr' ? 'Fermer' : 'Close'}
                                </button>
                              </div>
                            </div>}

                    </div>{/* â"€â"€ end LEFT column â"€â"€ */}


                  </div>
                )}

                {/* TAB 2: BILLING & INVOICES */}
                {activeWorkspaceTab === 'billing' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.2s ease' }}>
                    {selectedInvoice ? (
                      /* INVOICE DETAILS & INSTALLMENTS VIEW */
                      <div className="billing-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        
                        {/* Left Side: Invoice Summary & Installment Splitter Form */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '20px' }}>
                            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'16px' }}>
                              <button
                                onClick={() => { setSelectedInvoice(null); setShowSplitsConfig(false); }}
                                style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:'#94a3b8', padding:'6px 12px', borderRadius:'6px', fontSize:'12px', fontWeight:600, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'4px' }}
                              >
                                &larr; {lang === 'fr' ? 'Retour aux factures' : 'Back to Invoices'}
                              </button>
                              <button
                                onClick={() => handlePrintInvoice(selectedInvoice, getInvoicePayments(selectedInvoice.InvoiceID), invoiceInstallments)}
                                style={{ background:'rgba(56,189,248,0.1)', border:'1px solid rgba(56,189,248,0.25)', color:'#38bdf8', padding:'6px 12px', borderRadius:'6px', fontSize:'12px', fontWeight:600, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'4px' }}
                              >
                                <Printer size={12} />{lang==='fr'?'Imprimer':'Print Invoice'}
                              </button>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                              <div>
                                <h4 style={{ margin: 0, fontSize: '16px', color: '#fff', fontWeight: 700 }}>{selectedInvoice.NbrOfInvoice}</h4>
                                <span style={{ fontSize: '12px', color: '#64748b' }}>{selectedInvoice.InvoiceDate ? new Date(selectedInvoice.InvoiceDate).toLocaleDateString() : '—'}</span>
                              </div>
                              {(() => {
                                const totalAmount = Number(selectedInvoice.Total || selectedInvoice.Amount || 0);
                                const totalPaid = getInvoicePayments(selectedInvoice.InvoiceID).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
                                const balance = totalAmount - totalPaid;
                                const isPaid = balance <= 0.01;
                                const _lastInstDue = invoiceInstallments.length > 0 ? ([...invoiceInstallments].sort((a,b)=>new Date(b.CreateOfPayment)-new Date(a.CreateOfPayment))[0]?.CreateOfPayment||null) : null;
                                const _dd = _lastInstDue ? new Date(_lastInstDue) : (selectedInvoice.DueDate ? new Date(selectedInvoice.DueDate) : null);
                                const _now = new Date(); _now.setHours(0,0,0,0);
                                const _expired = !isPaid && _dd != null && _dd < _now;
                                const _partial = !isPaid && !_expired && totalPaid > 0.01;
                                const _sc = isPaid ? '#22c55e' : _expired ? '#ef4444' : '#f59e0b';
                                const _sl = isPaid ? (lang==='fr' ? 'Payé' : 'Paid') : _expired ? (lang==='fr' ? 'Expiré' : 'Expired') : _partial ? (lang==='fr' ? 'Partiel' : 'Partial') : (lang==='fr' ? 'Impayé' : 'Unpaid');
                                return (
                                  <span style={{ fontSize: '11px', background: _sc + '1a', color: _sc, border: '1px solid ' + _sc + '33', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                                    {_sl}
                                  </span>
                                );
                              })()}
                            </div>

                            <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Prestation' : 'Service'}</span>
                                <strong style={{ color: '#fff' }}>{selectedInvoice.ServiceName || 'Treatment'}</strong>
                              </div>
                              {selectedInvoice.ToothNumber && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                  <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Dent' : 'Tooth'}</span>
                                  <strong style={{ color: '#fff' }}>{getToothDisplayName(selectedInvoice.ToothNumber)}</strong>
                                </div>
                              )}
                              {selectedInvoice.SideNumber && (
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                  <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Surface' : 'Surface'}</span>
                                  <strong style={{ color: '#fff' }}>{getSurfaceName(selectedInvoice.SideNumber)}</strong>
                                </div>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Échéance' : 'Due Date'}</span>
                                <strong style={{ color: (() => { const _l = invoiceInstallments.length > 0 ? [...invoiceInstallments].sort((a,b)=>new Date(b.CreateOfPayment)-new Date(a.CreateOfPayment))[0] : null; const _d = _l?.CreateOfPayment ? new Date(_l.CreateOfPayment) : (selectedInvoice.DueDate ? new Date(selectedInvoice.DueDate) : null); return _d && _d < new Date() ? '#ef4444' : '#94a3b8'; })() }}>
                                  {(() => { const _l = invoiceInstallments.length > 0 ? [...invoiceInstallments].sort((a,b)=>new Date(b.CreateOfPayment)-new Date(a.CreateOfPayment))[0] : null; const _d = _l?.CreateOfPayment ? new Date(_l.CreateOfPayment) : (selectedInvoice.DueDate ? new Date(selectedInvoice.DueDate) : null); return _d ? _d.toLocaleDateString() : '—'; })()}
                                </strong>
                              </div>
                              {Number(selectedInvoice.Discount) > 0 && (
                                <>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Montant' : 'Amount'}</span>
                                    <span style={{ color: '#94a3b8' }}>{Number(selectedInvoice.Amount || 0).toFixed(2)} Dhs</span>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Remise' : 'Discount'}</span>
                                    <span style={{ color: '#f59e0b' }}>-{Number(selectedInvoice.Discount || 0).toFixed(2)} Dhs</span>
                                  </div>
                                </>
                              )}
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '10px' }}>
                                <span style={{ color: '#64748b' }}>Total</span>
                                <strong style={{ color: '#fff' }}>{Number(selectedInvoice.Total || selectedInvoice.Amount || 0).toFixed(2)} Dhs</strong>
                              </div>
                              {(() => {
                                const totalAmount = Number(selectedInvoice.Total || selectedInvoice.Amount || 0);
                                const totalPaid = getInvoicePayments(selectedInvoice.InvoiceID).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
                                const balance = totalAmount - totalPaid;
                                const progress = totalAmount > 0 ? (totalPaid / totalAmount) * 100 : 0;
                                return (
                                  <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                      <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Payé' : 'Paid'}</span>
                                      <strong style={{ color: '#10b981' }}>${totalPaid.toFixed(2)}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                      <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'Reste à payer' : 'Remaining'}</span>
                                      <strong style={{ color: '#ef4444' }}>${Math.max(0, balance).toFixed(2)}</strong>
                                    </div>
                                    {/* Progress Bar */}
                                    <div style={{ marginTop: '10px' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94a3b8', marginBottom: '4px' }}>
                                        <span>{lang === 'fr' ? 'Progression du paiement' : 'Payment Progress'}</span>
                                        <span>{progress.toFixed(0)}%</span>
                                      </div>
                                      <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.04)', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{ width: `${progress}%`, height: '100%', background: '#10b981', transition: 'width 0.3s ease' }}></div>
                                      </div>
                                    </div>
                                  </>
                                );
                              })()}
                            </div>
                            {/* Split into Installments & Pay Fully Actions */}
                            {(() => {
                              const totalAmount = Number(selectedInvoice.Total || selectedInvoice.Amount || 0);
                              const totalPaid = getInvoicePayments(selectedInvoice.InvoiceID).reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
                              const balance = Math.max(0, totalAmount - totalPaid);
                              const isSimpleType = selectedInvoice.Type === 'Session' || selectedInvoice.Type === 'Diagnosis';
                              if (balance > 0.01) {
                                if (isSimpleType) {
                                  return (
                                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                                      <button
                                        onClick={() => {
                                          setPaymentForm({ Value: balance.toFixed(2), TypeOfPayment: 'Cash' });
                                          setShowPaymentModal(selectedInvoice);
                                        }}
                                        style={{ flex: 1, background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                      >
                                        <CheckCircle size={14} />
                                        {lang === 'fr' ? 'Payer' : 'Pay'}
                                      </button>
                                    </div>
                                  );
                                }
                                if (!showSplitsConfig) {
                                  return (
                                    <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                                      <button
                                        onClick={() => {
                                          const _todayStr = new Date().toISOString().split('T')[0];
                                          const _defaultAmt = Number((balance / 3).toFixed(2));
                                          setSplitFrequency('monthly');
                                          setSplitStartDate(_todayStr);
                                          setSplitAmountPerInstallment(_defaultAmt);
                                          setShowSplitsConfig(true);
                                          const _list = []; let _rem = balance; let _n = 1;
                                          let _cur = new Date(_todayStr);
                                          while (_rem > 0.001 && _n <= 120) {
                                            const _price = _rem > _defaultAmt ? _defaultAmt : Number(_rem.toFixed(2));
                                            _list.push({ NbrOfPayment: _n, CreateOfPayment: _cur.toISOString().split('T')[0], Price: _price, Note: '' });
                                            _rem -= _price; _n++;
                                            _cur = new Date(_cur); _cur.setMonth(_cur.getMonth() + 1);
                                          }
                                          setSplitsList(_list);
                                        }}
                                        style={{ flex: 1, background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                      >
                                        <DollarSign size={14} />
                                        {lang === 'fr' ? 'Diviser' : 'Split'}
                                      </button>
                                      <button
                                        onClick={() => {
                                          setPaymentForm({ Value: balance.toFixed(2), TypeOfPayment: 'Cash' });
                                          setShowPaymentModal(selectedInvoice);
                                        }}
                                        style={{ flex: 1, background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                      >
                                        <CheckCircle size={14} />
                                        {lang === 'fr' ? 'Payer' : 'Pay Fully'}
                                      </button>
                                    </div>
                                  );
                                }
                              }
                              return null;
                            })()
                            }
                          </div>
                          {/* Splitter Configuration Form */}
                          {showSplitsConfig && (
                            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                              <h4 style={{ margin: 0, fontSize: '14px', color: '#fff', fontWeight: 700 }}>
                                {lang === 'fr' ? 'Configuration de l\'échéancier' : 'Installments Split Configuration'}
                              </h4>

                              {/* Frequency */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <label style={{ fontSize: '12px', color: '#94a3b8', flexShrink: 0 }}>{lang === 'fr' ? 'Fréquence :' : 'Frequency:'}</label>
                                {['monthly', 'weekly'].map(freq => (
                                  <label key={freq} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: splitFrequency === freq ? '#38bdf8' : '#94a3b8', cursor: 'pointer' }}>
                                    <input type="radio" name="splitFreq" value={freq} checked={splitFrequency === freq}
                                      onChange={() => {
                                        setSplitFrequency(freq);
                                        const _bal = Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0) - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0));
                                        const _amt = splitAmountPerInstallment > 0 ? splitAmountPerInstallment : _bal;
                                        const _list = []; let _rem = _bal; let _n = 1;
                                        let _cur = new Date(splitStartDate || new Date().toISOString().split('T')[0]);
                                        while (_rem > 0.001 && _n <= 120) {
                                          const _price = _rem > _amt ? _amt : Number(_rem.toFixed(2));
                                          _list.push({ NbrOfPayment: _n, CreateOfPayment: _cur.toISOString().split('T')[0], Price: _price, Note: '' });
                                          _rem -= _price; _n++;
                                          _cur = new Date(_cur);
                                          if (freq === 'weekly') _cur.setDate(_cur.getDate() + 7);
                                          else _cur.setMonth(_cur.getMonth() + 1);
                                        }
                                        setSplitsList(_list);
                                    }}
                                    style={{ accentColor: '#38bdf8' }}
                                  />
                                  {freq === 'monthly' ? (lang === 'fr' ? 'Mensuel' : 'Monthly') : (lang === 'fr' ? 'Hebdomadaire' : 'Weekly')}
                                </label>
                              ))}
                              </div>

                              {/* Start Date */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <label style={{ fontSize: '12px', color: '#94a3b8', flexShrink: 0 }}>{lang === 'fr' ? 'Date de début :' : 'Start Date:'}</label>
                                <input type="date" value={splitStartDate}
                                  min={new Date().toISOString().split('T')[0]}
                                  onChange={(e) => {
                                    const _today = new Date().toISOString().split('T')[0];
                                    const _val = e.target.value < _today ? _today : e.target.value;
                                    setSplitStartDate(_val);
                                    if (!_val) return;
                                    const _bal = Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0) - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0));
                                    const _amt = splitAmountPerInstallment > 0 ? splitAmountPerInstallment : _bal;
                                    const _list = []; let _rem = _bal; let _n = 1;
                                    let _cur = new Date(_val);
                                    while (_rem > 0.001 && _n <= 120) {
                                      const _price = _rem > _amt ? _amt : Number(_rem.toFixed(2));
                                      _list.push({ NbrOfPayment: _n, CreateOfPayment: _cur.toISOString().split('T')[0], Price: _price, Note: '' });
                                      _rem -= _price; _n++;
                                      _cur = new Date(_cur);
                                      if (splitFrequency === 'weekly') _cur.setDate(_cur.getDate() + 7);
                                      else _cur.setMonth(_cur.getMonth() + 1);
                                    }
                                    setSplitsList(_list);
                                }}
                                style={{ flex: 1, background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 8px', color: '#fff', fontSize: '13px', outline: 'none' }}
                              />
                              </div>

                              {/* Amount per installment */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <label style={{ fontSize: '12px', color: '#94a3b8', flexShrink: 0 }}>{lang === 'fr' ? 'Montant / échéance :' : 'Amount / installment:'}</label>
                                <input type="number" step="0.01" min="0.01" value={splitAmountPerInstallment}
                                  onChange={(e) => {
                                    const _amt = Number(e.target.value);
                                    setSplitAmountPerInstallment(_amt);
                                    if (_amt <= 0) return;
                                    const _bal = Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0) - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0));
                                    if (_amt >= _bal) return;
                                    const _list = []; let _rem = _bal; let _n = 1;
                                    let _cur = new Date(splitStartDate || new Date().toISOString().split('T')[0]);
                                    while (_rem > 0.001 && _n <= 120) {
                                      const _price = _rem > _amt ? _amt : Number(_rem.toFixed(2));
                                      _list.push({ NbrOfPayment: _n, CreateOfPayment: _cur.toISOString().split('T')[0], Price: _price, Note: '' });
                                      _rem -= _price; _n++;
                                      _cur = new Date(_cur);
                                      if (splitFrequency === 'weekly') _cur.setDate(_cur.getDate() + 7);
                                      else _cur.setMonth(_cur.getMonth() + 1);
                                    }
                                    setSplitsList(_list);
                                }}
                                style={{ flex: 1, background: 'rgba(30,41,59,0.7)', border: `1px solid ${splitAmountPerInstallment > 0 && splitAmountPerInstallment >= Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0) - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s,p)=>s+(Number(p.amountPaid)||0),0)) ? 'rgba(239,68,68,0.7)' : 'rgba(255,255,255,0.1)'}`, borderRadius: '6px', padding: '6px 8px', color: '#fff', fontSize: '13px', outline: 'none' }}
                              />
                              </div>
                              {(() => {
                                const _errBal = Math.max(0, Number(selectedInvoice.Total || selectedInvoice.Amount || 0) - getInvoicePayments(selectedInvoice.InvoiceID).reduce((s,p) => s+(Number(p.amountPaid)||0), 0));
                                if (splitAmountPerInstallment > 0 && splitAmountPerInstallment >= _errBal) {
                                  return <div style={{ fontSize: '11px', color: '#ef4444', marginTop: '4px', paddingLeft: '4px' }}>{lang === 'fr' ? `Doit être < ${_errBal.toFixed(2)} Dhs` : `Must be < ${_errBal.toFixed(2)} Dhs`}</div>;
                                }
                                return null;
                              })()}

                              {/* Generated installments list */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                                {splitsList.map((split, index) => (
                                  <div key={index} style={{ display: 'grid', gridTemplateColumns: '50px 1fr 1fr', gap: '10px', alignItems: 'center', background: 'rgba(255,255,255,0.02)', padding: '8px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
                                    <span style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 600 }}>#{split.NbrOfPayment}</span>
                                    <div>
                                      <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '2px' }}>{lang === 'fr' ? 'Montant' : 'Amount'}</label>
                                      <input type="number" step="0.01" value={split.Price}
                                        onChange={(e) => { const nl = [...splitsList]; nl[index].Price = Number(e.target.value); setSplitsList(nl); }}
                                        style={{ width: '100%', background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '4px', padding: '4px 6px', color: '#fff', fontSize: '12px', outline: 'none' }}
                                      />
                                    </div>
                                    <div>
                                      <label style={{ fontSize: '10px', color: '#64748b', display: 'block', marginBottom: '2px' }}>{lang === 'fr' ? 'Échéance' : 'Due Date'}</label>
                                      <input type="date" value={split.CreateOfPayment}
                                        onChange={(e) => { const nl = [...splitsList]; nl[index].CreateOfPayment = e.target.value; setSplitsList(nl); }}
                                        style={{ width: '100%', background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '4px', padding: '4px 6px', color: '#fff', fontSize: '12px', outline: 'none' }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>

                              <div style={{ display: 'flex', gap: '10px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
                                <button
                                  onClick={() => handleSaveInstallments(selectedInvoice.InvoiceID)}
                                  style={{ flex: 1, background: '#10b981', border: 'none', color: '#fff', padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                                >
                                  {lang === 'fr' ? 'Enregistrer' : 'Save Splits'}
                                </button>
                                <button
                                  onClick={() => setShowSplitsConfig(false)}
                                  style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                                >
                                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right Side: Receipts + Payment Schedule */}
                        <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

                          {/* Receipts */}
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FileText size={15} color="#10b981" />
                              {lang === 'fr' ? 'Reçus' : 'Receipts'}
                              <span style={{ fontSize: '11px', color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>
                                {getInvoicePayments(selectedInvoice.InvoiceID).length}
                              </span>
                            </h4>
                            {getInvoicePayments(selectedInvoice.InvoiceID).length === 0 ? (
                              <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '12px', fontStyle: 'italic', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '8px' }}>
                                {lang === 'fr' ? 'Aucun reçu pour cette facture.' : 'No receipts for this invoice.'}
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {getInvoicePayments(selectedInvoice.InvoiceID).map(r => (
                                  <div key={r.paymentReceiptId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '8px' }}>
                                    <div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                        <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 700 }}>#PR-{r.paymentReceiptId}</span>
                                        {r.installmentId && (
                                          <span style={{ fontSize: '10px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '1px 5px', borderRadius: '4px', fontWeight: 600 }}>
                                            {lang === 'fr' ? `Éch. #${r.installmentId}` : `Inst. #${r.installmentId}`}
                                          </span>
                                        )}
                                      </div>
                                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                                        {r.paymentDate ? new Date(r.paymentDate).toLocaleDateString() : '—'} · {r.typeOfPayment || 'Cash'}
                                      </div>
                                    </div>
                                    <strong style={{ fontSize: '13px', color: '#10b981' }}>+{Number(r.amountPaid || 0).toFixed(2)} Dhs</strong>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }} />

                          {/* Payment Schedule */}
                          <div>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#fff', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <DollarSign size={15} color="#38bdf8" />
                              {lang === 'fr' ? 'Échéancier' : 'Payment Schedule'}
                              <span style={{ fontSize: '11px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>
                                {invoiceInstallments.length}
                              </span>
                            </h4>
                            {invoiceInstallments.length === 0 ? (
                              <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '12px', fontStyle: 'italic', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '8px' }}>
                                {lang === 'fr' ? 'Aucun échéancier configuré. Utilisez le bouton Diviser à gauche.' : 'No schedule configured. Use the Split button on the left.'}
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {invoiceInstallments.map((inst) => {
                                  const isPaid = inst.Status === 'Paid';
                                  const _today = new Date(); _today.setHours(0, 0, 0, 0);
                                  const _due = inst.CreateOfPayment ? new Date(inst.CreateOfPayment) : null;
                                  const isExpired = !isPaid && _due != null && _due < _today;
                                  const rowBg = isPaid ? 'rgba(34,197,94,0.04)' : isExpired ? 'rgba(239,68,68,0.10)' : 'rgba(255,255,255,0.02)';
                                  const rowBorder = isPaid ? 'rgba(34,197,94,0.2)' : isExpired ? 'rgba(239,68,68,0.45)' : 'rgba(255,255,255,0.04)';
                                  const statusColor = isPaid ? '#22c55e' : isExpired ? '#ef4444' : '#f59e0b';
                                  const statusLabel = isPaid ? (lang === 'fr' ? 'Payé' : 'Paid') : isExpired ? (lang === 'fr' ? 'Expiré' : 'Expired') : (lang === 'fr' ? 'Dû' : 'Due');
                                  return (
                                      <div key={inst.InstallmentID} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: rowBg, border: `1px solid ${rowBorder}`, borderRadius: '8px', opacity: isExpired ? 0.82 : 1 }}>
                                        <div>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                                            <span style={{ fontSize: '12px', color: '#e2e8f0', fontWeight: 600 }}>#{inst.NbrOfPayment}</span>
                                            <span style={{ fontSize: '9.5px', background: statusColor + '1a', color: statusColor, padding: '1px 5px', borderRadius: '4px', fontWeight: 600 }}>{statusLabel}</span>
                                          </div>
                                          <div style={{ fontSize: '11px', color: '#64748b' }}>
                                            {lang === 'fr' ? 'Échéance :' : 'Due:'} {_due ? _due.toLocaleDateString() : '—'}
                                          </div>
                                          {inst.Note && <div style={{ fontSize: '10px', color: '#475569', marginTop: '1px' }}>{inst.Note}</div>}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                          <span style={{ fontSize: '13px', color: isExpired ? '#ef4444' : '#fff', fontWeight: 700 }}>{Number(inst.Price).toFixed(2)} Dhs</span>
                                          {!isPaid && (
                                            <button
                                              onClick={() => { setInstallmentPayPopup({ installmentId: inst.InstallmentID, invoiceId: selectedInvoice.InvoiceID, price: Number(inst.Price) }); setInstallmentPayType('Cash'); }}
                                              style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', color: '#22c55e', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(34,197,94,0.15)'}
                                              onMouseLeave={e => e.currentTarget.style.background = 'rgba(34,197,94,0.1)'}
                                            >
                                              {lang === 'fr' ? 'Régler' : 'Pay'}
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                        </div>
                      </div>
                    ) : (
                      /* ALL INVOICES LIST & FINANCIAL SUMMARY */
                      <>
                        <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:'8px' }}>
                          <button onClick={handlePrintBillingReport} style={{ background:'rgba(56,189,248,0.1)', border:'1px solid rgba(56,189,248,0.25)', color:'#38bdf8', padding:'6px 14px', borderRadius:'8px', fontSize:'12px', fontWeight:600, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:'6px' }}>
                            <Printer size={13} />{lang==='fr'?'Imprimer le rapport':'Print Billing Report'}
                          </button>
                        </div>
                        {/* Summary Cards */}
                        {(() => {
                          const allBilledInvoices = [
                            ...(billingData.cases || []).flatMap(c => [
                              ...(c.diagnosisInvoice ? [c.diagnosisInvoice] : []),
                              ...(c.realWorkInvoices || []).filter(i => i.invoiceId != null)
                            ]),
                            ...(billingData.sessionInvoices || []),
                            ...(billingData.standaloneRealWorkInvoices || []).filter(i => i.invoiceId != null)
                          ];
                          const grandTotal = allBilledInvoices.reduce((sum, i) => sum + (i.total != null ? Number(i.total) : Number(i.amount || 0)), 0);
                          const totalPaid = allBilledInvoices.reduce((sum, i) => sum + (i.payments || []).reduce((s, p) => s + Number(p.amountPaid || 0), 0), 0);
                          const balance = grandTotal - totalPaid;
                          return (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                              <div className="finance-card-invoiced hover-elevate" style={{ borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  {lang === 'fr' ? 'Total Factured' : 'Total Invoiced'}
                                </span>
                                <span style={{ fontSize: '20px', fontWeight: 700, color: '#f8fafc' }}>
                                  {grandTotal.toFixed(2)} Dhs
                                </span>
                              </div>
                              <div className="finance-card-paid hover-elevate" style={{ borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  {lang === 'fr' ? 'Total Paye' : 'Total Paid'}
                                </span>
                                <span style={{ fontSize: '20px', fontWeight: 700, color: '#10b981' }}>
                                  {totalPaid.toFixed(2)} Dhs
                                </span>
                              </div>
                              <div className="finance-card-due hover-elevate" style={{ borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                  {lang === 'fr' ? 'Solde Du' : 'Outstanding Balance'}
                                </span>
                                <span style={{ fontSize: '20px', fontWeight: 700, color: balance > 0 ? '#ef4444' : '#38bdf8' }}>
                                  {Math.max(0, balance).toFixed(2)} Dhs
                                </span>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Diagnosis Invoices */}
                        {(() => {
                          const diagInvoices = billingData.cases.flatMap(c =>
                            c.diagnosisInvoice ? [{ ...c.diagnosisInvoice, _caseDate: c.caseDate }] : []
                          );
                          if (diagInvoices.length === 0) return null;
                          return (
                            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px' }}>
                              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <FileText size={15} color="#a855f7" />
                                {lang === 'fr' ? 'Factures Diagnostic' : 'Diagnosis Invoices'}
                                <span style={{ fontSize: '11px', color: '#a855f7', background: 'rgba(168,85,247,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>{diagInvoices.length}</span>
                              </h4>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {diagInvoices.map(inv => {
                                  const invId = Number(inv.invoiceId);
                                  const totalAmount = Number(inv.total || inv.amount || 0);
                                  const rowPaid = (inv.payments || []).reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
                                  const rowBalance = totalAmount - rowPaid;
                                  const isPaid = rowBalance <= 0.01;
                                  const _today = new Date(); _today.setHours(0,0,0,0);
                                  const _effDue = inv.installments?.length > 0 ? ([...inv.installments].sort((a,b)=>new Date(b.createOfPayment)-new Date(a.createOfPayment))[0]?.createOfPayment||null) : null;
                                  const _due = _effDue ? new Date(_effDue) : (inv.dueDate ? new Date(inv.dueDate) : null);
                                  const isExpired = !isPaid && _due != null && _due < _today;
                                  const isPartial = !isPaid && !isExpired && rowPaid > 0.01;
                                  const statusColor = isPaid ? '#22c55e' : isExpired ? '#ef4444' : '#f59e0b';
                                  const statusLabel = isPaid ? (lang==='fr' ? 'Payé' : 'Paid') : isExpired ? (lang==='fr' ? 'Expiré' : 'Expired') : isPartial ? (lang==='fr' ? 'Partiel' : 'Partial') : (lang==='fr' ? 'Impayé' : 'Unpaid');
                                  const normalized = {
                                    InvoiceID: invId,
                                    NbrOfInvoice: inv.nbrOfInvoice,
                                    Total: inv.total,
                                    Amount: inv.amount,
                                    Discount: inv.discount,
                                    DueDate: inv.dueDate ?? null,
                                    InvoiceDate: inv._caseDate ?? null,
                                    ServiceName: lang === 'fr' ? 'Diagnostic' : 'Diagnosis',
                                    Type: 'Diagnosis'
                                  };
                                  return (
                                    <div key={invId} className="hover-elevate"
                                      onClick={() => { setSelectedInvoice(normalized); fetchInvoiceInstallments(invId); }}
                                      style={{ padding: '12px 14px', background: isPaid ? 'rgba(34,197,94,0.04)' : isExpired ? 'rgba(239,68,68,0.04)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isPaid ? 'rgba(34,197,94,0.2)' : isExpired ? 'rgba(239,68,68,0.2)' : isPartial ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <span style={{ fontSize: '12.5px', color: '#e2e8f0', fontWeight: 600 }}>{inv.nbrOfInvoice}</span>
                                          {inv._caseDate && <span style={{ fontSize: '11px', color: '#64748b' }}>{new Date(inv._caseDate).toLocaleDateString()}</span>}
                                        </div>
                                        <span style={{ fontSize: '10px', background: `${statusColor}1a`, color: statusColor, border: `1px solid ${statusColor}33`, padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>{statusLabel}</span>
                                      </div>
                                      <div style={{ fontSize: '12px', color: '#94a3b8' }}><strong>{lang === 'fr' ? 'Diagnostic' : 'Diagnosis'}</strong></div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                        <div style={{ fontSize: '11px', color: '#64748b' }}>{lang==='fr' ? 'Échéance' : 'Due'}: {_due ? _due.toLocaleDateString() : '—'}</div>
                                        {Number(inv.discount) > 0 && <div style={{ fontSize: '11px', color: '#64748b' }}>{Number(inv.amount||0).toFixed(2)} − {Number(inv.discount||0).toFixed(2)} Dhs</div>}
                                        <div style={{ fontSize: '12.5px', color: '#f8fafc', fontWeight: 600 }}>Total: {totalAmount.toFixed(2)} Dhs</div>
                                        <div style={{ fontSize: '11px', color: '#10b981' }}>{lang==='fr' ? 'Payé' : 'Paid'}: {rowPaid.toFixed(2)} Dhs</div>
                                        {rowBalance > 0.01 && <div style={{ fontSize: '11px', color: isExpired ? '#ef4444' : '#f59e0b' }}>{lang==='fr' ? 'Restant' : 'Remaining'}: {rowBalance.toFixed(2)} Dhs</div>}
                                      </div>
                                      {!isPaid && (
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                                          <button onClick={(e) => { e.stopPropagation(); setPaymentForm({ Value: rowBalance.toFixed(2), TypeOfPayment: 'Cash' }); setShowPaymentModal(normalized); }}
                                            style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: '#38bdf8', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(56,189,248,0.15)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(56,189,248,0.1)'}
                                          >
                                            {lang === 'fr' ? 'Payer' : 'Pay'}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}

                        {/* Session Invoices */}
                        {billingData.sessionInvoices.length > 0 && (
                          <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px' }}>
                            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FileText size={15} color="#38bdf8" />
                              {lang === 'fr' ? 'Factures de Séance' : 'Session Invoices'}
                              <span style={{ fontSize: '11px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>{billingData.sessionInvoices.length}</span>
                            </h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {billingData.sessionInvoices.map(inv => {
                                const invId = Number(inv.invoiceId);
                                const totalAmount = Number(inv.total || inv.amount || 0);
                                const rowPaid = (inv.payments || []).reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
                                const rowBalance = totalAmount - rowPaid;
                                const isPaid = rowBalance <= 0.01;
                                const _today = new Date(); _today.setHours(0,0,0,0);
                                const _effDue = inv.installments?.length > 0 ? ([...inv.installments].sort((a,b)=>new Date(b.createOfPayment)-new Date(a.createOfPayment))[0]?.createOfPayment||null) : null;
                                const _due = _effDue ? new Date(_effDue) : (inv.dueDate ? new Date(inv.dueDate) : null);
                                const isExpired = !isPaid && _due != null && _due < _today;
                                const isPartial = !isPaid && !isExpired && rowPaid > 0.01;
                                const statusColor = isPaid ? '#22c55e' : isExpired ? '#ef4444' : '#f59e0b';
                                const statusLabel = isPaid ? (lang==='fr' ? 'Payé' : 'Paid') : isExpired ? (lang==='fr' ? 'Expiré' : 'Expired') : isPartial ? (lang==='fr' ? 'Partiel' : 'Partial') : (lang==='fr' ? 'Impayé' : 'Unpaid');
                                const normalized = {
                                  InvoiceID: invId,
                                  NbrOfInvoice: inv.nbrOfInvoice,
                                  Total: inv.total,
                                  Amount: inv.amount,
                                  Discount: inv.discount,
                                  DueDate: inv.dueDate ?? null,
                                  InvoiceDate: inv.sessionDate ?? null,
                                  ServiceName: lang === 'fr' ? 'Séance' : 'Session',
                                  Type: 'Session'
                                };
                                return (
                                  <div key={invId} className="hover-elevate"
                                    onClick={() => { setSelectedInvoice(normalized); fetchInvoiceInstallments(invId); }}
                                    style={{ padding: '12px 14px', background: isPaid ? 'rgba(34,197,94,0.04)' : isExpired ? 'rgba(239,68,68,0.04)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isPaid ? 'rgba(34,197,94,0.2)' : isExpired ? 'rgba(239,68,68,0.2)' : isPartial ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '12.5px', color: '#e2e8f0', fontWeight: 600 }}>{inv.nbrOfInvoice}</span>
                                        {inv.sessionDate && <span style={{ fontSize: '11px', color: '#64748b' }}>{new Date(inv.sessionDate).toLocaleDateString()}</span>}
                                      </div>
                                      <span style={{ fontSize: '10px', background: `${statusColor}1a`, color: statusColor, border: `1px solid ${statusColor}33`, padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>{statusLabel}</span>
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#94a3b8' }}><strong>{lang === 'fr' ? 'Séance' : 'Session'}</strong></div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                      <div style={{ fontSize: '11px', color: '#64748b' }}>{lang==='fr' ? 'Échéance' : 'Due'}: {_due ? _due.toLocaleDateString() : '—'}</div>
                                      {Number(inv.discount) > 0 && <div style={{ fontSize: '11px', color: '#64748b' }}>{Number(inv.amount||0).toFixed(2)} − {Number(inv.discount||0).toFixed(2)} Dhs</div>}
                                      <div style={{ fontSize: '12.5px', color: '#f8fafc', fontWeight: 600 }}>Total: {totalAmount.toFixed(2)} Dhs</div>
                                      <div style={{ fontSize: '11px', color: '#10b981' }}>{lang==='fr' ? 'Payé' : 'Paid'}: {rowPaid.toFixed(2)} Dhs</div>
                                      {rowBalance > 0.01 && <div style={{ fontSize: '11px', color: isExpired ? '#ef4444' : '#f59e0b' }}>{lang==='fr' ? 'Restant' : 'Remaining'}: {rowBalance.toFixed(2)} Dhs</div>}
                                    </div>
                                    {!isPaid && (
                                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                                        <button onClick={(e) => { e.stopPropagation(); setPaymentForm({ Value: rowBalance.toFixed(2), TypeOfPayment: 'Cash' }); setShowPaymentModal(normalized); }}
                                          style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: '#38bdf8', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(56,189,248,0.15)'}
                                          onMouseLeave={e => e.currentTarget.style.background = 'rgba(56,189,248,0.1)'}
                                        >
                                          {lang === 'fr' ? 'Payer' : 'Pay'}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Treatment (RealWork) Invoices */}
                        {(() => {
                          const rwInvoices = [
                            ...billingData.cases.flatMap(c =>
                              (c.realWorkInvoices || []).filter(i => i.invoiceId != null).map(i => ({ ...i, _label: i.serviceName || 'Treatment' }))
                            ),
                            ...billingData.standaloneRealWorkInvoices.filter(i => i.invoiceId != null)
                          ];
                          if (rwInvoices.length === 0) return null;
                          return (
                            <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px' }}>
                              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <FileText size={15} color="#f59e0b" />
                                {lang === 'fr' ? 'Factures de Traitement' : 'Treatment Invoices'}
                                <span style={{ fontSize: '11px', color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>{rwInvoices.length}</span>
                              </h4>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {rwInvoices.map(inv => {
                                  const invId = Number(inv.invoiceId);
                                  const totalAmount = Number(inv.total || inv.amount || 0);
                                  const rowPaid = (inv.payments || []).reduce((sum, p) => sum + Number(p.amountPaid || 0), 0);
                                  const rowBalance = totalAmount - rowPaid;
                                  const isPaid = rowBalance <= 0.01;
                                  const _today = new Date(); _today.setHours(0,0,0,0);
                                  const _effDue = inv.installments?.length > 0 ? ([...inv.installments].sort((a,b)=>new Date(b.createOfPayment)-new Date(a.createOfPayment))[0]?.createOfPayment||null) : null;
                                  const _due = _effDue ? new Date(_effDue) : (inv.dueDate ? new Date(inv.dueDate) : null);
                                  const isExpired = !isPaid && _due != null && _due < _today;
                                  const isPartial = !isPaid && !isExpired && rowPaid > 0.01;
                                  const statusColor = isPaid ? '#22c55e' : isExpired ? '#ef4444' : '#f59e0b';
                                  const statusLabel = isPaid ? (lang==='fr' ? 'Payé' : 'Paid') : isExpired ? (lang==='fr' ? 'Expiré' : 'Expired') : isPartial ? (lang==='fr' ? 'Partiel' : 'Partial') : (lang==='fr' ? 'Impayé' : 'Unpaid');
                                  const normalized = {
                                    InvoiceID: invId,
                                    NbrOfInvoice: inv.nbrOfInvoice,
                                    Total: inv.total,
                                    Amount: inv.amount,
                                    Discount: inv.discount,
                                    DueDate: inv.dueDate ?? null,
                                    InvoiceDate: null,
                                    ServiceName: inv._label || inv.serviceName || 'Treatment',
                                    ToothNumber: inv.toothNumber,
                                    SideNumber: inv.sideNumber,
                                    Type: 'RealWork'
                                  };
                                  return (
                                    <div key={invId} className="hover-elevate"
                                      onClick={() => { setSelectedInvoice(normalized); fetchInvoiceInstallments(invId); }}
                                      style={{ padding: '12px 14px', background: isPaid ? 'rgba(34,197,94,0.04)' : isExpired ? 'rgba(239,68,68,0.04)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isPaid ? 'rgba(34,197,94,0.2)' : isExpired ? 'rgba(239,68,68,0.2)' : isPartial ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.05)'}`, borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '6px', cursor: 'pointer' }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '12.5px', color: '#e2e8f0', fontWeight: 600 }}>{inv.nbrOfInvoice}</span>
                                        <span style={{ fontSize: '10px', background: `${statusColor}1a`, color: statusColor, border: `1px solid ${statusColor}33`, padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>{statusLabel}</span>
                                      </div>
                                      <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                        {inv.toothNumber ? `${getToothDisplayName(inv.toothNumber)}${inv.sideNumber ? ` (${getSurfaceName(inv.sideNumber)})` : ''} · ` : ''}<strong>{inv._label || inv.serviceName || 'Treatment'}</strong>
                                      </div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                        <div style={{ fontSize: '11px', color: '#64748b' }}>{lang==='fr' ? 'Échéance' : 'Due'}: {_due ? _due.toLocaleDateString() : '—'}</div>
                                        {Number(inv.discount) > 0 && <div style={{ fontSize: '11px', color: '#64748b' }}>{Number(inv.amount||0).toFixed(2)} − {Number(inv.discount||0).toFixed(2)} Dhs</div>}
                                        <div style={{ fontSize: '12.5px', color: '#f8fafc', fontWeight: 600 }}>Total: {totalAmount.toFixed(2)} Dhs</div>
                                        <div style={{ fontSize: '11px', color: '#10b981' }}>{lang==='fr' ? 'Payé' : 'Paid'}: {rowPaid.toFixed(2)} Dhs</div>
                                        {rowBalance > 0.01 && <div style={{ fontSize: '11px', color: isExpired ? '#ef4444' : '#f59e0b' }}>{lang==='fr' ? 'Restant' : 'Remaining'}: {rowBalance.toFixed(2)} Dhs</div>}
                                      </div>
                                      {!isPaid && (
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                                          <button onClick={(e) => { e.stopPropagation(); setPaymentForm({ Value: rowBalance.toFixed(2), TypeOfPayment: 'Cash' }); setShowPaymentModal(normalized); }}
                                            style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', color: '#38bdf8', padding: '4px 10px', borderRadius: '6px', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(56,189,248,0.15)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(56,189,248,0.1)'}
                                          >
                                            {lang === 'fr' ? 'Payer' : 'Pay'}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                )}


                      {activeWorkspaceTab === 'diagnoses-patient' && (() => {
                        const activeDPs  = diagnosesPatientList.filter(dp => Number(dp.Status) === 1);
                        const restoreDPs = diagnosesPatientList.filter(dp => Number(dp.Status) === 0);
                        const filterByDate = (list) => dpDateFilter ? list.filter(dp => dp.Date && dp.Date.startsWith(dpDateFilter)) : list;
                        const currentList = filterByDate(diagnosesPatientTab === 'active' ? activeDPs : restoreDPs);

                        const handleToggleDPStatus = async (dp) => {
                          const newStatus = Number(dp.Status) === 1 ? 0 : 1;
                          try {
                            const res = await authFetch(`${BACKEND_URL}/dental/diagnoses-patient/${dp.DiagnosesPatientID}/status`, {
                              method: 'PUT', headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ Status: newStatus })
                            });
                            if (res.ok) {
                              setDiagnosesPatientList(prev => prev.map(x => x.DiagnosesPatientID === dp.DiagnosesPatientID ? { ...x, Status: newStatus } : x));
                              if (expandedDPId === dp.DiagnosesPatientID) setExpandedDPId(null);
                            }
                          } catch {}
                        };

                        return (
                        <div style={{ display:'flex', flexDirection:'column', gap:'12px', animation:'fadeIn 0.22s ease' }}>

                          {/* â"€â"€ Header: sub-tabs + date filter â"€â"€ */}
                          <div style={{ display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid rgba(255,255,255,0.06)', paddingBottom:'12px', flexWrap:'wrap' }}>
                            <div style={{ display:'flex', gap:'6px', flex:1 }}>
                              {[
                                { key:'active',  labelEn:'Active',   labelFr:'Actif',    count:activeDPs.length,  color:'#ef4444', activeBg:'rgba(239,68,68,0.13)' },
                                { key:'restore', labelEn:'Archived', labelFr:'Archivé', count:restoreDPs.length, color:'#38bdf8', activeBg:'rgba(56,189,248,0.11)' }
                              ].map(t => {
                                const isOn = diagnosesPatientTab === t.key;
                                return (
                                  <button key={t.key} type="button"
                                    onClick={() => { setDiagnosesPatientTab(t.key); setExpandedDPId(null); }}
                                    style={{ padding:'7px 16px', borderRadius:'10px', border:`1px solid ${isOn ? t.color+'44' : 'transparent'}`, fontWeight:700, fontSize:'12.5px', cursor:'pointer',
                                      background: isOn ? t.activeBg : 'rgba(255,255,255,0.03)', color: isOn ? t.color : '#64748b',
                                      boxShadow: isOn ? `0 2px 12px ${t.color}1a` : 'none',
                                      transition:'all 0.18s ease', display:'flex', alignItems:'center', gap:'6px' }}>
                                    {lang==='fr' ? t.labelFr : t.labelEn}
                                    <span style={{ background: isOn ? t.color : 'rgba(255,255,255,0.07)', color: isOn ? '#fff' : '#64748b',
                                      borderRadius:'7px', padding:'1px 7px', fontSize:'10.5px', fontWeight:700, transition:'all 0.18s ease' }}>
                                      {t.count}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <div style={{ display:'flex', alignItems:'center', gap:'5px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'9px', padding:'4px 9px' }}>
                              <Calendar size={12} color="#475569"/>
                              <input type="date" value={dpDateFilter} onChange={e => setDpDateFilter(e.target.value)}
                                style={{ background:'transparent', border:'none', outline:'none', color: dpDateFilter ? '#f1f5f9' : '#64748b', fontSize:'11.5px', cursor:'pointer', width:'120px' }}/>
                              {dpDateFilter && (
                                <button type="button" onClick={() => setDpDateFilter('')}
                                  style={{ background:'transparent', border:'none', color:'#475569', cursor:'pointer', padding:'1px', lineHeight:0, display:'flex' }}>
                                  <X size={12}/>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* â"€â"€ Cards list â"€â"€ */}
                          {currentList.length === 0 ? (
                            <div key={diagnosesPatientTab + dpDateFilter}
                              style={{ padding:'64px 20px', textAlign:'center', color:'#334155', fontSize:'12.5px', fontStyle:'italic', border:'1px dashed rgba(255,255,255,0.06)', borderRadius:'14px', display:'flex', flexDirection:'column', gap:'10px', alignItems:'center', animation:'fadeIn 0.2s ease' }}>
                              <Clipboard size={30} color="#1e293b"/>
                              {dpDateFilter
                                ? (lang==='fr' ? 'Aucun résultat pour cette date.' : 'No records for this date.')
                                : diagnosesPatientTab === 'active'
                                  ? (lang==='fr' ? 'Aucun dossier diagnostic actif.' : 'No active diagnosis records.')
                                  : (lang==='fr' ? 'Aucun dossier restauré.' : 'No restored records.')
                              }
                            </div>
                          ) : (
                            <div key={diagnosesPatientTab + dpDateFilter}
                              style={{ display:'flex', flexDirection:'column', gap:'8px', maxHeight:'calc(100vh - 60px)', overflowY:'auto', paddingRight:'4px', paddingBottom:'20px', animation:'fadeIn 0.18s ease' }}
                              className="scroll-custom dp-records-list">
                              {currentList.map(dp => {
                                const isExpanded = expandedDPId === dp.DiagnosesPatientID;
                                const isActive   = Number(dp.Status) === 1;
                                const accent     = isActive ? '#ef4444' : '#38bdf8';
                                const accentRgb  = isActive ? '239,68,68' : '56,189,248';
                                const diagList      = dp.diagnoses || [];
                                const diagCount     = diagList.length;
                                const grpDiagKey = d => `${d.ToothNumber||''}||${d.DiagnosisName||''}||${d.ServiceName||''}`;
                                const grpdDiagList = Object.values(diagList.reduce((acc, d) => {
                                  const k = grpDiagKey(d);
                                  if (!acc[k]) acc[k] = { ...d, _sides: d.SideNumber != null ? [d.SideNumber] : [], _allPhotos: d.photos||[] };
                                  else { if (d.SideNumber != null) acc[k]._sides.push(d.SideNumber); acc[k]._allPhotos = [...acc[k]._allPhotos, ...(d.photos||[])]; }
                                  return acc;
                                }, {}));
                                const servicesTotal = diagList.reduce((sum, d) => sum + (Number(d.ServicePrice) || 0), 0);
                                const isToday    = dp.Date && new Date(dp.Date).toDateString() === new Date().toDateString();
                                const dateLabel  = dp.Date
                                  ? new Date(dp.Date).toLocaleDateString(lang==='fr'?'fr-FR':'en-US', { weekday:'short', month:'short', day:'numeric', year:'numeric' })
                                  : '—';
                                const expandClass = isExpanded ? (isActive ? 'dp-expanded-active' : 'dp-expanded-restored') : '';
                                return (
                                  <div key={dp.DiagnosesPatientID} ref={el => dpCardRefs.current[dp.DiagnosesPatientID] = el} className={`dp-record-card ${expandClass}`}>

                                    {/* â"€â"€ Card header â"€â"€ */}
                                    <div onClick={() => {
                                        const newId = isExpanded ? null : dp.DiagnosesPatientID;
                                        setExpandedDPId(newId);
                                        if (newId) {
                                          requestAnimationFrame(() => {
                                            requestAnimationFrame(() => {
                                              dpCardRefs.current[newId]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                                            });
                                          });
                                        }
                                      }}
                                      style={{ display:'flex', alignItems:'center', gap:'12px', padding:'14px 16px', cursor:'pointer', userSelect:'none' }}>

                                      {/* Icon badge */}
                                      <div style={{ width:'44px', height:'44px', borderRadius:'12px', flexShrink:0,
                                        display:'flex', alignItems:'center', justifyContent:'center',
                                        background:`linear-gradient(135deg, rgba(${accentRgb},0.18), rgba(${accentRgb},0.06))`,
                                        border:`1px solid rgba(${accentRgb},0.28)`,
                                        boxShadow: isExpanded ? `0 0 16px rgba(${accentRgb},0.2)` : 'none',
                                        transition:'box-shadow 0.28s ease' }}>
                                        <Clipboard size={17} color={accent}/>
                                      </div>

                                      {/* Main info */}
                                      <div style={{ flex:1, minWidth:0 }}>
                                        {/* Row 1: date + today badge + status */}
                                        <div style={{ display:'flex', alignItems:'center', gap:'7px', flexWrap:'wrap', marginBottom:'5px' }}>
                                          <span style={{ fontSize:'13px', fontWeight:700, color:'#f1f5f9', letterSpacing:'-0.01em' }}>{dateLabel}</span>
                                          {isToday && (
                                            <span style={{ fontSize:'9px', fontWeight:800, letterSpacing:'0.06em', textTransform:'uppercase',
                                              background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', color:'#fff',
                                              padding:'2px 7px', borderRadius:'5px', flexShrink:0, boxShadow:'0 2px 8px rgba(59,130,246,0.35)' }}>
                                              {lang==='fr' ? "Aujourd'hui" : 'Today'}
                                            </span>
                                          )}
                                          <span style={{ fontSize:'9.5px', padding:'2px 8px', borderRadius:'5px', fontWeight:700, flexShrink:0,
                                            background:`rgba(${accentRgb},0.12)`, color:accent, border:`1px solid rgba(${accentRgb},0.22)` }}>
                                            {isActive ? (lang==='fr'?'Actif':'Active') : (lang==='fr'?'Archivé':'Archived')}
                                          </span>
                                          {reactivatedDPIds.has(dp.DiagnosesPatientID) && (
                                            <span style={{ fontSize:'9px', fontWeight:800, letterSpacing:'0.05em', textTransform:'uppercase',
                                              background:'rgba(34,197,94,0.15)', color:'#22c55e',
                                              border:'1px solid rgba(34,197,94,0.3)', padding:'2px 7px', borderRadius:'5px', flexShrink:0 }}>
                                              {lang==='fr' ? '↺ Réactivé' : '↺ Reactivated'}
                                            </span>
                                          )}
                                        </div>
                                        {/* Row 2: price + count + sessions + enddate + note */}
                                        <div style={{ display:'flex', alignItems:'center', gap:'7px', flexWrap:'wrap' }}>
                                          {dp.Price != null && Number(dp.Price) > 0 && (
                                            <span style={{ fontSize:'11.5px', fontWeight:700, color:'#fbbf24',
                                              background:'rgba(251,191,36,0.1)', border:'1px solid rgba(251,191,36,0.22)',
                                              padding:'2px 9px', borderRadius:'6px', flexShrink:0 }}>
                                              {Number(dp.Price).toFixed(0)} Dhs
                                            </span>
                                          )}
                                          <span style={{ fontSize:'11px', color:'#64748b',
                                            background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)',
                                            padding:'2px 8px', borderRadius:'6px', display:'flex', alignItems:'center', gap:'4px', flexShrink:0 }}>
                                            <Clipboard size={9} color="#64748b"/>
                                            {diagCount} {lang==='fr' ? (diagCount===1?'diagnostic':'diagnostics') : (diagCount===1?'diagnosis':'diagnoses')}
                                          </span>
                                          {dp.SessionCount != null && Number(dp.SessionCount) > 0 && (
                                            <span style={{ fontSize:'11px', color:'#a78bfa',
                                              background:'rgba(167,139,250,0.09)', border:'1px solid rgba(167,139,250,0.22)',
                                              padding:'2px 8px', borderRadius:'6px', flexShrink:0, display:'flex', alignItems:'center', gap:'3px' }}>
                                              <Calendar size={9} color="#a78bfa"/>
                                              {Number(dp.SessionCount)} {lang==='fr' ? (Number(dp.SessionCount)===1?'séance':'séances') : (Number(dp.SessionCount)===1?'session':'sessions')}
                                            </span>
                                          )}
                                          {servicesTotal > 0 && (
                                            <span style={{ fontSize:'11px', fontWeight:700, color:'#34d399',
                                              background:'rgba(52,211,153,0.09)', border:'1px solid rgba(52,211,153,0.2)',
                                              padding:'2px 8px', borderRadius:'6px', flexShrink:0, display:'flex', alignItems:'center', gap:'3px' }}>
                                              Σ {servicesTotal.toFixed(0)} Dhs
                                            </span>
                                          )}
                                          {!isActive && dp.EndDate && (
                                            <span style={{ fontSize:'10.5px', color:'#64748b',
                                              background:'rgba(100,116,139,0.07)', border:'1px solid rgba(100,116,139,0.18)',
                                              padding:'2px 8px', borderRadius:'6px', flexShrink:0 }}>
                                              {lang==='fr'?'Clôturé le':'Closed'} {new Date(dp.EndDate).toLocaleDateString(lang==='fr'?'fr-FR':'en-US', { day:'numeric', month:'short', year:'numeric' })}
                                            </span>
                                          )}
                                          {dp.Note && (
                                            <span style={{ fontSize:'11px', color:'#94a3b8', fontStyle:'italic',
                                              overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'160px' }}>
                                              {dp.Note}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Right: action + chevron */}
                                      <div style={{ display:'flex', alignItems:'center', gap:'8px', flexShrink:0 }}>
                                        <button type="button" onClick={(e) => { e.stopPropagation(); handlePrintDiagnosisRecord(dp); }}
                                          style={{ padding:'5px 10px', borderRadius:'8px', fontSize:'11px', fontWeight:700, cursor:'pointer', whiteSpace:'nowrap',
                                            border:'1px solid rgba(148,163,184,0.2)', background:'rgba(148,163,184,0.07)',
                                            color:'#94a3b8', transition:'all 0.18s ease', display:'flex', alignItems:'center', gap:'4px' }}
                                          onMouseEnter={e => { e.currentTarget.style.background='rgba(148,163,184,0.14)'; e.currentTarget.style.color='#f1f5f9'; }}
                                          onMouseLeave={e => { e.currentTarget.style.background='rgba(148,163,184,0.07)'; e.currentTarget.style.color='#94a3b8'; }}>
                                          <Printer size={11}/>{lang==='fr'?'Imprimer':'Print'}
                                        </button>
                                        <button type="button" onClick={(e) => { e.stopPropagation(); const _msg = isActive ? (lang==='fr'?'Archiver ce dossier ?':'Archive this diagnosis record?') : (lang==='fr'?'Restaurer ce dossier ?':'Restore this diagnosis record?'); if (!window.confirm(_msg)) return; handleToggleDPStatus(dp); }}
                                          style={{ padding:'5px 12px', borderRadius:'8px', fontSize:'11px', fontWeight:700, cursor:'pointer', whiteSpace:'nowrap',
                                            border: isActive ? '1px solid rgba(100,116,139,0.25)' : '1px solid rgba(56,189,248,0.25)',
                                            background: isActive ? 'rgba(100,116,139,0.08)' : 'rgba(56,189,248,0.08)',
                                            color: isActive ? '#64748b' : '#38bdf8', transition:'all 0.18s ease' }}>
                                          {isActive ? (lang==='fr'?'Archiver':'Archive') : (lang==='fr'?'Restaurer':'Restore')}
                                        </button>
                                        <div style={{ width:'24px', height:'24px', display:'flex', alignItems:'center', justifyContent:'center',
                                          borderRadius:'7px', flexShrink:0,
                                          background: isExpanded ? `rgba(${accentRgb},0.14)` : 'rgba(255,255,255,0.05)',
                                          transition:'background 0.22s ease' }}>
                                          <ChevronRight size={13} color={isExpanded ? accent : '#475569'}
                                            style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition:'transform 0.28s cubic-bezier(0.4,0,0.2,1)', display:'block' }}/>
                                        </div>
                                      </div>
                                    </div>

                                    {/* â"€â"€ Expandable detail — always rendered, height-animated â"€â"€ */}
                                    <div className="dp-expand-panel"
                                      style={{
                                        maxHeight: isExpanded ? '2000px' : '0px',
                                        opacity: isExpanded ? 1 : 0,
                                        borderTopColor: isExpanded ? `rgba(${accentRgb},0.18)` : 'transparent',
                                        borderTopWidth: '1px', borderTopStyle: 'solid'
                                      }}>
                                      <div style={{ padding:'12px 16px 24px' }}>
                                        {diagCount === 0 ? (
                                          <div style={{ fontSize:'12px', color:'#475569', fontStyle:'italic', textAlign:'center', padding:'16px 0' }}>
                                            {lang==='fr' ? 'Aucun diagnostic lié.' : 'No linked diagnoses.'}
                                          </div>
                                        ) : (
                                          <div style={{ display:'flex', flexDirection:'column', gap:'7px', maxHeight:'200px', overflowY:'auto', paddingRight:'4px', paddingBottom:'24px' }} className="scroll-custom">
                                            {grpdDiagList.map((d) => (
                                              <div key={d.DiagnosisID} className="dp-diag-row"
                                                style={{ padding:'11px 13px',
                                                  background:`rgba(${accentRgb},0.04)`, border:`1px solid rgba(${accentRgb},0.1)` }}>
                                                {/* Name + tooth + side */}
                                                <div style={{ display:'flex', alignItems:'center', gap:'6px', flexWrap:'wrap', marginBottom:'5px' }}>
                                                  <span style={{ fontSize:'12.5px', fontWeight:700, color: isActive ? '#fca5a5' : '#bae6fd' }}>
                                                    {getDiagnosisIcon(d.DiagnosisName||'')} {d.DiagnosisName || 'Diagnosis'}
                                                  </span>
                                                  {d.ToothNumber && (
                                                    <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.1)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.2)', padding:'1px 7px', borderRadius:'5px', fontWeight:700, flexShrink:0 }}>
                                                      {(() => { const n = Number(d.ToothNumber); if (n===51) return lang==='fr'?'Supérieur':'Upper'; if (n===52) return lang==='fr'?'Inférieur':'Lower'; if (n===53) return lang==='fr'?'Tous':'All'; return `${lang==='fr'?'Dent':'Tooth'} ${d.ToothNumber}`; })()}
                                                    </span>
                                                  )}
                                                  {(d._sides&&d._sides.length>0?d._sides:d.SideNumber!=null?[d.SideNumber]:[]).map(s=><span key={s} style={{ fontSize:'10px', color:'#64748b', background:'rgba(255,255,255,0.05)', padding:'1px 6px', borderRadius:'4px' }}>{getSurfaceName(s)}</span>)}
                                                </div>
                                                {/* Service + service price */}
                                                <div style={{ display:'flex', gap:'7px', alignItems:'center', flexWrap:'wrap', marginBottom: d.Note || (d.photos && d.photos.length > 0) ? '5px' : 0 }}>
                                                  {d.ServiceName && (
                                                    <span style={{ fontSize:'11px', color:'#a78bfa', background:'rgba(167,139,250,0.09)', border:'1px solid rgba(167,139,250,0.18)', padding:'1px 8px', borderRadius:'5px' }}>
                                                      {d.ServiceName}
                                                    </span>
                                                  )}
                                                  {d.ServicePrice != null && Number(d.ServicePrice) > 0 && (
                                                    <span style={{ fontSize:'11px', color:'#34d399', fontWeight:700 }}>{Number(d.ServicePrice).toFixed(0)} Dhs</span>
                                                  )}
                                                </div>
                                                {/* Note */}
                                                {d.Note && (
                                                  <div style={{ fontSize:'11px', color:'#94a3b8', fontStyle:'italic', borderLeft:'2px solid rgba(255,255,255,0.1)', paddingLeft:'8px', marginBottom: d.photos && d.photos.length > 0 ? '6px' : 0 }}>
                                                    {d.Note}
                                                  </div>
                                                )}
                                                {/* Photos */}
                                                {d._allPhotos && d._allPhotos.length > 0 && (
                                                  <div style={{ display:'flex', gap:'5px', flexWrap:'wrap', marginTop:'4px' }}>
                                                    {d._allPhotos.map(ph => {
                                                      const url = `${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`;
                                                      return (
                                                        <div key={ph.PhotoID} onClick={(e) => { e.stopPropagation(); setLightboxPhoto(url); }}
                                                          style={{ width:'44px', height:'44px', borderRadius:'7px', overflow:'hidden', border:'1px solid rgba(255,255,255,0.1)', cursor:'pointer', flexShrink:0 }}>
                                                          <img src={url} alt="diag" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                                                        </div>
                                                      );
                                                    })}
                                                  </div>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        );
                      })()}

                      {activeWorkspaceTab === 'prescriptions' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', animation: 'fadeIn 0.2s ease', alignItems: 'start' }}>
                          
                          {/* Left Column: Treatments & Lab Requests */}
                          <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                              <Activity size={16} color="#a855f7" />
                              {lang === 'fr' ? 'Traitements Actifs & Demandes Labo' : 'Active Treatments & Lab Requests'}
                              <span style={{ fontSize: '11px', color: '#a855f7', background: 'rgba(168,85,247,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>
                                {dentalRecords.treatments.filter(t => t.StatusID !== 3).length}
                              </span>
                            </h3>

                            {editingLabTreatmentId && labReturnContext && (() => {
                              const _rt = (dentalRecords.treatments||[]).find(t => t.Real_WorkID === editingLabTreatmentId);
                              return (
                                <div style={{ background:'rgba(168,85,247,0.06)', border:'1px solid rgba(168,85,247,0.25)', borderRadius:'12px', padding:'14px 16px', marginBottom:'8px', display:'flex', flexDirection:'column', gap:'12px' }}>
                                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:'1px solid rgba(168,85,247,0.12)', paddingBottom:'8px' }}>
                                    <span style={{ fontSize:'12px', fontWeight:800, color:'#c084fc', display:'flex', alignItems:'center', gap:'6px' }}><Activity size={14} color="#a855f7"/>{lang==='fr'?'Demande Labo':'Lab Request'}{_rt&&<span style={{ fontWeight:500, color:'#94a3b8', fontSize:'11px' }}> — {getToothDisplayName(_rt.ToothNumber)}{_rt.SideNumber?` (${getSurfaceName(_rt.SideNumber)})`:''} · {_rt.ServiceName}</span>}</span>
                                    <button type="button" onClick={()=>{ setEditingLabTreatmentId(null); setActiveWorkspaceTab(labReturnContext.tab); setLabReturnContext(null); }} style={{ background:'transparent', border:'none', color:'#64748b', cursor:'pointer', display:'flex', alignItems:'center', padding:'4px' }}><X size={14}/></button>
                                  </div>
                                  <div>
                                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'5px' }}><span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Laboratoire *':'Laboratory *'}</span><button type="button" onClick={()=>setShowNewLabForm(p=>!p)} style={{ fontSize:'9px', fontWeight:700, color:showNewLabForm?'#ef4444':'#a855f7', background:'transparent', border:'none', cursor:'pointer' }}>{showNewLabForm?(lang==='fr'?'✕ Annuler':'✕ Cancel'):(lang==='fr'?'+ Nouveau Lab':'+ New Lab')}</button></div>
                                    {showNewLabForm&&(<div style={{ background:'rgba(168,85,247,0.05)', border:'1px solid rgba(168,85,247,0.15)', borderRadius:'7px', padding:'8px', marginBottom:'6px', display:'flex', flexDirection:'column', gap:'4px' }}><input placeholder={lang==='fr'?'Nom du lab *':'Lab name *'} value={newLabForm.Name} onChange={e=>setNewLabForm(p=>({...p,Name:e.target.value}))} style={{ background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px', padding:'4px 7px', color:'#f1f5f9', fontSize:'10px', outline:'none', width:'100%', boxSizing:'border-box' }}/><input placeholder={lang==='fr'?'Localisation':'Location'} value={newLabForm.Location} onChange={e=>setNewLabForm(p=>({...p,Location:e.target.value}))} style={{ background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px', padding:'4px 7px', color:'#f1f5f9', fontSize:'10px', outline:'none', width:'100%', boxSizing:'border-box' }}/><input placeholder={lang==='fr'?'Téléphone':'Phone'} value={newLabForm.PhoneNumber} onChange={e=>setNewLabForm(p=>({...p,PhoneNumber:e.target.value}))} style={{ background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px', padding:'4px 7px', color:'#f1f5f9', fontSize:'10px', outline:'none', width:'100%', boxSizing:'border-box' }}/><button type="button" onClick={handleCreateLab} style={{ background:'rgba(168,85,247,0.15)', border:'1px solid rgba(168,85,247,0.3)', borderRadius:'5px', color:'#c084fc', fontSize:'10px', fontWeight:700, padding:'4px 8px', cursor:'pointer', alignSelf:'flex-start' }}>{lang==='fr'?'Créer':'Create'}</button></div>)}
                                    <div style={{ display:'flex', flexWrap:'wrap', gap:'5px', maxHeight:'88px', overflowY:'auto' }} className="scroll-custom">{labs.length===0?(<span style={{ fontSize:'10px', color:'#475569', fontStyle:'italic' }}>{lang==='fr'?'Aucun lab':'No labs yet'}</span>):labs.map(l=>(<button key={l.LabID} type="button" onClick={()=>setLabFormData(p=>({...p,LabID:l.LabID}))} style={{ padding:'5px 9px', borderRadius:'6px', border:`1px solid ${String(labFormData.LabID)===String(l.LabID)?'rgba(168,85,247,0.6)':'rgba(255,255,255,0.07)'}`, background:String(labFormData.LabID)===String(l.LabID)?'rgba(168,85,247,0.18)':'rgba(255,255,255,0.02)', cursor:'pointer', textAlign:'left' }}><div style={{ fontSize:'10.5px', fontWeight:600, color:String(labFormData.LabID)===String(l.LabID)?'#c084fc':'#cbd5e1' }}>{l.Name}</div>{l.Location&&<div style={{ fontSize:'9px', color:'#64748b' }}>{l.Location}</div>}</button>))}</div>
                                  </div>
                                  <div>
                                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'5px' }}><span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Mat\u00E9riau *':'Material *'}</span><button type="button" onClick={()=>setShowNewMaterialForm(p=>!p)} style={{ fontSize:'9px', fontWeight:700, color:showNewMaterialForm?'#ef4444':'#a855f7', background:'transparent', border:'none', cursor:'pointer' }}>{showNewMaterialForm?(lang==='fr'?'✕ Annuler':'✕ Cancel'):(lang==='fr'?'+ Nouveau Mat.':'+ New Material')}</button></div>
                                    {showNewMaterialForm&&(<div style={{ background:'rgba(168,85,247,0.05)', border:'1px solid rgba(168,85,247,0.15)', borderRadius:'7px', padding:'8px', marginBottom:'6px', display:'flex', flexDirection:'column', gap:'4px' }}><input placeholder={lang==='fr'?'Nom *':'Name *'} value={newMaterialForm.Name} onChange={e=>setNewMaterialForm(p=>({...p,Name:e.target.value}))} style={{ background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px', padding:'4px 7px', color:'#f1f5f9', fontSize:'10px', outline:'none', width:'100%', boxSizing:'border-box' }}/><input placeholder="Code" value={newMaterialForm.Code} onChange={e=>setNewMaterialForm(p=>({...p,Code:e.target.value}))} style={{ background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'5px', padding:'4px 7px', color:'#f1f5f9', fontSize:'10px', outline:'none', width:'100%', boxSizing:'border-box' }}/><button type="button" onClick={handleCreateMaterialType} style={{ background:'rgba(168,85,247,0.15)', border:'1px solid rgba(168,85,247,0.3)', borderRadius:'5px', color:'#c084fc', fontSize:'10px', fontWeight:700, padding:'4px 8px', cursor:'pointer', alignSelf:'flex-start' }}>{lang==='fr'?'Créer':'Create'}</button></div>)}
                                    <div style={{ display:'flex', flexWrap:'wrap', gap:'5px', maxHeight:'88px', overflowY:'auto' }} className="scroll-custom">{materials.length===0?(<span style={{ fontSize:'10px', color:'#475569', fontStyle:'italic' }}>{lang==='fr'?'Aucun matériau':'No materials yet'}</span>):materials.map(m=>(<button key={m.Type_Of_MaterialID} type="button" onClick={()=>setLabFormData(p=>({...p,Type_Of_MaterialID:m.Type_Of_MaterialID}))} style={{ padding:'5px 9px', borderRadius:'6px', border:`1px solid ${String(labFormData.Type_Of_MaterialID)===String(m.Type_Of_MaterialID)?'rgba(168,85,247,0.6)':'rgba(255,255,255,0.07)'}`, background:String(labFormData.Type_Of_MaterialID)===String(m.Type_Of_MaterialID)?'rgba(168,85,247,0.18)':'rgba(255,255,255,0.02)', cursor:'pointer', textAlign:'left' }}><div style={{ fontSize:'10.5px', fontWeight:600, color:String(labFormData.Type_Of_MaterialID)===String(m.Type_Of_MaterialID)?'#c084fc':'#cbd5e1' }}>{m.Name}{m.Code?' ('+m.Code+')':''}</div></button>))}</div>
                                  </div>
                                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px' }}>
                                    <div><span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Date d\u0027envoi':'Send Date'}</span><input type="date" value={labFormData.SendAt||''} onChange={e=>{ const v=e.target.value; setLabFormData(p=>({...p,SendAt:v,Status:v&&!p.ReceivedAt?'Sent':!v&&!p.ReceivedAt?'Pending':p.Status})); }} style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 7px', color:'#f1f5f9', fontSize:'11px', outline:'none', boxSizing:'border-box', colorScheme:'dark' }}/></div>
                                    <div><span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>{lang==='fr'?'Re\u00E7u':'Received'}</span><input type="date" value={labFormData.ReceivedAt||''} onChange={e=>{ const v=e.target.value; setLabFormData(p=>({...p,ReceivedAt:v,Status:v?(v<=new Date().toISOString().split('T')[0]?'Received':'Sent'):p.SendAt?'Sent':'Pending'})); }} style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'5px 7px', color:'#f1f5f9', fontSize:'11px', outline:'none', boxSizing:'border-box', colorScheme:'dark' }}/></div>
                                  </div>
                                  <div style={{ display:'flex', gap:'4px', flexWrap:'wrap' }}>{['Pending','Sent','In Progress','Received','Completed'].map(s=>(<button key={s} type="button" onClick={()=>setLabFormData(p=>({...p,Status:s}))} style={{ padding:'3px 6px', borderRadius:'5px', border:`1px solid ${labFormData.Status===s?'rgba(168,85,247,0.5)':'rgba(255,255,255,0.07)'}`, background:labFormData.Status===s?'rgba(168,85,247,0.15)':'rgba(255,255,255,0.02)', color:labFormData.Status===s?'#c084fc':'#64748b', fontSize:'10px', fontWeight:600, cursor:'pointer' }}>{lang==='fr'?{'Pending':'En attente','Sent':'Envoy\u00E9','In Progress':'En cours','Received':'Re\u00E7u','Completed':'Termin\u00E9'}[s]||s:s}</button>))}</div>
                                  <textarea value={labFormData.Note} onChange={e=>setLabFormData(p=>({...p,Note:e.target.value}))} placeholder={lang==='fr'?'Notes lab...':'Lab notes...'} style={{ width:'100%', height:'42px', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'7px', padding:'6px 8px', color:'#fff', fontSize:'11px', resize:'none', outline:'none', boxSizing:'border-box' }}/>
                                  <div style={{ display:'flex', gap:'8px' }}>
                                    <button type="button" disabled={labSaving} onClick={()=>handleSaveLabInfo(editingLabTreatmentId)} style={{ flex:1, background:'linear-gradient(135deg,#7c3aed,#a855f7)', border:'none', borderRadius:'8px', color:'#fff', padding:'8px', fontSize:'11.5px', fontWeight:700, cursor:labSaving?'wait':'pointer', boxShadow:'0 2px 8px rgba(168,85,247,0.25)', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', opacity:labSaving?0.7:1 }}>{labSaving?(lang==='fr'?'Enregistrement...':'Saving...'):<><Send size={12}/>{lang==='fr'?'Enregistrer':'Save Lab Job'}</> }</button>
                                    <button type="button" onClick={()=>{ setEditingLabTreatmentId(null); setActiveWorkspaceTab(labReturnContext.tab); setLabReturnContext(null); }} style={{ background:'transparent', border:'1px solid rgba(100,116,139,0.3)', borderRadius:'8px', color:'#64748b', padding:'8px 12px', fontSize:'11px', fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:'4px' }}><X size={11}/>{lang==='fr'?'Annuler':'Cancel'}</button>
                                  </div>
                                </div>
                              );
                            })()}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: 'calc(100vh - 280px)', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                              {dentalRecords.treatments.filter(t => t.StatusID !== 3).length === 0 ? (
                                <div style={{ padding: '50px 20px', textAlign: 'center', color: '#475569', fontSize: '13px', fontStyle: 'italic', background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '12px' }}>
                                  {lang === 'fr' ? 'Aucun traitement actif pour ce patient' : 'No active treatments for this patient.'}
                                </div>
                              ) : (
                                dentalRecords.treatments.filter(t => t.StatusID !== 3).map((t) => {
                                  const matchingPhotos = (dentalRecords.photos || []).filter(ph => ph.Real_WorkID === t.Real_WorkID);
                                  const lab = (dentalRecords.labWorks || []).find(lw => lw.Real_WorkID === t.Real_WorkID);

                                  const statusLabels = {
                                    '1': { text: lang === 'fr' ? 'Planifié' : 'Planned', color: '#eab308', bg: 'rgba(234,179,8,0.1)' },
                                    '2': { text: lang === 'fr' ? 'En Cours' : 'In Progress', color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
                                    '3': { text: lang === 'fr' ? 'Complété' : 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.1)' }
                                  };
                                  const status = statusLabels[String(t.StatusID)] || { text: lang === 'fr' ? 'Complété' : 'Completed', color: '#10b981', bg: 'rgba(16,185,129,0.1)' };

                                  return (
                                    <div 
                                      key={t.Real_WorkID}
                                      style={{
                                        background: 'rgba(255,255,255,0.015)',
                                        border: '1px solid rgba(255,255,255,0.04)',
                                        borderRadius: '10px',
                                        padding: '12px 14px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px',
                                        transition: 'all 0.2s'
                                      }}
                                      className="hover-elevate"
                                    >
                                      {/* Tooth Number, Surface, Status */}
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '13.5px', color: '#f8fafc', fontWeight: 700 }}>
                                          {getToothDisplayName(t.ToothNumber)}{t.SideNumber ? ` (${getSurfaceName(t.SideNumber)})` : ''}
                                        </span>
                                        <span style={{
                                          fontSize: '9.5px',
                                          fontWeight: 700,
                                          padding: '2px 8px',
                                          borderRadius: '6px',
                                          color: status.color,
                                          background: status.bg,
                                          border: `1px solid ${status.color}33`
                                        }}>
                                          {status.text}
                                        </span>
                                      </div>

                                      {/* Service Name & Price / Date */}
                                      <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 600 }}>
                                            {t.ServiceName || 'Service'}
                                          </span>
                                          {t.ServicePrice && (
                                            <span style={{ fontSize: '12px', color: '#fff', fontWeight: 600 }}>
                                              ${Number(t.ServicePrice).toFixed(2)}
                                            </span>
                                          )}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                                          {lang === 'fr' ? 'Enregistré le' : 'Recorded on'} {new Date(t.CreatedAt).toLocaleDateString()}
                                        </div>
                                      </div>

                                      {/* Notes if any */}
                                      {t.Note && (
                                        <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', background: 'rgba(255,255,255,0.01)', padding: '6px 10px', borderRadius: '6px', borderLeft: '3px solid rgba(255,255,255,0.1)' }}>
                                          📝 {t.Note}
                                        </div>
                                      )}

                                      {/* Matching Photos */}
                                      {matchingPhotos.length > 0 && (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '2px' }}>
                                          {matchingPhotos.map(photo => {
                                            const photoUrl = `${BACKEND_URL}${photo.Path?.replace(/\\/g, '/')}`;
                                            return (
                                              <div 
                                                key={photo.PhotoID}
                                                style={{
                                                  width: '45px',
                                                  height: '45px',
                                                  border: '1px solid rgba(255,255,255,0.08)',
                                                  borderRadius: '6px',
                                                  overflow: 'hidden',
                                                  cursor: 'pointer'
                                                }}
                                                onClick={() => setLightboxPhoto(photoUrl)}
                                              >
                                                <img 
                                                  src={photoUrl} 
                                                  alt="After" 
                                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                                />
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}

                                      {/* Lab Request Info / Action */}
                                      <div style={{ marginTop: '4px' }}>
                                        {lab ? (
                                          <div style={{
                                            background: 'rgba(168,85,247,0.04)',
                                            border: '1px solid rgba(168,85,247,0.18)',
                                            borderRadius: '8px',
                                            padding: '10px 12px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '6px'
                                          }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                              <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Activity size={12} />
                                                {lang === 'fr' ? 'Demande Labo' : 'Lab Request'}
                                              </span>
                                              <span style={{
                                                fontSize: '9px', fontWeight: 700, padding: '1px 5px', borderRadius: '4px',
                                                background: lab.LabStatus==='Completed'?'rgba(16,185,129,0.15)':lab.LabStatus==='Received'?'rgba(226,232,240,0.1)':lab.LabStatus==='Sent'||lab.LabStatus==='In Progress'?'rgba(168,85,247,0.15)':'rgba(239,68,68,0.15)',
                                                color: lab.LabStatus==='Completed'?'#10b981':lab.LabStatus==='Received'?'#e2e8f0':lab.LabStatus==='Sent'||lab.LabStatus==='In Progress'?'#c084fc':'#ef4444',
                                                border: `1px solid ${lab.LabStatus==='Completed'?'rgba(16,185,129,0.3)':lab.LabStatus==='Received'?'rgba(226,232,240,0.2)':lab.LabStatus==='Sent'||lab.LabStatus==='In Progress'?'rgba(168,85,247,0.3)':'rgba(239,68,68,0.3)'}`
                                              }}>
                                                {lab.LabStatus}
                                              </span>
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#cbd5e1', fontWeight: 500 }}>
                                              🏢 Lab: <strong style={{ color: '#fff' }}>{lab.LabName}</strong>
                                            </div>
                                            <div style={{ fontSize: '11.5px', color: '#cbd5e1' }}>
                                              🧪 Material: <strong style={{ color: '#fff' }}>{lab.MaterialName}</strong>
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#64748b', display: 'flex', gap: '12px' }}>
                                              <span>{lang === 'fr' ? 'Envoyé' : 'Sent'}: {lab.SendAt ? new Date(lab.SendAt).toLocaleDateString() : '—'}</span>
                                              <span>{lang === 'fr' ? 'Reçu' : 'Recv'}: {lab.ReceivedAt ? new Date(lab.ReceivedAt).toLocaleDateString() : '—'}</span>
                                            </div>
                                            {lab.LabNote && (
                                              <div style={{ fontSize: '11px', color: '#94a3b8', fontStyle: 'italic', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '4px' }}>
                                                📝 {lab.LabNote}
                                              </div>
                                            )}
                                            {lab.LabStatus !== 'Completed' && (
                                            <button 
                                              type="button"
                                              onClick={() => handleEditLabClick(t)}
                                              style={{
                                                background: 'rgba(168,85,247,0.12)',
                                                border: '1px solid rgba(168,85,247,0.25)',
                                                color: '#c084fc',
                                                cursor: 'pointer',
                                                padding: '4px 10px',
                                                borderRadius: '5px',
                                                fontSize: '11px',
                                                fontWeight: 600,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                alignSelf: 'flex-start',
                                                marginTop: '4px'
                                              }}
                                            >
                                              <Edit2 size={10} />
                                              {lang === 'fr' ? 'Gérer Labo' : 'Manage Lab'}
                                            </button>
                                            )}
                                          </div>
                                        ) : (
                                          <button 
                                            type="button"
                                            onClick={() => handleEditLabClick(t)}
                                            style={{
                                              width: '100%',
                                              background: 'rgba(255,255,255,0.02)',
                                              border: '1px dashed rgba(255,255,255,0.1)',
                                              color: '#94a3b8',
                                              cursor: 'pointer',
                                              padding: '6px 12px',
                                              borderRadius: '8px',
                                              fontSize: '11.5px',
                                              fontWeight: 600,
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '6px',
                                              justifyContent: 'center',
                                              transition: 'all 0.15s'
                                            }}
                                            onMouseEnter={e => {
                                              e.currentTarget.style.borderColor = 'rgba(168,85,247,0.4)';
                                              e.currentTarget.style.color = '#c084fc';
                                              e.currentTarget.style.background = 'rgba(168,85,247,0.04)';
                                            }}
                                            onMouseLeave={e => {
                                              e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                                              e.currentTarget.style.color = '#94a3b8';
                                              e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
                                            }}
                                          >
                                            <Plus size={13} />
                                            {lang === 'fr' ? 'Demande Labo' : 'Add Lab Request'}
                                          </button>
                                        )}
                                      </div>

                                    </div>
                                  );
                                })
                              )}
                            </div>
                            {/* Lab Requests History */}
                            <div style={{ borderTop: '1px solid rgba(168,85,247,0.12)', paddingTop: '14px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                                <Activity size={13} color="#a855f7" />
                                <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#c084fc' }}>
                                  {lang === 'fr' ? 'Historique Demandes Labo' : 'Lab Requests History'}
                                </span>
                                <span style={{ fontSize: '10px', color: '#a855f7', background: 'rgba(168,85,247,0.1)', padding: '1px 6px', borderRadius: '8px', fontWeight: 600 }}>
                                  {(dentalRecords.labWorks || []).length}
                                </span>
                              </div>
                              {(dentalRecords.labWorks || []).length === 0 ? (
                                <div style={{ padding: '20px', textAlign: 'center', color: '#475569', fontSize: '12px', fontStyle: 'italic', background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(168,85,247,0.1)', borderRadius: '8px' }}>
                                  {lang === 'fr' ? 'Aucune demande labo pour ce patient' : 'No lab requests for this patient.'}
                                </div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '280px', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                                  {(dentalRecords.labWorks || []).map(lw => {
                                    const _trt = (dentalRecords.treatments || []).find(t => t.Real_WorkID === lw.Real_WorkID);
                                    const _lc = lw.LabStatus==='Completed'?'#10b981':lw.LabStatus==='Received'?'#e2e8f0':lw.LabStatus==='Sent'||lw.LabStatus==='In Progress'?'#a855f7':'#ef4444';
                                    return (
                                      <div key={lw.Sending_To_LabID} style={{ background: 'rgba(168,85,247,0.03)', border: '1px solid rgba(168,85,247,0.1)', borderRadius: '9px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <span style={{ fontSize: '12.5px', color: '#f8fafc', fontWeight: 700 }}>
                                            {_trt ? (getToothDisplayName(_trt.ToothNumber) + (_trt.SideNumber ? ' (' + getSurfaceName(_trt.SideNumber) + ')' : '')) : ('RW #' + lw.Real_WorkID)}
                                          </span>
                                          <span style={{ fontSize: '9px', fontWeight: 700, padding: '1px 6px', borderRadius: '5px', background: `${_lc}22`, color: _lc, border: `1px solid ${_lc}44` }}>
                                            {lw.LabStatus || 'Pending'}
                                          </span>
                                        </div>
                                        {_trt?.ServiceName && (
                                          <div style={{ fontSize: '11.5px', color: '#38bdf8', fontWeight: 600 }}>{_trt.ServiceName}</div>
                                        )}
                                        <div style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                          <span>Lab: <strong style={{ color: '#cbd5e1' }}>{lw.LabName || '—'}{lw.LabLocation ? ' · ' + lw.LabLocation : ''}</strong></span>
                                          <span>Material: <strong style={{ color: '#cbd5e1' }}>{lw.MaterialName || '—'}{lw.MaterialCode ? ' (' + lw.MaterialCode + ')' : ''}</strong></span>
                                        </div>
                                        <div style={{ fontSize: '10.5px', color: '#64748b', display: 'flex', gap: '14px' }}>
                                          <span>{lang==='fr'?'Envoyé':'Sent'}: {lw.SendAt ? new Date(lw.SendAt).toLocaleDateString() : '—'}</span>
                                          <span>{lang==='fr'?'Reçu':'Recv'}: {lw.ReceivedAt ? new Date(lw.ReceivedAt).toLocaleDateString() : '—'}</span>
                                        </div>
                                        {lw.LabNote && (
                                          <div style={{ fontSize: '10.5px', color: '#475569', fontStyle: 'italic', paddingTop: '3px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>{lw.LabNote}</div>
                                        )}
                                        {_trt && (
                                          <button type="button" onClick={() => handleEditLabClick(_trt)} style={{ alignSelf: 'flex-start', marginTop: '2px', background: 'transparent', border: '1px solid rgba(168,85,247,0.22)', borderRadius: '5px', color: '#a855f7', fontSize: '10px', fontWeight: 600, padding: '3px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }} onMouseEnter={e=>{e.currentTarget.style.background='rgba(168,85,247,0.1)';}} onMouseLeave={e=>{e.currentTarget.style.background='transparent';}}>
                                            <Edit2 size={9}/>{lang==='fr'?'Modifier':'Edit'}
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Right Column: Original Prescriptions */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%' }}>
                          {/* Header / Wizard toggle */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Pill size={16} color="#38bdf8" />
                              {lang === 'fr' ? 'Ordonnances du patient' : "Patient's Prescriptions"}
                              <span style={{ fontSize: '11px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '1px 7px', borderRadius: '9px', fontWeight: 600 }}>
                                {prescriptionsList.length}
                              </span>
                            </h3>
                            {!showPrescriptionWizard && (
                              <div style={{ display: 'flex', gap: '8px' }}>
                                {/* Image/Lab Request Button */}
                                <button 
                                  id="btn-lab-request"
                                  onClick={() => { fetchPaceOfPhotoPlaces(); fetchPhotoTypes(); setShowLabRequestModal(true); }}
                                  style={{ background: 'linear-gradient(135deg,#059669,#10b981)', border: 'none', color: '#fff', padding: '8px 13px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 8px rgba(16,185,129,0.25)' }}
                                >
                                  <FileText size={13} />
                                  {lang === 'fr' ? 'Demande Lab/Image' : 'Image / Lab Request'}
                                </button>
                                {/* Medication Prescription Button */}
                                <button 
                                  id="btn-medication-prescription"
                                  onClick={() => setShowPrescriptionWizard(true)}
                                  style={{ background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', border: 'none', color: '#fff', padding: '8px 13px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 8px rgba(14,165,233,0.25)' }}
                                >
                                  <Plus size={13} />
                                  {lang === 'fr' ? 'Nouvelle Ordonnance' : 'New Prescription'}
                                </button>
                              </div>
                            )}
                          </div>

                          {false ? (
                            /* OLD inline wizard removed — prescription handled by modal above */
                            <form onSubmit={handleSavePrescription} style={{ display: 'none' }}>
                              
                              {/* Left side: Selected Medications List & Config Cards */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '13px', color: '#fff', fontWeight: 700 }}>
                                    {lang === 'fr' ? 'Médicaments sélectionnés' : 'Selected Medications'}
                                  </span>
                                  <span style={{ fontSize: '11px', color: '#38bdf8', background: 'rgba(56,189,248,0.1)', padding: '2px 8px', borderRadius: '20px', fontWeight: 600 }}>
                                    {newPrescription.medications.length} {lang === 'fr' ? 'sélectionné(s)' : 'selected'}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '340px', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                                  {newPrescription.medications.length === 0 ? (
                                    <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b', fontSize: '12.5px', background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: '10px', fontStyle: 'italic' }}>
                                      {lang === 'fr' ? 'Sélectionnez des médicaments dans la liste de droite pour commencer.' : 'Select medications from the list on the right to get started.'}
                                    </div>
                                  ) : (
                                    newPrescription.medications.map((med, idx) => (
                                      <div key={idx} style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Pill size={16} color="#38bdf8" />
                                            <span style={{ color: '#fff', fontWeight: 600, fontSize: '13.5px' }}>{med.Name}</span>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveMedicationRow(idx)}
                                            style={{ background: 'rgba(239,68,68,0.1)', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                                          >
                                            <Trash2 size={13} />
                                          </button>
                                        </div>
                                        
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                          <div>
                                            <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                                              {lang === 'fr' ? 'Gélules par jour' : 'Capsules per day'}
                                            </label>
                                            <input
                                              type="number"
                                              min="0"
                                              value={med.NumberOfCapsuleInDay}
                                              onChange={e => updateSelectedMedication(med.Name, 'NumberOfCapsuleInDay', Number(e.target.value))}
                                              style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 10px', color: '#fff', fontSize: '13px', outline: 'none' }}
                                            />
                                          </div>
                                          <div>
                                            <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                                              {lang === 'fr' ? 'Durée (jours)' : 'Duration (days)'}
                                            </label>
                                            <input
                                              type="number"
                                              min="1"
                                              value={med.NumberOfDay}
                                              onChange={e => updateSelectedMedication(med.Name, 'NumberOfDay', Number(e.target.value))}
                                              style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 10px', color: '#fff', fontSize: '13px', outline: 'none' }}
                                            />
                                          </div>
                                        </div>

                                        <div>
                                          <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                                            {lang === 'fr' ? 'Note / Précisions' : 'Instruction / Note'}
                                          </label>
                                          <input
                                            type="text"
                                            value={med.Note || ''}
                                            onChange={e => updateSelectedMedication(med.Name, 'Note', e.target.value)}
                                            placeholder={lang === 'fr' ? 'ex: Prendre avec de l\'eau' : 'e.g. Take with water'}
                                            style={{ width: '100%', background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 10px', color: '#fff', fontSize: '13px', outline: 'none' }}
                                          />
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>

                                {/* Attached Photos Upload */}
                                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '12px' }}>
                                  <label style={{ fontSize: '12px', color: '#94a3b8', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                                    {lang === 'fr' ? 'Photos d\'ordonnances / Examens joints' : 'Attached Prescription Photos / Scans'}
                                  </label>
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                                    {(newPrescription.photos || []).map((p) => (
                                      <div key={p.PhotoID} style={{ position: 'relative', width: '50px', height: '50px', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', overflow: 'hidden' }}>
                                        <img 
                                          src={`${BACKEND_URL}${p.Path?.replace(/\\/g,'/')}`} 
                                          alt="Preview" 
                                          style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                          onClick={() => setLightboxPhoto(`${BACKEND_URL}${p.Path?.replace(/\\/g,'/')}`)}
                                        />
                                        <button 
                                          type="button" 
                                          onClick={() => handleDeletePrescriptionStagedPhoto(p.PhotoID)}
                                          style={{ position: 'absolute', top: '2px', right: '2px', background: 'rgba(239,68,68,0.85)', border: 'none', borderRadius: '50%', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justify: 'center', color: '#fff', cursor: 'pointer', padding: 0 }}
                                        >
                                          <X size={10} />
                                        </button>
                                      </div>
                                    ))}
                                    
                                    <label style={{ width: '50px', height: '50px', border: '1px dashed rgba(255,255,255,0.12)', borderRadius: '6px', display: 'flex', flexDirection: 'column', alignItems: 'center', justify: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.01)', transition: 'all 0.2s' }}
                                      onMouseEnter={e=>e.currentTarget.style.borderColor='rgba(56,189,248,0.4)'}
                                      onMouseLeave={e=>e.currentTarget.style.borderColor='rgba(255,255,255,0.12)'}
                                    >
                                      <input type="file" accept="image/*" onChange={handleUploadPrescriptionPhoto} style={{ display: 'none' }} />
                                      {uploadLoading ? (
                                        <span className="spinner" style={{ width: '14px', height: '14px', border: '2px solid transparent', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
                                      ) : (
                                        <>
                                          <Upload size={13} color="#64748b" />
                                          <span style={{ fontSize: '8px', color: '#64748b', marginTop: '2px' }}>Upload</span>
                                        </>
                                      )}
                                    </label>
                                  </div>
                                </div>
                              </div>

                              {/* Right side: Pills directory, Type selector, Note */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', borderLeft: '1px solid rgba(255,255,255,0.06)', paddingLeft: '24px' }}>
                                {/* Prescription Type Selection (Selectable Pills) */}
                                <div>
                                  <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                                    {lang === 'fr' ? 'Type d\'ordonnance' : 'Prescription Type'}
                                  </label>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    {['Standard', 'Chronic', 'Special'].map(type => {
                                      const isSelected = newPrescription.Type === type;
                                      const displayLabel = type === 'Chronic' && lang === 'fr' ? 'Chronique' : type === 'Special' && lang === 'fr' ? 'Spéciale' : type;
                                      return (
                                        <button
                                          key={type}
                                          type="button"
                                          onClick={() => setNewPrescription(prev => ({ ...prev, Type: type }))}
                                          style={{
                                            flex: 1,
                                            padding: '8px 12px',
                                            borderRadius: '8px',
                                            border: isSelected ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                                            background: isSelected ? 'rgba(56,189,248,0.15)' : 'rgba(255,255,255,0.02)',
                                            color: isSelected ? '#38bdf8' : '#94a3b8',
                                            fontSize: '12px',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            textAlign: 'center'
                                          }}
                                        >
                                          {displayLabel}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                {/* Global Instruction/Note */}
                                <div>
                                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'4px' }}>
                                    <label style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>
                                      {lang === 'fr' ? 'Note globale de l\'ordonnance' : 'Global Prescription Note'}
                                    </label>
                                    {speechSupported && (
                                      <button type="button" onClick={() => startVoice('rxNote')}
                                        title={activeVoiceField === 'rxNote' ? (lang==='fr'?'Arrêter':'Stop recording') : (lang==='fr'?'Dicter une note':'Dictate note')}
                                        style={{ background:'none', border:'none', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center', opacity: activeVoiceField && activeVoiceField !== 'rxNote' ? 0.3 : 1 }}>
                                        {activeVoiceField === 'rxNote'
                                          ? <MicOff size={13} color="#ef4444"/>
                                          : <Mic size={13} color="#64748b"/>}
                                      </button>
                                    )}
                                  </div>
                                  <input
                                    type="text"
                                    value={newPrescription.Note}
                                    onChange={e => setNewPrescription(prev => ({ ...prev, Note: e.target.value }))}
                                    placeholder={lang === 'fr' ? 'ex: Prendre après les repas' : 'e.g. Take after meals'}
                                    style={{ width: '100%', background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '13px', outline: 'none' }}
                                  />
                                </div>

                                {/* Medications Directory Search & Selectable Pills */}
                                <div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <label style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>
                                      {lang === 'fr' ? 'Rechercher & Sélectionner' : 'Search & Select'}
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => setShowNewMedicationForm(!showNewMedicationForm)}
                                      style={{ background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', color: '#38bdf8', padding: '2px 8px', borderRadius: '6px', fontSize: '10px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                      <Plus size={12} />
                                      {lang === 'fr' ? 'Nouveau' : 'Add New'}
                                    </button>
                                  </div>

                                  {showNewMedicationForm && (
                                    <div style={{ background: 'rgba(56,189,248,0.05)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '10px', padding: '12px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                      <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                                        {lang === 'fr' ? '➕ Créer un nouveau médicament' : '➕ Create New Medication'}
                                      </div>
                                      <input
                                        type="text"
                                        value={newMedicationVal}
                                        onChange={e => setNewMedicationVal(e.target.value)}
                                        placeholder={lang === 'fr' ? 'Nom du médicament *' : 'Medication name *'}
                                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '6px 10px', color: '#fff', fontSize: '12px', outline: 'none', width: '100%' }}
                                      />
                                      <div style={{ display: 'flex', gap: '6px' }}>
                                        <button
                                          type="button"
                                          onClick={handleCreateMedicationDb}
                                          style={{ flex: 1, background: 'linear-gradient(135deg,#0284c7,#0ea5e9)', border: 'none', color: '#fff', padding: '6px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                                        >
                                          {lang === 'fr' ? 'Créer & Sélectionner' : 'Create & Select'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => { setShowNewMedicationForm(false); setNewMedicationVal(''); }}
                                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', padding: '6px 10px', borderRadius: '6px', fontSize: '11px', cursor: 'pointer' }}
                                        >
                                          {lang === 'fr' ? 'Annuler' : 'Cancel'}
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {/* Filter Input */}
                                  <div style={{ position: 'relative', marginBottom: '10px' }}>
                                    <Search size={14} color="#64748b" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                                    <input
                                      type="text"
                                      value={medicationSearchQuery}
                                      onChange={e => setMedicationSearchQuery(e.target.value)}
                                      placeholder={lang === 'fr' ? 'Filtrer les médicaments...' : 'Filter medications...'}
                                      style={{ width: '100%', background: 'rgba(30,41,59,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px 12px 8px 30px', color: '#fff', fontSize: '12.5px', outline: 'none' }}
                                    />
                                  </div>

                                  {/* Pill Grid Container */}
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '150px', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                                    {medicationsDb
                                      .filter(m => m.Name.toLowerCase().includes(medicationSearchQuery.toLowerCase()))
                                      .map(m => {
                                        const isSelected = newPrescription.medications.some(med => med.Name === m.Name);
                                        return (
                                          <button
                                            key={m.MedicationsID}
                                            type="button"
                                            onClick={() => toggleMedicationSelection(m)}
                                            style={{
                                              padding: '6px 12px',
                                              borderRadius: '20px',
                                              border: isSelected ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.08)',
                                              background: isSelected ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.02)',
                                              color: isSelected ? '#10b981' : '#cbd5e1',
                                              fontSize: '11px',
                                              fontWeight: 500,
                                              cursor: 'pointer',
                                              transition: 'all 0.15s',
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '4px'
                                            }}
                                          >
                                            {isSelected ? <CheckCircle size={10} /> : <Plus size={10} />}
                                            {m.Name}
                                          </button>
                                        );
                                      })}
                                    {medicationsDb.filter(m => m.Name.toLowerCase().includes(medicationSearchQuery.toLowerCase())).length === 0 && (
                                      <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic', padding: '10px' }}>
                                        {lang === 'fr' ? 'Aucun médicament trouvé.' : 'No medications found.'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Save & Cancel Buttons */}
                                <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', marginTop: 'auto' }}>
                                  <button
                                    type="submit"
                                    style={{ flex: 1, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                  >
                                    <CheckCircle size={14} />
                                    {lang === 'fr' ? 'Enregistrer' : 'Save'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowPrescriptionWizard(false);
                                      setNewPrescription({ Note: '', Type: 'Standard', medications: [], photoIds: [], photos: [] });
                                    }}
                                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '10px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                                  >
                                    {lang === 'fr' ? 'Annuler' : 'Cancel'}
                                  </button>
                                </div>
                              </div>

                            </form>
                          ) : (
                            /* PRESCRIPTIONS LIST VIEW */
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                              {prescriptionsList.length === 0 ? (
                                <div style={{ padding: '50px 20px', textAlign: 'center', color: '#475569', fontSize: '13px', fontStyle: 'italic', background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '12px' }}>
                                  {lang === 'fr' ? 'Aucune ordonnance rédigée pour ce patient' : 'No prescriptions recorded for this patient.'}
                                </div>
                              ) : (
                                prescriptionsList.map((pres) => {
                                  const isLabRequest = pres.Type === 'LabRequest';
                                  const isLegacy = isLabRequest && pres.Note && pres.Note.trim().startsWith('{');
                                  let labParsed = {};
                                  if (isLegacy) { try { labParsed = JSON.parse(pres.Note); } catch(e) {} }
                                  return (
                                    <div 
                                      key={pres.PrescriptionID}
                                      style={{ 
                                        background: isLabRequest ? 'rgba(16,185,129,0.03)' : 'rgba(255,255,255,0.01)', 
                                        border: isLabRequest ? '1px solid rgba(16,185,129,0.18)' : '1px solid rgba(255,255,255,0.04)', 
                                        borderRadius: '12px', 
                                        padding: '16px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '12px',
                                        transition: 'transform 0.2s, box-shadow 0.2s',
                                      }}
                                      className="hover-elevate"
                                    >
                                      {/* Prescription Meta */}
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                          <span style={{ fontSize: '13px', color: '#f8fafc', fontWeight: 600 }}>
                                            {isLabRequest ? (
                                              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <FileText size={14} color="#10b981" />
                                                {lang === 'fr' ? `Demande Lab #${pres.PrescriptionID}` : `Lab Request #${pres.PrescriptionID}`}
                                              </span>
                                            ) : (
                                              lang === 'fr' ? `Ordonnance #${pres.PrescriptionID}` : `Prescription #${pres.PrescriptionID}`
                                            )}
                                          </span>
                                          <span style={{ 
                                            fontSize: '9.5px', 
                                            background: isLabRequest ? 'rgba(16,185,129,0.15)' : pres.Type === 'Chronic' ? 'rgba(217,70,239,0.1)' : pres.Type === 'Special' ? 'rgba(234,179,8,0.1)' : 'rgba(56,189,248,0.1)', 
                                            color: isLabRequest ? '#10b981' : pres.Type === 'Chronic' ? '#d946ef' : pres.Type === 'Special' ? '#facc15' : '#38bdf8', 
                                            padding: '1px 6px', 
                                            borderRadius: '4px', 
                                            fontWeight: 600 
                                          }}>
                                            {isLabRequest ? (isLegacy ? (labParsed.requestType || 'Lab Request') : (lang === 'fr' ? 'Demande Lab' : 'Lab Request')) : (pres.Type || 'Standard')}
                                          </span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                                            {new Date(pres.CreatedAt).toLocaleString()}
                                          </span>
                                          <button
                                            title={lang==='fr'?'Supprimer':'Delete'}
                                            onClick={() => handleDeletePrescription(pres.PrescriptionID)}
                                            style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.2)', color:'#ef4444', width:'30px', height:'30px', borderRadius:'7px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', flexShrink:0 }}
                                          ><Trash2 size={13}/></button>
                                          {isLabRequest ? (
                                            <>
                                              <button
                                                title="Send via WhatsApp"
                                                onClick={() => handleSendLabRequestWhatsApp(pres, selectedPatient, doctorInfo, workplaceInfo)}
                                                style={{ background: 'rgba(37,211,102,0.12)', border: '1px solid rgba(37,211,102,0.25)', color: '#25d366', width: '30px', height: '30px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                                              >
                                                <Send size={13} />
                                              </button>
                                              <button
                                                title="Print Request"
                                                onClick={() => handlePrintLabRequest(pres, selectedPatient, doctorInfo, workplaceInfo)}
                                                style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.25)', color: '#38bdf8', width: '30px', height: '30px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                                              >
                                                <Printer size={13} />
                                              </button>
                                            </>
                                          ) : (
                                            <>
                                              <button
                                                title="Send via WhatsApp"
                                                onClick={() => handleSendMedicationWhatsApp(pres, selectedPatient, doctorInfo, workplaceInfo)}
                                                style={{ background: 'rgba(37,211,102,0.12)', border: '1px solid rgba(37,211,102,0.25)', color: '#25d366', width: '30px', height: '30px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                                              >
                                                <Send size={13} />
                                              </button>
                                              <button
                                                title="Print Prescription"
                                                onClick={() => handlePrintMedication(pres, selectedPatient, doctorInfo, workplaceInfo)}
                                                style={{ background: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.25)', color: '#38bdf8', width: '30px', height: '30px', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                                              >
                                                <Printer size={13} />
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>

                                      {/* LAB REQUEST CARD CONTENT */}
                                      {isLabRequest ? (
                                        isLegacy ? (
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            {/* Request Name */}
                                            <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '8px', padding: '12px 14px' }}>
                                              <div style={{ fontSize: '14px', fontWeight: 700, color: '#f0fdf4' }}>
                                                {labParsed.requestName || '—'}
                                              </div>
                                              {labParsed.note && (
                                                <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', fontStyle: 'italic' }}>
                                                  {labParsed.note}
                                                </div>
                                              )}
                                            </div>
                                            {/* Place Info */}
                                            {pres.place && (
                                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', padding: '10px 12px' }}>
                                                <MapPin size={14} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                                                <div>
                                                  <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#e2e8f0' }}>{pres.place.Name}</div>
                                                  {pres.place.Location && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>📍 {pres.place.Location}</div>}
                                                  {pres.place.PhoneNumber && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '1px' }}>📞 {pres.place.PhoneNumber}</div>}
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        ) : (
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            {/* Relational Requests List */}
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                              {(pres.labRequests || []).map((req, reqIdx) => {
                                                const uploaded = !!req.PhotoUploaded;
                                                const uploadKey = `${pres.PrescriptionID}_${req.PhotoOfPresecreptionID}`;
                                                const isUploading = labPhotoUploadingKey === uploadKey;
                                                return (
                                                  <div
                                                    key={reqIdx}
                                                    style={{
                                                      background: uploaded ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.05)',
                                                      border: `1px solid ${uploaded ? 'rgba(16,185,129,0.28)' : 'rgba(239,68,68,0.28)'}`,
                                                      borderRadius: '8px',
                                                      padding: '10px 12px',
                                                      display: 'flex',
                                                      flexDirection: 'column',
                                                      gap: '6px',
                                                      transition: 'border-color 0.2s, background 0.2s'
                                                    }}
                                                  >
                                                    {/* Row: type name + action button */}
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                      <div style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: uploaded ? '#34d399' : '#f87171' }}>
                                                        {uploaded
                                                          ? <CheckCircle size={13} color="#34d399" />
                                                          : <AlertTriangle size={13} color="#f87171" />}
                                                        {req.RequestTypeName || 'Lab / Image Request'}
                                                      </div>
                                                      {uploaded ? (
                                                        <button
                                                          onClick={() => setLabPhotoViewModal({ src: `${BACKEND_URL}/uploads/patients/${req.PhotoUploaded}`, presId: pres.PrescriptionID, photoTypeId: req.PhotoOfPresecreptionID, requestName: req.RequestTypeName || 'Image' })}
                                                          style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '6px', color: '#34d399', fontSize: '11px', fontWeight: 600, padding: '4px 9px', cursor: 'pointer' }}
                                                        >
                                                          <Eye size={11} /> {lang === 'fr' ? 'Voir / Modifier' : 'View / Edit'}
                                                        </button>
                                                      ) : (
                                                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '6px', color: isUploading ? '#94a3b8' : '#f87171', fontSize: '11px', fontWeight: 600, padding: '4px 9px', cursor: isUploading ? 'wait' : 'pointer' }}>
                                                          <Upload size={11} />
                                                          {isUploading ? (lang === 'fr' ? 'Envoi...' : 'Uploading...') : (lang === 'fr' ? 'Uploader' : 'Upload')}
                                                          <input type="file" accept="image/*,.pdf" hidden disabled={isUploading}
                                                            onChange={e => { if (e.target.files[0]) handleUploadLabPhoto(pres.PrescriptionID, req.PhotoOfPresecreptionID, e.target.files[0]); }} />
                                                        </label>
                                                      )}
                                                    </div>
                                                    {/* Place info */}
                                                    {req.PlaceName && (
                                                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '11.5px', color: '#94a3b8', borderTop: `1px solid ${uploaded ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'}`, paddingTop: '6px', marginTop: '2px' }}>
                                                        <MapPin size={12} color={uploaded ? '#10b981' : '#f87171'} style={{ flexShrink: 0, marginTop: '2px' }} />
                                                        <div>
                                                          <span style={{ fontWeight: 600, color: '#cbd5e1' }}>{req.PlaceName}</span>
                                                          {req.PlaceLocation && <span style={{ opacity: 0.8 }}> · 📍 {req.PlaceLocation}</span>}
                                                          {req.PlacePhone && <span style={{ opacity: 0.8 }}> · 📞 {req.PlacePhone}</span>}
                                                        </div>
                                                      </div>
                                                    )}
                                                    {/* Status line */}
                                                    <div style={{ fontSize: '10.5px', fontStyle: 'italic', color: uploaded ? 'rgba(52,211,153,0.7)' : 'rgba(248,113,113,0.7)' }}>
                                                      {uploaded
                                                        ? `✓ ${lang === 'fr' ? 'Uploadé le' : 'Uploaded'} ${req.WhenUploadedPhoto ? new Date(req.WhenUploadedPhoto).toLocaleDateString() : ''}`
                                                        : (lang === 'fr' ? '⚠ Image non reçue' : '⚠ Image not yet uploaded')}
                                                    </div>
                                                  </div>
                                                );
                                              })}
                                            </div>
                                            {pres.Note && (
                                              <div style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', background: 'rgba(16,185,129,0.02)', padding: '8px 12px', borderRadius: '6px', borderLeft: '3px solid rgba(16,185,129,0.3)', marginTop: '4px' }}>
                                                📝 {pres.Note}
                                              </div>
                                            )}
                                          </div>
                                        )
                                      ) : (
                                        /* MEDICATION PRESCRIPTION CARD CONTENT */
                                        <>
                                          {/* Medications List */}
                                          {pres.medications && pres.medications.length > 0 && (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                              {pres.medications.map((med, mIdx) => (
                                                <div 
                                                  key={mIdx}
                                                  style={{ 
                                                    display: 'grid', 
                                                    gridTemplateColumns: '1.5fr 1fr 1fr', 
                                                    gap: '12px', 
                                                    alignItems: 'center', 
                                                    background: 'rgba(255,255,255,0.01)', 
                                                    padding: '10px 12px', 
                                                    borderRadius: '8px', 
                                                    border: '1px solid rgba(255,255,255,0.03)' 
                                                  }}
                                                >
                                                  <div>
                                                    <div style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: 600 }}>
                                                      {med.Name}
                                                    </div>
                                                    {med.Note && (
                                                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                                                        {med.Note}
                                                      </div>
                                                    )}
                                                  </div>
                                                  <div style={{ fontSize: '12px', color: '#94a3b8' }}>
                                                    {med.UsageName}
                                                  </div>
                                                  <div style={{ fontSize: '12px', color: '#94a3b8', textAlign: 'right' }}>
                                                    {med.NbrOfDays}d ({med.NbrOfCapsules} caps)
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* Prescription Global Note */}
                                          {pres.Note && (
                                            <div style={{ fontSize: '12.5px', color: '#94a3b8', fontStyle: 'italic', background: 'rgba(255,255,255,0.005)', padding: '8px 12px', borderRadius: '6px', borderLeft: '3px solid rgba(255,255,255,0.1)' }}>
                                              {pres.Note}
                                            </div>
                                          )}

                                          {/* Photos List */}
                                          {pres.photos && pres.photos.length > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
                                              {pres.photos.map((ph) => (
                                                <div 
                                                  key={ph.PhotoID}
                                                  style={{ 
                                                    width: '56px', 
                                                    height: '56px', 
                                                    border: '1px solid rgba(255,255,255,0.08)', 
                                                    borderRadius: '6px', 
                                                    overflow: 'hidden',
                                                    cursor: 'pointer' 
                                                  }}
                                                  onClick={() => setLightboxPhoto(`${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`)}
                                                >
                                                  <img 
                                                    src={`${BACKEND_URL}${ph.Path?.replace(/\\/g,'/')}`} 
                                                    alt={ph.Name || 'Prescription Scans'} 
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                  />
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}


                          </div>

                        </div>
                      )}

                      {/* â"€â"€ SESSIONS TAB â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€ */}
                      {activeWorkspaceTab === 'sessions' && (() => {
                        const activeSessions  = tretSessions.filter(s => s.Status !== 0);
                        const archiveSessions = tretSessions.filter(s => s.Status === 0);
                        const visibleSessions = sessSubTab === 'active' ? activeSessions : archiveSessions;
                        return (
                          <div style={{ display:'flex', flexDirection:'column', gap:'18px', animation:'fadeIn 0.2s ease' }}>

                            {/* Sub-tab pills */}
                            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'10px' }}>
                              <div style={{ display:'flex', background:'rgba(15,23,42,0.5)', borderRadius:'10px', padding:'3px', border:'1px solid rgba(255,255,255,0.06)' }}>
                                {[
                                  { key:'active',  labelEn:'Active',  labelFr:'Actif',   count: activeSessions.length },
                                  { key:'archive', labelEn:'Archive', labelFr:'Archive', count: archiveSessions.length }
                                ].map(st => (
                                  <button key={st.key} onClick={() => setSessSubTab(st.key)}
                                    style={{ padding:'7px 18px', borderRadius:'8px', border:'none', cursor:'pointer', transition:'all 0.2s',
                                      background: sessSubTab === st.key ? 'linear-gradient(135deg,rgba(56,189,248,0.2),rgba(59,130,246,0.15))' : 'transparent',
                                      color: sessSubTab === st.key ? '#38bdf8' : '#64748b',
                                      fontWeight: sessSubTab === st.key ? 700 : 500, fontSize:'13px',
                                      boxShadow: sessSubTab === st.key ? '0 2px 8px rgba(56,189,248,0.15)' : 'none',
                                      display:'flex', alignItems:'center', gap:'6px'
                                    }}>
                                    {lang === 'fr' ? st.labelFr : st.labelEn}
                                    <span style={{ fontSize:'10px', background: sessSubTab === st.key ? 'rgba(56,189,248,0.25)' : 'rgba(255,255,255,0.06)', color: sessSubTab === st.key ? '#38bdf8' : '#64748b', borderRadius:'8px', padding:'0 6px', fontWeight:700, minWidth:'18px', textAlign:'center' }}>
                                      {st.count}
                                    </span>
                                  </button>
                                ))}
                              </div>
                              <span style={{ fontSize:'11px', color:'#475569', fontStyle:'italic' }}>
                                {lang === 'fr' ? 'Utilisez le bouton + Séance pour créer la séance du jour.' : 'Use the + Session button to create today\'s session.'}
                              </span>
                            </div>

                            {/* Sessions list */}
                            {visibleSessions.length === 0 ? (
                              <div style={{ padding:'60px 20px', textAlign:'center', color:'#475569', fontSize:'13px', fontStyle:'italic', background:'rgba(255,255,255,0.01)', border:'1px dashed rgba(255,255,255,0.06)', borderRadius:'14px' }}>
                                <BadgeCheck size={28} color="#334155" style={{ marginBottom:'10px', opacity:0.5 }} />
                                <br/>
                                {sessSubTab === 'active'
                                  ? (lang === 'fr' ? 'Aucune session active.' : 'No active sessions.')
                                  : (lang === 'fr' ? 'Aucune session archivée.' : 'No archived sessions.')}
                              </div>
                            ) : (
                              <div className="dp-sessions-list scroll-custom" style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                                {visibleSessions.map(session => {
                                  const sessionPrice        = Number(session.Price) || 0;
                                  const treatments          = session.treatments || [];
                                  const diagnoses           = session.diagnoses  || [];
                                  const _grpDiagKey = d => `t${d.ToothNumber||''}||dn${d.DiagnosisName||''}||sn${d.ServiceName||''}`;
                                  const grpdDiagnoses = Object.values(diagnoses.reduce((acc, d) => {
                                    const k = _grpDiagKey(d);
                                    if (!acc[k]) acc[k] = { ...d, _sides: d.SideNumber != null ? [d.SideNumber] : [] };
                                    else if (d.SideNumber != null) acc[k]._sides.push(d.SideNumber);
                                    return acc;
                                  }, {}));
                                  const sessDateStr         = session.Date ? session.Date.substring(0, 10) : '';
                                  const completedTreatments = treatments.filter(t => {
                                    if (t.StatusID !== 3) return false;
                                    const created = t.CreatedAt ? new Date(t.CreatedAt).toLocaleDateString('sv') : null;
                                    return created === sessDateStr;
                                  });
                                  const continuedTreatments = treatments.filter(t => {
                                    if (t.StatusID !== 3) return false;
                                    const created = t.CreatedAt ? new Date(t.CreatedAt).toLocaleDateString('sv') : null;
                                    return created !== sessDateStr;
                                  });
                                  const pendingTreatments   = treatments.filter(t => t.StatusID !== 3);
                                                  const _grpKey = t => `t${t.ToothNumber||''}||s${t.ServicesID||t.ServiceName||''}`;
                                                  const _grpArr = arr => Object.values(arr.reduce((acc, t) => {
                                                    const k = _grpKey(t);
                                                    if (!acc[k]) acc[k] = { ...t, _sides: t.SideNumber != null ? [t.SideNumber] : [] };
                                                    else if (t.SideNumber != null) acc[k]._sides.push(t.SideNumber);
                                                    return acc;
                                                  }, {}));
                                                  const grpCompleted = _grpArr(completedTreatments);
                                                  const grpPending   = _grpArr(pendingTreatments);
                                                  const grpContinued = _grpArr(continuedTreatments);
                                  const completedServTotal  = grpCompleted.reduce((sum, t) => sum + (Number(t.InvoiceTotal || t.ServicePrice) || 0), 0);
                                  const sessionDP           = diagnosesPatientList.find(dp => dp.Date && dp.Date.split('T')[0] === sessDateStr);
                                  const dpVisitPrice        = sessionDP ? (Number(sessionDP.Price) || 0) : 0;
                                  const grandTotal          = sessionPrice + dpVisitPrice + completedServTotal;
                                  const isExpanded          = selectedSessionDetail?.TretSessionsId === session.TretSessionsId;
                                  const isArchived          = session.Status === 0;
                                  return (
                                    <div key={session.TretSessionsId}
                                    className={`dp-record-card ${isExpanded ? 'dp-session-expanded' : ''}`}
style={{ cursor:'pointer', overflow: isExpanded ? 'visible' : 'hidden', transition:'all 0.25s cubic-bezier(0.4,0,0.2,1)' }}
                                      // className="dp-record-card"
                                      // style={{ cursor:'pointer', overflow:'hidden', transition:'all 0.25s cubic-bezier(0.4,0,0.2,1)' }}
                                      onClick={() => setSelectedSessionDetail(isExpanded ? null : session)}>

                                      {/* â"€â"€ Header row â"€â"€ */}
                                      <div style={{ display:'flex', alignItems:'center', gap:'12px', padding:'14px 16px' }}>

                                        {/* Session number bubble */}
                                        <div style={{ width:'40px', height:'40px', borderRadius:'10px', background:'linear-gradient(135deg,rgba(56,189,248,0.18),rgba(59,130,246,0.1))', border:'1px solid rgba(56,189,248,0.25)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                                          <span style={{ fontSize:'7.5px', color:'#38bdf8', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.3px' }}>{lang==='fr'?'Séance':'Sess.'}</span>
                                          <span style={{ fontSize:'16px', color:'#fff', fontWeight:800, lineHeight:1 }}>#{session.SessionNumber}</span>
                                        </div>

                                        {/* Info column */}
                                        <div style={{ flex:1, minWidth:0 }}>
                                          <div style={{ display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap' }}>
                                            <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>
                                              {lang === 'fr' ? `Séance #${session.SessionNumber}` : `Session #${session.SessionNumber}`}
                                            </span>
                                            <span style={{ fontSize:'10px', background:'rgba(100,116,139,0.12)', color:'#94a3b8', border:'1px solid rgba(100,116,139,0.2)', padding:'1px 7px', borderRadius:'5px', fontWeight:600 }}>
                                              {new Date(session.Date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day:'2-digit', month:'short', year:'numeric' })}
                                            </span>
                                            {treatments.length > 0 && (
                                              <span style={{ fontSize:'10px', background:'rgba(168,85,247,0.1)', color:'#c084fc', border:'1px solid rgba(168,85,247,0.18)', padding:'1px 7px', borderRadius:'5px', fontWeight:600 }}>
                                                {completedTreatments.length}/{treatments.length} {lang === 'fr' ? 'actes' : 'treatments'}
                                              </span>
                                            )}
                                            {diagnoses.length > 0 && (
                                              <span style={{ fontSize:'10px', background:'rgba(251,191,36,0.1)', color:'#fbbf24', border:'1px solid rgba(251,191,36,0.22)', padding:'1px 7px', borderRadius:'5px', fontWeight:600 }}>
                                                {diagnoses.length} {lang === 'fr' ? (diagnoses.length > 1 ? 'diagnostics' : 'diagnostic') : (diagnoses.length > 1 ? 'diagnoses' : 'diagnosis')}
                                              </span>
                                            )}
                                          </div>
                                          {/* Summary line */}
                                          <div style={{ marginTop:'3px', fontSize:'11.5px', color:'#64748b', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                            {[
                                              ...completedTreatments.map(t => t.ServiceName).filter(Boolean),
                                              ...diagnoses.map(d => d.DiagnosisName).filter(Boolean)
                                            ].join(' · ') || (lang === 'fr' ? 'Séance vide' : 'Empty session')}
                                          </div>
                                        </div>

                                        {/* Total + actions */}
                                        <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:'6px', flexShrink:0 }}>
                                          <span style={{ fontSize:'17px', fontWeight:800, color:'#10b981', letterSpacing:'-0.3px' }}>
                                            {grandTotal.toFixed(2)} Dhs
                                          </span>
                                          <div style={{ display:'flex', gap:'5px' }}>
                                            <button
                                              onClick={e => { e.stopPropagation(); handlePrintSession(session); }}
                                              style={{ background:'rgba(56,189,248,0.1)', border:'1px solid rgba(56,189,248,0.22)', borderRadius:'6px', color:'#38bdf8', padding:'4px 10px', fontSize:'10.5px', fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:'4px', transition:'all 0.15s' }}
                                              onMouseEnter={e => e.currentTarget.style.background='rgba(56,189,248,0.2)'}
                                              onMouseLeave={e => e.currentTarget.style.background='rgba(56,189,248,0.1)'}>
                                              <Printer size={11}/> {lang==='fr'?'Imprimer':'Print'}
                                            </button>
                                            {!isArchived && (
                                              <button
                                                onClick={e => { e.stopPropagation(); if (!window.confirm(lang==='fr'?'Archiver cette séance ?':'Archive this session?')) return; handleArchiveSession(session.TretSessionsId, session.Status); }}
                                                style={{ background:'rgba(100,116,139,0.08)', border:'1px solid rgba(100,116,139,0.18)', borderRadius:'6px', color:'#64748b', padding:'4px 10px', fontSize:'10.5px', fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', gap:'4px', transition:'all 0.15s' }}
                                                onMouseEnter={e => e.currentTarget.style.opacity='0.8'}
                                                onMouseLeave={e => e.currentTarget.style.opacity='1'}>
                                                {lang==='fr'?'Archiver':'Archive'}
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {/* â"€â"€ Expanded detail panel â"€â"€ */}
                                      
                                     <div
  className="session-expand-panel"
  style={{ maxHeight: isExpanded ? 'none' : '0', opacity: isExpanded ? 1 : 0, overflow: isExpanded ? 'visible' : 'hidden', transition:'max-height 0.45s cubic-bezier(0.4,0,0.2,1), opacity 0.26s ease', borderTop: isExpanded ? '1px solid rgba(255,255,255,0.07)' : '1px solid transparent' }}>
                                        
                                        {/* <div style={{ padding:'14px 16px 24px', display:'flex', flexDirection:'column', gap:'12px', maxHeight:'520px', overflowY:'auto' }} className="scroll-custom"> */}
<div
  className="scroll-custom session-details-list"
  style={{ padding:'14px 16px 24px', display:'flex', flexDirection:'column', gap:'12px', maxHeight:'none', overflowY:'visible' }}>
                                          {/* Detail header */}
                                          <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'2px' }}>
                                            <BadgeCheck size={13} color="#38bdf8"/>
                                            <span style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px' }}>
                                              {lang==='fr'?'Détails de la séance':'Session Details'}
                                            </span>
                                          </div>

                                          {/* Diagnoses section */}
                                          {diagnoses.length > 0 && (
                                            <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                                              <div style={{ display:'flex', alignItems:'center', gap:'6px', paddingBottom:'4px', borderBottom:'1px solid rgba(251,191,36,0.12)' }}>
                                                <span style={{ fontSize:'10px', color:'#fbbf24', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Diagnostics':'Diagnoses'}</span>
                                                <span style={{ fontSize:'9px', background:'rgba(251,191,36,0.12)', color:'#fbbf24', borderRadius:'6px', padding:'0 5px', fontWeight:700 }}>{grpdDiagnoses.length}</span>
                                              </div>
                                              {grpdDiagnoses.map((d, idx) => (
                                                <div key={d.DiagnosisID || idx} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 12px', background:'rgba(251,191,36,0.03)', border:'1px solid rgba(251,191,36,0.1)', borderRadius:'9px' }}>
                                                  <span style={{ fontSize:'10px', color:'#92400e', fontWeight:700, minWidth:'18px' }}>{idx+1}</span>
                                                  <div style={{ flex:1, minWidth:0 }}>
                                                    <span style={{ fontSize:'13px', fontWeight:600, color:'#fde68a', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                                      {d.DiagnosisName || '—'}
                                                    </span>
                                                    {d.ServiceName && <span style={{ fontSize:'10px', color:'#92400e' }}>{d.ServiceName}</span>}
                                                  </div>
                                                  <div style={{ display:'flex', gap:'5px', flexShrink:0 }}>
                                                    {d.ToothNumber && (
                                                      <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.1)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.2)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>
                                                        {lang==='fr'?'Dent':'Tooth'} {d.ToothNumber}
                                                      </span>
                                                    )}
                                                    {(d._sides&&d._sides.length>0?d._sides:d.SideNumber!=null?[d.SideNumber]:[]).map(s=><span key={s} style={{ fontSize:'10px', background:'rgba(168,85,247,0.1)', color:'#c084fc', border:'1px solid rgba(168,85,247,0.2)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>{getSurfaceName(s)}</span>)}
                                                  </div>
                                                  <span style={{ fontSize:'12px', fontWeight:700, color: d.ServicePrice ? '#fbbf24' : '#475569', flexShrink:0, minWidth:'60px', textAlign:'right' }}>
                                                    {d.ServicePrice ? `${Number(d.ServicePrice).toFixed(2)} Dhs` : '—'}
                                                  </span>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* DiagnosesPatient visit fee */}
                                          {dpVisitPrice > 0 && (
                                            <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 12px', background:'rgba(251,191,36,0.05)', border:'1px solid rgba(251,191,36,0.18)', borderRadius:'9px' }}>
                                              <span style={{ fontSize:'10px', color:'#92400e', fontWeight:700, minWidth:'18px' }}>+</span>
                                              <div style={{ flex:1 }}>
                                                <span style={{ fontSize:'13px', fontWeight:600, color:'#fde68a' }}>{lang==='fr'?'Frais de consultation':'Consultation Fee'}</span>
                                                <span style={{ fontSize:'10px', color:'#92400e', display:'block' }}>{lang==='fr'?'Prix de la visite diagnostique':'Diagnosis visit price'}</span>
                                              </div>
                                              <span style={{ fontSize:'12px', fontWeight:700, color:'#fbbf24', flexShrink:0, minWidth:'60px', textAlign:'right' }}>{dpVisitPrice.toFixed(2)} Dhs</span>
                                            </div>
                                          )}

                                          {/* Completed treatments section */}
                                          {completedTreatments.length > 0 && (
                                            <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                                              <div style={{ display:'flex', alignItems:'center', gap:'6px', paddingBottom:'4px', borderBottom:'1px solid rgba(16,185,129,0.12)' }}>
                                                <span style={{ fontSize:'10px', color:'#10b981', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Actes Complétés':'Completed Treatments'}</span>
                                                <span style={{ fontSize:'9px', background:'rgba(16,185,129,0.12)', color:'#10b981', borderRadius:'6px', padding:'0 5px', fontWeight:700 }}>{grpCompleted.length}</span>
                                              </div>
                                              {grpCompleted.map((t, idx) => (
                                                <div key={t.Real_WorkID || idx} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 12px', background:'rgba(16,185,129,0.025)', border:'1px solid rgba(16,185,129,0.1)', borderRadius:'9px' }}>
                                                  <span style={{ fontSize:'10px', color:'#475569', fontWeight:700, minWidth:'18px' }}>{idx+1}</span>
                                                  <div style={{ flex:1, minWidth:0 }}>
                                                    <span style={{ fontSize:'13px', fontWeight:600, color:'#93c5fd', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                                      {t.ServiceName || '—'}
                                                    </span>
                                                    {t.ServiceCode && <span style={{ fontSize:'10px', color:'#475569' }}>{t.ServiceCode}</span>}
                                                  </div>
                                                  <div style={{ display:'flex', gap:'5px', flexShrink:0 }}>
                                                    {t.ToothNumber && (
                                                      <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.1)', color:'#38bdf8', border:'1px solid rgba(56,189,248,0.2)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>
                                                        {lang==='fr'?'Dent':'Tooth'} {t.ToothNumber}
                                                      </span>
                                                    )}
                                                    {(t._sides&&t._sides.length>0?t._sides:t.SideNumber!=null?[t.SideNumber]:[]).map(s=><span key={s} style={{ fontSize:'10px', background:'rgba(168,85,247,0.1)', color:'#c084fc', border:'1px solid rgba(168,85,247,0.2)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>{getSurfaceName(s)}</span>)}
                                                  </div>
                                                  <span style={{ fontSize:'13px', fontWeight:700, color:'#fbbf24', flexShrink:0, minWidth:'70px', textAlign:'right' }}>
                                                    {Number(t.InvoiceTotal || t.ServicePrice || 0).toFixed(2)} Dhs
                                                  </span>
                                                  {t.NbrOfInvoice && (
                                                    <span style={{ fontSize:'9.5px', color:'#64748b', background:'rgba(100,116,139,0.1)', padding:'2px 6px', borderRadius:'4px', flexShrink:0 }}>
                                                      {t.NbrOfInvoice}
                                                    </span>
                                                  )}
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* Pending treatments section */}
                                          {pendingTreatments.length > 0 && (
                                            <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                                              <div style={{ display:'flex', alignItems:'center', gap:'6px', paddingBottom:'4px', borderBottom:'1px solid rgba(100,116,139,0.12)' }}>
                                                <span style={{ fontSize:'10px', color:'#64748b', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Actes en cours':'Pending Treatments'}</span>
                                                <span style={{ fontSize:'9px', background:'rgba(100,116,139,0.12)', color:'#64748b', borderRadius:'6px', padding:'0 5px', fontWeight:700 }}>{grpPending.length}</span>
                                              </div>
                                              {grpPending.map((t, idx) => (
                                                <div key={t.Real_WorkID || idx} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 12px', background:'rgba(100,116,139,0.03)', border:'1px solid rgba(100,116,139,0.1)', borderRadius:'9px', opacity:0.75 }}>
                                                  <span style={{ fontSize:'10px', color:'#475569', fontWeight:700, minWidth:'18px' }}>{idx+1}</span>
                                                  <div style={{ flex:1, minWidth:0 }}>
                                                    <span style={{ fontSize:'13px', fontWeight:600, color:'#64748b', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                                      {t.ServiceName || '—'}
                                                    </span>
                                                    {t.ServiceCode && <span style={{ fontSize:'10px', color:'#475569' }}>{t.ServiceCode}</span>}
                                                  </div>
                                                  <div style={{ display:'flex', gap:'5px', flexShrink:0 }}>
                                                    {t.ToothNumber && (
                                                      <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.07)', color:'#475569', border:'1px solid rgba(56,189,248,0.12)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>
                                                        {lang==='fr'?'Dent':'Tooth'} {t.ToothNumber}
                                                      </span>
                                                    )}
                                                    {(t._sides&&t._sides.length>0?t._sides:t.SideNumber!=null?[t.SideNumber]:[]).map(s=><span key={s} style={{ fontSize:'10px', background:'rgba(168,85,247,0.07)', color:'#475569', border:'1px solid rgba(168,85,247,0.12)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>{getSurfaceName(s)}</span>)}
                                                  </div>
                                                  <span style={{ fontSize:'11px', fontWeight:600, color:'#475569', flexShrink:0, minWidth:'70px', textAlign:'right' }}>
                                                    {lang==='fr'?'En cours':'Pending'}
                                                  </span>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* Continued treatments — completed in a later session, shown as historical, not counted */}
                                          {continuedTreatments.length > 0 && (
                                            <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                                              <div style={{ display:'flex', alignItems:'center', gap:'6px', paddingBottom:'4px', borderBottom:'1px solid rgba(56,189,248,0.1)' }}>
                                                <span style={{ fontSize:'10px', color:'#38bdf8', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Complétés en séance suivante':'Completed in Later Session'}</span>
                                                <span style={{ fontSize:'9px', background:'rgba(56,189,248,0.1)', color:'#38bdf8', borderRadius:'6px', padding:'0 5px', fontWeight:700 }}>{grpContinued.length}</span>
                                              </div>
                                              {grpContinued.map((t, idx) => (
                                                <div key={t.Real_WorkID || idx} style={{ display:'flex', alignItems:'center', gap:'10px', padding:'9px 12px', background:'rgba(56,189,248,0.02)', border:'1px solid rgba(56,189,248,0.08)', borderRadius:'9px', opacity:0.65 }}>
                                                  <span style={{ fontSize:'10px', color:'#475569', fontWeight:700, minWidth:'18px' }}>{idx+1}</span>
                                                  <div style={{ flex:1, minWidth:0 }}>
                                                    <span style={{ fontSize:'13px', fontWeight:600, color:'#64748b', display:'block', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                                                      {t.ServiceName || '—'}
                                                    </span>
                                                    {t.ServiceCode && <span style={{ fontSize:'10px', color:'#475569' }}>{t.ServiceCode}</span>}
                                                  </div>
                                                  <div style={{ display:'flex', gap:'5px', flexShrink:0 }}>
                                                    {t.ToothNumber && (
                                                      <span style={{ fontSize:'10px', background:'rgba(56,189,248,0.07)', color:'#475569', border:'1px solid rgba(56,189,248,0.12)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>
                                                        {lang==='fr'?'Dent':'Tooth'} {t.ToothNumber}
                                                      </span>
                                                    )}
                                                    {(t._sides&&t._sides.length>0?t._sides:t.SideNumber!=null?[t.SideNumber]:[]).map(s=><span key={s} style={{ fontSize:'10px', background:'rgba(168,85,247,0.07)', color:'#475569', border:'1px solid rgba(168,85,247,0.12)', padding:'2px 7px', borderRadius:'5px', fontWeight:700 }}>{getSurfaceName(s)}</span>)}
                                                  </div>
                                                  <span style={{ fontSize:'10.5px', fontWeight:600, color:'#38bdf8', flexShrink:0, minWidth:'70px', textAlign:'right', fontStyle:'italic' }}>
                                                    {lang==='fr'?'Complété après':'Done later'}
                                                  </span>
                                                </div>
                                              ))}
                                            </div>
                                          )}

                                          {/* Session custom price row */}
                                          {sessionPrice > 0 && (
                                            <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'10px 12px', background:'rgba(234,179,8,0.04)', border:'1px solid rgba(234,179,8,0.14)', borderRadius:'10px' }}>
                                              <span style={{ fontSize:'10px', color:'#92400e', fontWeight:700, minWidth:'18px' }}>+</span>
                                              <div style={{ flex:1 }}>
                                                <span style={{ fontSize:'13px', fontWeight:600, color:'#fbbf24' }}>{lang==='fr'?'Frais de séance':'Session Fee'}</span>
                                                <span style={{ fontSize:'10px', color:'#92400e', display:'block' }}>{lang==='fr'?'Prix personnalisé':'Custom session price'}</span>
                                              </div>
                                              <span style={{ fontSize:'13px', fontWeight:700, color:'#fbbf24' }}>{sessionPrice.toFixed(2)} Dhs</span>
                                            </div>
                                          )}

                                          {/* Grand total footer — completed treatments + diagnoses only */}
                                          <div style={{ display:'flex', justifyContent:'flex-end', paddingTop:'8px', borderTop:'1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ display:'flex', alignItems:'center', gap:'12px', background:'rgba(16,185,129,0.07)', border:'1px solid rgba(16,185,129,0.18)', borderRadius:'10px', padding:'10px 18px' }}>
                                              <span style={{ fontSize:'12px', color:'#6ee7b7', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px' }}>{lang==='fr'?'Total':'Total'}</span>
                                              <span style={{ fontSize:'20px', fontWeight:800, color:'#10b981', letterSpacing:'-0.3px' }}>{grandTotal.toFixed(2)} Dhs</span>
                                            </div>
                                          </div>

                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          </div>
                        );
                      })()}

                      {activeWorkspaceTab === 'medical' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.2s ease' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>{lang === 'fr' ? 'Antécédents Médicaux' : 'Medical Records'}</h3>
                            {String(selectedPatient.Status) === '1' && (
                              <button onClick={() => { handleOpenEdit(selectedPatient); setActiveModalTab('medical'); }} style={{ background: 'rgba(56,189,248,0.1)', border: 'none', color: '#38bdf8', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Edit2 size={12} /> {lang === 'fr' ? 'Modifier le Dossier' : 'Edit Medical Record'}
                              </button>
                            )}
                          </div>

                          {selectedPatientMedical === null ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#94a3b8', fontSize: '13px', padding: '40px 0' }}>
                              <span className="spinner" style={{ width: '16px', height: '16px', border: '2px solid transparent', borderTopColor: '#38bdf8', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
                              <span>{lang === 'fr' ? 'Chargement...' : 'Loading...'}</span>
                            </div>
                          ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                              {[
                                { id: 'allergies', title: getTr('allergies'), icon: <AlertTriangle color="#ef4444" size={18} />, color: '#ef4444' },
                                { id: 'chronic', title: getTr('chronic'), icon: <Heart color="#d946ef" size={18} />, color: '#d946ef' },
                                { id: 'medications', title: getTr('medications'), icon: <Pill color="#3b82f6" size={18} />, color: '#3b82f6' },
                                { id: 'infectious', title: getTr('infectious'), icon: <Target color="#eab308" size={18} />, color: '#eab308' },
                                { id: 'surgical', title: getTr('surgical'), icon: <Activity color="#22c55e" size={18} />, color: '#22c55e' },
                                { id: 'lifestyle', title: getTr('lifestyle'), icon: <Target color="#facc15" size={18} />, color: '#facc15' },
                              ].map(cat => {
                                const items = selectedPatientMedical[cat.id] || [];
                                return (
                                  <div key={cat.id} style={{ background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px', padding: '20px', border: '1px solid rgba(255,255,255,0.04)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px', marginBottom: '12px' }}>
                                      {cat.icon}
                                      <span style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9' }}>{cat.title}</span>
                                      <span style={{ fontSize: '11px', color: '#64748b', marginLeft: 'auto' }}>({items.length})</span>
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                      {items.length > 0 ? (
                                        items.map((item, index) => (
                                          <span key={index} style={{ fontSize: '11.5px', background: `${cat.color}15`, color: cat.color, border: `1px solid ${cat.color}25`, padding: '3px 10px', borderRadius: '12px', fontWeight: 500 }}>
                                            {item.Name}
                                          </span>
                                        ))
                                      ) : (
                                        <span style={{ fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>
                                          {lang === 'fr' ? 'Aucun antécédent enregistré' : 'No records registered'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {activeWorkspaceTab === 'timeline' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', animation: 'fadeIn 0.2s ease' }}>
                          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px' }}>
                            {lang === 'fr' ? 'Journal Clinique & Historique' : 'Clinical Log & History'}
                          </h3>

                          {/* Combined Timeline of Diagnoses and Treatments */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingLeft: '8px' }}>
                            {[
                              ...dentalRecords.diagnoses.map(d => ({ ...d, type: 'diagnosis', keyDate: new Date(d.Date) })),
                              ...dentalRecords.treatments.map(t => ({ ...t, type: 'treatment', keyDate: new Date(t.CreatedAt) }))
                            ]
                            .sort((a,b) => b.keyDate - a.keyDate)
                            .map((item, idx) => {
                              const isDiag = item.type === 'diagnosis';
                              return (
                                <div className="timeline-item" key={idx}>
                                  <div className="timeline-badge" style={{ background: isDiag ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)' }}>
                                    {isDiag ? <ShieldAlert size={12} color="#ef4444" /> : <BadgeCheck size={12} color="#3b82f6" />}
                                  </div>
                                  <div style={{ flex: 1, background: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '10px', padding: '14px 16px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <span style={{ fontSize: '13px', fontWeight: 600, color: '#fff' }}>
                                        {isDiag ? (lang === 'fr' ? 'Diagnostic enregistré' : 'Diagnosis Logged') : (lang === 'fr' ? 'Traitement effectué' : 'Treatment Performed')}
                                      </span>
                                      <span style={{ fontSize: '11px', color: '#64748b' }}>{item.keyDate.toLocaleDateString()}</span>
                                    </div>
                                    <div style={{ marginTop: '8px', fontSize: '12.5px', color: '#94a3b8' }}>
                                      <strong>{getToothDisplayName(item.ToothNumber)} {item.SideNumber ? `(${getSurfaceName(item.SideNumber)})` : ''}</strong>: {' '}
                                      {isDiag ? (
                                        <span>{item.DiagnosisName || 'Caries'} {item.ServiceName ? `· Recommends ${item.ServiceName}` : ''} {item.Note ? `· "${item.Note}"` : ''}</span>
                                      ) : (
                                        <span>{item.ServiceName || 'Restoration'} {item.Note ? `· "${item.Note}"` : ''}</span>
                                      )}

                                      {/* Associated Photos */}
                                      {(() => {
                                        const matchingPhotos = (dentalRecords.photos || []).filter(ph => 
                                          isDiag ? ph.DiagnosisID === item.DiagnosisID : ph.Real_WorkID === item.Real_WorkID
                                        );
                                        return matchingPhotos.length > 0 && (
                                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                                            {matchingPhotos.map(photo => {
                                              const photoUrl = `${BACKEND_URL}${photo.Path?.replace(/\\/g, '/')}`;
                                              return (
                                                <div key={photo.PhotoID}
                                                  style={{ width: '40px', height: '40px', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '6px', overflow: 'hidden', cursor: 'pointer' }}
                                                  onClick={() => setLightboxPhoto(photoUrl)}>
                                                  <img src={photoUrl} alt="Clinical Scan" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                </div>
                                              );
                                            })}
                                          </div>
                                        );
                                      })()}
                                    </div>
                                    {isDiag && item.Price && (
                                      <div style={{ marginTop: '6px', fontSize: '12px', color: '#10b981', fontWeight: 600 }}>
                                        {lang === 'fr' ? 'Prix Recommandé : ' : 'Est. Price: '}{item.Price} Dhs
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                            {dentalRecords.diagnoses.length === 0 && dentalRecords.treatments.length === 0 && (
                              <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748b', fontSize: '13px', fontStyle: 'italic' }}>
                                {lang === 'fr' ? 'Aucun enregistrement dans le journal clinique' : 'No records found in clinical history logs'}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    </div>
                  </div>

                </div>
              ) : (
                /* Detail Panel Placeholder (No selection) */
                <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b', padding: '40px', textAlign: 'center', height: '100%' }}>
                  <div style={{ 
                    width: '80px', height: '80px', borderRadius: '50%', 
                    background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px',
                    color: '#38bdf8', boxShadow: '0 8px 32px rgba(0,0,0,0.2)'
                  }}>
                    <User size={36} />
                  </div>
                  <h3 style={{ margin: 0, fontSize: '18px', color: '#f8fafc', fontWeight: 600 }}>
                    {lang === 'fr' ? 'Sélectionnez un Patient' : 'Select a Patient'}
                  </h3>
                  <p style={{ margin: '8px 0 0', fontSize: '14px', maxWidth: '320px', lineHeight: '1.5', color: '#64748b' }}>
                    {lang === 'fr' ? 'Choisissez un patient dans la liste de gauche pour afficher son dossier complet.' : 'Choose a patient from the list on the left to view their complete records.'}
                  </p>
                </div>
              )}
            </div>

      {/* â"€â"€ Medication Prescription Modal â"€â"€ */}
      {showPrescriptionWizard && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', zIndex:9100 }}
            onClick={() => setShowPrescriptionWizard(false)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)',
            width:'580px', maxWidth:'calc(100vw - 32px)', maxHeight:'88vh',
            background:'#111318', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'20px',
            zIndex:9101, display:'flex', flexDirection:'column', boxShadow:'0 28px 72px rgba(0,0,0,0.8)' }}>

            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 22px', borderBottom:'1px solid rgba(255,255,255,0.07)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'34px', height:'34px', borderRadius:'10px', background:'rgba(56,189,248,0.12)', border:'1px solid rgba(56,189,248,0.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <Pill size={16} color="#38bdf8"/>
                </div>
                <div>
                  <h3 style={{ margin:0, fontSize:'15px', fontWeight:700, color:'#f8fafc' }}>{lang==='fr'?'Nouvelle Ordonnance':'New Prescription'}</h3>
                  <span style={{ fontSize:'11px', color:'#64748b' }}>{selectedPatient?.FullName}</span>
                </div>
              </div>
              <button className="rx-close-btn" onClick={() => setShowPrescriptionWizard(false)}
                style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'8px', color:'#94a3b8', width:'30px', height:'30px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                <X size={15}/>
              </button>
            </div>

            {/* Medications catalog */}
            <div style={{ flex:1, overflowY:'auto', padding:'18px 22px', display:'flex', flexDirection:'column', gap:'16px', background:'#111318' }}>

              {/* Search */}
              <div style={{ position:'relative' }}>
                <Search size={13} style={{ position:'absolute', left:'10px', top:'50%', transform:'translateY(-50%)', color:'#64748b', pointerEvents:'none' }}/>
                <input type="text" placeholder={lang==='fr'?'Rechercher un médicament...':'Search medication...'}
                  value={medicationSearchQuery} onChange={e => setMedicationSearchQuery(e.target.value)}
                  style={{ width:'100%', background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'8px 10px 8px 32px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
              </div>

              {/* Medications pills grid */}
              <div>
                <span style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'10px' }}>
                  {lang==='fr'?'Médicaments disponibles':'Available Medications'}
                </span>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'8px', marginBottom:'10px' }}>
                  {medicationsDb
                    .filter(m => !medicationSearchQuery || m.Name?.toLowerCase().includes(medicationSearchQuery.toLowerCase()))
                    .map(med => {
                      const isSel = newPrescription.medications.some(m => m.Name === med.Name);
                      return (
                        <button key={med.MedicationsID || med.Name}
                          className="rx-pill"
                          onClick={() => toggleMedicationSelection(med)}
                          style={{ padding:'7px 12px', borderRadius:'20px', border:`1px solid ${isSel?'#38bdf8':'rgba(255,255,255,0.1)'}`,
                            background: isSel?'rgba(56,189,248,0.15)':'rgba(255,255,255,0.03)',
                            color: isSel?'#38bdf8':'#94a3b8', fontSize:'12.5px', fontWeight:600, cursor:'pointer',
                            display:'flex', alignItems:'center', gap:'5px', transition:'all 0.15s' }}>
                          <Pill size={12}/>{med.Name}
                          {isSel && <CheckCircle size={12}/>}
                          <span onClick={e=>{ e.stopPropagation(); handleDeleteMedication(med.MedicationsID); }}
                            style={{ color:'rgba(239,68,68,0.55)', display:'flex', alignItems:'center', lineHeight:0, marginLeft:'1px' }}>
                            <Trash2 size={10}/>
                          </span>
                        </button>
                      );
                    })}
                </div>
                {/* Add new medication inline */}
                {showNewMedicationForm ? (
                  <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                    <input type="text" placeholder={lang==='fr'?'Nom du médicament...':'Medication name...'}
                      value={newMedicationVal} onChange={e => setNewMedicationVal(e.target.value)}
                      style={{ flex:1, background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none' }}/>
                    <button onClick={handleCreateMedicationDb}
                      style={{ background:'#10b981', border:'none', borderRadius:'8px', color:'#fff', padding:'7px 14px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                      {lang==='fr'?'Ajouter':'Add'}
                    </button>
                    <button onClick={() => { setShowNewMedicationForm(false); setNewMedicationVal(''); }}
                      style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', color:'#64748b', padding:'7px 12px', fontSize:'12px', cursor:'pointer' }}>
                      <X size={13}/>
                    </button>
                  </div>
                ) : (
                  <button className="rx-dashed-btn-blue" onClick={() => setShowNewMedicationForm(true)}
                    style={{ background:'transparent', border:'1px dashed rgba(255,255,255,0.15)', borderRadius:'20px', color:'#64748b', padding:'6px 14px', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', gap:'5px' }}>
                    <Plus size={12}/>{lang==='fr'?'Nouveau médicament':'New medication'}
                  </button>
                )}
              </div>

              {/* Selected medications — detail rows */}
              {newPrescription.medications.length > 0 && (
                <div>
                  <span style={{ fontSize:'11px', color:'#38bdf8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'10px' }}>
                    {lang==='fr'?'Médicaments sélectionnés':'Selected'} ({newPrescription.medications.length})
                  </span>
                  <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                    {newPrescription.medications.map((med, idx) => (
                      <div key={idx} className="rx-med-card" style={{ background:'rgba(56,189,248,0.05)', border:'1px solid rgba(56,189,248,0.15)', borderRadius:'12px', padding:'12px 14px' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                            <Pill size={14} color="#38bdf8"/>
                            <span style={{ fontSize:'13px', fontWeight:700, color:'#f8fafc' }}>{med.Name}</span>
                          </div>
                          <button className="rx-icon-btn-danger" onClick={() => handleRemoveMedicationRow(idx)}
                            style={{ background:'transparent', border:'none', color:'#ef4444', cursor:'pointer', padding:'2px' }}>
                            <X size={14}/>
                          </button>
                        </div>
                        <div className="med-dosage-grid" style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'8px' }}>
                          <div>
                            <label style={{ fontSize:'10px', color:'#64748b', fontWeight:600, display:'block', marginBottom:'4px', textTransform:'uppercase' }}>
                              {lang==='fr'?'Capsules/jour':'Caps/day'}
                            </label>
                            <input type="number" min="1" value={med.NumberOfCapsuleInDay}
                              onChange={e => updateSelectedMedication(med.Name, 'NumberOfCapsuleInDay', Number(e.target.value))}
                              style={{ width:'100%', background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'6px 8px', color:'#fff', fontSize:'13px', outline:'none', textAlign:'center' }}/>
                          </div>
                          <div>
                            <label style={{ fontSize:'10px', color:'#64748b', fontWeight:600, display:'block', marginBottom:'4px', textTransform:'uppercase' }}>
                              {lang==='fr'?'Nb de jours':'Days'}
                            </label>
                            <input type="number" min="1" value={med.NumberOfDay}
                              onChange={e => updateSelectedMedication(med.Name, 'NumberOfDay', Number(e.target.value))}
                              style={{ width:'100%', background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'6px 8px', color:'#fff', fontSize:'13px', outline:'none', textAlign:'center' }}/>
                          </div>
                          <div>
                            <label style={{ fontSize:'10px', color:'#64748b', fontWeight:600, display:'block', marginBottom:'4px', textTransform:'uppercase' }}>Note</label>
                            <input type="text" placeholder="..." value={med.Note || ''}
                              onChange={e => updateSelectedMedication(med.Name, 'Note', e.target.value)}
                              style={{ width:'100%', background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'6px 8px', color:'#fff', fontSize:'12px', outline:'none' }}/>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Global note */}
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'6px' }}>
                  <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>
                    {lang==='fr'?'Note globale':'General Note'}
                  </label>
                  {speechSupported && (
                    <button type="button" onClick={() => startVoice('rxNote')}
                      title={activeVoiceField === 'rxNote' ? (lang==='fr'?'Arrêter':'Stop recording') : (lang==='fr'?'Dicter une note':'Dictate note')}
                      style={{ background:'none', border:'none', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center', opacity: activeVoiceField && activeVoiceField !== 'rxNote' ? 0.3 : 1 }}>
                      {activeVoiceField === 'rxNote'
                        ? <MicOff size={13} color="#ef4444"/>
                        : <Mic size={13} color="#64748b"/>}
                    </button>
                  )}
                </div>
                <textarea value={newPrescription.Note} onChange={e => setNewPrescription(p=>({...p,Note:e.target.value}))}
                  placeholder={lang==='fr'?'Instructions supplémentaires...':'Additional instructions...'}
                  style={{ width:'100%', height:'60px', background:'#1a1d27', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'8px 10px', color:'#fff', fontSize:'12px', resize:'none', outline:'none', boxSizing:'border-box' }}/>
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding:'14px 22px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:'10px', flexShrink:0 }}>
              <button className="rx-btn-save" onClick={handleSavePrescription}
                style={{ flex:1, background:'linear-gradient(135deg,#0ea5e9,#38bdf8)', border:'none', borderRadius:'10px', color:'#0f172a', padding:'11px', fontSize:'13px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px' }}>
                <CheckCircle size={15}/>{lang==='fr'?'Enregistrer':'Save Prescription'}
              </button>
              <button className="rx-btn-cancel" onClick={() => setShowPrescriptionWizard(false)}
                style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px', color:'#94a3b8', padding:'11px 18px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                {lang==='fr'?'Annuler':'Cancel'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* â"€â"€ Image/Lab Request Modal (simple) â"€â"€ */}
      {showLabRequestModal && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(4px)', zIndex:9100 }}
            onClick={() => { setShowLabRequestModal(false); setAddingPlaceForTypeId(null); setShowNewPhotoTypeForm(false); }} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)',
            width:'480px', maxWidth:'calc(100vw - 32px)', maxHeight:'85vh',
            background:'#111318', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'20px',
            zIndex:9101, display:'flex', flexDirection:'column', boxShadow:'0 28px 72px rgba(0,0,0,0.8)' }}>

            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'32px', height:'32px', borderRadius:'9px', background:'rgba(168,85,247,0.12)', border:'1px solid rgba(168,85,247,0.2)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <FileText size={15} color="#a855f7"/>
                </div>
                <h3 style={{ margin:0, fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>{lang==='fr'?'Demande Imagerie / Labo':'Image / Lab Request'}</h3>
              </div>
              <button className="rx-close-btn" onClick={() => setShowLabRequestModal(false)}
                style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'8px', color:'#94a3b8', width:'28px', height:'28px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                <X size={14}/>
              </button>
            </div>

            <div style={{ flex:1, overflowY:'auto', padding:'16px 20px', display:'flex', flexDirection:'column', gap:'14px' }}>

              {/* â"€â"€ Exam Type (single select cards) â"€â"€ */}
              <div>
                <span style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'8px' }}>
                  {lang==='fr'?'Type d\'examen':'Exam Type'}
                </span>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'7px', marginBottom:'8px' }}>
                  {photoTypes.map(pt => {
                    const ptId = pt.PhotoOfPresecreptionID ?? pt.id;
                    const isSel = selectedLabRequests.some(r => r.photoOfPresecreptionId === ptId);
                    return (
                      <button key={ptId}
                        className="rx-type-pill"
                        onClick={() => {
                          if (isSel) setSelectedLabRequests(prev => prev.filter(r => r.photoOfPresecreptionId !== ptId));
                          else setSelectedLabRequests(prev => [...prev, { photoOfPresecreptionId: ptId, paceOfPhotoId: prev[0]?.paceOfPhotoId || '' }]);
                        }}
                        style={{ padding:'6px 12px', borderRadius:'18px', border:`1px solid ${isSel?'#a855f7':'rgba(255,255,255,0.1)'}`,
                          background:isSel?'rgba(168,85,247,0.15)':'rgba(255,255,255,0.03)',
                          color:isSel?'#c084fc':'#94a3b8', fontSize:'12.5px', fontWeight:600, cursor:'pointer', transition:'all 0.14s',
                          display:'flex', alignItems:'center', gap:'5px' }}>
                        <FileText size={11}/>{pt.Name}
                        {isSel && <CheckCircle size={11}/>}
                        <span onClick={e=>{ e.stopPropagation(); handleDeletePhotoType(ptId); }}
                          style={{ color:'rgba(239,68,68,0.55)', display:'flex', alignItems:'center', lineHeight:0, marginLeft:'1px' }}>
                          <Trash2 size={10}/>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {showNewPhotoTypeForm ? (
                  <div style={{ display:'flex', gap:'7px', alignItems:'center' }}>
                    <input type="text" placeholder={lang==='fr'?'Nom du type...':'Type name...'}
                      value={newPhotoTypeVal} onChange={e => setNewPhotoTypeVal(e.target.value)}
                      style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none' }}/>
                    <button onClick={handleCreatePhotoType}
                      style={{ background:'#7c3aed', border:'none', borderRadius:'7px', color:'#fff', padding:'7px 13px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                      {lang==='fr'?'Ajouter':'Add'}
                    </button>
                    <button onClick={() => { setShowNewPhotoTypeForm(false); setNewPhotoTypeVal(''); }}
                      style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', color:'#64748b', padding:'7px 10px', cursor:'pointer' }}>
                      <X size={12}/>
                    </button>
                  </div>
                ) : (
                  <button className="rx-dashed-btn-purple" onClick={() => setShowNewPhotoTypeForm(true)}
                    style={{ background:'transparent', border:'1px dashed rgba(255,255,255,0.14)', borderRadius:'8px', color:'#64748b', padding:'5px 13px', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', gap:'4px' }}>
                    <Plus size={11}/>{lang==='fr'?'Nouveau type':'New type'}
                  </button>
                )}
              </div>

              {/* â"€â"€ Place / Center (single select cards) â"€â"€ */}
              <div>
                <span style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'8px' }}>
                  {lang==='fr'?'Établissement / Centre':'Place / Center'}
                </span>
                <div style={{ display:'flex', flexDirection:'column', gap:'6px', marginBottom:'8px' }}>
                  {paceOfPhotoPlaces.map(pl => {
                    const isSel = selectedLabRequests[0]?.paceOfPhotoId === pl.Pace_Of_PhotoID;
                    return (
                      <div key={pl.Pace_Of_PhotoID} className="rx-place-card" style={{ padding:'10px 12px',
                        border:`1px solid ${isSel?'#a855f7':'rgba(255,255,255,0.08)'}`,
                        background:isSel?'rgba(168,85,247,0.10)':'rgba(255,255,255,0.02)',
                        borderRadius:'10px', cursor:'pointer', transition:'all 0.14s' }}
                        onClick={() => setSelectedLabRequests(prev => prev.map(r => ({...r, paceOfPhotoId: pl.Pace_Of_PhotoID})))}>
                        <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                          <div style={{ width:'18px', height:'18px', borderRadius:'5px', border:`2px solid ${isSel?'#a855f7':'rgba(255,255,255,0.2)'}`,
                            background:isSel?'#a855f7':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            {isSel && <CheckCircle size={11} color="#fff"/>}
                          </div>
                          <span style={{ flex:1, fontSize:'13px', fontWeight:600, color:isSel?'#e9d5ff':'#e2e8f0' }}>{pl.Name}</span>
                          <button onClick={e=>{ e.stopPropagation(); handleDeletePlace(pl.Pace_Of_PhotoID); }}
                            style={{ background:'transparent', border:'none', color:'#475569', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center' }}
                            title={lang==='fr'?'Supprimer':'Delete'}>
                            <Trash2 size={12}/>
                          </button>
                        </div>
                        {(pl.Location || pl.PhoneNumber) && (
                          <div style={{ marginTop:'5px', marginLeft:'28px', display:'flex', gap:'12px', flexWrap:'wrap' }}>
                            {pl.Location && <span style={{ fontSize:'11px', color:'#64748b' }}>📍 {pl.Location}</span>}
                            {pl.PhoneNumber && <span style={{ fontSize:'11px', color:'#64748b' }}>📞 {pl.PhoneNumber}</span>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {addingPlaceForTypeId === 'global' ? (
                  <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
                    <input type="text" placeholder={lang==='fr'?'Nom du centre *':'Center name *'}
                      value={inlineNewPlace.Name} onChange={e => setInlineNewPlace(p=>({...p,Name:e.target.value}))}
                      style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none', boxSizing:'border-box' }}/>
                    <input type="text" placeholder={lang==='fr'?'Localisation':'Location'}
                      value={inlineNewPlace.Location||''} onChange={e => setInlineNewPlace(p=>({...p,Location:e.target.value}))}
                      style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none', boxSizing:'border-box' }}/>
                    <input type="text" placeholder={lang==='fr'?'Téléphone':'Phone'}
                      value={inlineNewPlace.PhoneNumber||''} onChange={e => setInlineNewPlace(p=>({...p,PhoneNumber:e.target.value}))}
                      style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none', boxSizing:'border-box' }}/>
                    <div style={{ display:'flex', gap:'6px' }}>
                      <button onClick={async () => {
                          if(!inlineNewPlace.Name.trim()) return;
                          const res = await fetch(`${BACKEND_URL}/dental/places`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(inlineNewPlace) });
                          if(res.ok){
                            const created = await res.json();
                            setPaceOfPhotoPlaces(prev=>[...prev,created]);
                            setSelectedLabRequests(prev=>prev.map(r=>({...r,paceOfPhotoId:created.Pace_Of_PhotoID})));
                            setAddingPlaceForTypeId(null);
                            setInlineNewPlace({Name:'',Location:'',PhoneNumber:''});
                          }
                        }}
                        style={{ flex:1, background:'#7c3aed', border:'none', borderRadius:'7px', color:'#fff', padding:'7px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                        {lang==='fr'?'Créer':'Create'}
                      </button>
                      <button onClick={() => { setAddingPlaceForTypeId(null); setInlineNewPlace({Name:'',Location:'',PhoneNumber:''}); }}
                        style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'7px', color:'#64748b', padding:'7px 12px', fontSize:'12px', cursor:'pointer' }}>
                        <X size={12}/>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="rx-dashed-btn-purple" onClick={() => setAddingPlaceForTypeId('global')}
                    style={{ background:'transparent', border:'1px dashed rgba(255,255,255,0.14)', borderRadius:'8px', color:'#64748b', padding:'5px 13px', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', gap:'4px' }}>
                    <Plus size={11}/>{lang==='fr'?'Nouveau centre':'New center'}
                  </button>
                )}
              </div>

              {/* â"€â"€ Note â"€â"€ */}
              <div>
                <span style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'6px' }}>Note</span>
                <textarea value={labRequestGlobalNote} onChange={e => setLabRequestGlobalNote(e.target.value)}
                  placeholder={lang==='fr'?'Note clinique...':'Clinical note...'}
                  style={{ width:'100%', height:'60px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'9px', padding:'8px 10px', color:'#fff', fontSize:'12px', resize:'none', outline:'none', boxSizing:'border-box' }}/>
              </div>

              {/* old complex body hidden */}
              {false && <div style={{display:'none'}}>

              {/* Image/Lab type pills */}
              <div>
                <span style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'10px' }}>
                  {lang==='fr'?'Types d\'examens':'Exam Types'}
                </span>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'8px', marginBottom:'10px' }}>
                  {photoTypes
                    .filter(pt => !labTypeSearchQuery || pt.Name?.toLowerCase().includes(labTypeSearchQuery.toLowerCase()))
                    .map(pt => {
                      const isSel = selectedLabRequests.some(r => r.photoOfPresecreptionId === pt.PhotoOfPresecreptionID);
                      return (
                        <button key={pt.PhotoOfPresecreptionID}
                          onClick={() => toggleLabRequestSelection(pt.PhotoOfPresecreptionID)}
                          style={{ padding:'7px 14px', borderRadius:'20px', border:`1px solid ${isSel?'#a855f7':'rgba(255,255,255,0.1)'}`,
                            background: isSel?'rgba(168,85,247,0.15)':'rgba(255,255,255,0.03)',
                            color: isSel?'#a855f7':'#94a3b8', fontSize:'12.5px', fontWeight:600, cursor:'pointer',
                            display:'flex', alignItems:'center', gap:'5px', transition:'all 0.15s' }}>
                          <FileText size={12}/>{pt.Name}
                          {isSel && <CheckCircle size={12}/>}
                        </button>
                      );
                    })}
                </div>
                {showNewPhotoTypeForm ? (
                  <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
                    <input type="text" placeholder={lang==='fr'?'Type d\'examen...':'Exam type name...'}
                      value={newPhotoTypeVal} onChange={e => setNewPhotoTypeVal(e.target.value)}
                      style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'7px 10px', color:'#fff', fontSize:'12px', outline:'none' }}/>
                    <button onClick={handleCreatePhotoType}
                      style={{ background:'#10b981', border:'none', borderRadius:'8px', color:'#fff', padding:'7px 14px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                      {lang==='fr'?'Ajouter':'Add'}
                    </button>
                    <button onClick={() => { setShowNewPhotoTypeForm(false); setNewPhotoTypeVal(''); }}
                      style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', color:'#64748b', padding:'7px 12px', fontSize:'12px', cursor:'pointer' }}>
                      <X size={13}/>
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setShowNewPhotoTypeForm(true)}
                    style={{ background:'transparent', border:'1px dashed rgba(255,255,255,0.15)', borderRadius:'20px', color:'#64748b', padding:'6px 14px', fontSize:'12px', cursor:'pointer', display:'flex', alignItems:'center', gap:'5px' }}>
                    <Plus size={12}/>{lang==='fr'?'Nouveau type':'New type'}
                  </button>
                )}
              </div>

              {/* Selected requests — place picker per item */}
              {selectedLabRequests.length > 0 && (
                <div>
                  <span style={{ fontSize:'11px', color:'#a855f7', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'10px' }}>
                    {lang==='fr'?'Examens sélectionnés':'Selected'} ({selectedLabRequests.length})
                  </span>
                  <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                    {selectedLabRequests.map((req, idx) => {
                      const typeObj = photoTypes.find(pt => pt.PhotoOfPresecreptionID === req.photoOfPresecreptionId);
                      return (
                        <div key={idx} style={{ background:'rgba(168,85,247,0.05)', border:'1px solid rgba(168,85,247,0.15)', borderRadius:'12px', padding:'12px 14px' }}>
                          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
                            <span style={{ fontSize:'13px', fontWeight:700, color:'#f8fafc', display:'flex', alignItems:'center', gap:'6px' }}>
                              <FileText size={13} color="#a855f7"/>{typeObj?.Name || 'Unknown'}
                            </span>
                            <button onClick={() => toggleLabRequestSelection(req.photoOfPresecreptionId)}
                              style={{ background:'transparent', border:'none', color:'#ef4444', cursor:'pointer', padding:'2px' }}>
                              <X size={13}/>
                            </button>
                          </div>
                          {/* Place selector */}
                          <div>
                            <label style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', display:'block', marginBottom:'4px' }}>
                              {lang==='fr'?'Établissement':'Place'}
                            </label>
                            <select value={req.paceOfPhotoId || ''} onChange={e => handleSelectPlaceForRequest(req.photoOfPresecreptionId, e.target.value)}
                              style={{ width:'100%', background:'rgba(15,23,42,0.6)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'7px', color:'#fff', fontSize:'12px', outline:'none' }}>
                              <option value="">-- {lang==='fr'?'Choisir':'Choose'} --</option>
                              {paceOfPhotoPlaces.map(pl => (
                                <option key={pl.Pace_Of_PhotoID} value={pl.Pace_Of_PhotoID}>{pl.Name}{pl.Location?` · ${pl.Location}`:''}</option>
                              ))}
                            </select>
                          </div>
                          {/* Inline add place */}
                          {addingPlaceForTypeId === req.photoOfPresecreptionId ? (
                            <div style={{ marginTop:'8px', display:'flex', flexDirection:'column', gap:'6px' }}>
                              <input type="text" placeholder={lang==='fr'?'Nom de l\'établissement':'Place name'} value={inlineNewPlace.Name}
                                onChange={e => setInlineNewPlace(p=>({...p,Name:e.target.value}))}
                                style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'7px', color:'#fff', fontSize:'12px', outline:'none', boxSizing:'border-box' }}/>
                              <div style={{ display:'flex', gap:'6px' }}>
                                <button onClick={() => handleCreatePlaceForTypeInline(req.photoOfPresecreptionId)}
                                  style={{ flex:1, background:'#10b981', border:'none', borderRadius:'8px', color:'#fff', padding:'7px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                                  {lang==='fr'?'Créer':'Create'}
                                </button>
                                <button onClick={() => setAddingPlaceForTypeId(null)}
                                  style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', color:'#64748b', padding:'7px 12px', fontSize:'12px', cursor:'pointer' }}>
                                  <X size={12}/>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => setAddingPlaceForTypeId(req.photoOfPresecreptionId)}
                              style={{ marginTop:'6px', background:'transparent', border:'none', color:'#64748b', fontSize:'11px', cursor:'pointer', display:'flex', alignItems:'center', gap:'4px', padding:'0' }}>
                              <Plus size={11}/>{lang==='fr'?'Nouvel établissement':'New place'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>}
            </div>

            {/* Footer */}
            <div style={{ padding:'14px 22px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:'10px', flexShrink:0 }}>
              <button className="rx-btn-save-purple" onClick={handleSaveLabRequest} disabled={labRequestSaving}
                style={{ flex:1, background:'linear-gradient(135deg,#7c3aed,#a855f7)', border:'none', borderRadius:'10px', color:'#fff', padding:'11px', fontSize:'13px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', opacity:labRequestSaving?0.7:1 }}>
                <CheckCircle size={15}/>{labRequestSaving?(lang==='fr'?'Enregistrement...':'Saving...'):(lang==='fr'?'Enregistrer':'Save Request')}
              </button>
              <button className="rx-btn-cancel" onClick={() => setShowLabRequestModal(false)}
                style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px', color:'#94a3b8', padding:'11px 18px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                {lang==='fr'?'Annuler':'Cancel'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* â"€â"€ Add New Diagnosis Modal â"€â"€ */}
      {showAddDiagModal && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)', zIndex:9200 }} onClick={() => setShowAddDiagModal(false)}/>
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'360px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'18px', zIndex:9201, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                <AlertTriangle size={15} color="#ef4444"/>
                <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>{lang==='fr'?'Nouveau Diagnostic':'New Diagnosis'}</span>
              </div>
              <button onClick={() => setShowAddDiagModal(false)} style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'7px', color:'#94a3b8', width:'28px', height:'28px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}><X size={14}/></button>
            </div>
            <div style={{ padding:'20px', display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>{lang==='fr'?'Nom *':'Name *'}</label>
                <input type="text" value={newDiagForm.Name} onChange={e=>setNewDiagForm(p=>({...p,Name:e.target.value}))} placeholder={lang==='fr'?'Ex: Caries, Fracture...':'e.g. Caries, Fracture...'}
                  autoFocus
                  style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'9px 12px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
              </div>
              <div>
                <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>Code</label>
                <input type="text" value={newDiagForm.Code} onChange={e=>setNewDiagForm(p=>({...p,Code:e.target.value}))} placeholder="e.g. CAR-01"
                  style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'9px 12px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
              </div>
              <div>
                <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>{lang==='fr'?'Description':'Description'}</label>
                <textarea value={newDiagForm.Description||''} onChange={e=>setNewDiagForm(p=>({...p,Description:e.target.value}))} placeholder={lang==='fr'?'Description optionnelle...':'Optional description...'}
                  style={{ width:'100%', height:'52px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'8px 12px', color:'#f8fafc', fontSize:'12px', resize:'none', outline:'none', boxSizing:'border-box' }}/>
              </div>
              <div style={{ display:'flex', gap:'8px', paddingTop:'4px' }}>
                <button onClick={() => setShowAddDiagModal(false)} style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>{lang==='fr'?'Annuler':'Cancel'}</button>
                <button onClick={handleAddNewDiagnosis} disabled={catalogAddLoading}
                  style={{ flex:2, background:'linear-gradient(135deg,#dc2626,#ef4444)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:catalogAddLoading?'wait':'pointer', opacity:catalogAddLoading?0.7:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'5px' }}>
                  <Plus size={13}/>{catalogAddLoading?'...':(lang==='fr'?'Créer':'Create Diagnosis')}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* â"€â"€ Add New Service Modal â"€â"€ */}
      {showAddServiceModal && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(4px)', zIndex:9200 }} onClick={() => setShowAddServiceModal(false)}/>
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'360px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'18px', zIndex:9201, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                <Clipboard size={15} color="#3b82f6"/>
                <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>{lang==='fr'?'Nouvel Acte':'New Service'}</span>
              </div>
              <button onClick={() => setShowAddServiceModal(false)} style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'7px', color:'#94a3b8', width:'28px', height:'28px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}><X size={14}/></button>
            </div>
            <div style={{ padding:'20px', display:'flex', flexDirection:'column', gap:'14px' }}>

              {/* Name */}
              <div>
                <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>{lang==='fr'?'Nom *':'Name *'}</label>
                <input type="text" value={newServiceForm.Name} onChange={e=>setNewServiceForm(p=>({...p,Name:e.target.value}))}
                  placeholder={lang==='fr'?'Ex: Couronne, Détartrage...':'e.g. Crown, Scaling...'}
                  autoFocus
                  style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'9px 12px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
              </div>

              {/* Code + Price */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'10px' }}>
                <div>
                  <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>Code</label>
                  <input type="text" value={newServiceForm.Code||''} onChange={e=>setNewServiceForm(p=>({...p,Code:e.target.value}))} placeholder="e.g. CRN-01"
                    style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'9px 12px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
                </div>
                <div>
                  <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'6px' }}>Price (Dhs)</label>
                  <input type="number" min="0" value={newServiceForm.Price} onChange={e=>setNewServiceForm(p=>({...p,Price:e.target.value}))} placeholder="0"
                    style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'9px 12px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}/>
                </div>
              </div>

              {/* Category — selectable button pills */}
              <div>
                <label style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'8px' }}>
                  {lang==='fr'?'Catégorie *':'Category *'}
                </label>
                <div style={{ display:'flex', gap:'7px', flexWrap:'wrap' }}>
                  {[...new Map(
                    servicesCatalog.filter(s => s.CategoryID).map(s => [s.CategoryID, { id: s.CategoryID, name: s.CategoryName, iconPath: s.CategoryIconPath }])
                  ).values()].map(cat => {
                    const isSel = String(newServiceForm.CategoryID) === String(cat.id);
                    return (
                      <button key={cat.id} type="button"
                        onClick={() => setNewServiceForm(p => ({ ...p, CategoryID: isSel ? '' : cat.id }))}
                        style={{ display:'flex', alignItems:'center', gap:'7px', padding:'7px 12px', borderRadius:'10px', border:`1.5px solid ${isSel?'#3b82f6':'rgba(255,255,255,0.1)'}`, background:isSel?'rgba(59,130,246,0.15)':'rgba(255,255,255,0.04)', color:isSel?'#93c5fd':'#94a3b8', fontSize:'12px', fontWeight:isSel?700:400, cursor:'pointer', transition:'all 0.15s' }}
                        onMouseEnter={e=>{ if(!isSel){ e.currentTarget.style.borderColor='rgba(59,130,246,0.35)'; e.currentTarget.style.background='rgba(255,255,255,0.07)'; } }}
                        onMouseLeave={e=>{ if(!isSel){ e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'; e.currentTarget.style.background='rgba(255,255,255,0.04)'; } }}
                      >
                        {cat.iconPath ? (
                          <img src={`${BACKEND_URL}${cat.iconPath}`} alt={cat.name}
                            style={{ width:'14px', height:'14px', objectFit:'contain' }}
                            onError={e => { e.currentTarget.style.display='none'; }}/>
                        ) : (
                          <Clipboard size={13} color={isSel?'#3b82f6':'#64748b'}/>
                        )}
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display:'flex', gap:'8px', paddingTop:'4px' }}>
                <button onClick={() => setShowAddServiceModal(false)} style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>{lang==='fr'?'Annuler':'Cancel'}</button>
                <button onClick={handleAddNewService} disabled={catalogAddLoading}
                  style={{ flex:2, background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:catalogAddLoading?'wait':'pointer', opacity:catalogAddLoading?0.7:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'5px' }}>
                  <Plus size={13}/>{catalogAddLoading?'...':(lang==='fr'?'Créer':'Create Service')}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* â"€â"€ Catalog Selection Modal â"€â"€ */}
      {showCatalogModal && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(4px)', zIndex:9000 }}
            onClick={() => setShowCatalogModal(null)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)',
            width:'460px', maxWidth:'calc(100vw - 32px)', maxHeight:'80vh',
            background:'#13141a', border:'1px solid rgba(255,255,255,0.1)',
            borderRadius:'20px', zIndex:9001, display:'flex', flexDirection:'column',
            boxShadow:'0 24px 64px rgba(0,0,0,0.7)' }}>

            {/* Modal header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                {showCatalogModal === 'diagnoses'
                  ? <AlertTriangle size={16} color="#ef4444" />
                  : <Clipboard size={16} color="#3b82f6" />}
                <h3 style={{ margin:0, fontSize:'15px', fontWeight:700, color:'#f8fafc' }}>
                  {showCatalogModal === 'diagnoses'
                    ? (lang==='fr'?'Sélectionner un diagnostic':'Select a Diagnosis')
                    : (lang==='fr'?'Sélectionner un acte':'Select a Service')}
                </h3>
              </div>
              <button onClick={() => setShowCatalogModal(null)}
                style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'8px', color:'#94a3b8', width:'30px', height:'30px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                <X size={16}/>
              </button>
            </div>

            {/* Search */}
            <div style={{ padding:'12px 20px', borderBottom:'1px solid rgba(255,255,255,0.05)', flexShrink:0 }}>
              <div style={{ position:'relative' }}>
                <Search size={14} style={{ position:'absolute', left:'10px', top:'50%', transform:'translateY(-50%)', color:'#64748b', pointerEvents:'none' }}/>
                <input type="text"
                  placeholder={lang==='fr'?'Rechercher...':'Search...'}
                  value={catalogModalSearch}
                  onChange={e => setCatalogModalSearch(e.target.value)}
                  autoFocus
                  style={{ width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', padding:'8px 10px 8px 32px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}
                />
              </div>
            </div>

            {/* Items list */}
            <div style={{ flex:1, overflowY:'auto', padding:'8px 12px' }}>
              {(() => {
                const isDiag = showCatalogModal === 'diagnoses';
                const items = isDiag ? diagnosesCatalog : servicesCatalog;
                const accent = isDiag ? '#ef4444' : '#3b82f6';
                const accentBg = isDiag ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)';
                const accentBorder = isDiag ? 'rgba(239,68,68,0.2)' : 'rgba(59,130,246,0.2)';
                const filtered = items.filter(item => !catalogModalSearch || item.Name.toLowerCase().includes(catalogModalSearch.toLowerCase()));
                if (filtered.length === 0) return (
                  <div style={{ textAlign:'center', padding:'30px', color:'#475569', fontSize:'13px', fontStyle:'italic' }}>
                    {lang==='fr'?'Aucun résultat':'No results found'}
                  </div>
                );
                return filtered.map(item => {
                  const itemId = isDiag ? (item.DiagnosisID ?? item.Status_Of_DiagnosisID) : item.ServicesID;
                  const isSel2 = selectedCatalogItem?.type===(isDiag?'diagnosis':'service') &&
                    (isDiag ? (selectedCatalogItem?.item?.DiagnosisID ?? selectedCatalogItem?.item?.Status_Of_DiagnosisID)===itemId : selectedCatalogItem?.item?.ServicesID===itemId);
                  return (
                    <div key={itemId}
                      onClick={() => { handleSelectCatalogItem(item, isDiag?'diagnosis':'service'); setShowCatalogModal(null); }}
                      style={{ display:'flex', alignItems:'center', gap:'12px', padding:'11px 12px', borderRadius:'10px', cursor:'pointer', marginBottom:'4px',
                        background: isSel2 ? accentBg : 'rgba(255,255,255,0.02)',
                        border:`1px solid ${isSel2 ? accent : 'rgba(255,255,255,0.05)'}`,
                        transition:'all 0.15s' }}
                      onMouseEnter={e => { if(!isSel2){ e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.12)'; }}}
                      onMouseLeave={e => { if(!isSel2){ e.currentTarget.style.background='rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.05)'; }}}
                    >
                      <div style={{ width:'36px', height:'36px', borderRadius:'10px', background: accentBg, border:`1px solid ${accentBorder}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        {isDiag ? getDiagnosisIcon(item.Name) : getServiceIcon(item.Name)}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <span style={{ fontSize:'13.5px', fontWeight:600, color: isSel2?(isDiag?'#fca5a5':'#93c5fd'):'#e2e8f0', display:'block' }}>{item.Name}</span>
                        {!isDiag && <span style={{ fontSize:'11px', color:'#64748b' }}>{item.Price>0?`${item.Price} Dhs`:(lang==='fr'?'Prix variable':'Variable price')}</span>}
                      </div>
                      {isSel2 ? <CheckCircle size={16} style={{ color:accent, flexShrink:0 }}/> : <ChevronRight size={14} style={{ color:'#334155', flexShrink:0 }}/>}
                    </div>
                  );
                });
              })()}
            </div>

            {/* Footer */}
            <div style={{ padding:'12px 20px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
              <span style={{ fontSize:'11.5px', color:'#475569' }}>
                {lang==='fr'?'Sélectionnez un élément puis cliquez sur une dent':'Select an item, then click a tooth'}
              </span>
              <button onClick={() => setShowCatalogModal(null)}
                style={{ background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'8px', color:'#94a3b8', padding:'6px 14px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                {lang==='fr'?'Fermer':'Close'}
              </button>
            </div>
          </div>
        </>
      )}

      {showDrawer && (
        <div className="ref-modal" onClick={() => setShowDrawer(false)}>
          <div className="ref-modal-content" onClick={e => e.stopPropagation()}>
            <div className="ref-header">
              <h2 className="ref-title">{isReadOnly ? 'View Patient' : (editingId ? getTr('editPatient') : getTr('createPatient'))}</h2>
              
              <div className="ref-tabs">
                <div className={`ref-tab ${activeModalTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveModalTab('profile')}>
                  <User size={20} />
                  <span>{getTr('profile')}</span>
                </div>
                <div className={`ref-tab ${activeModalTab === 'address' ? 'active' : ''}`} onClick={() => setActiveModalTab('address')}>
                  <MapPin size={20} />
                  <span>{getTr('address')}</span>
                </div>
                <div className={`ref-tab ${activeModalTab === 'medical' ? 'active' : ''}`} onClick={() => setActiveModalTab('medical')}>
                  <Activity size={20} />
                  <span>{getTr('medical')}</span>
                </div>
              </div>

              <div className="ref-actions">
                <button className="ref-icon-btn" onClick={() => setShowDrawer(false)}><X size={18} /></button>
              </div>
            </div>

            <div className="ref-body">
              <div className="patient-banner">
                <div className="banner-left">
                  <div className="banner-avatar">
                    <img src={formData.Avatar || (formData.Gender === 'Female' ? '/avatars/female.svg' : '/avatars/male.svg')} alt="Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                  </div>
                  <div className="banner-info">
                    <h2>«{formData.FullName || 'Patient Name'}»</h2>
                    <p>{lang === 'fr' ? 'N° de dossier : ' : 'File Number: '} #{editingId || (lang === 'fr' ? 'Nouveau' : 'New')}</p>
                  </div>
                </div>
                <div className="banner-right">
                  {editingId && (
                    <button type="button" className="banner-btn" onClick={handlePrint} style={{ background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8' }}>
                      <Printer size={16} /> {getTr('printProfile')}
                    </button>
                  )}
                </div>
              </div>

              <form id="patientForm" onSubmit={handleSave}>
                <fieldset disabled={isReadOnly} style={{ border: 'none', padding: 0, margin: 0 }}>
                  {activeModalTab === 'profile' && (
                    <>
                      <div className="ref-form-row">
                        <div className="ref-label">{getTr('fullName')} <span>*</span></div>
                        <div className="ref-input-group">
                          <input type="text" required value={formData.FullName} onChange={handleFullNameChange} className="ref-input" style={{ flex: 2 }} />
                          <div className="ref-toggle-group">
                            <button type="button" className={`ref-toggle-btn ${formData.Gender === 'Male' ? 'active' : ''}`} onClick={() => handleGenderToggle('Male')}>{getTr('male')}</button>
                            <button type="button" className={`ref-toggle-btn ${formData.Gender === 'Female' ? 'active' : ''}`} onClick={() => handleGenderToggle('Female')}>{getTr('female')}</button>
                          </div>
                          <div style={{ color: '#94a3b8', fontSize: '13px', margin: '0 8px' }}>{getTr('dob')}</div>
                          <input
                            type="date"
                            value={formData.DateOfBirth}
                            max={new Date(Date.now() - 365.25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                            onChange={e => {
                              const val = e.target.value;
                              setFormData({...formData, DateOfBirth: val});
                              if (val) {
                                const ageMs = Date.now() - new Date(val).getTime();
                                const ageYears = ageMs / (1000 * 60 * 60 * 24 * 365.25);
                                if (ageYears < 1) {
                                  setDobError(lang === 'fr' ? "L'âge ne peut pas être inférieur à 1 an" : 'Age cannot be less than 1 year');
                                } else {
                                  setDobError('');
                                }
                              } else {
                                  setDobError('');
                              }
                            }}
                            className="ref-input"
                            style={{ colorScheme: 'dark' }}
                          />
                          {dobError && (
                            <div style={{ position: 'absolute', bottom: '-22px', left: 0, color: '#f87171', fontSize: '12px', whiteSpace: 'nowrap' }}>
                              {dobError}
                            </div>
                          )}
                        </div>
                      </div>

                       <div className="ref-form-row" style={{ alignItems: 'flex-start' }}>
                        <div className="ref-label" style={{ paddingTop: '12px' }}>{getTr('phone')}</div>
                        <div className="ref-input-group" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}>
                          <input 
                            type="text" 
                            value={formData.PhoneNumber} 
                            onChange={handlePhoneChange} 
                            className="ref-input" 
                            placeholder="70123456" 
                            style={{ width: '100%' }}
                          />
                          {phoneError && (
                            <div style={{ color: '#f87171', fontSize: '12px', marginTop: '2px' }}>
                              {phoneError}
                            </div>
                          )}
                        </div>
                      </div>

                      {!editingId ? (
                        <div className="ref-form-row">
                          <div className="ref-label">{lang === 'fr' ? 'Identifiants' : 'Credentials'}</div>
                          <div className="ref-input-group" style={{ color: '#94a3b8', fontSize: '13px', fontStyle: 'italic', padding: '12px 0' }}>
                            {lang === 'fr' ? "Le nom d'utilisateur et le mot de passe seront générés automatiquement et de façon aléatoire lors de la sauvegarde." : 'Username and password will be generated automatically and randomly upon saving.'}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="ref-form-row" style={{ alignItems: 'flex-start' }}>
                            <div className="ref-label" style={{ paddingTop: '12px' }}>{getTr('username')} <span>*</span></div>
                            <div className="ref-input-group" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}>
                              <input
                                type="text"
                                required
                                value={formData.Username}
                                onChange={e => {
                                  const val = e.target.value;
                                  setFormData(prev => ({...prev, Username: val}));
                                  setUsernameAvailable(null);
                                  clearTimeout(usernameCheckTimer.current);
                                  if (!val) { setUsernameError(''); return; }
                                  const errs = [];
                                  if (val.length < 5) errs.push(lang === 'fr' ? "Le nom d'utilisateur doit comporter au moins 5 caractères." : 'Username must be at least 5 characters.');
                                  if (!/[A-Z]/.test(val)) errs.push(lang === 'fr' ? "Le nom d'utilisateur doit contenir au moins 1 lettre majuscule." : 'Username must contain at least 1 capital letter.');
                                  setUsernameError(errs.join(' '));
                                  if (errs.length > 0) return;
                                  if (editingId && val.trim().toLowerCase() === (originalUsername || '').trim().toLowerCase()) return;
                                  usernameCheckTimer.current = setTimeout(async () => {
                                    try {
                                      const params = new URLSearchParams({ username: val.trim() });
                                      if (editingId) params.append('excludeId', String(editingId));
                                      const r = await fetch(`${API_BASE}/check-username?${params}`);
                                      const d = await r.json();
                                      setUsernameAvailable(d.available);
                                      if (!d.available) setUsernameError(lang === 'fr' ? "Nom d'utilisateur déjà pris" : 'Username already taken');
                                    } catch(_) {}
                                  }, 500);
                                }}
                                className="ref-input"
                                style={{ borderColor: usernameError ? '#f87171' : usernameAvailable === true ? '#3b82f6' : undefined }}
                              />
                              {usernameError && (
                                <div style={{ color: '#f87171', fontSize: '12px' }}>{usernameError}</div>
                              )}
                              {!usernameError && usernameAvailable === true && (
                                <div style={{ color: '#3b82f6', fontSize: '12px' }}>✓ {lang === 'fr' ? 'Disponible' : 'Available'}</div>
                              )}
                              <div style={{ color: '#64748b', fontSize: '11px' }}>
                                {lang === 'fr' ? "Au moins 5 caractères, doit contenir au moins 1 lettre majuscule." : 'Min 5 characters, must contain at least 1 capital letter.'}
                              </div>
                            </div>
                          </div>

                          <div className="ref-form-row" style={{ alignItems: 'flex-start' }}>
                            <div className="ref-label" style={{ paddingTop: '12px' }}>{getTr('password')}</div>
                            <div className="ref-input-group" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '4px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0', position: 'relative' }}>
                                <input
                                  type={showPassword ? 'text' : 'password'}
                                  placeholder={lang === 'fr' ? "Laisser vide pour conserver l'actuel" : 'Leave blank to keep current'}
                                  value={formData.Password}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setFormData({...formData, Password: val});
                                    if (!val) { setPasswordError(''); return; }
                                    const errs = [];
                                    if (val.length < 8) errs.push(lang === 'fr' ? 'Le mot de passe doit comporter au moins 8 caractères.' : 'Password must be at least 8 characters.');
                                    if (!/[A-Z]/.test(val)) errs.push(lang === 'fr' ? 'Doit contenir 1 lettre majuscule.' : 'Must contain 1 capital letter.');
                                    if (!/[0-9]/.test(val)) errs.push(lang === 'fr' ? 'Doit contenir 1 chiffre.' : 'Must contain 1 number.');
                                    if (!/[@#$!%*?&]/.test(val)) errs.push(lang === 'fr' ? 'Doit contenir 1 caractère spécial (@, #, $, !).' : 'Must contain 1 special symbol (@,#,$,!).');
                                    setPasswordError(errs.join(' '));
                                  }}
                                  className="ref-input"
                                  style={{ flex: 1, borderColor: passwordError ? '#f87171' : undefined }}
                                />
                                <button type="button" className="toggle-eye" onClick={() => setShowPassword(!showPassword)}>
                                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                              </div>
                              {passwordError && (
                                <div style={{ color: '#f87171', fontSize: '12px' }}>{passwordError}</div>
                              )}
                              <div style={{ color: '#64748b', fontSize: '11px' }}>
                                {lang === 'fr' ? 'Au moins 8 caractères, doit inclure une lettre majuscule, un chiffre et un caractère spécial (@, #, $, !).' : 'Min 8 chars, must include capital letter, number, and special symbol (@,#,$,!).'}
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      <h3 className="ref-section-title">{getTr('assign')}</h3>
                      <div className="ref-form-row">
                        <div className="ref-label">{getTr('group')}</div>
                        <div className="ref-input-group" style={{ display: 'flex', gap: '12px' }}>
                          {['Normal', 'VIP'].map(grp => {
                            const isSelected = formData.Group === grp;
                            return (
                              <div
                                key={grp}
                                onClick={() => {
                                  if (!isReadOnly) {
                                    setFormData(prev => ({ ...prev, Group: grp }));
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  padding: '10px 24px',
                                  borderRadius: '24px',
                                  background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                                  border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)'}`,
                                  color: isSelected ? '#38bdf8' : '#e2e8f0',
                                  cursor: isReadOnly ? 'default' : 'pointer',
                                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                  boxShadow: isSelected ? '0 4px 14px rgba(56, 189, 248, 0.25)' : 'none',
                                  userSelect: 'none',
                                  fontWeight: isSelected ? '600' : '400',
                                  minWidth: '100px'
                                }}
                              >
                                <span style={{ fontSize: '14px' }}>
                                  {grp === 'Normal' ? getTr('normal') : getTr('vip')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  {activeModalTab === 'address' && (
                    <div style={{ padding: '0 10px' }}>
                      <div className="ref-form-row" style={{ alignItems: 'flex-start' }}>
                        <div className="ref-label" style={{ paddingTop: '8px' }}>{lang === 'fr' ? 'S\u00E9lectionner une ville' : 'Select City'}</div>
                        <div className="ref-input-group" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                          {cities.map(c => {
                            const isSelected = formData.CityID !== null && formData.CityID !== undefined && formData.CityID !== '' && String(formData.CityID) === String(c.CityID);
                            return (
                              <div 
                                key={c.CityID}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (!isReadOnly) {
                                    setFormData(prev => ({ ...prev, CityID: c.CityID, CityName: '' }));
                                  }
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  padding: '10px 20px',
                                  borderRadius: '24px',
                                  background: isSelected ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                                  border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)'}`,
                                  color: isSelected ? '#38bdf8' : '#e2e8f0',
                                  cursor: isReadOnly ? 'default' : 'pointer',
                                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                  boxShadow: isSelected ? '0 4px 14px rgba(56, 189, 248, 0.25)' : 'none',
                                  userSelect: 'none',
                                  fontWeight: isSelected ? '600' : '400',
                                  pointerEvents: 'auto'
                                }}
                              >
                                <span style={{ fontSize: '14px', pointerEvents: 'none' }}>{c.Name}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      
                      {!isReadOnly && (
                        <>
                          <div className="ref-section-title" style={{ marginTop: '24px' }}>{getTr('newCity')}</div>
                          <div className="ref-input-group">
                            <input 
                              type="text" 
                              placeholder={lang === 'fr' ? 'Tapez un nom de ville...' : 'Type a new city name...'}
                              value={formData.CityName} 
                              onChange={e => setFormData({...formData, CityName: e.target.value, CityID: ''})} 
                              className="ref-input" 
                              style={{ maxWidth: '400px' }}
                            />
                            <button 
                              type="button" 
                              onClick={handleAddCity}
                              style={{ background: '#38bdf8', color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                            >
                              {lang === 'fr' ? 'Ajouter une ville' : 'Add City'}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {activeModalTab === 'medical' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', padding: '0 10px' }}>
                      {medCategories.map(cat => {
                        const currentDict = medDicts[cat.id] || [];
                        const currentSelections = tempMedicalRecords[cat.id] || [];
                        const currentSearch = medSearches[cat.id] || '';
                        
                        return (
                          <div 
                            key={cat.id} 
                            style={{ 
                              background: 'rgba(255, 255, 255, 0.02)', 
                              border: '1px solid rgba(255, 255, 255, 0.05)', 
                              borderRadius: '16px', 
                              padding: '24px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '16px',
                              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '16px', fontWeight: '600', color: '#fff' }}>
                                {cat.icon}
                                <span>{cat.title}</span>
                              </div>
                              {editingId && !isReadOnly && (
                                <button 
                                  type="button" 
                                  onClick={() => saveSingleCategory(cat.id)}
                                  style={{
                                    background: 'rgba(34, 197, 94, 0.15)',
                                    color: '#22c55e',
                                    border: '1px solid rgba(34, 197, 94, 0.25)',
                                    padding: '6px 14px',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    transition: 'all 0.25s ease'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.background = '#22c55e';
                                    e.target.style.color = '#fff';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.background = 'rgba(34, 197, 94, 0.15)';
                                    e.target.style.color = '#22c55e';
                                  }}
                                >
                                  {lang === 'fr' ? 'Sauvegarder la section' : 'Save Section'}
                                </button>
                              )}
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', maxHeight: '180px', overflowY: 'auto', padding: '12px', background: 'rgba(15,23,42,0.4)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                              {currentDict.map(dictItem => {
                                const isSelected = !!currentSelections.find(p => p.Name.toLowerCase() === dictItem.Name.toLowerCase());
                                return (
                                  <div
                                    key={dictItem.ID || dictItem.Name}
                                    onClick={() => toggleMedItemInCat(cat.id, dictItem)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      padding: '10px 20px',
                                      borderRadius: '24px',
                                      background: isSelected ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                                      border: `1px solid ${isSelected ? '#34d399' : 'rgba(255, 255, 255, 0.08)'}`,
                                      color: isSelected ? '#34d399' : '#e2e8f0',
                                      cursor: isReadOnly ? 'default' : 'pointer',
                                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                      boxShadow: isSelected ? '0 4px 14px rgba(52, 211, 153, 0.25)' : 'none',
                                      userSelect: 'none',
                                      fontWeight: isSelected ? '600' : '400',
                                      transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                                      pointerEvents: 'auto'
                                    }}
                                  >
                                    <span style={{ fontSize: '13px', pointerEvents: 'none' }}>{dictItem.Name}</span>
                                  </div>
                                );
                              })}
                              {currentDict.length === 0 && (
                                <span style={{ color: '#64748b', fontSize: '13px', padding: '6px' }}>
                                  {lang === 'fr' ? 'Aucune option dans le dictionnaire pour le moment. Saisissez-en une manuellement ci-dessous !' : 'No options in database dictionary yet. Type one manually below!'}
                                </span>
                              )}
                            </div>

                            {!isReadOnly && (
                              <div className="ref-input-group" style={{ gap: '8px' }}>
                                <input 
                                  type="text" 
                                  placeholder={lang === 'fr' ? 'Ajouter une option...' : 'Type a new option...'}
                                  value={currentSearch} 
                                  onChange={e => setMedSearches(prev => ({ ...prev, [cat.id]: e.target.value }))} 
                                  className="ref-input" 
                                  style={{ border: '1px solid rgba(255,255,255,0.1)' }}
                                />
                                <button 
                                  type="button" 
                                  onClick={() => handleAddNewMedItemInCat(cat.id)}
                                  style={{ background: '#38bdf8', color: '#fff', border: 'none', padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap' }}
                                >
                                  {lang === 'fr' ? 'Ajouter' : 'Add'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </fieldset>
              </form>
            </div>

            {!isReadOnly && (
              <div className="ref-footer">
                <button type="submit" form="patientForm" className="ref-submit">
                  {editingId ? getTr('update') : getTr('save')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== RECORD PAYMENT MODAL ===== */}
      {showPaymentModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(10,15,28,0.85)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 2000,
          backdropFilter: 'blur(8px)', padding: '20px'
        }}>
          <div style={{
            background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '400px',
            boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: '16px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
                {lang === 'fr' ? 'Enregistrer un paiement' : 'Record Payment'}
              </h3>
              <button 
                onClick={() => { setShowPaymentModal(null); setPaymentForm({ Value: '', TypeOfPayment: 'Cash' }); }}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginBottom: '4px' }}>
                <span>{lang === 'fr' ? 'Facture' : 'Invoice'}:</span>
                <span style={{ fontWeight: 600, color: '#fff' }}>{showPaymentModal.NbrOfInvoice}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginBottom: '4px' }}>
                <span>{lang === 'fr' ? 'Service/Soin' : 'Service'}:</span>
                <span style={{ fontWeight: 600, color: '#fff', textAlign: 'right' }}>{showPaymentModal.ServiceName || 'Treatment'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginBottom: '4px' }}>
                <span>{lang === 'fr' ? 'Montant Total' : 'Total Amount'}:</span>
                <span style={{ fontWeight: 600, color: '#10b981' }}>${Number(showPaymentModal.Total || showPaymentModal.Amount || 0).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginBottom: '4px' }}>
                <span>{lang === 'fr' ? 'Déjà Payé' : 'Already Paid'}:</span>
                <span style={{ fontWeight: 600, color: '#38bdf8' }}>
                  ${getInvoicePayments(showPaymentModal.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0).toFixed(2)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span style={{ fontWeight: 700 }}>{lang === 'fr' ? 'Restant' : 'Remaining'}:</span>
                <span style={{ fontWeight: 700, color: '#ef4444' }}>
                  ${Math.max(0, Number(showPaymentModal.Total || showPaymentModal.Amount || 0) - getInvoicePayments(showPaymentModal.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0)).toFixed(2)}
                </span>
              </div>
            </div>

            <form onSubmit={handleRecordPayment} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  {lang === 'fr' ? 'Montant Payé ($)' : 'Amount Paid ($)'}
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  max={Math.max(0, Number(showPaymentModal.Total || showPaymentModal.Amount || 0) - getInvoicePayments(showPaymentModal.InvoiceID).reduce((s, p) => s + (Number(p.amountPaid) || 0), 0)).toFixed(2)}
                  placeholder="0.00"
                  value={paymentForm.Value}
                  onChange={e => setPaymentForm(prev => ({ ...prev, Value: e.target.value }))}
                  style={{
                    width: '100%', background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px', padding: '10px', color: '#fff', fontSize: '13px', outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                  {lang === 'fr' ? 'Mode de Règlement' : 'Payment Type'}
                </label>
                <select 
                  value={paymentForm.TypeOfPayment}
                  onChange={e => setPaymentForm(prev => ({ ...prev, TypeOfPayment: e.target.value }))}
                  style={{
                    width: '100%', background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px', padding: '10px', color: '#fff', fontSize: '13px', outline: 'none'
                  }}
                >
                  <option value="Cash">Cash</option>
                  <option value="Wish">Wish</option>
                </select>
                {paymentForm.TypeOfPayment === 'Wish' && (
                  <div style={{ fontSize: '12px', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '6px', padding: '8px 12px', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'N° Wish clinique :' : 'Clinic Wish Number:'}</span>
                    <strong>{clinicWishNumber || (lang === 'fr' ? 'Non configuré' : 'Not configured')}</strong>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button 
                  type="submit" 
                  style={{ flex: 1, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {lang === 'fr' ? 'Enregistrer' : 'Record'}
                </button>
                <button 
                  type="button" 
                  onClick={() => { setShowPaymentModal(null); setPaymentForm({ Value: '', TypeOfPayment: 'Cash' }); }}
                  style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== INSTALLMENT PAY POPUP ===== */}
      {installmentPayPopup && (
        <div
          style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(10,15,28,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, backdropFilter: 'blur(8px)', padding: '20px' }}
          onClick={e => { if (e.target === e.currentTarget) { setInstallmentPayPopup(null); setInstallmentPayType('Cash'); } }}
        >
          <div style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '360px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
                {lang === 'fr' ? "Régler l'échéance" : 'Pay Installment'}
              </h3>
              <button onClick={() => { setInstallmentPayPopup(null); setInstallmentPayType('Cash'); }} style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: '#94a3b8' }}>{lang === 'fr' ? 'Montant' : 'Amount'}</span>
              <strong style={{ color: '#22c55e' }}>{installmentPayPopup.price.toFixed(2)} Dhs</strong>
            </div>
            <div>
              <label style={{ fontSize: '11px', color: '#94a3b8', display: 'block', marginBottom: '4px', fontWeight: 600 }}>
                {lang === 'fr' ? 'Mode de Règlement' : 'Payment Type'}
              </label>
              <select
                value={installmentPayType}
                onChange={e => setInstallmentPayType(e.target.value)}
                style={{ width: '100%', background: 'rgba(30,41,59,0.7)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', color: '#fff', fontSize: '13px', outline: 'none' }}
              >
                <option value="Cash">Cash</option>
                <option value="Wish">Wish</option>
              </select>
              {installmentPayType === 'Wish' && (
                <div style={{ fontSize: '12px', color: '#38bdf8', background: 'rgba(56,189,248,0.08)', border: '1px solid rgba(56,189,248,0.2)', borderRadius: '6px', padding: '8px 12px', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#64748b' }}>{lang === 'fr' ? 'N° Wish clinique :' : 'Clinic Wish Number:'}</span>
                  <strong>{clinicWishNumber || (lang === 'fr' ? 'Non configuré' : 'Not configured')}</strong>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handlePayInstallment(installmentPayPopup.installmentId, installmentPayPopup.invoiceId, installmentPayType)}
                style={{ flex: 1, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', border: 'none', color: '#fff', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {lang === 'fr' ? 'Confirmer' : 'Confirm'}
              </button>
              <button
                onClick={() => { setInstallmentPayPopup(null); setInstallmentPayType('Cash'); }}
                style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== IMAGE / LAB REQUEST MODAL (duplicate — hidden) ===== */}
      {false && showLabRequestModal && (
        <div
          id="lab-request-modal-old"
          style={{
            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
            background: 'rgba(5,10,20,0.85)', backdropFilter: 'blur(16px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, animation: 'fadeIn 0.22s ease'
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowLabRequestModal(false); }}
        >
          <div style={{
            background: 'linear-gradient(145deg, #0b1120 0%, #151f38 100%)',
            border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: '24px',
            padding: '30px',
            width: '680px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 30px 60px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.05)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(255,255,255,0.1) transparent'
          }} className="scroll-custom">
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'linear-gradient(135deg,#059669,#10b981)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
                  <FileText size={20} color="#fff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#f0fdf4', letterSpacing: '0.3px' }}>
                    {lang === 'fr' ? 'Demandes d\'Imagerie & Labo' : 'Image & Lab Requests Wizard'}
                  </h3>
                  <div style={{ fontSize: '12.5px', color: '#8892b0', marginTop: '2px' }}>
                    {lang === 'fr' ? 'Patient : ' : 'Patient: '} <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{selectedPatient?.FullName}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowLabRequestModal(false)}
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#a0aec0', width: '32px', height: '32px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#a0aec0'; }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Step 1: Search & Select Request Types */}
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '16px', padding: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {lang === 'fr' ? '1. Sélectionner les types d\'examens' : '1. Select Request Types'}
                </span>
                
                <button
                  type="button"
                  onClick={() => setShowNewPhotoTypeForm(!showNewPhotoTypeForm)}
                  style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981', padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(16,185,129,0.2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(16,185,129,0.1)'}
                >
                  <Plus size={12} />
                  {lang === 'fr' ? 'Nouveau Type' : 'Add New Type'}
                </button>
              </div>

              {/* New Photo Type Form */}
              {showNewPhotoTypeForm && (
                <div style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '12px', padding: '14px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ fontSize: '11px', color: '#10b981', fontWeight: 700 }}>
                    {lang === 'fr' ? '➕ Créer un nouveau type d\'examen' : '➕ Create New Examination Type'}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={newPhotoTypeVal}
                      onChange={e => setNewPhotoTypeVal(e.target.value)}
                      placeholder={lang === 'fr' ? 'Nom du type (ex: IRM Cérébrale) *' : 'Type name (e.g. Brain MRI) *'}
                      style={{ flex: 1, background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '12.5px', outline: 'none' }}
                    />
                    <button
                      type="button"
                      onClick={handleCreatePhotoType}
                      style={{ background: 'linear-gradient(135deg,#059669,#10b981)', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {lang === 'fr' ? 'Créer' : 'Create'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowNewPhotoTypeForm(false); setNewPhotoTypeVal(''); }}
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', padding: '8px 12px', borderRadius: '8px', fontSize: '12.5px', cursor: 'pointer' }}
                    >
                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}

              {/* Search Bar for Photo Types */}
              <div style={{ position: 'relative', marginBottom: '12px' }}>
                <Search size={14} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  value={labTypeSearchQuery}
                  onChange={e => setLabTypeSearchQuery(e.target.value)}
                  placeholder={lang === 'fr' ? 'Rechercher un examen (ex: Radio, Panoramique, Scanner...)' : 'Search exam type...'}
                  style={{ width: '100%', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', padding: '10px 14px 10px 34px', color: '#fff', fontSize: '13px', outline: 'none', transition: 'all 0.2s' }}
                  onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.3)'}
                  onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
                />
              </div>

              {/* Photo Types Pill Deck */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', maxHeight: '140px', overflowY: 'auto', paddingRight: '4px' }} className="scroll-custom">
                {photoTypes
                  .filter(pt => !labTypeSearchQuery || pt.type.toLowerCase().includes(labTypeSearchQuery.toLowerCase()))
                  .map(pt => {
                    const isSelected = selectedLabRequests.some(r => String(r.photoOfPresecreptionId) === String(pt.id));
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => toggleLabRequestSelection(pt.id)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: '20px',
                          border: isSelected ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.08)',
                          background: isSelected ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.02)',
                          color: isSelected ? '#10b981' : '#cbd5e1',
                          fontSize: '12px',
                          fontWeight: 500,
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: isSelected ? '0 2px 8px rgba(16,185,129,0.15)' : 'none'
                        }}
                      >
                        {isSelected ? <CheckCircle size={12} /> : <Plus size={12} />}
                        {pt.type}
                      </button>
                    );
                  })}
                {photoTypes.filter(pt => !labTypeSearchQuery || pt.type.toLowerCase().includes(labTypeSearchQuery.toLowerCase())).length === 0 && (
                  <span style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic', padding: '10px' }}>
                    {lang === 'fr' ? 'Aucun type d\'examen trouvé.' : 'No request types found.'}
                  </span>
                )}
              </div>
            </div>

            {/* Step 2: Selected Requests Configuration Cards */}
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px' }}>
                {lang === 'fr' ? '2. Configurer les examens demandés' : '2. Configure Selected Requests'}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {selectedLabRequests.length === 0 ? (
                  <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b', fontSize: '13px', background: 'rgba(255,255,255,0.01)', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '16px', fontStyle: 'italic' }}>
                    {lang === 'fr' ? 'Veuillez sélectionner au moins un type d\'examen dans la section ci-dessus.' : 'Please select at least one examination type in the section above.'}
                  </div>
                ) : (
                  selectedLabRequests.map((req) => {
                    const pt = photoTypes.find(t => String(t.id) === String(req.photoOfPresecreptionId));
                    if (!pt) return null;

                    const isAddingPlace = addingPlaceForTypeId === req.photoOfPresecreptionId;

                    return (
                      <div
                        key={req.photoOfPresecreptionId}
                        style={{
                          background: 'rgba(30,41,59,0.4)',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: '16px',
                          padding: '18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '14px',
                          boxShadow: '0 4px 16px rgba(0,0,0,0.15)'
                        }}
                      >
                        {/* Card Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
                          <span style={{ fontSize: '14px', fontWeight: 700, color: '#f8fafc' }}>
                            {pt.type}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleLabRequestSelection(pt.id)}
                            style={{ background: 'rgba(239,68,68,0.1)', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '6px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {/* Place Picker (Pill Deck) */}
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>
                              {lang === 'fr' ? 'Sélectionner l\'établissement / laboratoire *' : 'Select Target Center / Lab *'}
                            </span>
                            {!isAddingPlace && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingPlaceForTypeId(req.photoOfPresecreptionId);
                                  setInlineNewPlace({ Name: '', Location: '', PhoneNumber: '' });
                                }}
                                style={{ background: 'transparent', border: 'none', color: '#38bdf8', fontSize: '11px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                              >
                                <Plus size={12} />
                                {lang === 'fr' ? 'Nouveau Lieu' : 'New Center'}
                              </button>
                            )}
                          </div>

                          {/* Inline Place Form */}
                          {isAddingPlace && (
                            <div style={{ background: 'rgba(56,189,248,0.03)', border: '1px solid rgba(56,189,248,0.15)', borderRadius: '12px', padding: '14px', marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                              <div style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 700 }}>
                                {lang === 'fr' ? '➕ Ajouter un nouveau centre d\'imagerie / labo' : '➕ Add new imaging center / lab'}
                              </div>
                              <input
                                type="text"
                                value={inlineNewPlace.Name}
                                onChange={e => setInlineNewPlace(prev => ({ ...prev, Name: e.target.value }))}
                                placeholder={lang === 'fr' ? 'Nom de l\'établissement *' : 'Place name *'}
                                style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '12px', outline: 'none', width: '100%' }}
                              />
                              <input
                                type="text"
                                value={inlineNewPlace.Location}
                                onChange={e => setInlineNewPlace(prev => ({ ...prev, Location: e.target.value }))}
                                placeholder={lang === 'fr' ? 'Adresse / Localisation' : 'Address / Location'}
                                style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '12px', outline: 'none', width: '100%' }}
                              />
                              <input
                                type="text"
                                value={inlineNewPlace.PhoneNumber}
                                onChange={e => setInlineNewPlace(prev => ({ ...prev, PhoneNumber: e.target.value }))}
                                placeholder={lang === 'fr' ? 'N° Téléphone' : 'Phone Number'}
                                style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '8px 12px', color: '#fff', fontSize: '12px', outline: 'none', width: '100%' }}
                              />
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  onClick={() => handleCreatePlaceForTypeInline(req.photoOfPresecreptionId)}
                                  style={{ flex: 1, background: 'linear-gradient(135deg,#0284c7,#0ea5e9)', border: 'none', color: '#fff', padding: '8px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  {lang === 'fr' ? 'Ajouter & Sélectionner' : 'Add & Select'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAddingPlaceForTypeId(null)}
                                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: '#94a3b8', padding: '8px 12px', borderRadius: '8px', fontSize: '12px', cursor: 'pointer' }}
                                >
                                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Place Pills Grid */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {paceOfPhotoPlaces.map(p => {
                              const isPlaceSelected = String(req.paceOfPhotoId) === String(p.Pace_Of_PhotoID);
                              return (
                                <button
                                  key={p.Pace_Of_PhotoID}
                                  type="button"
                                  onClick={() => handleSelectPlaceForRequest(pt.id, p.Pace_Of_PhotoID)}
                                  style={{
                                    padding: '7px 12px',
                                    borderRadius: '10px',
                                    border: isPlaceSelected ? '1px solid #10b981' : '1px solid rgba(255,255,255,0.06)',
                                    background: isPlaceSelected ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.01)',
                                    color: isPlaceSelected ? '#10b981' : '#cbd5e1',
                                    fontSize: '11.5px',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    transition: 'all 0.15s',
                                    textAlign: 'left'
                                  }}
                                >
                                  <div style={{ fontWeight: 600 }}>{p.Name}</div>
                                  {p.Location && <div style={{ fontSize: '9.5px', opacity: 0.7, marginTop: '2px' }}>📍 {p.Location}</div>}
                                </button>
                              );
                            })}
                            {paceOfPhotoPlaces.length === 0 && (
                              <div style={{ fontSize: '12px', color: '#64748b', fontStyle: 'italic' }}>
                                {lang === 'fr' ? 'Aucun établissement configuré. Veuillez en créer un.' : 'No places configured. Please create one.'}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Step 3: Global Clinical Note / Instructions */}
            <div>
              <label style={{ fontSize: '13px', fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>
                {lang === 'fr' ? '3. Note Clinique & Instructions Globales' : '3. Clinical Note & Global Instructions'}
              </label>
              <textarea
                rows={3}
                value={labRequestGlobalNote}
                onChange={e => setLabRequestGlobalNote(e.target.value)}
                placeholder={lang === 'fr' ? 'ex: Patient à jeun, sans contraste, dossier radiologique à apporter…' : 'e.g. Patient fasting, without contrast, bring previous films…'}
                style={{ width: '100%', background: 'rgba(15,23,42,0.4)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '12px 16px', color: '#fff', fontSize: '13px', outline: 'none', resize: 'vertical', transition: 'all 0.2s' }}
                onFocus={e => e.target.style.borderColor = 'rgba(16,185,129,0.3)'}
                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
              />
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '20px', marginTop: '10px' }}>
              <button
                type="button"
                onClick={() => setShowLabRequestModal(false)}
                style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#a0aec0', padding: '12px', borderRadius: '12px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              >
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              
              <button
                id="btn-save-lab-request"
                onClick={handleSaveLabRequest}
                disabled={labRequestSaving}
                style={{ flex: 2, background: labRequestSaving ? 'rgba(16,185,129,0.4)' : 'linear-gradient(135deg,#059669,#10b981)', border: 'none', color: '#fff', padding: '12px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: labRequestSaving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 14px rgba(16,185,129,0.25)', transition: 'all 0.2s' }}
              >
                {labRequestSaving ? (
                  <span style={{ width: '14px', height: '14px', border: '2px solid transparent', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 1s linear infinite', display: 'inline-block' }} />
                ) : <CheckCircle size={16} />}
                {labRequestSaving ? (lang === 'fr' ? 'Enregistrement…' : 'Saving…') : (lang === 'fr' ? 'Enregistrer les Demandes' : 'Save Requests')}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ===== LAB PHOTO VIEW / REPLACE MODAL ===== */}
      {labPhotoViewModal && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(4px)', zIndex:9200 }}
            onClick={() => setLabPhotoViewModal(null)} />
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', zIndex:9201,
            width:'520px', maxWidth:'calc(100vw - 32px)', maxHeight:'88vh',
            background:'#111318', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'18px',
            display:'flex', flexDirection:'column', boxShadow:'0 28px 72px rgba(0,0,0,0.8)' }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                <Eye size={15} color="#10b981" />
                <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>{labPhotoViewModal.requestName}</span>
              </div>
              <button className="rx-close-btn" onClick={() => setLabPhotoViewModal(null)}
                style={{ background:'rgba(255,255,255,0.06)', border:'none', borderRadius:'8px', color:'#94a3b8', width:'28px', height:'28px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
                <X size={14}/>
              </button>
            </div>
            {/* Image viewer */}
            <div
              style={{ flex:1, overflow:'hidden', position:'relative', minHeight:'220px', display:'flex', alignItems:'center', justifyContent:'center', userSelect:'none', background:'rgba(0,0,0,0.18)' }}
              onMouseMove={e => {
                if (!imgDragging) return;
                setImgPan({ x: imgDragRef.current.startPanX + e.clientX - imgDragRef.current.startX, y: imgDragRef.current.startPanY + e.clientY - imgDragRef.current.startY });
              }}
              onMouseUp={() => setImgDragging(false)}
              onMouseLeave={() => setImgDragging(false)}
            >
              <img
                src={labPhotoViewModal.src}
                alt={labPhotoViewModal.requestName}
                draggable={false}
                onMouseDown={e => {
                  e.preventDefault();
                  setImgDragging(true);
                  imgDragRef.current = { startX: e.clientX, startY: e.clientY, startPanX: imgPan.x, startPanY: imgPan.y };
                }}
                style={{ maxWidth:'100%', maxHeight:'55vh', borderRadius:'10px', objectFit:'contain', border:'1px solid rgba(255,255,255,0.08)',
                  transform:`translate(${imgPan.x}px,${imgPan.y}px) scale(${imgZoom})`, transformOrigin:'center center',
                  transition: imgDragging ? 'none' : 'transform 0.15s ease',
                  cursor: imgDragging ? 'grabbing' : 'grab' }}
                onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
              />
              <div style={{ display:'none', flexDirection:'column', alignItems:'center', gap:'8px', color:'#64748b', fontSize:'13px', padding:'40px' }}>
                <FileText size={32} color="#334155" />
                {lang==='fr'?'Aperçu non disponible (PDF ou autre format)':'Preview not available (PDF or other format)'}
              </div>
              {/* Zoom controls */}
              <div style={{ position:'absolute', bottom:'10px', right:'10px', display:'flex', alignItems:'center', gap:'5px', zIndex:2 }}>
                <button onClick={() => { setImgZoom(z => { const nz = Math.max(0.25, parseFloat((z-0.25).toFixed(2))); if (nz <= 1) setImgPan({x:0,y:0}); return nz; }); }}
                  style={{ width:'26px', height:'26px', borderRadius:'6px', background:'rgba(8,10,18,0.8)', border:'1px solid rgba(255,255,255,0.15)', color:'#e2e8f0', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'17px', fontWeight:700, lineHeight:1, flexShrink:0 }}>
                  âˆ'
                </button>
                <span style={{ fontSize:'10px', color:'#94a3b8', minWidth:'32px', textAlign:'center', fontWeight:600, fontVariantNumeric:'tabular-nums' }}>
                  {Math.round(imgZoom*100)}%
                </span>
                <button onClick={() => setImgZoom(z => Math.min(4, parseFloat((z+0.25).toFixed(2))))}
                  style={{ width:'26px', height:'26px', borderRadius:'6px', background:'rgba(8,10,18,0.8)', border:'1px solid rgba(255,255,255,0.15)', color:'#e2e8f0', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'17px', fontWeight:700, lineHeight:1, flexShrink:0 }}>
                  +
                </button>
              </div>
            </div>
            {/* Footer: replace */}
            <div style={{ padding:'14px 20px', borderTop:'1px solid rgba(255,255,255,0.07)', display:'flex', gap:'10px', flexShrink:0 }}>
              <label style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'6px',
                background:'rgba(16,185,129,0.1)', border:'1px solid rgba(16,185,129,0.25)', borderRadius:'10px',
                color:'#34d399', padding:'10px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                <RotateCcw size={14}/> {lang==='fr'?'Remplacer l\'image':'Replace Image'}
                <input type="file" accept="image/*,.pdf" hidden
                  onChange={e => {
                    if (e.target.files[0]) {
                      handleUploadLabPhoto(labPhotoViewModal.presId, labPhotoViewModal.photoTypeId, e.target.files[0]);
                      setLabPhotoViewModal(null);
                    }
                  }} />
              </label>
              <button className="rx-btn-cancel" onClick={() => setLabPhotoViewModal(null)}
                style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px', color:'#94a3b8', padding:'10px 18px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                {lang==='fr'?'Fermer':'Close'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ===== CREDENTIALS REVEAL MODAL ===== */}

      {showCredentials && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(10,15,28,0.85)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 2000,
          animation: 'pageFadeIn 0.3s ease'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
            border: '1px solid rgba(56,189,248,0.25)',
            borderRadius: '20px',
            padding: '40px 36px',
            width: '440px',
            maxWidth: 'calc(100vw - 32px)',
            boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(56,189,248,0.1)',
            animation: 'pageFadeIn 0.4s cubic-bezier(0.16,1,0.3,1)'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '28px' }}>
              <div style={{
                width: '64px', height: '64px', borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(56,189,248,0.2) 0%, rgba(52,211,153,0.2) 100%)',
                border: '2px solid rgba(52,211,153,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <CheckCircle size={32} color="#34d399" />
              </div>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#fff' }}>
                {editingId 
                  ? (lang === 'fr' ? 'Identifiants mis à jour avec succès' : 'Credentials Updated Successfully')
                  : (lang === 'fr' ? 'Patient créé avec succès' : 'Patient Created Successfully')}
              </h2>
              <p style={{ margin: '8px 0 0', color: '#64748b', fontSize: '13px' }}>
                {lang === 'fr' ? 'ID' : 'ID'} #{newCredentials.patientId} · {editingId
                  ? (lang === 'fr' ? 'Identifiants mis à jour avec succès' : 'Credentials updated successfully')
                  : (lang === 'fr' ? 'Identifiants générés automatiquement' : 'Credentials generated automatically')}
              </p>
            </div>

            <div style={{
              background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.2)',
              borderRadius: '10px', padding: '10px 14px', marginBottom: '24px',
              display: 'flex', alignItems: 'flex-start', gap: '10px'
            }}>
              <AlertTriangle size={16} color="#eab308" style={{ flexShrink: 0, marginTop: '1px' }} />
              <p style={{ margin: 0, fontSize: '12px', color: '#ca8a04', lineHeight: 1.5 }}>
                {lang === 'fr' 
                  ? "Enregistrez ces identifiants maintenant. Le mot de passe n'est affiché qu'une seule fois et ne pourra plus être récupéré ultérieurement." 
                  : "Save these credentials now. The password is shown only once and cannot be retrieved later."}
              </p>
            </div>

            <div style={{ 
              textAlign: 'center', 
              marginBottom: '24px', 
              paddingBottom: '16px', 
              borderBottom: '1px solid rgba(255,255,255,0.08)' 
            }}>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#fff' }}>
                {newCredentials.fullName}
              </h3>
              <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#38bdf8', fontWeight: 600 }}>
                {lang === 'fr' ? 'N° de dossier : ' : 'File Number: '} #{newCredentials.patientId}
              </p>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', fontWeight: 500, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {lang === 'fr' ? "Nom d'utilisateur" : "Username"}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  flex: 1, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(56,189,248,0.2)',
                  borderRadius: '10px', padding: '12px 16px', color: '#38bdf8',
                  fontFamily: 'monospace', fontSize: '15px', fontWeight: 600, letterSpacing: '0.5px'
                }}>
                  {newCredentials.username}
                </div>
                <button
                  onClick={() => copyToClipboard(newCredentials.username, 'username')}
                  style={{
                    background: copiedField === 'username' ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px',
                    color: copiedField === 'username' ? '#34d399' : '#94a3b8',
                    width: '42px', height: '42px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: '0.2s', flexShrink: 0
                  }}
                  title="Copy username"
                >
                  {copiedField === 'username' ? <CheckCircle size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '32px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', fontWeight: 500, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {lang === 'fr' ? "Mot de passe" : "Password"}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  flex: 1, background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(56,189,248,0.2)',
                  borderRadius: '10px', padding: '12px 16px', color: '#e2e8f0',
                  fontFamily: 'monospace', fontSize: '15px', fontWeight: 600,
                  letterSpacing: showCredsPassword ? '0.5px' : '4px'
                }}>
                  {showCredsPassword ? newCredentials.password : '•'.repeat(newCredentials.password.length)}
                </div>
                <button
                  onClick={() => setShowCredsPassword(v => !v)}
                  style={{
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px', color: '#94a3b8', width: '42px', height: '42px',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: '0.2s', flexShrink: 0
                  }}
                  title={showCredsPassword ? 'Hide password' : 'Show password'}
                >
                  {showCredsPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  onClick={() => copyToClipboard(newCredentials.password, 'password')}
                  style={{
                    background: copiedField === 'password' ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px',
                    color: copiedField === 'password' ? '#34d399' : '#94a3b8',
                    width: '42px', height: '42px', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: '0.2s', flexShrink: 0
                  }}
                  title="Copy password"
                >
                  {copiedField === 'password' ? <CheckCircle size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
              <button
                onClick={handlePrintCredentials}
                style={{
                  flex: 1, 
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '12px', 
                  color: '#38bdf8',
                  padding: '14px', 
                  fontSize: '14px', 
                  fontWeight: 600,
                  cursor: 'pointer', 
                  transition: '0.2s', 
                  letterSpacing: '0.3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Printer size={18} />
                {lang === 'fr' ? 'Imprimer' : 'Print'}
              </button>

              <button
                onClick={handleSendWhatsApp}
                style={{
                  flex: 1, 
                  background: 'rgba(34, 197, 94, 0.15)',
                  border: '1px solid rgba(34, 197, 94, 0.3)',
                  borderRadius: '12px', 
                  color: '#22c55e',
                  padding: '14px', 
                  fontSize: '14px', 
                  fontWeight: 600,
                  cursor: 'pointer', 
                  transition: '0.2s', 
                  letterSpacing: '0.3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                <Send size={18} />
                {lang === 'fr' ? 'Envoyer' : 'Send'}
              </button>
            </div>

            <button
              onClick={() => setShowCredentials(false)}
              style={{
                width: '100%', 
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                border: 'none', 
                borderRadius: '12px', 
                color: '#fff',
                padding: '14px', 
                fontSize: '15px', 
                fontWeight: 600,
                cursor: 'pointer', 
                transition: '0.2s', 
                letterSpacing: '0.3px'
              }}
            >
              {lang === 'fr' ? "J'ai enregistré les identifiants · Terminé" : "I've saved the credentials · Done"}
            </button>
          </div>
        </div>
      )}

      {/* Glassmorphic Overlay Modal for Managing Lab Info */}
      {editingLabTreatmentId !== null && !labReturnContext && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(10,15,28,0.7)', backdropFilter: 'blur(10px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000,
          animation: 'fadeIn 0.2s ease'
        }} onClick={() => { setEditingLabTreatmentId(null); if (labReturnContext) { setActiveWorkspaceTab(labReturnContext.tab); setLabReturnContext(null); } }}>
          <div style={{
            background: 'rgba(30,41,59,0.75)', border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px', padding: '20px', width: '380px', maxWidth: 'calc(100vw - 32px)',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
            display: 'flex', flexDirection: 'column', gap: '14px',
            animation: 'fadeIn 0.25s ease'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={16} color="#a855f7" />
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#c084fc', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {lang === 'fr' ? 'Gérer Demande Labo' : 'Manage Lab Request'}
                </span>
              </div>
              <button type="button" onClick={() => { setEditingLabTreatmentId(null); if (labReturnContext) { setActiveWorkspaceTab(labReturnContext.tab); setLabReturnContext(null); } }}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px' }}>
                <X size={16} />
              </button>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{lang==='fr'?'Laboratoire *':'Laboratory *'}</span>
                <button type="button" onClick={() => setShowNewLabForm(p => !p)}
                  style={{ fontSize: '9px', fontWeight: 700, color: showNewLabForm ? '#ef4444' : '#a855f7', background: 'transparent', border: 'none', cursor: 'pointer', padding: '1px 0' }}>
                  {showNewLabForm ? (lang === 'fr' ? '✕ Annuler' : '✕ Cancel') : (lang === 'fr' ? '+ Nouveau Lab' : '+ New Lab')}
                </button>
              </div>
              {showNewLabForm && (
                <div style={{ background: 'rgba(168,85,247,0.05)', border: '1px solid rgba(168,85,247,0.15)', borderRadius: '7px', padding: '8px', marginBottom: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <input placeholder={lang === 'fr' ? 'Nom du lab *' : 'Lab name *'} value={newLabForm.Name} onChange={e => setNewLabForm(p => ({ ...p, Name: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <input placeholder={lang === 'fr' ? 'Localisation' : 'Location'} value={newLabForm.Location} onChange={e => setNewLabForm(p => ({ ...p, Location: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <input placeholder={lang === 'fr' ? 'Téléphone' : 'Phone'} value={newLabForm.PhoneNumber} onChange={e => setNewLabForm(p => ({ ...p, PhoneNumber: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <button type="button" onClick={handleCreateLab}
                    style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)', borderRadius: '5px', color: '#c084fc', fontSize: '10px', fontWeight: 700, padding: '4px 8px', cursor: 'pointer', alignSelf: 'flex-start' }}>
                    {lang === 'fr' ? 'Créer' : 'Create'}
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', maxHeight: '88px', overflowY: 'auto' }} className="scroll-custom">
                {labs.length === 0 ? (
                  <span style={{ fontSize: '10px', color: '#475569', fontStyle: 'italic' }}>{lang === 'fr' ? 'Aucun lab enregistré' : 'No labs yet'}</span>
                ) : labs.map(l => (
                  <button key={l.LabID} type="button" onClick={() => setLabFormData(p => ({ ...p, LabID: l.LabID }))}
                    style={{ padding: '5px 9px', borderRadius: '6px', border: `1px solid ${String(labFormData.LabID) === String(l.LabID) ? 'rgba(168,85,247,0.6)' : 'rgba(255,255,255,0.07)'}`, background: String(labFormData.LabID) === String(l.LabID) ? 'rgba(168,85,247,0.18)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.1s' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 600, color: String(labFormData.LabID) === String(l.LabID) ? '#c084fc' : '#cbd5e1' }}>{l.Name}</div>
                    {l.Location && <div style={{ fontSize: '9px', color: '#64748b', marginTop: '1px' }}>{l.Location}</div>}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{lang==='fr'?'Mat\u00E9riau *':'Material *'}</span>
                <button type="button" onClick={() => setShowNewMaterialForm(p => !p)}
                  style={{ fontSize: '9px', fontWeight: 700, color: showNewMaterialForm ? '#ef4444' : '#a855f7', background: 'transparent', border: 'none', cursor: 'pointer', padding: '1px 0' }}>
                  {showNewMaterialForm ? (lang === 'fr' ? '✕ Annuler' : '✕ Cancel') : (lang === 'fr' ? '+ Nouveau Mat.' : '+ New Material')}
                </button>
              </div>
              {showNewMaterialForm && (
                <div style={{ background: 'rgba(168,85,247,0.05)', border: '1px solid rgba(168,85,247,0.15)', borderRadius: '7px', padding: '8px', marginBottom: '6px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <input placeholder={lang === 'fr' ? 'Nom *' : 'Name *'} value={newMaterialForm.Name} onChange={e => setNewMaterialForm(p => ({ ...p, Name: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <input placeholder="Code" value={newMaterialForm.Code} onChange={e => setNewMaterialForm(p => ({ ...p, Code: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <input placeholder={lang === 'fr' ? 'Description' : 'Description'} value={newMaterialForm.Description || ''} onChange={e => setNewMaterialForm(p => ({ ...p, Description: e.target.value }))} style={{ background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', padding: '4px 7px', color: '#f1f5f9', fontSize: '10px', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                  <button type="button" onClick={handleCreateMaterialType}
                    style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)', borderRadius: '5px', color: '#c084fc', fontSize: '10px', fontWeight: 700, padding: '4px 8px', cursor: 'pointer', alignSelf: 'flex-start' }}>
                    {lang === 'fr' ? 'Créer' : 'Create'}
                  </button>
                </div>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', maxHeight: '88px', overflowY: 'auto' }} className="scroll-custom">
                {materials.length === 0 ? (
                  <span style={{ fontSize: '10px', color: '#475569', fontStyle: 'italic' }}>{lang === 'fr' ? 'Aucun matériau' : 'No materials yet'}</span>
                ) : materials.map(m => (
                  <button key={m.Type_Of_MaterialID} type="button" onClick={() => setLabFormData(p => ({ ...p, Type_Of_MaterialID: m.Type_Of_MaterialID }))}
                    style={{ padding: '5px 9px', borderRadius: '6px', border: `1px solid ${String(labFormData.Type_Of_MaterialID) === String(m.Type_Of_MaterialID) ? 'rgba(168,85,247,0.6)' : 'rgba(255,255,255,0.07)'}`, background: String(labFormData.Type_Of_MaterialID) === String(m.Type_Of_MaterialID) ? 'rgba(168,85,247,0.18)' : 'rgba(255,255,255,0.02)', cursor: 'pointer', textAlign: 'left', transition: 'all 0.1s' }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 600, color: String(labFormData.Type_Of_MaterialID) === String(m.Type_Of_MaterialID) ? '#c084fc' : '#cbd5e1' }}>{m.Name}{m.Code ? ' (' + m.Code + ')' : ''}</div>
                    {m.Description && <div style={{ fontSize: '9px', color: '#64748b', marginTop: '1px' }}>{m.Description}</div>}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '4px' }}>{lang==='fr'?'Date d\u0027envoi':'Send Date'}</span>
                <input type="date" value={labFormData.SendAt || ''} onChange={e => { const v = e.target.value; setLabFormData(p => ({ ...p, SendAt: v, Status: v && !p.ReceivedAt ? 'Sent' : !v && !p.ReceivedAt ? 'Pending' : p.Status })); }}
                  style={{ width: '100%', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '7px', padding: '5px 7px', color: '#f1f5f9', fontSize: '11px', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
              </div>
              <div>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '4px' }}>{lang==='fr'?'Re\u00E7u':'Received'}</span>
                <input type="date" value={labFormData.ReceivedAt || ''} onChange={e => { const v = e.target.value; setLabFormData(p => ({ ...p, ReceivedAt: v, Status: v ? (v <= new Date().toISOString().split('T')[0] ? 'Received' : 'Sent') : p.SendAt ? 'Sent' : 'Pending' })); }}
                  style={{ width: '100%', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '7px', padding: '5px 7px', color: '#f1f5f9', fontSize: '11px', outline: 'none', boxSizing: 'border-box', colorScheme: 'dark' }} />
              </div>
            </div>

            <div>
              <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px', display: 'block', marginBottom: '4px' }}>{lang==='fr'?'Statut':'Status'}</span>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {['Pending', 'Sent', 'In Progress', 'Received', 'Completed'].map(s => (
                  <button key={s} type="button" onClick={() => setLabFormData(p => ({ ...p, Status: s }))}
                    style={{ padding: '3px 6px', borderRadius: '5px', border: `1px solid ${labFormData.Status === s ? 'rgba(168,85,247,0.5)' : 'rgba(255,255,255,0.07)'}`, background: labFormData.Status === s ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.02)', color: labFormData.Status === s ? '#c084fc' : '#64748b', fontSize: '10px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.1s' }}>
                    {lang==='fr'?{'Pending':'En attente','Sent':'Envoy\u00E9','In Progress':'En cours','Received':'Re\u00E7u','Completed':'Termin\u00E9'}[s]||s:s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>Notes</span>
                <button type="button" onClick={() => { if (isListening && recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); return; } const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = lang === 'fr' ? 'fr-FR' : 'en-US'; r.onresult = ev => setLabFormData(p => ({ ...p, Note: (p.Note ? p.Note + ' ' : '') + ev.results[0][0].transcript })); r.onend = () => setIsListening(false); recognitionRef.current = r; setIsListening(true); r.start(); }}
                  style={{ background: isListening ? 'rgba(239,68,68,0.15)' : 'transparent', border: isListening ? '1px solid rgba(239,68,68,0.3)' : '1px solid rgba(255,255,255,0.08)', borderRadius: '5px', color: isListening ? '#ef4444' : '#64748b', cursor: 'pointer', padding: '2px 6px', display: 'flex', alignItems: 'center', gap: '3px', fontSize: '9.5px', fontWeight: 600, transition: 'all 0.15s' }}>
                  {isListening ? <MicOff size={11} /> : <Mic size={11} />}{isListening ? (lang === 'fr' ? 'Stop' : 'Stop') : (lang === 'fr' ? 'Voix' : 'Voice')}
                </button>
              </div>
              <textarea value={labFormData.Note} onChange={e => setLabFormData(p => ({ ...p, Note: e.target.value }))}
                placeholder={lang === 'fr' ? 'Notes lab...' : 'Lab notes...'}
                style={{ width: '100%', height: '42px', background: 'rgba(15,23,42,0.5)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '7px', padding: '6px 8px', color: '#fff', fontSize: '11px', resize: 'none', outline: 'none', boxSizing: 'border-box' }} />
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button type="button" disabled={labSaving} onClick={() => handleSaveLabInfo(editingLabTreatmentId)}
                style={{ flex: 1, background: 'linear-gradient(135deg,#7c3aed,#a855f7)', border: 'none', borderRadius: '8px', color: '#fff', padding: '8px', fontSize: '11.5px', fontWeight: 700, cursor: labSaving ? 'wait' : 'pointer', boxShadow: '0 2px 8px rgba(168,85,247,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', opacity: labSaving ? 0.7 : 1 }}>
                {labSaving ? (lang === 'fr' ? 'Enregistrement...' : 'Saving...') : <><Send size={12} />{lang === 'fr' ? 'Enregistrer' : 'Save Lab Job'}</>}
              </button>

              {(dentalRecords.labWorks || []).some(lw => lw.Real_WorkID === editingLabTreatmentId) && (
                <button type="button" onClick={() => handleDeleteLabInfo(editingLabTreatmentId)}
                  style={{ background: 'transparent', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '8px', color: '#ef4444', padding: '8px 12px', fontSize: '11.5px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Trash2 size={12} />{lang === 'fr' ? 'Supprimer' : 'Delete'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* DiagnosesPatient — Group Diagnoses into a Session Record */}
      {diagPatientPopup && (() => {
        const todayStr = new Date().toDateString();
        const todayDiags = dentalRecords.diagnoses.filter(d => d.CreatedAt && new Date(d.CreatedAt).toDateString() === todayStr);
        const linkedIds = new Set([
          ...savedDiagIds.map(Number),
          ...diagnosesPatientList.flatMap(dp => (dp.diagnoses || []).map(d => Number(d.DiagnosisID)))
        ]);
        const pendingDiags = todayDiags.filter(d => !linkedIds.has(Number(d.DiagnosisID)));
        const todayStrSv = new Date().toLocaleDateString('sv');
        const _todayDP = diagnosesPatientList.find(dp => dp.Date && dp.Date.split('T')[0] === todayStrSv);
        const _todayCase = _todayDP ? billingData.cases.find(c => c.diagnosesPatientId === Number(_todayDP.DiagnosesPatientID)) : null;
        const diagInvoiceLocked = !!(_todayCase?.diagnosisInvoice?.invoiceId);
        const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        return (
        <div
          style={{ position:'fixed', top:0, left:0, width:'100vw', height:'100vh', background:'rgba(15,23,42,0.75)', backdropFilter:'blur(10px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:99990 }}
          onClick={e => { if (e.target === e.currentTarget) { setDiagPatientPopup(false); } }}
        >
          <div style={{ width:'420px', maxWidth:'calc(100vw - 32px)', background:'linear-gradient(145deg,#0f172a,#1e293b)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'18px', padding:'28px', boxShadow:'0 25px 60px rgba(0,0,0,0.5)', animation:'modalPop 0.22s ease' }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'20px' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <div style={{ width:'34px', height:'34px', borderRadius:'10px', background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  <FileText size={16} color="#3b82f6"/>
                </div>
                <div>
                  <div style={{ fontSize:'15px', fontWeight:700, color:'#f8fafc' }}>{lang==='fr'?'Enregistrer Dossier Diagnostic':'Save Diagnosis Session'}</div>
                  <div style={{ fontSize:'11px', color:'#64748b', marginTop:'1px' }}>
                    {pendingDiags.length} {lang==='fr'?'diagnostic(s) non enregistré(s)':'unsaved diagnosis/diagnoses'}
                  </div>
                </div>
              </div>
              <button onClick={() => setDiagPatientPopup(false)} style={{ background:'transparent', border:'none', color:'#64748b', cursor:'pointer', padding:'4px' }}>
                <X size={18}/>
              </button>
            </div>

            {/* Pending diagnosis preview */}
            {pendingDiags.length > 0 && (
              <div style={{ background:'rgba(239,68,68,0.04)', border:'1px solid rgba(239,68,68,0.1)', borderRadius:'10px', padding:'10px 12px', marginBottom:'18px', display:'flex', flexDirection:'column', gap:'5px', maxHeight:'130px', overflowY:'auto' }} className="scroll-custom">
                {pendingDiags.map(d => (
                  <div key={d.DiagnosisID} style={{ display:'flex', alignItems:'center', gap:'7px' }}>
                    <span style={{ width:'6px', height:'6px', borderRadius:'50%', background:'#ef4444', flexShrink:0, display:'inline-block' }}/>
                    <span style={{ fontSize:'12px', color:'#fca5a5', fontWeight:600 }}>{d.DiagnosisName||'Diagnosis'}</span>
                    <span style={{ fontSize:'10px', color:'#38bdf8', background:'rgba(56,189,248,0.08)', padding:'1px 5px', borderRadius:'4px', flexShrink:0 }}>{getToothDisplayName(d.ToothNumber)}</span>
                    {d.ServiceName && <span style={{ fontSize:'10.5px', color:'#94a3b8' }}>→ {d.ServiceName}</span>}
                  </div>
                ))}
              </div>
            )}

            {/* Form fields */}
            <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
              {/* Date — read-only, always today */}
              <div>
                <label style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'5px' }}>
                  {lang==='fr'?'Date de la séance':'Session Date'}
                </label>
                <div style={{ width:'100%', background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'8px', padding:'9px 12px', color:'#cbd5e1', fontSize:'13px', boxSizing:'border-box', display:'flex', alignItems:'center', gap:'8px' }}>
                  <Calendar size={13} color="#475569"/>
                  <span>{todayLabel}</span>
                  <span style={{ marginLeft:'auto', fontSize:'10px', color:'#475569', fontStyle:'italic' }}>{lang==='fr'?'Automatique':'Auto'}</span>
                </div>
              </div>
              <div>
                <label style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', display:'block', marginBottom:'5px' }}>
                  {lang==='fr'?'Prix (Dhs)':'Price (Dhs)'}
                </label>
                <input type="number" min="0" step="0.01"
                  value={diagInvoiceLocked ? (_todayCase.diagnosisInvoice.amount ?? diagPatientForm.Price) : diagPatientForm.Price}
                  onChange={e => { if (!diagInvoiceLocked) setDiagPatientForm(p => ({ ...p, Price: e.target.value })); }}
                  disabled={diagInvoiceLocked}
                  placeholder="0"
                  style={{ width:'100%', background: diagInvoiceLocked ? 'rgba(255,255,255,0.02)' : 'rgba(15,23,42,0.6)', border: '1px solid ' + (diagInvoiceLocked ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)'), borderRadius:'8px', padding:'9px 12px', color: diagInvoiceLocked ? '#64748b' : '#f1f5f9', fontSize:'13px', outline:'none', boxSizing:'border-box', cursor: diagInvoiceLocked ? 'not-allowed' : 'text' }}
                />
                {diagInvoiceLocked && (
                  <div style={{ fontSize:'11px', color:'#64748b', marginTop:'4px' }}>
                    {lang === 'fr' ? 'Facture existante — prix verrouillé' : 'Invoice exists — price locked'}
                  </div>
                )}
              </div>
              <div>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'5px' }}>
                  <label style={{ fontSize:'11px', color:'#94a3b8', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px' }}>
                    {lang==='fr'?'Note':'Note'}
                  </label>
                  {speechSupported && (
                    <button type="button" onClick={() => startVoice('dpNote')}
                      title={activeVoiceField === 'dpNote' ? (lang==='fr'?'Arrêter':'Stop recording') : (lang==='fr'?'Dicter une note':'Dictate note')}
                      style={{ background:'none', border:'none', cursor:'pointer', padding:'2px', display:'flex', alignItems:'center', opacity: activeVoiceField && activeVoiceField !== 'dpNote' ? 0.3 : 1 }}>
                      {activeVoiceField === 'dpNote'
                        ? <MicOff size={13} color="#ef4444"/>
                        : <Mic size={13} color="#64748b"/>}
                    </button>
                  )}
                </div>
                <textarea value={diagPatientForm.Note}
                  onChange={e => setDiagPatientForm(p => ({ ...p, Note: e.target.value }))}
                  placeholder={lang==='fr'?'Remarques sur la session...':'Session notes...'}
                  rows={3}
                  style={{ width:'100%', background:'rgba(15,23,42,0.6)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'8px', padding:'9px 12px', color:'#f1f5f9', fontSize:'13px', outline:'none', resize:'vertical', boxSizing:'border-box', fontFamily:'inherit' }}
                />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display:'flex', gap:'10px', marginTop:'22px' }}>
              <button type="button" onClick={() => setDiagPatientPopup(false)}
                style={{ flex:1, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'10px', color:'#94a3b8', padding:'10px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                {lang==='fr'?'Annuler':'Cancel'}
              </button>
              <button type="button" onClick={() => handleSaveDiagnosesPatient()} disabled={diagPatientSaving}
                style={{ flex:2, background:diagPatientSaving?'rgba(59,130,246,0.4)':'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'10px', color:'#fff', padding:'10px', fontSize:'13px', fontWeight:700, cursor:diagPatientSaving?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', boxShadow:'0 3px 12px rgba(59,130,246,0.3)' }}>
                <CheckCircle size={14}/>
                {diagPatientSaving?(lang==='fr'?'Enregistrement...':'Saving...'):(lang==='fr'?'Enregistrer':'Save')}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* No active diagnosis — Real Work blocked popup */}
      {noDiagPopup && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.55)', backdropFilter:'blur(4px)', zIndex:99996, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'linear-gradient(145deg,#0d1117,#111827)', border:'1px solid rgba(239,68,68,0.35)', borderRadius:'16px', padding:'28px 28px 24px', maxWidth:'380px', width:'90%', boxShadow:'0 20px 60px rgba(0,0,0,0.7)', display:'flex', flexDirection:'column', gap:'16px' }}>
            {/* Icon + title */}
            <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
              <div style={{ width:'40px', height:'40px', borderRadius:'10px', background:'rgba(239,68,68,0.12)', border:'1px solid rgba(239,68,68,0.3)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              </div>
              <span style={{ fontSize:'15px', fontWeight:800, color:'#f8fafc' }}>
                {lang === 'fr' ? 'Diagnostic requis' : 'Diagnosis Required'}
              </span>
            </div>
            {/* Message */}
            <p style={{ margin:0, fontSize:'13px', color:'#94a3b8', lineHeight:'1.6' }}>
              {lang === 'fr'
                ? 'Vous devez d\'abord diagnostiquer cette dent avant d\'ajouter du travail réel.'
                : 'You must diagnose this tooth first before adding Real Work.'}
            </p>
            {/* OK button */}
            <div style={{ display:'flex', justifyContent:'flex-end' }}>
              <button
                onClick={() => setNoDiagPopup(false)}
                style={{ padding:'9px 24px', borderRadius:'9px', border:'none', background:'linear-gradient(135deg,#ef4444,#dc2626)', color:'#fff', fontSize:'13px', fontWeight:700, cursor:'pointer', boxShadow:'0 4px 12px rgba(239,68,68,0.3)' }}
              >
                {lang === 'fr' ? 'Compris' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}

      {diagDuplicateWarning && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.55)', backdropFilter:'blur(4px)', zIndex:99997, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'linear-gradient(145deg,#0d1117,#111827)', border:'1px solid rgba(245,158,11,0.35)', borderRadius:'16px', padding:'28px', maxWidth:'400px', width:'90%', boxShadow:'0 20px 60px rgba(0,0,0,0.7)', display:'flex', flexDirection:'column', gap:'16px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
              <div style={{ width:'40px', height:'40px', borderRadius:'10px', background:'rgba(245,158,11,0.12)', border:'1px solid rgba(245,158,11,0.3)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <span style={{ fontSize:'15px', fontWeight:800, color:'#f8fafc' }}>
                {lang === 'fr' ? 'Diagnostic en double' : 'Duplicate Diagnosis'}
              </span>
            </div>
            <p style={{ margin:0, fontSize:'13px', color:'#94a3b8', lineHeight:'1.6' }}>
              {lang === 'fr'
                ? 'Ce diagnostic a déjà été posé auparavant. Voulez-vous vraiment le diagnostiquer à nouveau ?'
                : 'This diagnosis was already diagnosed before. Are you sure you want to diagnose it again?'}
            </p>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:'10px' }}>
              <button onClick={() => setDiagDuplicateWarning(false)} style={{ padding:'9px 20px', borderRadius:'9px', border:'1px solid rgba(255,255,255,0.1)', background:'transparent', color:'#94a3b8', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                {lang === 'fr' ? 'Annuler' : 'Cancel'}
              </button>
              <button onClick={() => { setDiagDuplicateWarning(false); handleAddDiagnosisSubmit(null, true); }} style={{ padding:'9px 20px', borderRadius:'9px', border:'none', background:'linear-gradient(135deg,#f59e0b,#d97706)', color:'#fff', fontSize:'13px', fontWeight:700, cursor:'pointer', boxShadow:'0 4px 12px rgba(245,158,11,0.3)' }}>
                {lang === 'fr' ? 'Confirmer' : 'OK'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Same-day DiagnosesPatient reactivation popup */}
      {sameDayDPPopup && (() => {
        const dp = sameDayDPPopup;
        const todayStr = new Date().toDateString();
        const todayDiags = dentalRecords.diagnoses.filter(d => d.CreatedAt && new Date(d.CreatedAt).toDateString() === todayStr);
        const allLinkedIds = new Set([
          ...savedDiagIds.map(Number),
          ...diagnosesPatientList.flatMap(dpx => (dpx.diagnoses || []).map(d => Number(d.DiagnosisID)))
        ]);
        const pendingDiags = todayDiags.filter(d => !allLinkedIds.has(Number(d.DiagnosisID)));
        const diagCount = (dp.diagnoses || []).length;
        const dpDate = dp.Date ? new Date(dp.Date).toLocaleDateString(lang==='fr'?'fr-FR':'en-US', { weekday:'short', month:'short', day:'numeric', year:'numeric' }) : '—';
        return (
          <div style={{ position:'fixed', top:0, left:0, width:'100vw', height:'100vh', background:'rgba(15,23,42,0.78)', backdropFilter:'blur(10px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:99995 }}
            onClick={e => { if (e.target === e.currentTarget) setSameDayDPPopup(null); }}>
            <div style={{ width:'440px', maxWidth:'calc(100vw - 32px)', background:'linear-gradient(145deg,#0f172a,#1e293b)', border:'1px solid rgba(34,197,94,0.2)', borderRadius:'18px', padding:'26px', boxShadow:'0 25px 60px rgba(0,0,0,0.55)', animation:'modalPop 0.22s ease' }}>
              {/* Header */}
              <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'18px' }}>
                <div style={{ width:'36px', height:'36px', borderRadius:'10px', background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.25)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <RotateCcw size={17} color="#22c55e"/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:'15px', fontWeight:700, color:'#f8fafc' }}>
                    {lang==='fr' ? 'Dossier du même jour détecté' : 'Same-day session detected'}
                  </div>
                  <div style={{ fontSize:'11px', color:'#64748b', marginTop:'2px' }}>
                    {lang==='fr' ? 'Un dossier restauré existe déjà pour aujourd\'hui' : 'A restored session already exists for today'}
                  </div>
                </div>
                <button onClick={() => setSameDayDPPopup(null)} style={{ background:'transparent', border:'none', color:'#64748b', cursor:'pointer', padding:'4px', flexShrink:0 }}>
                  <X size={18}/>
                </button>
              </div>

              {/* Existing DP info */}
              <div style={{ background:'rgba(34,197,94,0.05)', border:'1px solid rgba(34,197,94,0.15)', borderRadius:'10px', padding:'12px 14px', marginBottom:'16px' }}>
                <div style={{ fontSize:'11px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.5px', marginBottom:'8px' }}>
                  {lang==='fr' ? 'Dossier existant' : 'Existing session'}
                </div>
                <div style={{ display:'flex', gap:'10px', alignItems:'center', flexWrap:'wrap' }}>
                  <span style={{ fontSize:'12.5px', fontWeight:700, color:'#f1f5f9' }}>{dpDate}</span>
                  <span style={{ fontSize:'11px', color:'#22c55e', background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.2)', padding:'2px 8px', borderRadius:'5px' }}>
                    {lang==='fr' ? 'Archivé' : 'Archived'}
                  </span>
                  <span style={{ fontSize:'11px', color:'#64748b' }}>
                    {diagCount} {lang==='fr' ? (diagCount===1?'diagnostic':'diagnostics') : (diagCount===1?'diagnosis':'diagnoses')}
                  </span>
                  {dp.Price != null && Number(dp.Price) > 0 && (
                    <span style={{ fontSize:'11px', color:'#fbbf24', fontWeight:700 }}>{Number(dp.Price).toFixed(0)} Dhs</span>
                  )}
                </div>
              </div>

              {/* What will happen */}
              <div style={{ fontSize:'12.5px', color:'#94a3b8', lineHeight:'1.6', marginBottom:'20px' }}>
                {pendingDiags.length > 0
                  ? (lang==='fr'
                      ? `Voulez-vous réactiver ce dossier et y ajouter les ${pendingDiags.length} nouveau(x) diagnostic(s) ?`
                      : `Do you want to reactivate this session and append ${pendingDiags.length} new diagnosis/diagnoses to it?`)
                  : (lang==='fr'
                      ? 'Voulez-vous réactiver ce dossier diagnostic ? Les anciens diagnostics redeviendront visibles.'
                      : 'Do you want to reactivate this session? Old diagnoses will become visible again.')}
              </div>

              {/* Actions */}
              <div style={{ display:'flex', gap:'10px' }}>
                <button type="button" onClick={() => setSameDayDPPopup(null)}
                  style={{ flex:1, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'10px', color:'#94a3b8', padding:'10px', fontSize:'13px', fontWeight:600, cursor:'pointer' }}>
                  {lang==='fr' ? 'Annuler' : 'Cancel'}
                </button>
                <button type="button"
                  onClick={() => handleReactivateDP(dp, pendingDiags)}
                  style={{ flex:2, background:'linear-gradient(135deg,#15803d,#22c55e)', border:'none', borderRadius:'10px', color:'#fff', padding:'10px', fontSize:'13px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', boxShadow:'0 3px 12px rgba(34,197,94,0.3)' }}>
                  <RotateCcw size={14}/>
                  {lang==='fr' ? 'Confirmer la réactivation' : 'Confirm Reactivation'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Manual "+ Session" Popup */}
      {showManualSessionPopup && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(4px)', zIndex:9300 }}
            onClick={() => { setShowManualSessionPopup(false); setManualSessionPrice(''); }}/>
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'340px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(16,185,129,0.25)', borderRadius:'18px', zIndex:9301, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
              <BadgeCheck size={16} color="#10b981"/>
              <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>
                {lang==='fr'?'Nouvelle Séance':'New Session'}
              </span>
            </div>
            <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:'12px' }}>
              <div>
                <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>
                  {lang==='fr'?'Date':'Date'}
                </span>
                <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'8px', padding:'8px 10px', fontSize:'12px', color:'#94a3b8' }}>
                  {new Date().toLocaleDateString(lang==='fr'?'fr-FR':'en-US', { year:'numeric', month:'long', day:'numeric' })}
                </div>
              </div>
              <div>
                <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>
                  {lang==='fr'?'Numéro de séance':'Session Number'}
                </span>
                <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'8px', padding:'8px 10px', fontSize:'12px', color:'#94a3b8' }}>
                  {lang==='fr'?'Auto (séance #'+(tretSessions.length+1)+')':'Auto (Session #'+(tretSessions.length+1)+')'}
                </div>
              </div>
              <div>
                <span style={{ fontSize:'10px', color:'#64748b', fontWeight:600, textTransform:'uppercase', letterSpacing:'0.4px', display:'block', marginBottom:'4px' }}>
                  {lang==='fr'?'Prix de la séance (Dhs)':'Session Price (Dhs)'}
                </span>
                <input
                  type="number"
                  min="0"
                  value={manualSessionPrice}
                  onChange={e => setManualSessionPrice(e.target.value)}
                  placeholder="0"
                  autoFocus
                  style={{ width:'100%', background:'rgba(15,23,42,0.5)', border:'1px solid rgba(16,185,129,0.25)', borderRadius:'8px', padding:'8px 10px', color:'#f8fafc', fontSize:'13px', outline:'none', boxSizing:'border-box' }}
                />
              </div>
              <div style={{ display:'flex', gap:'8px', marginTop:'4px' }}>
                <button
                  onClick={() => { setShowManualSessionPopup(false); setManualSessionPrice(''); }}
                  style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                  {lang==='fr'?'Annuler':'Cancel'}
                </button>
                <button
                  onClick={handleCreateManualSession}
                  disabled={sessionActionLoading}
                  style={{ flex:2, background:'linear-gradient(135deg,#059669,#10b981)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:sessionActionLoading?'wait':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px', opacity:sessionActionLoading?0.7:1 }}>
                  <CheckCircle size={12}/>{sessionActionLoading?(lang==='fr'?'Enregistrement...':'Saving...'):(lang==='fr'?'Créer la séance':'Create Session')}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Next Appointment Prompt — shown AFTER Pending Real Work is saved */}
      {showNextApptPrompt && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(4px)', zIndex:9400 }}
            onClick={() => setShowNextApptPrompt(false)}/>
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'360px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(59,130,246,0.25)', borderRadius:'18px', zIndex:9401, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
              <Calendar size={16} color="#3b82f6"/>
              <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>
                {lang==='fr' ? 'Prochain rendez-vous ?' : 'Next Appointment?'}
              </span>
            </div>
            <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:'16px' }}>
              <p style={{ margin:0, fontSize:'13px', color:'#94a3b8', lineHeight:1.6 }}>
                {lang==='fr'
                  ? 'Souhaitez-vous réserver un prochain rendez-vous pour continuer ce traitement ?'
                  : 'Do you want to book the next appointment to continue this treatment?'}
              </p>
              <div style={{ display:'flex', gap:'8px' }}>
                <button
                  onClick={() => setShowNextApptPrompt(false)}
                  style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                  {lang==='fr' ? 'Passer' : 'Skip'}
                </button>
                <button
                  onClick={() => {
                    setShowNextApptPrompt(false);
                    navigate('/doctor-calendar', {
                      state: {
                        prefillPatientId:   selectedPatient.PatientID,
                        prefillPatientName: selectedPatient.FullName,
                        prefillCause:       'Continue Treatment',
                        returnTo:           '/doctor-patients',
                        returnPatientId:    selectedPatient.PatientID,
                      }
                    });
                  }}
                  style={{ flex:2, background:'linear-gradient(135deg,#1d4ed8,#3b82f6)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px' }}>
                  <Calendar size={12}/>{lang==='fr' ? 'Réserver' : 'Book'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Change Proposed Service Confirmation */}
      {/* â"€â"€ Invoice Confirmation Popup â"€â"€ */}
      {invoiceConfirmPopup && (() => {
        const { originalPrice, isCompleted, serviceName, toothLabel, capturedData } = invoiceConfirmPopup;
        const discount = invoiceConfirmPopup.discount;
        const finalPrice = Math.max(0, originalPrice - (Number(discount) || 0));
        return (
          <>
            <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(4px)', zIndex:9300 }}/>
            <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'360px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(56,189,248,0.22)', borderRadius:'18px', zIndex:9301, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
              {/* Header */}
              <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
                <div style={{ width:'32px', height:'32px', borderRadius:'9px', background:'rgba(56,189,248,0.13)', border:'1px solid rgba(56,189,248,0.25)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <FileText size={15} color="#38bdf8"/>
                </div>
                <div>
                  <div style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>
                    {lang==='fr' ? 'Confirmer la facture' : 'Confirm Invoice'}
                  </div>
                  <div style={{ fontSize:'11px', color:'#64748b', marginTop:'1px' }}>
                    {isCompleted
                      ? (lang==='fr' ? 'Acte complété — confirmer le montant final.' : 'Treatment complete — confirm final amount.')
                      : (lang==='fr' ? "Acte en attente — la remise peut être modifiée plus tard." : 'Pending treatment — discount can be updated later.')}
                  </div>
                </div>
              </div>
              {/* Body */}
              <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:'14px' }}>
                {/* Service + tooth info */}
                <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                  <span style={{ fontSize:'12px', fontWeight:600, color:'#a78bfa', background:'rgba(167,139,250,0.1)', border:'1px solid rgba(167,139,250,0.2)', padding:'3px 10px', borderRadius:'7px' }}>
                    {serviceName}
                  </span>
                  {toothLabel && (
                    <span style={{ fontSize:'12px', fontWeight:600, color:'#38bdf8', background:'rgba(56,189,248,0.1)', border:'1px solid rgba(56,189,248,0.2)', padding:'3px 10px', borderRadius:'7px' }}>
                      {toothLabel}
                    </span>
                  )}
                </div>
                {/* Price breakdown */}
                <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'12px', padding:'14px 16px', display:'flex', flexDirection:'column', gap:'10px' }}>
                  {/* Original price */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'12.5px', color:'#94a3b8' }}>{lang==='fr' ? 'Prix original' : 'Original Price'}</span>
                    <span style={{ fontSize:'13px', fontWeight:700, color:'#f1f5f9' }}>{Number(originalPrice).toFixed(0)} Dhs</span>
                  </div>
                  {/* Discount input */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:'12px' }}>
                    <span style={{ fontSize:'12.5px', color:'#94a3b8', flexShrink:0 }}>{lang==='fr' ? 'Remise' : 'Discount'}</span>
                    <div style={{ display:'flex', alignItems:'center', gap:'6px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'8px', padding:'5px 10px' }}>
                      <input
                        type="number"
                        min="0"
                        max={originalPrice}
                        step="1"
                        value={discount}
                        onChange={e => {
                          const v = Math.max(0, Math.min(Number(e.target.value) || 0, originalPrice));
                          setInvoiceConfirmPopup(prev => ({ ...prev, discount: v }));
                        }}
                        style={{ width:'70px', background:'transparent', border:'none', outline:'none', color:'#f59e0b', fontSize:'13px', fontWeight:700, textAlign:'right' }}
                        autoFocus
                      />
                      <span style={{ fontSize:'12px', color:'#64748b', flexShrink:0 }}>Dhs</span>
                    </div>
                  </div>
                  {/* Divider */}
                  <div style={{ borderTop:'1px solid rgba(255,255,255,0.07)' }}/>
                  {/* Final price */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:'13px', fontWeight:700, color:'#f1f5f9' }}>{lang==='fr' ? 'Prix final' : 'Final Price'}</span>
                    <span style={{ fontSize:'15px', fontWeight:800, color: finalPrice < originalPrice ? '#34d399' : '#f1f5f9' }}>
                      {finalPrice.toFixed(0)} Dhs
                    </span>
                  </div>
                </div>
                {/* Buttons */}
                <div style={{ display:'flex', gap:'8px', marginTop:'2px' }}>
                  <button type="button"
                    onClick={() => proceedSaveWithDiscount(0)}
                    style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                    {lang==='fr' ? 'Sans remise' : 'No Discount'}
                  </button>
                  <button type="button"
                    onClick={() => proceedSaveWithDiscount(discount)}
                    style={{ flex:2, background:'linear-gradient(135deg,#0ea5e9,#38bdf8)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px' }}>
                    <FileText size={13}/>
                    {lang==='fr' ? 'Confirmer et enregistrer' : 'Confirm & Save'}
                  </button>
                </div>
              </div>
            </div>
          </>
        );
      })()}

      {changeServiceConfirm && (
        <>
          <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.65)', backdropFilter:'blur(4px)', zIndex:9300 }}
            onClick={() => setChangeServiceConfirm(null)}/>
          <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'340px', maxWidth:'calc(100vw - 32px)', background:'#13141a', border:'1px solid rgba(234,179,8,0.25)', borderRadius:'18px', zIndex:9301, boxShadow:'0 24px 64px rgba(0,0,0,0.7)', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.07)' }}>
              <AlertTriangle size={16} color="#f59e0b"/>
              <span style={{ fontSize:'14px', fontWeight:700, color:'#f8fafc' }}>
                {lang==='fr'?'Changer le soin proposé ?':'Change Proposed Service?'}
              </span>
            </div>
            <div style={{ padding:'18px 20px' }}>
              <p style={{ fontSize:'13px', color:'#94a3b8', margin:0, lineHeight:1.6 }}>
                {lang==='fr'
                  ? 'Êtes-vous sûr de vouloir changer le soin proposé ?'
                  : 'Are you sure you want to change the proposed service?'}
              </p>
              <div style={{ display:'flex', gap:'8px', marginTop:'18px' }}>
                <button
                  onClick={() => setChangeServiceConfirm(null)}
                  style={{ flex:1, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#94a3b8', padding:'9px', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
                  {lang==='fr'?'Annuler':'Cancel'}
                </button>
                <button
                  onClick={() => {
                    setDentalForm(p => ({ ...p, ServicesID: changeServiceConfirm.newServicesID, Price: changeServiceConfirm.newPrice }));
                    setProposedServiceId(null);
                    setChangeServiceConfirm(null);
                  }}
                  style={{ flex:2, background:'linear-gradient(135deg,#d97706,#f59e0b)', border:'none', borderRadius:'9px', color:'#fff', padding:'9px', fontSize:'12px', fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'5px' }}>
                  <AlertTriangle size={12}/>{lang==='fr'?'Oui, changer':'Yes, Change'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Global Photo Lightbox Overlay Modal */}
      {lightboxPhoto && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15,23,42,0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            animation: 'fadeIn 0.25s ease'
          }}
          onClick={() => setLightboxPhoto(null)}
        >
          <div 
            style={{
              position: 'relative',
              maxWidth: '90%',
              maxHeight: '90%',
              background: 'rgba(30,41,59,0.7)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '16px',
              padding: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px'
            }}
            onClick={e => e.stopPropagation()}
          >
            <button 
              onClick={() => setLightboxPhoto(null)}
              style={{
                position: 'absolute',
                top: '-16px',
                right: '-16px',
                background: '#ef4444',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(239,68,68,0.3)',
                transition: 'transform 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <X size={16} />
            </button>
            <img 
              src={lightboxPhoto} 
              alt="Scan Preview" 
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 4px 20px rgba(0,0,0,0.4)'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorPatients;
