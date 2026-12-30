import {
  Target, Trash2, CheckCircle, BadgeCheck, Activity, Plus,
  AlertTriangle, X, Heart, ShieldAlert, Calendar, Clipboard,
  DollarSign, Pill, Printer, Search, Send, User, Wallet
} from 'lucide-react';
import { API_URL } from '../services/api';

const BACKEND_URL = API_URL;

export const TOOTH_PATHS = {
  molar: "M 12 25 C 12 15, 25 12, 35 18 C 45 12, 55 12, 65 18 C 75 12, 88 15, 88 25 L 84 55 C 82 68, 72 78, 72 88 L 78 136 C 79 141, 72 144, 69 139 L 55 106 C 53 102, 47 102, 45 106 L 31 139 C 28 144, 21 141, 22 136 L 28 88 C 28 78, 18 68, 16 55 Z",
  premolarUpper: "M 18 25 C 18 12, 45 10, 50 16 C 55 10, 82 12, 82 25 L 78 55 C 76 65, 68 75, 68 85 L 74 135 C 75 140, 69 143, 66 138 L 54 105 C 52 101, 48 101, 46 105 L 34 138 C 31 143, 25 140, 26 135 L 32 85 C 32 75, 24 65, 22 55 Z",
  premolarLower: "M 18 25 C 18 12, 50 10, 50 10 C 50 10, 82 12, 82 25 L 78 58 C 76 68, 64 78, 60 92 L 53 144 C 52 148, 48 148, 47 144 L 42 92 C 38 78, 24 68, 22 58 Z",
  canine: "M 20 30 C 20 25, 40 12, 50 12 C 60 12, 80 25, 80 30 L 76 58 C 74 68, 62 78, 58 92 L 53 144 C 52 148, 48 148, 47 144 L 42 92 C 38 78, 26 68, 24 58 Z",
  incisor: "M 20 20 C 20 10, 80 10, 80 20 L 76 55 C 74 65, 62 75, 58 90 L 53 142 C 52 147, 48 147, 47 142 L 42 90 C 38 75, 26 65, 24 55 Z"
};

export const getToothDisplayName = (tNum, lang) => {
  if (!tNum) return 'N/A';
  if (tNum === 51) return lang === 'fr' ? 'Haut' : 'Upper';
  if (tNum === 52) return lang === 'fr' ? 'Bas' : 'Lower';
  if (tNum === 53) return lang === 'fr' ? 'Toutes' : 'All';
  return (lang === 'fr' ? 'Dent ' : 'Tooth ') + tNum;
};

export const getSurfaceName = (sNum, lang) => {
  switch (Number(sNum)) {
    case 1: return lang === 'fr' ? 'Vestibulaire (B)' : 'Buccal (B)';
    case 2: return lang === 'fr' ? 'Lingual (L)' : 'Lingual (L)';
    case 3: return lang === 'fr' ? 'Mésial (M)' : 'Mesial (M)';
    case 4: return lang === 'fr' ? 'Distal (D)' : 'Distal (D)';
    case 5: return lang === 'fr' ? 'Occlusal (O)' : 'Occlusal (O)';
    default: return lang === 'fr' ? 'Dent Entière' : 'Whole Tooth';
  }
};

export const getToothPath = (tNum) => {
  const isUpper = tNum < 30;
  const last = tNum % 10;
  if (last === 7 || last === 8 || last === 6) return TOOTH_PATHS.molar;
  if (last === 4 || last === 5) return isUpper ? TOOTH_PATHS.premolarUpper : TOOTH_PATHS.premolarLower;
  if (last === 3) return TOOTH_PATHS.canine;
  return TOOTH_PATHS.incisor;
};

export const getServiceIcon = (name) => {
  const n = name.toLowerCase();
  if (n.includes('clean') || n.includes('detartr')) return <Target size={16} style={{ color: '#22c55e' }} />;
  if (n.includes('extract') || n.includes('arrach') || n.includes('absent')) return <Trash2 size={16} style={{ color: '#ef4444' }} />;
  if (n.includes('fill') || n.includes('plomb') || n.includes('composite') || n.includes('restaur')) return <CheckCircle size={16} style={{ color: '#3b82f6' }} />;
  if (n.includes('crown') || n.includes('couron') || n.includes('telbiis')) return <BadgeCheck size={16} style={{ color: '#eab308' }} />;
  if (n.includes('root canal') || n.includes('endodontic') || n.includes('canal')) return <Activity size={16} style={{ color: '#a855f7' }} />;
  return <Plus size={16} style={{ color: '#94a3b8' }} />;
};

export const getDiagnosisIcon = (name) => {
  const n = name.toLowerCase();
  if (n.includes('carie') || n.includes('decay') || n.includes('cavity')) return <AlertTriangle size={16} style={{ color: '#ef4444' }} />;
  if (n.includes('missing') || n.includes('absent')) return <X size={16} style={{ color: '#64748b' }} />;
  if (n.includes('pulpitis') || n.includes('inflammation')) return <Heart size={16} style={{ color: '#ec4899' }} />;
  if (n.includes('gingiv') || n.includes('gum')) return <Activity size={16} style={{ color: '#f97316' }} />;
  return <ShieldAlert size={16} style={{ color: '#eab308' }} />;
};

export const DIAG_ICON_MAP = {
  caries:   (s) => <AlertTriangle size={s} color="#ef4444"/>,
  fracture: (s) => <AlertTriangle size={s} color="#f59e0b"/>,
  pulpitis: (s) => <Heart size={s} color="#ec4899"/>,
  gingival: (s) => <Activity size={s} color="#f97316"/>,
  missing:  (s) => <X size={s} color="#64748b"/>,
  general:  (s) => <ShieldAlert size={s} color="#eab308"/>,
};

