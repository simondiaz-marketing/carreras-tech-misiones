import { normalizeForSearch } from './format.js';

const ADMISSION_REVIEW_DAYS = 30;

export const todayInArgentina = () => {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${date.year}-${date.month}-${date.day}`;
};

const daysBetween = (start, end) =>
  (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000;

export const buildOfferingSearchText = (careerSearchText, offering) =>
  normalizeForSearch(
    [
      careerSearchText,
      offering.locationName,
      offering.locationDepartment,
      offering.modalityLabel,
      offering.admissionLabel,
      offering.admissionYear,
    ]
      .filter(Boolean)
      .join(' '),
  );

export const resolveAdmissionStatus = (
  { status, opensAt, closesAt, verifiedAt },
  today = todayInArgentina(),
) => {
  if (!['abierta', 'anunciada'].includes(status)) return status;
  if (closesAt && closesAt < today) return 'sin-convocatoria';
  if (opensAt && opensAt > today) return 'anunciada';
  if (status === 'anunciada' && opensAt && opensAt <= today) return 'abierta';
  if (!closesAt && daysBetween(verifiedAt, today) > ADMISSION_REVIEW_DAYS) return 'sin-datos';
  return status;
};
