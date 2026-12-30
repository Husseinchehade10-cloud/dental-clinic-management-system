import React, { useState, useEffect, useRef } from 'react';
import '../styles/DoctorExpenses.css';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { useThemeLang } from '../context/ThemeLangContext';
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpensesCategories,
  createExpensesCategory,
  deleteExpensesCategory,
  getExpensesSuppliers,
  createExpensesSupplier,
  deleteExpensesSupplier,
  getExpensesSummary,
  getDoctorProfile,
  resetExpenses
} from '../services/api';
import {
  DollarSign,
  Plus,
  Trash2,
  Edit3,
  Calendar as CalendarIcon,
  Tag,
  Truck,
  FileText,
  AlertCircle,
  Search,
  Loader2,
  ChevronDown,
  Info,
  X,
  Phone,
  MapPin,
  TrendingUp,
  BarChart2,
  PieChart,
  Check,
  Printer,
  Archive,
  RefreshCw,
  History,
  Activity,
  Layers,
  ArrowRight,
  Download
} from 'lucide-react';

const DoctorExpenses = () => {
  const { t, theme, lang } = useThemeLang();
  
  // Local bilingual dictionary
  const dict = {
    en: {
      expensesTitle: 'Financial Control Panel',
      manageExpenses: 'Real-time clinic cash flow, vendor logs, and predictive expenditure tracking',
      totalExpenses: 'Active Budget Period Expenditure',
      addExpense: 'New Expenses',
      editExpense: 'Adjust Expenses Log',
      itemTitle: 'Expenses Spec/Title',
      value: 'Amount ($)',
      date: 'Payment Date',
      note: 'Accounting Notes',
      category: 'Cost Category',
      supplier: 'Disbursement Supplier / Vendor',
      addCategory: 'New Category',
      addSupplier: 'New Vendor',
      newCategoryName: 'Category Label',
      newSupplierName: 'Vendor Name',
      newSupplierPhone: 'Contact Number',
      newSupplierAddress: 'Vendor Address',
      save: 'Commit Expenses',
      cancel: 'Discard',
      deleteConfirm: 'Are you sure you want to permanently delete this expenditure entry?',
      deleteText: 'Purge Expenses',
      allCategories: 'All Expense Sectors',
      allSuppliers: 'All Associated Vendors',
      searchExpenses: 'Query Expenses logs...',
      noExpenses: 'No operating expenses logged under active criteria',
      noArchivedExpenses: 'No archived Expenses in historical vault',
      byCategory: 'Allocation by Sector',
      bySupplier: 'Disbursements by Supplier',
      stats: 'Clinic Expense Analytics',
      validationErr: 'Please fill in all mandatory ledger specifications',
      print: 'Print Receipt Ledger',
      printReceipt: 'Generate Voucher',
      filterYear: 'Ledger Year',
      filterMonth: 'Ledger Month',
      allYears: 'Cumulative Years',
      allMonths: 'Cumulative Months',
      trendChartTitle: 'Live Capital Expenditure Stream (X-Axis: Money Spent, Y-Axis: Period Units)',
      deleteCatConfirm: 'Delete this category sector? Associated logs may lose their direct sector grouping.',
      deleteSupConfirm: 'Delete this supplier? Active ledger items will retain unassigned vendor statuses.',
      resetExpensesBtn: 'Perform Periodic Ledger Reset',
      resetConfirmTitle: 'Initiate Periodic Reconciliation?',
      resetConfirmText: 'Executing this action will archive all active operating expenses to the Historical Vault. The active operating ledger balance will reset to $0.00. Historical data is completely safe.',
      resetSuccess: 'Ledger successfully reconciled and transitioned to Historical Vault!',
      activeTab: 'Active Ledger Expensess',
      archiveTab: 'Historical Vault Archive',
      archivedBadge: 'Vaulted History Item',
      cryptoSub: 'Neon Glowing Financial Analytics & Flow Metrics',
      duplicateExpense: 'This expense invoice already exists for this date.',
      unassigned: 'Unassigned',
      chartDays: 'Days',
      chartMonths: 'Months',
      chartPeriods: 'Periods',
      chartLedgerPeriod: 'Ledger Period',
      disbursementTickers: 'DISBURSEMENT TICKERS',
      catSaveError: 'Failed to create category',
      supSaveError: 'Failed to register vendor',
      expSaveError: 'Failed to save expense',
      deleteCatTitle: 'Delete Cost Category',
      deleteSupTitle: 'Delete Vendor Record',
      deleteBtn: 'Delete',
      deleteCategoryTooltip: 'Delete Category',
      deleteSupplierTooltip: 'Delete Supplier',
      titlePlaceholder: 'e.g. Dental Laser Repair',
      notePlaceholder: 'Add invoice notes or supplier descriptions...',
      resetShort: 'Reset',
      catSaveSuccess: 'Category created!',
      supSaveSuccess: 'Vendor created!',
      expSaveSuccess: 'Expense saved!',
      deleteSuccess: 'Expense deleted!'
    },
    fr: {
      expensesTitle: 'Panneau de contrôle financier',
      manageExpenses: 'Flux de trésorerie de la clinique en temps réel, registres des fournisseurs et suivi des dépenses',
      totalExpenses: 'Dépenses de la période budgétaire active',
      addExpense: 'Nouvelle dépense',
      editExpense: 'Modifier le registre des dépenses',
      itemTitle: 'Titre de la dépense',
      value: 'Montant ($)',
      date: 'Date de paiement',
      note: 'Notes comptables',
      category: 'Catégorie de coût',
      supplier: 'Fournisseur',
      addCategory: 'Nouvelle catégorie',
      addSupplier: 'Nouveau fournisseur',
      newCategoryName: 'Nom de la catégorie',
      newSupplierName: 'Nom du fournisseur',
      newSupplierPhone: 'Numéro de téléphone',
      newSupplierAddress: 'Adresse du fournisseur',
      save: 'Enregistrer la dépense',
      cancel: 'Annuler',
      deleteConfirm: 'Êtes-vous sûr de vouloir supprimer définitivement cette dépense ?',
      deleteText: 'Supprimer la dépense',
      allCategories: 'Toutes les catégories',
      allSuppliers: 'Tous les fournisseurs',
      searchExpenses: 'Rechercher des dépenses...',
      noExpenses: 'Aucune dépense enregistrée selon les critères actifs',
      noArchivedExpenses: 'Aucune dépense archivée dans l\'historique',
      byCategory: 'Répartition par catégorie',
      bySupplier: 'Paiements par fournisseur',
      stats: 'Analyses des dépenses de la clinique',
      validationErr: 'Veuillez remplir toutes les informations obligatoires',
      print: 'Imprimer le registre des reçus',
      printReceipt: 'Générer un reçu',
      filterYear: 'Année du registre',
      filterMonth: 'Mois du registre',
      allYears: 'Toutes les années',
      allMonths: 'Tous les mois',
      trendChartTitle: 'Flux des dépenses réelles (Axe X : Argent dépensé, Axe Y : Unités de période)',
      deleteCatConfirm: 'Supprimer cette catégorie ? Les enregistrements associés pourraient perdre leur secteur.',
      deleteSupConfirm: 'Supprimer ce fournisseur ? Les dépenses actives conserveront un fournisseur non assigné.',
      resetExpensesBtn: 'Réinitialiser périodiquement le registre',
      resetConfirmTitle: 'Initier la réconciliation périodique ?',
      resetConfirmText: 'Cette action archivera toutes les dépenses d\'exploitation actives dans l\'historique. Le solde d\'exploitation actif sera réinitialisé à 0,00 $. Les données historiques sont totalement sécurisées.',
      resetSuccess: 'Registre réconcilié et transféré à l\'historique avec succès !',
      activeTab: 'Dépenses du registre actif',
      archiveTab: 'Archives de l\'historique sécurisé',
      archivedBadge: 'Élément d\'historique sécurisé',
      cryptoSub: 'Analyses financières et mesures de flux',
      duplicateExpense: 'Cette facture de dépense existe déjà pour cette date.',
      unassigned: 'Non assigné',
      chartDays: 'Jours',
      chartMonths: 'Mois',
      chartPeriods: 'Périodes',
      chartLedgerPeriod: 'Période',
      disbursementTickers: 'RELEVÉS DE DÉCAISSEMENTS',
      catSaveError: 'Impossible de créer la catégorie',
      supSaveError: "Impossible d'enregistrer le fournisseur",
      expSaveError: "Impossible d'enregistrer la dépense",
      deleteCatTitle: 'Supprimer la catégorie',
      deleteSupTitle: 'Supprimer le fournisseur',
      deleteBtn: 'Supprimer',
      deleteCategoryTooltip: 'Supprimer la catégorie',
      deleteSupplierTooltip: 'Supprimer le fournisseur',
      titlePlaceholder: 'Ex. Réparation laser dentaire',
      notePlaceholder: 'Ajouter des notes de facture...',
      resetShort: 'Réinit.',
      catSaveSuccess: 'Catégorie créée !',
      supSaveSuccess: 'Fournisseur créé !',
      expSaveSuccess: 'Dépense enregistrée !',
      deleteSuccess: 'Dépense supprimée !'
    }
  };

  const getTr = (key) => {
    return dict[lang]?.[key] || dict['en'][key] || key;
  };

  const categoryColors = [
    'linear-gradient(90deg, #3b82f6, #60a5fa)',
    'linear-gradient(90deg, #10b981, #34d399)',
    'linear-gradient(90deg, #8b5cf6, #a78bfa)',
    'linear-gradient(90deg, #f59e0b, #fbbf24)',
    'linear-gradient(90deg, #ec4899, #f472b6)',
    'linear-gradient(90deg, #ef4444, #f87171)'
  ];

  // State Management
  const [doctorName, setDoctorName] = useState('');
  const [doctorAvatar, setDoctorAvatar] = useState('');
  const [activeExpenses, setActiveExpenses] = useState([]);
  const [archivedExpenses, setArchivedExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Navigation Tabs: 'active' | 'archive'
  const [activeSubTab, setActiveSubTab] = useState('active');

  // Search & Filter Dropdowns
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSupplier, setFilterSupplier] = useState('');
  const [selectedYearFilter, setSelectedYearFilter] = useState('All');
  const [selectedMonthFilter, setSelectedMonthFilter] = useState('All');

  // Drawer State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [itemTitle, setItemTitle] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().substring(0, 10));
  const [value, setValue] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');

  // In-place creations inside Drawer
  const [showAddCategoryInline, setShowAddCategoryInline] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showAddSupplierInline, setShowAddSupplierInline] = useState(false);
  const [newSupName, setNewSupName] = useState('');
  const [newSupPhone, setNewSupPhone] = useState('');
  const [newSupAddress, setNewSupAddress] = useState('');

  // Confirmation Modals
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState(null);
  const [confirmDeleteSupId, setConfirmDeleteSupId] = useState(null);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');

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

  const fetchData = async () => {
    try {
      setLoading(true);
      const [expensesData, archivedData, categoriesData, suppliersData] = await Promise.all([
        getExpenses(false), // active
        getExpenses(true),  // archived
        getExpensesCategories(),
        getExpensesSuppliers()
      ]);
      setActiveExpenses(expensesData || []);
      setArchivedExpenses(archivedData || []);
      setCategories(categoriesData || []);
      setSuppliers(suppliersData || []);
    } catch (error) {
      console.error('Error fetching expenses dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // PRINT LEDGER VOUCHER - Prints beautifully styled voucher receipt
  const handlePrintExpense = (exp) => {
    const isFr = lang === 'fr';
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);

    const doc = printFrame.contentWindow.document;

    // Bilingual Terms Dictionary for Beautiful Invoices
    const frTerms = {
      title: `Justificatif DCMS - ${exp.ItemTitle}`,
      badge: "JUSTIFICATIF DE PAIEMENT DCMS SÉCURISÉ",
      portalTitle: "PORTAIL CLINIQUE DCMS",
      portalSub: "Comptabilité, Décaissements & Gestion du Capital",
      voucherId: "ID du justificatif :",
      reconDate: "Date de réconciliation :",
      category: "Catégorie de registre :",
      status: "Statut :",
      archived: "REGISTRE ARCHIVÉ",
      active: "REGISTRE ACTIF",
      specification: "Spécification de la dépense",
      detailsHeader: "Détails de la transaction / de l'article",
      valueHeader: "Valeur du décaissement",
      totalLabel: "VALEUR TOTALE DU CAPITAL RÉGLÉ",
      vendorHeader: "Détails du fournisseur",
      vendorName: "Nom du fournisseur :",
      contactLine: "Ligne de contact :",
      address: "Adresse de livraison :",
      footer: "Ce décaissement réglé a été traité électroniquement via le portail de contrôle du capital DCMS.",
      unassigned: "Non assigné"
    };

    const enTerms = {
      title: `DCMS Clinic Voucher - ${exp.ItemTitle}`,
      badge: "DCMS SECURE LEDGER VOUCHER",
      portalTitle: "DCMS CLINIC PORTAL",
      portalSub: "Accounting, Disbursements & Capital Management",
      voucherId: "Voucher ID:",
      reconDate: "Reconciliation Date:",
      category: "Ledger Category:",
      status: "Status:",
      archived: "ARCHIVED LEDGER",
      active: "ACTIVE LEDGER",
      specification: "Expenses Specification",
      detailsHeader: "Transaction / Item details",
      valueHeader: "Disbursement Value",
      totalLabel: "TOTAL SETTLED CAPITAL VALUE",
      vendorHeader: "Disbursement Supplier Details",
      vendorName: "Vendor Name:",
      contactLine: "Contact Line:",
      address: "Fulfillment Address:",
      footer: "This settled ledger disbursement was processed electronically via DCMS Capital Control Portal.",
      unassigned: "Unassigned"
    };

    const terms = isFr ? frTerms : enTerms;

    doc.write(`
      <html dir="ltr" lang="${isFr ? 'fr' : 'en'}">
        <head>
          <title>${terms.title}</title>
          <style>
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              padding: 50px; 
              color: #1e293b; 
              background: #ffffff; 
              line-height: 1.5; 
              direction: ltr;
              text-align: left;
            }
            .badge { 
              display: inline-block; 
              padding: 4px 10px; 
              background: rgba(59, 130, 246, 0.1); 
              color: #2563eb; 
              border-radius: 20px; 
              font-size: 11px; 
              font-weight: 700; 
              margin-bottom: 20px; 
            }
            .header-container { 
              display: flex; 
              justify-content: space-between; 
              align-items: flex-start; 
              border-bottom: 2px dashed #cbd5e1; 
              padding-bottom: 25px; 
              margin-bottom: 30px; 
              flex-direction: row;
            }
            .clinic-branding h1 { 
              margin: 0; 
              font-size: 28px; 
              font-weight: 800; 
              color: #0f172a; 
              letter-spacing: -0.5px; 
            }
            .clinic-branding p { 
              margin: 4px 0 0 0; 
              font-size: 13px; 
              color: #64748b; 
            }
            .meta-details { 
              text-align: right; 
              font-size: 13px; 
              color: #64748b; 
              line-height: 1.6; 
            }
            .meta-details strong { 
              color: #0f172a; 
            }
            .ledger-table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 10px; 
              margin-bottom: 35px; 
            }
            .ledger-table th { 
              background: #f8fafc; 
              color: #475569; 
              font-weight: 700; 
              font-size: 12px; 
              text-transform: uppercase; 
              padding: 16px; 
              border-bottom: 2px solid #e2e8f0; 
              text-align: left; 
            }
            .ledger-table td { 
              padding: 16px; 
              border-bottom: 1px solid #f1f5f9; 
              font-size: 14px; 
              color: #334155; 
            }
            .ledger-table tr.total-row td { 
              background: rgba(16, 185, 129, 0.05); 
              color: #059669; 
              font-weight: 800; 
              font-size: 18px; 
              border-top: 2px solid #10b981; 
            }
            .vendor-section { 
              background: #f8fafc; 
              border: 1px solid #e2e8f0; 
              border-radius: 16px; 
              padding: 24px; 
              margin-top: 30px; 
            }
            .vendor-section h3 { 
              margin: 0 0 12px 0; 
              font-size: 15px; 
              font-weight: 700; 
              color: #0f172a; 
              text-transform: uppercase; 
              letter-spacing: 0.5px; 
            }
            .vendor-section p { 
              margin: 6px 0; 
              font-size: 13px; 
              color: #475569; 
            }
            .footer-branding { 
              text-align: center; 
              margin-top: 80px; 
              font-size: 11px; 
              color: #94a3b8; 
              border-top: 1px solid #e2e8f0; 
              padding-top: 20px; 
            }
          </style>
        </head>
        <body>
          <div class="badge">${terms.badge}</div>
          
          <div class="header-container">
            <div class="clinic-branding">
              <h1>${terms.portalTitle}</h1>
              <p>${terms.portalSub}</p>
            </div>
            <div class="meta-details">
              <div><strong>${terms.voucherId}</strong> DCMS-V-${exp.ExpensesID}</div>
              <div><strong>${terms.reconDate}</strong> ${exp.Date}</div>
              <div><strong>${terms.category}</strong> ${exp.CategoryName || terms.unassigned}</div>
              <div><strong>${terms.status}</strong> ${exp.IsArchived ? terms.archived : terms.active}</div>
            </div>
          </div>

          <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 18px; text-transform: uppercase; letter-spacing: 0.5px;">${terms.specification}</h2>
          <table class="ledger-table">
            <thead>
              <tr>
                <th style="width: 70%;">${terms.detailsHeader}</th>
                <th style="text-align: right; width: 30%;">${terms.valueHeader}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>${exp.ItemTitle}</strong>
                  ${exp.Note ? `<div style="font-size:12px; color:#64748b; margin-top:4px;">${exp.Note}</div>` : ''}
                </td>
                <td style="text-align: right; font-weight: 600;">$${Number(exp.Value).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr class="total-row">
                <td>${terms.totalLabel}</td>
                <td style="text-align: right;">$${Number(exp.Value).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>

          <div class="vendor-section">
            <h3>${terms.vendorHeader}</h3>
            <p><strong>${terms.vendorName}</strong> ${exp.SupplierName || terms.unassigned}</p>
            ${exp.SupplierPhoneNumber ? `<p><strong>${terms.contactLine}</strong> ${exp.SupplierPhoneNumber}</p>` : ''}
            ${exp.SupplierAddress ? `<p><strong>${terms.address}</strong> ${exp.SupplierAddress}</p>` : ''}
          </div>

          <div class="footer-branding">
            ${terms.footer}
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() {
                window.frameElement.remove();
              }, 100);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  // RESET TOTAL BUDGET PERIOD ExpensesS
  const handleResetExpenses = async () => {
    try {
      await resetExpenses();
      setShowResetConfirmModal(false);
      setActionSuccessMessage(getTr('resetSuccess'));
      setTimeout(() => setActionSuccessMessage(''), 4000);
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to reset expenses ledger');
    }
  };

  // Static list of years from 2026 to 2040
  const yearList2026To2040 = Array.from({ length: 15 }, (_, i) => 2026 + i);

  // Calendar months
  const monthsNames = [
    { num: '01', name: 'January',   nameFr: 'Janvier' },
    { num: '02', name: 'February',  nameFr: 'Février' },
    { num: '03', name: 'March',     nameFr: 'Mars' },
    { num: '04', name: 'April',     nameFr: 'Avril' },
    { num: '05', name: 'May',       nameFr: 'Mai' },
    { num: '06', name: 'June',      nameFr: 'Juin' },
    { num: '07', name: 'July',      nameFr: 'Juillet' },
    { num: '08', name: 'August',    nameFr: 'Août' },
    { num: '09', name: 'September', nameFr: 'Septembre' },
    { num: '10', name: 'October',   nameFr: 'Octobre' },
    { num: '11', name: 'November',  nameFr: 'Novembre' },
    { num: '12', name: 'December',  nameFr: 'Décembre' }
  ];

  // Active ledger Expensess view
  const currentViewList = activeSubTab === 'active' ? activeExpenses : archivedExpenses;

  // DYNAMIC LEDGER DRILL-DOWN FILTERS (Affects the live premium Crypto chart & Summary breakdown Cards)
  const activeFilteredForLedgerAndCharts = activeExpenses.filter(exp => {
    if (!exp.Date) return false;
    const year = exp.Date.substring(0, 4);
    const month = exp.Date.substring(5, 7);

    const matchesYear = selectedYearFilter === 'All' ? true : year === selectedYearFilter;
    const matchesMonth = selectedMonthFilter === 'All' ? true : month === selectedMonthFilter;
    const matchesCategory = filterCategory ? String(exp.Expenses_CategoryID) === String(filterCategory) : true;
    const matchesSupplier = filterSupplier ? String(exp.SupplierID) === String(filterSupplier) : true;

    return matchesYear && matchesMonth && matchesCategory && matchesSupplier;
  });

  const totalValueFiltered = activeFilteredForLedgerAndCharts.reduce((sum, e) => sum + Number(e.Value || 0), 0);

  // Allocation breakdown by Sector
  const categoryBreakdownFiltered = {};
  activeFilteredForLedgerAndCharts.forEach(e => {
    const catName = e.CategoryName || getTr('unassigned');
    categoryBreakdownFiltered[catName] = (categoryBreakdownFiltered[catName] || 0) + Number(e.Value || 0);
  });
  const categoryBreakdownList = Object.entries(categoryBreakdownFiltered).map(([CategoryName, TotalValue]) => ({ CategoryName, TotalValue }));

  // Disbursement breakdown by Vendor
  const supplierBreakdownFiltered = {};
  activeFilteredForLedgerAndCharts.forEach(e => {
    const supName = e.SupplierName || getTr('unassigned');
    supplierBreakdownFiltered[supName] = (supplierBreakdownFiltered[supName] || 0) + Number(e.Value || 0);
  });
  const supplierBreakdownList = Object.entries(supplierBreakdownFiltered).map(([SupplierName, TotalValue]) => ({ SupplierName, TotalValue }));

  // TRADINGVIEW/CRYPTO-STYLE HIGH END DYNAMIC HORIZONTAL CHART
  const isMonthFiltered = selectedMonthFilter !== 'All';
  const isYearFiltered = selectedYearFilter !== 'All';

  let customGraphData = [];
  let customGraphYAxisLabel = getTr('chartLedgerPeriod');

  if (isMonthFiltered) {
    customGraphYAxisLabel = getTr('chartDays');
    const dayGrouping = {};
    activeFilteredForLedgerAndCharts.forEach(e => {
      const day = e.Date ? `Day ${e.Date.substring(8, 10)}` : 'Unknown';
      dayGrouping[day] = (dayGrouping[day] || 0) + Number(e.Value || 0);
    });
    customGraphData = Object.entries(dayGrouping)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => a.label.localeCompare(b.label));
  } else if (isYearFiltered) {
    customGraphYAxisLabel = getTr('chartMonths');
    const monthGrouping = {};
    activeFilteredForLedgerAndCharts.forEach(e => {
      const monthNum = e.Date ? e.Date.substring(5, 7) : 'Unknown';
      const mObj = monthsNames.find(m => m.num === monthNum);
      const label = mObj ? (lang === 'fr' ? mObj.nameFr : mObj.name) : 'Unknown';
      monthGrouping[label] = (monthGrouping[label] || 0) + Number(e.Value || 0);
    });
    // Sort chronologically by calendar month list
    customGraphData = monthsNames.map(m => {
      const label = lang === 'fr' ? m.nameFr : m.name;
      return { label, value: monthGrouping[label] || 0 };
    }).filter(item => item.value > 0 || selectedYearFilter !== 'All');
  } else {
    customGraphYAxisLabel = getTr('chartPeriods');
    const monthYearGrouping = {};
    activeFilteredForLedgerAndCharts.forEach(e => {
      const my = e.Date ? e.Date.substring(0, 7) : 'Unknown';
      monthYearGrouping[my] = (monthYearGrouping[my] || 0) + Number(e.Value || 0);
    });
    customGraphData = Object.entries(monthYearGrouping)
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  // Max value calculation for auto scaling horizontal fills
  const maxCustomGraphVal = customGraphData.length > 0 ? Math.max(...customGraphData.map(d => d.value)) : 1;
  const maxCategoryVal = categoryBreakdownList.length > 0 ? Math.max(...categoryBreakdownList.map(c => c.TotalValue)) : 1;
  const maxSupplierVal = supplierBreakdownList.length > 0 ? Math.max(...supplierBreakdownList.map(s => s.TotalValue)) : 1;

  // Drawer Form opening triggers
  const handleOpenAddForm = () => {
    setEditingExpenseId(null);
    setItemTitle('');
    setNote('');
    setDate(new Date().toISOString().substring(0, 10));
    setValue('');
    setSelectedCategoryId(categories[0]?.Expenses_CategoryID || '');
    setSelectedSupplierId(suppliers[0]?.SupplierID || '');
    setFormError(null);
    setShowAddCategoryInline(false);
    setShowAddSupplierInline(false);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (exp) => {
    setEditingExpenseId(exp.ExpensesID);
    setItemTitle(exp.ItemTitle || '');
    setNote(exp.Note || '');
    setDate(exp.Date ? exp.Date.substring(0, 10) : new Date().toISOString().substring(0, 10));
    setValue(exp.Value || '');
    setSelectedCategoryId(exp.Expenses_CategoryID || '');
    setSelectedSupplierId(exp.SupplierID || '');
    setFormError(null);
    setShowAddCategoryInline(false);
    setShowAddSupplierInline(false);
    setIsFormOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!newCatName || !newCatName.trim()) return;
    try {
      const result = await createExpensesCategory({ Name: newCatName.trim() });
      const createdId = result.Expenses_CategoryID;
      
      const updatedCats = await getExpensesCategories();
      setCategories(updatedCats);
      
      setSelectedCategoryId(createdId);
      setNewCatName('');
      setShowAddCategoryInline(false);
      setActionSuccessMessage(getTr('catSaveSuccess'));
      setTimeout(() => setActionSuccessMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setFormError(getTr('catSaveError'));
    }
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    if (!newSupName || !newSupName.trim()) return;
    try {
      const result = await createExpensesSupplier({
        Name: newSupName.trim(),
        PhoneNumber: newSupPhone || null,
        Address: newSupAddress || null
      });
      const createdId = result.SupplierID;
      
      const updatedSups = await getExpensesSuppliers();
      setSuppliers(updatedSups);
      
      setSelectedSupplierId(createdId);
      setNewSupName('');
      setNewSupPhone('');
      setNewSupAddress('');
      setShowAddSupplierInline(false);
      setActionSuccessMessage(getTr('supSaveSuccess'));
      setTimeout(() => setActionSuccessMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setFormError(getTr('supSaveError'));
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteExpensesCategory(id);
      setConfirmDeleteCatId(null);
      const updatedCats = await getExpensesCategories();
      setCategories(updatedCats);
      if (String(selectedCategoryId) === String(id)) {
        setSelectedCategoryId(updatedCats[0]?.Expenses_CategoryID || '');
      }
    } catch (error) {
      setFormError(error.message || 'Cannot delete Category sector');
      setConfirmDeleteCatId(null);
    }
  };

  const handleDeleteSupplier = async (id) => {
    try {
      await deleteExpensesSupplier(id);
      setConfirmDeleteSupId(null);
      const updatedSups = await getExpensesSuppliers();
      setSuppliers(updatedSups);
      if (String(selectedSupplierId) === String(id)) {
        setSelectedSupplierId(updatedSups[0]?.SupplierID || '');
      }
    } catch (error) {
      setFormError(error.message || 'Cannot delete Supplier vendor');
      setConfirmDeleteSupId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!itemTitle || !value || !selectedCategoryId || !selectedSupplierId) {
      setFormError(getTr('validationErr'));
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const payload = {
        ItemTitle: itemTitle,
        Note: note,
        Date: date,
        Value: Number(value),
        Expenses_CategoryID: selectedCategoryId,
        SupplierID: selectedSupplierId
      };

      if (editingExpenseId) {
        await updateExpense(editingExpenseId, payload);
      } else {
        await createExpense(payload);
      }

      setIsFormOpen(false);
      setActionSuccessMessage(getTr('expSaveSuccess'));
      setTimeout(() => setActionSuccessMessage(''), 3000);
      fetchData();
    } catch (error) {
      const isDup = error.message.toLowerCase().includes('duplicate');
      setFormError(isDup ? getTr('duplicateExpense') : getTr('expSaveError'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    try {
      await deleteExpense(id);
      setConfirmDeleteId(null);
      setActionSuccessMessage(getTr('deleteSuccess'));
      setTimeout(() => setActionSuccessMessage(''), 3000);
      fetchData();
    } catch (error) {
      console.error('Error purging expense ledger entry:', error);
    }
  };

  // Final view list filter applying drilldowns, searches, and calendar selections
  const filteredViewList = currentViewList.filter(exp => {
    const matchesSearch = 
      (exp.ItemTitle && exp.ItemTitle.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (exp.Note && exp.Note.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = filterCategory ? String(exp.Expenses_CategoryID) === String(filterCategory) : true;
    const matchesSupplier = filterSupplier ? String(exp.SupplierID) === String(filterSupplier) : true;
    
    const itemYear = exp.Date ? exp.Date.substring(0, 4) : '';
    const itemMonth = exp.Date ? exp.Date.substring(5, 7) : '';
    const matchesYear = selectedYearFilter === 'All' ? true : itemYear === selectedYearFilter;
    const matchesMonth = selectedMonthFilter === 'All' ? true : itemMonth === selectedMonthFilter;
    
    return matchesSearch && matchesCategory && matchesSupplier && matchesYear && matchesMonth;
  });

  return (
    <div className="portal-layout">
      <Sidebar />
      <div className="portal-main">
        <Navbar />
        <div className="portal-content">

            

          <div className="expenses-page-container">
            
            {/* Action success popups */}
            {actionSuccessMessage && (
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
                <span>{actionSuccessMessage}</span>
              </div>
            )}

            {/* Header Block with Actions */}
            <header className="dashboard-header" style={{ marginBottom: '30px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '20px' }}>
              <div>
                <h2 className="dashboard-heading" style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: 0, fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                  <Activity size={24} style={{ color: 'var(--primary-color)', filter: 'drop-shadow(0 0 4px var(--primary-color))' }} />
                  <span>{getTr('manageExpenses')}</span>
                </h2>
              </div>

              {/* Dynamic Drill Down Filtering dropdowns */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                
                {/* Year Select 2026 to 2040 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{getTr('filterYear')}:</span>
                  <div className="luxury-select-container">
                    <select
                      className="luxury-filter-select"
                      value={selectedYearFilter}
                      onChange={(e) => { setSelectedYearFilter(e.target.value); setSelectedMonthFilter('All'); }}
                    >
                      <option value="All">{getTr('allYears')}</option>
                      {yearList2026To2040.map(yr => (
                        <option key={yr} value={String(yr)}>{yr}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} style={{ position: 'absolute', right: '14px', top: '15px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>

                {/* Month Select */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{getTr('filterMonth')}:</span>
                  <div className="luxury-select-container">
                    <select
                      className="luxury-filter-select"
                      value={selectedMonthFilter}
                      onChange={(e) => setSelectedMonthFilter(e.target.value)}
                    >
                      <option value="All">{getTr('allMonths')}</option>
                      {monthsNames.map(m => (
                        <option key={m.num} value={m.num}>{lang === 'fr' ? m.nameFr : m.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} style={{ position: 'absolute', right: '14px', top: '15px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>

                {/* Create expense button */}
                <button
                  type="button"
                  className="login-btn"
                  onClick={handleOpenAddForm}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '0 24px',
                    height: '44px',
                    marginTop: 0,
                    borderRadius: '14px',
                    fontWeight: '700',
                    fontSize: '13px',
                    boxShadow: '0 6px 20px rgba(59, 130, 246, 0.25)',
                    transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                  }}
                >
                  <Plus size={18} />
                  <span>{getTr('addExpense')}</span>
                </button>
              </div>
            </header>

            {/* Premium Metrics Cards Grid with Reset Feature */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '30px' }}>
              
              {/* Primary Active Card with Archive Reset Action */}
              <div className="luxury-budget-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#10b981',
                      padding: '14px',
                      borderRadius: '18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 0 12px rgba(16, 185, 129, 0.1)'
                    }}>
                      <DollarSign size={28} />
                    </div>
                    <div>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{getTr('totalExpenses')}</span>
                      <h3 style={{ margin: '4px 0 0 0', fontSize: '28px', fontWeight: '950', color: '#ffffff', fontFamily: 'monospace' }}>
                        ${totalValueFiltered.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </h3>
                    </div>
                  </div>

                  {/* Period reset button */}
                  <button
                    onClick={() => setShowResetConfirmModal(true)}
                    title={getTr('resetExpensesBtn')}
                    style={{
                      background: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      padding: '12px 16px',
                      borderRadius: '14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 4px 12px rgba(239,68,68,0.1)'
                    }}
                  >
                    <RefreshCw size={14} className="animate-spin-slow" />
                    <span>{getTr('resetShort')}</span>
                  </button>
                </div>
              </div>

              {/* Total Categories card */}
              <div className="glass-container" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  background: 'rgba(139, 92, 246, 0.15)',
                  color: '#8b5cf6',
                  padding: '14px',
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Layers size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase' }}>{getTr('allCategories')}</span>
                  <h3 style={{ margin: '4px 0 0 0', fontSize: '26px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {categories.length}
                  </h3>
                </div>
              </div>

              {/* Total Suppliers card */}
              <div className="glass-container" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  background: 'rgba(59, 130, 246, 0.15)',
                  color: 'var(--primary-color)',
                  padding: '14px',
                  borderRadius: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Truck size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase' }}>{getTr('allSuppliers')}</span>
                  <h3 style={{ margin: '4px 0 0 0', fontSize: '26px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {suppliers.length}
                  </h3>
                </div>
              </div>
            </div>

            {/* Zero-Dependency Charts Analytics Panel */}
            <div className="analytics-grid">
              
              {/* Category distribution */}
              <div className="glass-container">
                <div className="analytics-card-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                  <PieChart size={18} style={{ color: 'var(--primary-color)' }} />
                  <span style={{ fontWeight: '700' }}>{getTr('byCategory')}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '14px' }}>
                  {categoryBreakdownList.length > 0 ? (
                    categoryBreakdownList.map((cat, idx) => {
                      const color = categoryColors[idx % categoryColors.length];
                      const percent = ((cat.TotalValue / maxCategoryVal) * 100).toFixed(0);
                      return (
                        <div key={idx} className="progress-bar-container">
                          <div className="progress-bar-header">
                            <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13px' }}>{cat.CategoryName}</span>
                            <span style={{ fontFamily: 'monospace', fontWeight: '600' }}>${cat.TotalValue.toLocaleString()}</span>
                          </div>
                          <div className="progress-bar-track">
                            <div 
                              className="progress-bar-fill"
                              style={{ 
                                width: `${percent}%`, 
                                background: color 
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{getTr('noExpenses')}</p>
                  )}
                </div>
              </div>

              {/* Supplier breakdown */}
              <div className="glass-container">
                <div className="analytics-card-header" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                  <Truck size={18} style={{ color: 'var(--primary-color)' }} />
                  <span style={{ fontWeight: '700' }}>{getTr('bySupplier')}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '14px' }}>
                  {supplierBreakdownList.length > 0 ? (
                    supplierBreakdownList.map((sup, idx) => {
                      const color = 'linear-gradient(90deg, #8b5cf6, #d946ef)';
                      const percent = ((sup.TotalValue / maxSupplierVal) * 100).toFixed(0);
                      return (
                        <div key={idx} className="progress-bar-container">
                          <div className="progress-bar-header">
                            <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13px' }}>{sup.SupplierName}</span>
                            <span style={{ fontFamily: 'monospace', fontWeight: '600' }}>${sup.TotalValue.toLocaleString()}</span>
                          </div>
                          <div className="progress-bar-track">
                            <div 
                              className="progress-bar-fill"
                              style={{ 
                                width: `${percent}%`, 
                                background: color 
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{getTr('noExpenses')}</p>
                  )}
                </div>
              </div>

            </div>

            {/* TRADINGVIEW CRYPTO-STYLE CHART WIDGET */}
            <div className="crypto-tradingview-card" style={{ marginBottom: '30px' }}>
              
              {/* Crypto Header with Neon Indicators */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '18px', marginBottom: '22px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <BarChart2 size={22} style={{ color: '#10b981', filter: 'drop-shadow(0 0 8px #10b981)' }} />
                    <span style={{ fontFamily: 'Segoe UI', fontSize: '17px', fontWeight: '800', color: '#ffffff', letterSpacing: '0.5px' }}>
                      {getTr('trendChartTitle')}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', marginTop: '4px', display: 'block' }}>
                    {getTr('cryptoSub')}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 10px #10b981' }}></span>
                    <span style={{ fontSize: '12px', color: '#94a3b8', fontFamily: 'monospace', fontWeight: '700' }}>{getTr('disbursementTickers')}</span>
                  </div>
                </div>
              </div>

              {customGraphData.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* Grid Lines scale helpers */}
                  <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', fontSize: '10px', color: 'rgba(255,255,255,0.3)', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '8px', fontFamily: 'monospace' }}>
                    <div>{customGraphYAxisLabel}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>$0</span>
                      <span>${(maxCustomGraphVal * 0.25).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      <span>${(maxCustomGraphVal * 0.5).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      <span>${(maxCustomGraphVal * 0.75).toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                      <span>${maxCustomGraphVal.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                  </div>

                  {customGraphData.map((row, idx) => {
                    const widthPercent = maxCustomGraphVal > 0 ? ((row.value / maxCustomGraphVal) * 100).toFixed(0) : 0;
                    return (
                      <div key={idx} className="crypto-chart-bar-row">
                        <div style={{ fontSize: '12px', fontWeight: '700', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={row.label}>
                          {row.label}
                        </div>
                        <div className="crypto-candle-bar-track">
                          <div 
                            className="crypto-candle-fill-neon"
                            style={{ 
                              width: `${widthPercent}%`
                            }}
                          >
                            {row.value > 0 && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className="crypto-value-tooltip">
                                  ${row.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                                <span className="crypto-glow-pulsar"></span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding: '50px 0', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                  <Info size={28} style={{ marginBottom: '12px' }} />
                  <p>{getTr('noExpenses')}</p>
                </div>
              )}
            </div>

            {/* Navigation Tabs for Active Expenses vs History Archive */}
            <div className="subtab-navigation-bar">
              <button
                className={`subtab-nav-item ${activeSubTab === 'active' ? 'active' : ''}`}
                onClick={() => { setActiveSubTab('active'); setSearchTerm(''); }}
              >
                <DollarSign size={16} />
                <span>{getTr('activeTab')}</span>
                <span style={{ fontSize: '11px', background: 'rgba(59,130,246,0.1)', padding: '2px 8px', borderRadius: '10px', marginLeft: '6px' }}>
                  {activeExpenses.length}
                </span>
              </button>

              <button
                className={`subtab-nav-item ${activeSubTab === 'archive' ? 'active' : ''}`}
                onClick={() => { setActiveSubTab('archive'); setSearchTerm(''); }}
              >
                <History size={16} />
                <span>{getTr('archiveTab')}</span>
                <span style={{ fontSize: '11px', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '10px', marginLeft: '6px' }}>
                  {archivedExpenses.length}
                </span>
              </button>
            </div>

            {/* Expenses List Panel */}
            <div className="glass-container" style={{ padding: '24px', borderRadius: '24px', marginBottom: '24px' }}>
              
              {/* Search & Filtering Bars */}
              <div className="search-filter-wrapper" style={{ marginBottom: '24px' }}>
                
                {/* Search field */}
                <div className="input-group" style={{ flex: '1 1 240px', marginBottom: 0 }}>
                  <div style={{ position: 'relative' }}>
                    <div className="input-icon-wrapper"><Search size={18} /></div>
                    <input 
                      type="text" 
                      className="input-field"
                      placeholder={getTr('searchExpenses')}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{ paddingLeft: '44px', paddingRight: '16px', borderRadius: '14px' }}
                    />
                  </div>
                </div>

                {/* Category Filter */}
                <div className="input-group" style={{ flex: '0 1 200px', marginBottom: 0 }}>
                  <div style={{ position: 'relative' }}>
                    <div className="input-icon-wrapper"><Tag size={16} /></div>
                    <select
                      className="input-field luxury-filter-select"
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      style={{
                        paddingLeft: '44px',
                        paddingRight: '16px',
                        width: '100%',
                        borderRadius: '14px'
                      }}
                    >
                      <option value="">{getTr('allCategories')}</option>
                      {categories.map(c => (
                        <option key={c.Expenses_CategoryID} value={c.Expenses_CategoryID}>{c.Name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} style={{ position: 'absolute', right: '14px', top: '15px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>

                {/* Supplier Filter */}
                <div className="input-group" style={{ flex: '0 1 200px', marginBottom: 0 }}>
                  <div style={{ position: 'relative' }}>
                    <div className="input-icon-wrapper"><Truck size={16} /></div>
                    <select
                      className="input-field luxury-filter-select"
                      value={filterSupplier}
                      onChange={(e) => setFilterSupplier(e.target.value)}
                      style={{
                        paddingLeft: '44px',
                        paddingRight: '16px',
                        width: '100%',
                        borderRadius: '14px'
                      }}
                    >
                      <option value="">{getTr('allSuppliers')}</option>
                      {suppliers.map(s => (
                        <option key={s.SupplierID} value={s.SupplierID}>{s.Name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} style={{ position: 'absolute', right: '14px', top: '15px', color: 'var(--text-secondary)', pointerEvents: 'none' }} />
                  </div>
                </div>

              </div>

              {/* Cards Grid list with dynamic loaders & actions */}
              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '50px 0' }}>
                  <Loader2 size={36} className="animate-spin" style={{ color: 'var(--primary-color)' }} />
                </div>
              ) : filteredViewList.length > 0 ? (
                <div className="expense-cards-grid">
                  {filteredViewList.map((exp) => (
                    <div key={exp.ExpensesID} className="expense-item-card animate-fadeInUp">
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '750', color: 'var(--text-primary)', letterSpacing: '-0.3px' }}>{exp.ItemTitle}</h4>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.06)', padding: '3px 10px', borderRadius: '10px', display: 'inline-block', marginTop: '6px', fontWeight: '600' }}>
                            {exp.CategoryName || getTr('unassigned')}
                          </span>
                        </div>
                        <span style={{ fontSize: '19px', fontWeight: '900', color: 'var(--primary-color)', fontFamily: 'monospace' }}>
                          ${exp.Value ? Number(exp.Value).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
                        </span>
                      </div>

                      {exp.Note && (
                        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                          {exp.Note}
                        </p>
                      )}

                      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <CalendarIcon size={14} />
                          <span>{exp.Date}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Truck size={14} />
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{exp.SupplierName || getTr('unassigned')}</span>
                        </div>
                        {exp.SupplierPhoneNumber && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '22px' }}>
                            <Phone size={12} />
                            <span>{exp.SupplierPhoneNumber}</span>
                          </div>
                        )}
                        {exp.SupplierAddress && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '22px' }}>
                            <MapPin size={12} />
                            <span>{exp.SupplierAddress}</span>
                          </div>
                        )}
                      </div>

                      {/* Display Vaulted Archived Badge if in History */}
                      {exp.IsArchived && (
                        <div style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          background: 'rgba(245, 158, 11, 0.15)',
                          color: '#f59e0b',
                          fontSize: '10px',
                          fontWeight: '800',
                          padding: '3px 10px',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          textTransform: 'uppercase'
                        }}>
                          <Archive size={10} />
                          <span>{getTr('archivedBadge')}</span>
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: 'auto', paddingTop: '10px' }}>
                        
                        {/* Premium Printer Invoice button */}
                        <button 
                          onClick={() => handlePrintExpense(exp)}
                          title={getTr('print')}
                          style={{
                            background: 'rgba(16, 185, 129, 0.12)',
                            border: 'none',
                            color: '#10b981',
                            cursor: 'pointer',
                            padding: '9px',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <Printer size={16} />
                        </button>

                        {/* Edit and Delete are only active/supported on non-archived expenses */}
                        {!exp.IsArchived && (
                          <>
                            <button 
                              onClick={() => handleOpenEditForm(exp)}
                              style={{
                                background: 'rgba(59, 130, 246, 0.12)',
                                border: 'none',
                                color: 'var(--primary-color)',
                                cursor: 'pointer',
                                padding: '9px',
                                borderRadius: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Edit3 size={16} />
                            </button>
                            <button 
                              onClick={() => setConfirmDeleteId(exp.ExpensesID)}
                              style={{
                                background: 'rgba(239, 68, 68, 0.12)',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: '9px',
                                borderRadius: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s ease'
                              }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>

                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <Info size={28} style={{ marginBottom: '12px' }} />
                  <p>{activeSubTab === 'active' ? getTr('noExpenses') : getTr('noArchivedExpenses')}</p>
                </div>
              )}
            </div>

            {/* Sidebar Form Drawer for adding/editing expense */}
            {isFormOpen && (
              <div className="drawer-overlay" onClick={() => setIsFormOpen(false)}>
                <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
                  
                  <div className="drawer-header">
                    <h3 style={{ margin: 0, fontSize: '19px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <DollarSign size={22} style={{ color: 'var(--primary-color)' }} />
                      <span>{editingExpenseId ? getTr('editExpense') : getTr('addExpense')}</span>
                    </h3>
                    <button 
                      onClick={() => setIsFormOpen(false)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                    >
                      <X size={22} />
                    </button>
                  </div>

                  <div className="drawer-body">
                    {formError && (
                      <div style={{ padding: '14px 18px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '14px', color: '#ef4444', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '22px' }}>
                        <AlertCircle size={18} />
                        {formError}
                      </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                      
                      {/* Item Title */}
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label" style={{ fontSize: '13px', fontWeight: '700' }}>{getTr('itemTitle')} *</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper"><FileText size={18} /></div>
                          <input 
                            type="text" 
                            className="input-field"
                            required
                            placeholder={getTr('titlePlaceholder')}
                            value={itemTitle}
                            onChange={(e) => setItemTitle(e.target.value)}
                            style={{ paddingLeft: '44px', borderRadius: '14px' }}
                          />
                        </div>
                      </div>

                      {/* Value / Amount */}
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label" style={{ fontSize: '13px', fontWeight: '700' }}>{getTr('value')} *</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper"><DollarSign size={18} /></div>
                          <input 
                            type="number" 
                            step="0.01"
                            className="input-field"
                            required
                            placeholder="0.00"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            style={{ paddingLeft: '44px', borderRadius: '14px' }}
                          />
                        </div>
                      </div>

                      {/* Date */}
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label" style={{ fontSize: '13px', fontWeight: '700' }}>{getTr('date')} *</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper"><CalendarIcon size={18} /></div>
                          <input 
                            type="date" 
                            className="input-field"
                            required
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            style={{ paddingLeft: '44px', borderRadius: '14px' }}
                          />
                        </div>
                      </div>

                      {/* Note */}
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label className="input-label" style={{ fontSize: '13px', fontWeight: '700' }}>{getTr('note')}</label>
                        <div style={{ position: 'relative' }}>
                          <div className="input-icon-wrapper" style={{ top: '16px' }}><Info size={18} /></div>
                          <textarea 
                            className="input-field"
                            placeholder={getTr('notePlaceholder')}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            rows={3}
                            style={{ paddingLeft: '44px', paddingTop: '12px', minHeight: '80px', resize: 'vertical', borderRadius: '14px' }}
                          />
                        </div>
                      </div>

                      <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

                      {/* CATEGORY SECTOR SELECTOR WITH DELETION AND INLINE CREATOR */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label className="input-label" style={{ fontSize: '13px', fontWeight: '700', marginBottom: 0 }}>{getTr('category')} *</label>
                          <button 
                            type="button" 
                            onClick={() => setShowAddCategoryInline(!showAddCategoryInline)}
                            style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '12px', fontWeight: '750', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Plus size={14} />
                            <span>{getTr('addCategory')}</span>
                          </button>
                        </div>

                        {/* Inline Category Creation */}
                        {showAddCategoryInline && (
                          <div className="settings-card" style={{ padding: '12px', borderRadius: '14px', animation: 'pageFadeIn 0.3s ease', display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input 
                              type="text" 
                              className="inline-cat-input-box"
                              placeholder={getTr('newCategoryName')}
                              value={newCatName}
                              onChange={(e) => setNewCatName(e.target.value)}
                              style={{ 
                                height: '38px', 
                                padding: '6px 14px', 
                                fontSize: '12px', 
                                flex: 1,
                                color: 'var(--text-primary) !important',
                                background: 'var(--input-bg, rgba(15,23,42,0.6))',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px'
                              }}
                            />
                            <button 
                              type="button" 
                              onClick={handleSaveCategory}
                              className="login-btn"
                              style={{ height: '38px', padding: '0 14px', marginTop: 0, fontSize: '12px', borderRadius: '10px' }}
                            >
                              {getTr('save')}
                            </button>
                          </div>
                        )}

                        <div className="selector-chips-container">
                          {categories.map((c) => {
                            const isActive = String(c.Expenses_CategoryID) === String(selectedCategoryId);
                            return (
                              <div
                                key={c.Expenses_CategoryID}
                                className={`selector-chip-wrapper ${isActive ? 'active' : ''}`}
                              >
                                <button
                                  type="button"
                                  className="selector-chip-btn"
                                  onClick={() => setSelectedCategoryId(c.Expenses_CategoryID)}
                                >
                                  {isActive && <Check size={12} style={{ color: '#10b981' }} />}
                                  <span>{c.Name}</span>
                                </button>
                                <button
                                  type="button"
                                  className="selector-chip-delete"
                                  title={getTr('deleteCategoryTooltip')}
                                  onClick={() => setConfirmDeleteCatId(c.Expenses_CategoryID)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* SUPPLIER VENDOR SELECTOR WITH DELETION AND INLINE CREATOR */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label className="input-label" style={{ fontSize: '13px', fontWeight: '700', marginBottom: 0 }}>{getTr('supplier')} *</label>
                          <button 
                            type="button" 
                            onClick={() => setShowAddSupplierInline(!showAddSupplierInline)}
                            style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '12px', fontWeight: '750', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <Plus size={14} />
                            <span>{getTr('addSupplier')}</span>
                          </button>
                        </div>

                        {/* Inline Supplier Creation */}
                        {showAddSupplierInline && (
                          <div className="settings-card" style={{ padding: '14px', borderRadius: '14px', animation: 'pageFadeIn 0.3s ease', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <input 
                              type="text" 
                              className="inline-cat-input-box"
                              placeholder={getTr('newSupplierName') + ' *'}
                              value={newSupName}
                              onChange={(e) => setNewSupName(e.target.value)}
                              style={{ 
                                height: '38px', 
                                padding: '6px 14px', 
                                fontSize: '12px',
                                color: 'var(--text-primary) !important',
                                background: 'var(--input-bg, rgba(15,23,42,0.6))',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px'
                              }}
                            />
                            <input 
                              type="number" 
                              className="inline-cat-input-box"
                              placeholder={getTr('newSupplierPhone')}
                              value={newSupPhone}
                              onChange={(e) => setNewSupPhone(e.target.value)}
                              style={{ 
                                height: '38px', 
                                padding: '6px 14px', 
                                fontSize: '12px',
                                color: 'var(--text-primary) !important',
                                background: 'var(--input-bg, rgba(15,23,42,0.6))',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px'
                              }}
                            />
                            <input 
                              type="text" 
                              className="inline-cat-input-box"
                              placeholder={getTr('newSupplierAddress')}
                              value={newSupAddress}
                              onChange={(e) => setNewSupAddress(e.target.value)}
                              style={{ 
                                height: '38px', 
                                padding: '6px 14px', 
                                fontSize: '12px',
                                color: 'var(--text-primary) !important',
                                background: 'var(--input-bg, rgba(15,23,42,0.6))',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px'
                              }}
                            />
                            <button 
                              type="button" 
                              onClick={handleSaveSupplier}
                              className="login-btn"
                              style={{ height: '38px', padding: '0 14px', marginTop: 0, fontSize: '12px', borderRadius: '10px', alignSelf: 'flex-end' }}
                            >
                              {getTr('save')}
                            </button>
                          </div>
                        )}

                        <div className="selector-chips-container">
                          {suppliers.map((s) => {
                            const isActive = String(s.SupplierID) === String(selectedSupplierId);
                            return (
                              <div
                                key={s.SupplierID}
                                className={`selector-chip-wrapper ${isActive ? 'active' : ''}`}
                              >
                                <button
                                  type="button"
                                  className="selector-chip-btn"
                                  onClick={() => setSelectedSupplierId(s.SupplierID)}
                                >
                                  {isActive && <Check size={12} style={{ color: '#10b981' }} />}
                                  <span>{s.Name}</span>
                                </button>
                                <button
                                  type="button"
                                  className="selector-chip-delete"
                                  title={getTr('deleteSupplierTooltip')}
                                  onClick={() => setConfirmDeleteSupId(s.SupplierID)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Submit Actions */}
                      <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
                        <button 
                          type="button" 
                          onClick={() => setIsFormOpen(false)}
                          style={{
                            flex: 1,
                            height: '48px',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '14px',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '700'
                          }}
                        >
                          {getTr('cancel')}
                        </button>
                        <button 
                          type="submit" 
                          className="login-btn"
                          disabled={submitting}
                          style={{ flex: 1, height: '48px', marginTop: 0, borderRadius: '14px' }}
                        >
                          {submitting ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            getTr('save')
                          )}
                        </button>
                      </div>

                    </form>
                  </div>

                </div>
              </div>
            )}

            {/* Active Expense Delete Modal */}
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
                <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '24px' }}>
                  <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('deleteText')}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>
                    {getTr('deleteConfirm')}
                  </p>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                      onClick={() => setConfirmDeleteId(null)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      {getTr('cancel')}
                    </button>
                    <button 
                      onClick={() => handleDeleteExpense(confirmDeleteId)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: '#ef4444',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)'
                      }}
                    >
                      {getTr('deleteText')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* RESET CONFIRMATION MODAL */}
            {showResetConfirmModal && (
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
                <div className="settings-card animate-fadeInUp" style={{ maxWidth: '480px', width: '95%', padding: '30px', borderRadius: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
                    <div style={{
                      background: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      padding: '12px',
                      borderRadius: '16px'
                    }}>
                      <RefreshCw size={24} className="animate-spin-slow" />
                    </div>
                    <h3 style={{ color: 'var(--text-primary)', margin: 0, fontSize: '19px', fontWeight: '850' }}>
                      {getTr('resetConfirmTitle')}
                    </h3>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '26px', lineHeight: '1.6' }}>
                    {getTr('resetConfirmText')}
                  </p>
                  <div style={{ display: 'flex', gap: '14px' }}>
                    <button 
                      onClick={() => setShowResetConfirmModal(false)}
                      style={{
                        flex: 1,
                        height: '46px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      {getTr('cancel')}
                    </button>
                    <button 
                      onClick={handleResetExpenses}
                      style={{
                        flex: 1,
                        height: '46px',
                        background: '#ef4444',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)'
                      }}
                    >
                      {getTr('resetExpensesBtn')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Category Delete Confirmation Modal */}
            {confirmDeleteCatId && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                zIndex: 1000000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'overlayFadeIn 0.2s ease'
              }}>
                <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '24px' }}>
                  <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('deleteCatTitle')}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>
                    {getTr('deleteCatConfirm')}
                  </p>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                      onClick={() => setConfirmDeleteCatId(null)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      {getTr('cancel')}
                    </button>
                    <button 
                      onClick={() => handleDeleteCategory(confirmDeleteCatId)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: '#ef4444',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)'
                      }}
                    >
                      {getTr('deleteBtn')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Supplier Delete Confirmation Modal */}
            {confirmDeleteSupId && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                zIndex: 1000000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'overlayFadeIn 0.2s ease'
              }}>
                <div className="settings-card animate-fadeInUp" style={{ maxWidth: '400px', width: '90%', padding: '28px', textAlign: 'center', borderRadius: '24px' }}>
                  <AlertCircle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
                  <h3 style={{ color: 'var(--text-primary)', marginBottom: '8px', fontSize: '18px', fontWeight: '800' }}>{getTr('deleteSupTitle')}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.5' }}>
                    {getTr('deleteSupConfirm')}
                  </p>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button 
                      onClick={() => setConfirmDeleteSupId(null)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '12px',
                        color: 'var(--text-primary)',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600'
                      }}
                    >
                      {getTr('cancel')}
                    </button>
                    <button 
                      onClick={() => handleDeleteSupplier(confirmDeleteSupId)}
                      style={{
                        flex: 1,
                        height: '44px',
                        background: '#ef4444',
                        border: 'none',
                        borderRadius: '12px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.25)'
                      }}
                    >
                      {getTr('deleteBtn')}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
};

export default DoctorExpenses;