export const DIAG_ICON_LIST = [
  { id: 'caries', label: 'Caries' }, { id: 'fracture', label: 'Fracture' },
  { id: 'pulpitis', label: 'Pulpitis' }, { id: 'gingival', label: 'Gingival' },
  { id: 'missing', label: 'Missing' }, { id: 'general', label: 'General' },
];

export const SVC_ICON_MAP = {
  cleaning:   (s) => <Target size={s} color="#22c55e"/>,
  filling:    (s) => <CheckCircle size={s} color="#3b82f6"/>,
  crown:      (s) => <BadgeCheck size={s} color="#eab308"/>,
  extraction: (s) => <Trash2 size={s} color="#ef4444"/>,
  root_canal: (s) => <Activity size={s} color="#a855f7"/>,
  implant:    (s) => <Target size={s} color="#38bdf8"/>,
  whitening:  (s) => <CheckCircle size={s} color="#e2e8f0"/>,
  general:    (s) => <Clipboard size={s} color="#94a3b8"/>,
};

export const SVC_ICON_LIST = [
  { id: 'cleaning', label: 'Clean' }, { id: 'filling', label: 'Fill' },
  { id: 'crown', label: 'Crown' }, { id: 'extraction', label: 'Extract' },
  { id: 'root_canal', label: 'Root Canal' }, { id: 'implant', label: 'Implant' },
  { id: 'whitening', label: 'Whiten' }, { id: 'general', label: 'General' },
];

export const renderCatalogIcon = (item, type, size = 20) => {
  if (item?.IconPath) {
    return (
      <img
        src={`${BACKEND_URL}${item.IconPath}`}
        alt={item?.Name || ''}
        style={{ width: size, height: size, objectFit: 'contain', borderRadius: '2px' }}
        onError={e => { e.currentTarget.style.display = 'none'; }}
      />
    );
  }
  const iconName = item?.Icon;
  if (iconName) {
    const lm = {
      Activity:      <Activity size={size} color="#38bdf8"/>,
      AlertTriangle: <AlertTriangle size={size} color="#f59e0b"/>,
      AlertCircle:   <AlertTriangle size={size} color="#ef4444"/>,
      BadgeCheck:    <BadgeCheck size={size} color="#eab308"/>,
      Calendar:      <Calendar size={size} color="#a855f7"/>,
      CheckCircle:   <CheckCircle size={size} color="#22c55e"/>,
      Clipboard:     <Clipboard size={size} color="#94a3b8"/>,
      ClipboardList: <Clipboard size={size} color="#94a3b8"/>,
      DollarSign:    <DollarSign size={size} color="#22c55e"/>,
      Heart:         <Heart size={size} color="#ec4899"/>,
      HeartPulse:    <Heart size={size} color="#ec4899"/>,
      Pill:          <Pill size={size} color="#a855f7"/>,
      Printer:       <Printer size={size} color="#94a3b8"/>,
      Search:        <Search size={size} color="#94a3b8"/>,
      Send:          <Send size={size} color="#38bdf8"/>,
      ShieldAlert:   <ShieldAlert size={size} color="#eab308"/>,
      Star:          <BadgeCheck size={size} color="#fbbf24"/>,
      Stethoscope:   <Activity size={size} color="#38bdf8"/>,
      Syringe:       <Activity size={size} color="#a855f7"/>,
      Target:        <Target size={size} color="#22c55e"/>,
      Trash2:        <Trash2 size={size} color="#ef4444"/>,
      User:          <User size={size} color="#64748b"/>,
      Wallet:        <Wallet size={size} color="#22c55e"/>,
      X:             <X size={size} color="#64748b"/>,
      Zap:           <Activity size={size} color="#f59e0b"/>,
      Crown:         <BadgeCheck size={size} color="#eab308"/>,
      Wrench:        <Target size={size} color="#64748b"/>,
    };
    if (lm[iconName]) return lm[iconName];
  }
  const map = type === 'diagnosis' ? DIAG_ICON_MAP : SVC_ICON_MAP;
  const n = (item?.Name || '').toLowerCase();
  if (type === 'diagnosis') {
    if (n.includes('carie') || n.includes('decay') || n.includes('cavity')) return map.caries(size);
    if (n.includes('missing') || n.includes('absent')) return map.missing(size);
    if (n.includes('pulpitis') || n.includes('inflammation')) return map.pulpitis(size);
    if (n.includes('gingiv') || n.includes('gum')) return map.gingival(size);
    if (n.includes('fracture') || n.includes('crack')) return map.fracture(size);
    return map.general(size);
  } else {
    if (n.includes('clean') || n.includes('detartr') || n.includes('scal')) return map.cleaning(size);
    if (n.includes('extract') || n.includes('arrach')) return map.extraction(size);
    if (n.includes('fill') || n.includes('plomb') || n.includes('composite') || n.includes('restaur') || n.includes('restor')) return map.filling(size);
    if (n.includes('crown') || n.includes('couron') || n.includes('telbiis') || n.includes('telbis')) return map.crown(size);
    if (n.includes('canal') || n.includes('endodon')) return map.root_canal(size);
    if (n.includes('implant')) return map.implant(size);
    if (n.includes('whiten') || n.includes('blanch')) return map.whitening(size);
    return map.general(size);
  }
};