/**
 * Valores canónicos del catálogo.
 *
 * Se usan tanto en los schemas de Astro como en la validación y en la UI.
 * No agregar valores nuevos sin actualizar los datos y la documentación.
 */

export const PROVINCE = 'Misiones';

export const AREAS = {
  informatica: 'Informática',
  programacion: 'Programación',
  sistemas: 'Sistemas de información',
  'ingenieria-informatica': 'Ingeniería informática',
  'datos-ia': 'Ciencia de datos e IA',
  ciberseguridad: 'Ciberseguridad',
  telecomunicaciones: 'Telecomunicaciones',
  'robotica-automatizacion': 'Robótica y automatización',
  electronica: 'Electrónica',
  electromecanica: 'Electromecánica',
  mecatronica: 'Mecatrónica',
  redes: 'Redes',
  'diseno-digital': 'Diseño digital',
  'tecnologia-educativa': 'Tecnología educativa',
  'gestion-tecnologia': 'Gestión tecnológica',
  'marketing-y-publicidad': 'Marketing y Publicidad',
  otro: 'Otra área tecnológica',
};

export const FORMATION_TYPES = {
  'tecnicatura-superior': 'Tecnicatura superior',
  'tecnicatura-universitaria': 'Tecnicatura universitaria',
  analista: 'Analista',
  profesorado: 'Profesorado',
  licenciatura: 'Licenciatura',
  ingenieria: 'Ingeniería',
  'ciclo-complementacion': 'Ciclo de complementación',
  otro: 'Otra formación',
};

export const LEVELS = {
  universitario: 'Universitario',
  'superior-no-universitario': 'Superior no universitario',
};

export const MODALITIES = {
  presencial: 'Presencial',
  virtual: 'Virtual',
  hibrida: 'Híbrida',
  semipresencial: 'Semipresencial',
  'sin-datos': 'No informado',
};

export const OFFER_STATUSES = {
  vigente: 'Vigente',
  discontinuada: 'Discontinuada',
};

export const ADMISSION_STATUSES = {
  abierta: 'Inscripción abierta',
  anunciada: 'Convocatoria anunciada',
  'sin-convocatoria': 'Sin convocatoria reciente',
  'sin-datos': 'Sin datos de inscripción',
};

export const VERIFICATION_STATUSES = {
  verificado: 'Verificado',
  parcial: 'Información parcial',
  pendiente: 'Pendiente de verificación',
};

export const INSTITUTION_TYPES = {
  universidad: 'Universidad',
  'instituto-universitario': 'Instituto universitario',
  'instituto-superior': 'Instituto superior',
  organismo: 'Organismo',
};

export const MANAGEMENTS = {
  publica: 'Pública',
  privada: 'Privada',
  'sin-datos': 'Gestión no informada',
};

export const SOURCE_TYPES = {
  oficial: 'Oficial',
  'catalogo-oficial': 'Catálogo oficial',
  tercero: 'Tercero',
};

export const SOURCE_SCOPES = {
  carrera: 'Carrera',
  institucion: 'Institución',
  catalogo: 'Catálogo',
};

export const areaIds = Object.keys(AREAS);
export const formationTypeIds = Object.keys(FORMATION_TYPES);
export const levelIds = Object.keys(LEVELS);
export const modalityIds = Object.keys(MODALITIES);
export const offerStatusIds = Object.keys(OFFER_STATUSES);
export const admissionStatusIds = Object.keys(ADMISSION_STATUSES);
export const verificationStatusIds = Object.keys(VERIFICATION_STATUSES);
export const institutionTypeIds = Object.keys(INSTITUTION_TYPES);
export const managementIds = Object.keys(MANAGEMENTS);
export const sourceTypeIds = Object.keys(SOURCE_TYPES);
export const sourceScopeIds = Object.keys(SOURCE_SCOPES);
