import { ADMISSION_STATUSES } from './constants.js';

export const normalizeForSearch = (value = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export const formatDuration = (months) => {
  if (!months || !Number.isFinite(months)) return 'No informado';
  if (months < 12) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (rest === 0) return `${years} ${years === 1 ? 'año' : 'años'}`;
  if (rest === 6) return `${years} ${years === 1 ? 'año' : 'años'} y medio`;
  return `${years} ${years === 1 ? 'año' : 'años'} y ${rest} ${rest === 1 ? 'mes' : 'meses'}`;
};

export const formatIsoDuration = (months) => {
  if (!months) return null;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `P${rest}M`;
  if (rest === 0) return `P${years}Y`;
  return `P${years}Y${rest}M`;
};

export const formatDate = (isoDate) => {
  if (!isoDate) return 'No informada';
  const date = new Date(`${isoDate}T12:00:00`);
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};

export const formatShortDate = (isoDate) => {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
};

export const formatAdmission = (status, year, closesAt = null) => {
  const label = ADMISSION_STATUSES[status] ?? 'Sin datos de inscripción';
  if (status === 'abierta' && closesAt) return `Inscripción abierta hasta ${formatDate(closesAt)}`;
  if (status === 'anunciada' && year) return `Convocatoria ${year}`;
  if (status === 'abierta' && year) return `Inscripción abierta ${year}`;
  return label;
};

export const pluralize = (count, singular, plural) =>
  `${count} ${count === 1 ? singular : plural}`;

export const hashString = (value = '') => {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
};

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
