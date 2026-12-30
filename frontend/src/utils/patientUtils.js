import { API_URL } from '../services/api';

const BACKEND_URL = API_URL;

export const formatDate = (dob) => {
  if (!dob) return '';
  const d = new Date(dob);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const getAge = (dob) => {
  if (!dob) return '';
  const diff = Date.now() - new Date(dob).getTime();
  return Math.abs(new Date(diff).getUTCFullYear() - 1970) + 'yo';
};

export const getAgeYears = (dob) => {
  if (!dob) return null;
  const ms = Date.now() - new Date(dob).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25));
};

export const getSortValue = (p, field) => {
  switch (field) {
    case 'id':       return Number(p.PatientID) || 0;
    case 'name':     return (p.FullName || '').toLowerCase();
    case 'phone':    return (p.PhoneNumber || '');
    case 'birthday': return p.DateOfBirth  ? new Date(p.DateOfBirth).getTime()  : 0;
    case 'age':      return getAgeYears(p.DateOfBirth) ?? 0;
    case 'created':  return p.CreatedAt    ? new Date(p.CreatedAt).getTime()    : 0;
    default:         return 0;
  }
};

const MOBILE_PREFIXES = ['03', '70', '71', '76', '78', '79', '81'];

export const validateLebanesePhone = (phone) => {
  if (!phone) return true;
  const clean = phone.replace(/\s/g, '').replace(/^\+/, '');
  if (!/^\d+$/.test(clean)) return false;
  let local;
  if (clean.startsWith('961')) {
    local = clean.slice(3);
    if (local.length === 7) local = '0' + local; // 9613XXXXXX → 03XXXXXX
  } else {
    local = clean;
  }
  return local.length === 8 && MOBILE_PREFIXES.some(p => local.startsWith(p));
};

export const formatLebaneseWhatsAppPhone = (phone) => {
  if (!phone) return null;
  let clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('961') && clean.length >= 11) {
    return clean;
  }
  if (clean.startsWith('00961') && clean.length >= 13) {
    return clean.substring(2);
  }
  if (clean.startsWith('0') && clean.length === 8) {
    return '961' + clean.substring(1);
  }
  if (clean.length === 7) {
    return '9613' + clean;
  }
  if (clean.length === 8 && /^(70|71|76|78|79|81|86|03)/.test(clean)) {
    if (clean.startsWith('0')) {
      return '961' + clean.substring(1);
    }
    return '961' + clean;
  }
  if (clean.length === 8) {
    return '961' + clean;
  }
  return null;
};

export const getListAvatar = (p) => {
  const avatarSrc = p.Avatar || (p.Gender === 'Female' ? '/avatars/female.svg' : '/avatars/male.svg');
  const isExternal = avatarSrc.startsWith('/uploads');
  return isExternal ? `${BACKEND_URL}${avatarSrc}` : avatarSrc;
};