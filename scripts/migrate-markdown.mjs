/**
 * Migración única desde los relevamientos en Markdown a los JSON del catálogo.
 *
 * Uso: npm run migrate
 *
 * El script no inventa datos: transforma, normaliza y deduplica lo que ya está
 * en carreras.md e instituciones.md. Las decisiones editoriales dudosas quedan
 * marcadas como "parcial" o "pendiente".
 *
 * Una vez migrado, la fuente de verdad es src/data/. Este script no forma parte
 * del build.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERIFIED_AT = '2026-12-14';

const readFile = (name) => fs.readFileSync(path.join(ROOT, name), 'utf8');
const writeJson = (relativePath, value) => {
  const absolute = path.join(ROOT, relativePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

// ---------------------------------------------------------------------------
// Helpers de texto y Markdown
// ---------------------------------------------------------------------------

const clean = (value = '') => value.replace(/\s+/g, ' ').trim();

const stripMarkdown = (value = '') =>
  clean(
    value
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1'),
  );

const normalizeText = (value = '') =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const slugify = (value = '') =>
  normalizeText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

const extractLink = (cell = '') => {
  const match = cell.match(/\[([^\]]+)\]\(([^)]+)\)/);
  if (!match) return null;
  return { label: clean(match[1]), url: clean(match[2]) };
};

const cleanUrl = (raw) => {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.hostname === 'www.google.com' && url.pathname === '/search') {
      const target = url.searchParams.get('q');
      if (target && /^https?:\/\//i.test(target)) return new URL(target).toString();
    }
    return url.toString();
  } catch {
    return null;
  }
};

const sourceType = (url) => {
  if (!url) return 'tercero';
  try {
    const host = new URL(url).hostname;
    if (
      host.includes('sigi-des.com.ar') ||
      host.includes('des-mis.infd.edu.ar') ||
      host.includes('catalogo-inet.educacion.gob.ar')
    ) {
      return 'catalogo-oficial';
    }
    if (host.includes('blogspot.com') || host.includes('google.com')) return 'tercero';
    return 'oficial';
  } catch {
    return 'tercero';
  }
};

const makeSource = (url, label, type = null, scope = null) => {
  const cleaned = cleanUrl(url);
  if (!cleaned) return null;
  const resolvedType = type ?? sourceType(cleaned);
  const resolvedScope = scope ?? (resolvedType === 'catalogo-oficial' ? 'catalogo' : 'carrera');
  return {
    url: cleaned,
    label: clean(label) || new URL(cleaned).hostname,
    type: resolvedType,
    scope: resolvedScope,
  };
};

const sourceFromCell = (cell) => {
  const link = extractLink(cell);
  if (!link) return null;
  return makeSource(link.url, link.label);
};

const parseTable = (lines, headingMatcher) => {
  const headingIndex = lines.findIndex((line) => headingMatcher.test(line));
  if (headingIndex === -1) throw new Error(`No se encontró la sección ${headingMatcher}`);

  let index = headingIndex + 1;
  while (index < lines.length && !lines[index].trim().startsWith('|')) index += 1;
  if (index >= lines.length) throw new Error(`La sección ${headingMatcher} no tiene tabla`);

  const splitRow = (line) =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const header = splitRow(lines[index]);
  index += 2; // header + separador

  const rows = [];
  while (index < lines.length && lines[index].trim().startsWith('|')) {
    rows.push(splitRow(lines[index]));
    index += 1;
  }

  return { header, rows };
};

const isUnknown = (value) => {
  const text = clean(value);
  return !text || /^no informado\.?$/i.test(text) || /^sin datos\.?$/i.test(text);
};

const cellOrNull = (value) => (isUnknown(value) ? null : clean(stripMarkdown(value)));

// ---------------------------------------------------------------------------
// Localidades
// ---------------------------------------------------------------------------

const LOCATIONS = {
  posadas: { name: 'Posadas', department: 'Capital' },
  obera: { name: 'Oberá', department: 'Oberá' },
  apostoles: { name: 'Apóstoles', department: 'Apóstoles' },
  garupa: { name: 'Garupá', department: 'Capital' },
  'santo-pipo': { name: 'Santo Pipó', department: 'San Ignacio' },
  'jardin-america': { name: 'Jardín América', department: 'San Ignacio' },
  'puerto-esperanza': { name: 'Puerto Esperanza', department: 'Iguazú' },
  'aristobulo-del-valle': { name: 'Aristóbulo del Valle', department: 'Cainguás' },
  'puerto-piray': { name: 'Puerto Piray', department: 'Montecarlo' },
  wanda: { name: 'Wanda', department: 'Iguazú' },
};

const LOCATION_ALIASES = [
  ['aristobulo del valle', 'aristobulo-del-valle'],
  ['jardin america', 'jardin-america'],
  ['puerto esperanza', 'puerto-esperanza'],
  ['puerto piray', 'puerto-piray'],
  ['santo pipo', 'santo-pipo'],
  ['posadas', 'posadas'],
  ['obera', 'obera'],
  ['apostoles', 'apostoles'],
  ['garupa', 'garupa'],
  ['wanda', 'wanda'],
];

const findLocations = (raw) => {
  const text = normalizeText(raw);
  const found = [];
  for (const [alias, id] of LOCATION_ALIASES) {
    if (text.includes(alias) && !found.includes(id)) found.push(id);
  }
  return found;
};

// ---------------------------------------------------------------------------
// Instituciones
// ---------------------------------------------------------------------------

const src = (url, label, type = 'oficial', scope = 'institucion') =>
  makeSource(url, label, type, scope);

const INSTITUTIONS = {
  unam: {
    name: 'Universidad Nacional de Misiones',
    shortName: 'UNaM',
    type: 'universidad',
    management: 'publica',
    website: 'https://www.unam.edu.ar/',
    locations: ['obera', 'apostoles'],
    units: [
      {
        id: 'fio',
        name: 'Facultad de Ingeniería',
        website: 'https://www.fio.unam.edu.ar/',
      },
      {
        id: 'fceqyn',
        name: 'Facultad de Ciencias Exactas, Químicas y Naturales',
        website: 'https://www.fceqyn.unam.edu.ar/',
      },
      {
        id: 'fayd',
        name: 'Facultad de Arte y Diseño',
        website: 'https://www.fayd.unam.edu.ar/',
      },
    ],
    sources: [
      src('https://www.fio.unam.edu.ar/', 'FIO UNaM'),
      src('https://www.fceqyn.unam.edu.ar/', 'FCEQyN UNaM'),
      src('https://www.fayd.unam.edu.ar/', 'FAyD UNaM'),
    ],
    notes: null,
  },
  ugd: {
    name: 'Universidad Gastón Dachary',
    shortName: 'UGD',
    type: 'universidad',
    management: 'privada',
    website: 'https://ugd.edu.ar/',
    locations: ['posadas'],
    units: [
      {
        id: 'ugd-virtual',
        name: 'UGD Virtual',
        website: 'https://virtual.ugd.edu.ar/',
      },
    ],
    sources: [
      src('https://ugd.edu.ar/', 'UGD'),
      src('https://virtual.ugd.edu.ar/', 'UGD Virtual'),
    ],
    notes: null,
  },
  ucp: {
    name: 'Universidad de la Cuenca del Plata',
    shortName: 'UCP',
    type: 'universidad',
    management: 'privada',
    website: 'https://www.ucp.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.ucp.edu.ar/', 'UCP')],
    notes: null,
  },
  ucsf: {
    name: 'Universidad Católica de Santa Fe',
    shortName: 'UCSF',
    type: 'universidad',
    management: 'privada',
    website: 'https://www.ucsf.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.ucsf.edu.ar/', 'UCSF')],
    notes: 'Sede Santos Mártires, Posadas.',
  },
  esi: {
    name: 'ISFDyT Escuela Secundaria de Innovación de Misiones',
    shortName: 'ESI Misiones',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['posadas'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  ispm1: {
    name: 'Instituto Superior Politécnico Misiones Nº 1',
    shortName: 'ISPM Nº 1',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://www.politecnicomisiones.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.politecnicomisiones.edu.ar/', 'ISPM Nº 1')],
    notes: null,
  },
  itec1: {
    name: 'ITEC Nº 1',
    shortName: 'ITEC Nº 1',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/itec-no-1/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://des-mis.infd.edu.ar/sitio/itec-no-1/', 'DES Misiones', 'catalogo-oficial', 'institucion')],
    notes: null,
  },
  itec3: {
    name: 'ITEC Nº 3',
    shortName: 'ITEC Nº 3',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/itec-no-3/',
    locations: ['garupa'],
    units: [],
    sources: [src('https://des-mis.infd.edu.ar/sitio/itec-no-3/', 'DES Misiones', 'catalogo-oficial', 'institucion')],
    notes: null,
  },
  itec4: {
    name: 'ITEC Nº 4',
    shortName: 'ITEC Nº 4',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/itec-no-4/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://des-mis.infd.edu.ar/sitio/itec-no-4/', 'DES Misiones', 'catalogo-oficial', 'institucion')],
    notes: null,
  },
  ens10: {
    name: 'Escuela Normal Superior Nº 10',
    shortName: 'ENS Nº 10',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/escuela-normal-superior-no-10/',
    locations: ['posadas'],
    units: [],
    sources: [
      src(
        'https://des-mis.infd.edu.ar/sitio/escuela-normal-superior-no-10/',
        'DES Misiones',
        'catalogo-oficial',
        'institucion',
      ),
    ],
    notes: null,
  },
  cens176: {
    name: 'CENS Nº 176',
    shortName: 'CENS Nº 176',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/cens-no-176/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://des-mis.infd.edu.ar/sitio/cens-no-176/', 'DES Misiones', 'catalogo-oficial', 'institucion')],
    notes: null,
  },
  'isftp-san-martin': {
    name: 'Inst. Sup. de Formación Técnica Profesional "L. Gral. San Martín"',
    shortName: 'ISFTP San Martín',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['posadas'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  cep62: {
    name: 'CEP Nº 62',
    shortName: 'CEP Nº 62',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://des-mis.infd.edu.ar/sitio/cep-n-62/',
    locations: ['santo-pipo'],
    units: [],
    sources: [src('https://des-mis.infd.edu.ar/sitio/cep-n-62/', 'DES Misiones', 'catalogo-oficial', 'institucion')],
    notes: null,
  },
  epet5: {
    name: 'EPET Nº 5',
    shortName: 'EPET Nº 5',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['apostoles'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  epet7: {
    name: 'EPET Nº 7',
    shortName: 'EPET Nº 7',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['jardin-america'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  epet3: {
    name: 'EPET Nº 3 "Polonia"',
    shortName: 'EPET Nº 3',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['obera'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  ispe: {
    name: 'Instituto Superior Puerto Esperanza',
    shortName: 'IS Puerto Esperanza',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['puerto-esperanza'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  itep1: {
    name: 'ITEP Nº 1',
    shortName: 'ITEP Nº 1',
    type: 'instituto-superior',
    management: 'publica',
    website: null,
    locations: ['aristobulo-del-valle'],
    units: [],
    sources: [src('https://inscripciones.sigi-des.com.ar/', 'SIGI-DES', 'catalogo-oficial', 'catalogo')],
    notes: null,
  },
  incade: {
    name: 'INCADE',
    shortName: 'INCADE',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://incade.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://incade.edu.ar/', 'INCADE')],
    notes: null,
  },
  ises: {
    name: 'Instituto Superior Espíritu Santo',
    shortName: 'ISES',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://itesposadas.edu.ar/',
    locations: ['posadas', 'apostoles'],
    units: [],
    sources: [src('https://itesposadas.edu.ar/', 'ISES')],
    notes: null,
  },
  'verbo-divino': {
    name: 'Instituto Superior Verbo Divino',
    shortName: 'Verbo Divino',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://fundacionvillacabellomisiones.com.ar/portales/verbo.html',
    locations: ['posadas'],
    units: [],
    sources: [src('https://fundacionvillacabellomisiones.com.ar/portales/verbo.html', 'Fundación Villa Cabello')],
    notes: null,
  },
  ipsaj: {
    name: 'Instituto Politécnico San Arnoldo Janssen',
    shortName: 'IPSAJ',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://ipsaj.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://ipsaj.edu.ar/', 'IPSAJ')],
    notes: null,
  },
  mborore: {
    name: 'Instituto Superior Combate de Mbororé',
    shortName: 'Combate de Mbororé',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://www.combatemborore.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.combatemborore.edu.ar/', 'Combate de Mbororé')],
    notes: null,
  },
  islt: {
    name: 'Instituto Superior Lisandro de la Torre',
    shortName: 'ISLT',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://institutodelatorre.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://institutodelatorre.edu.ar/', 'ISLT')],
    notes: null,
  },
  'jesus-de-nazareth': {
    name: 'Instituto Superior Jesús de Nazareth',
    shortName: 'Jesús de Nazareth',
    type: 'instituto-superior',
    management: 'privada',
    website: null,
    locations: ['posadas'],
    units: [],
    sources: [
      src(
        'https://catalogo-inet.educacion.gob.ar/instituciones/1511/54?departamento=0&localidad=0',
        'Catálogo INET',
        'catalogo-oficial',
        'catalogo',
      ),
    ],
    notes: null,
  },
  'san-jorge': {
    name: 'Centro Educativo Integral San Jorge',
    shortName: 'CEI San Jorge',
    type: 'instituto-superior',
    management: 'privada',
    website: null,
    locations: ['posadas'],
    units: [],
    sources: [
      src(
        'https://catalogo-inet.educacion.gob.ar/instituciones/1511/54?departamento=0&localidad=0',
        'Catálogo INET',
        'catalogo-oficial',
        'catalogo',
      ),
    ],
    notes: null,
  },
  'isi-puerto-piray': {
    name: 'Instituto Superior de Informática',
    shortName: 'ISI Puerto Piray',
    type: 'instituto-superior',
    management: 'privada',
    website: null,
    locations: ['puerto-piray'],
    units: [],
    sources: [
      src(
        'https://catalogo-inet.educacion.gob.ar/instituciones/1511/54?departamento=0&localidad=0',
        'Catálogo INET',
        'catalogo-oficial',
        'catalogo',
      ),
    ],
    notes: 'CUE 540088500.',
  },
  'cristo-rey': {
    name: 'Instituto Superior Cristo Rey',
    shortName: 'Cristo Rey',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://cristoreyapostoles.edu.ar/',
    locations: ['apostoles'],
    units: [],
    sources: [src('https://cristoreyapostoles.edu.ar/', 'Cristo Rey')],
    notes: null,
  },
  ipesmi: {
    name: 'IPESMI',
    shortName: 'IPESMI',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://ipesmi.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://ipesmi.edu.ar/', 'IPESMI')],
    notes: null,
  },
  saavedra: {
    name: 'Instituto Superior Hernando Arias de Saavedra',
    shortName: 'Instituto Saavedra',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://ariasdesaavedra.edu.ar/',
    locations: ['posadas', 'obera'],
    units: [],
    sources: [src('https://ariasdesaavedra.edu.ar/', 'Instituto Saavedra')],
    notes: null,
  },
  isiv: {
    name: 'ISIV Educación a Distancia',
    shortName: 'ISIV',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://www.isiv.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.isiv.edu.ar/', 'ISIV')],
    notes: 'Sede Misiones; oferta a distancia.',
  },
  isarm: {
    name: 'Instituto Superior Antonio Ruiz de Montoya',
    shortName: 'ISARM',
    type: 'instituto-superior',
    management: 'privada',
    website: 'https://www.isparm.edu.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://www.isparm.edu.ar/', 'ISARM')],
    notes: null,
  },
  'urugua-i': {
    name: 'Instituto Superior Técnico Urugua-í',
    shortName: 'IS Técnico Urugua-í',
    type: 'instituto-superior',
    management: 'sin-datos',
    website: null,
    locations: ['wanda'],
    units: [],
    sources: [
      src(
        'https://repomecyt.blogspot.com/p/superior_8.html',
        'Repositorio MECyT',
        'tercero',
        'catalogo',
      ),
    ],
    notes: 'Sin sitio web propio activo.',
  },
  ipet1308: {
    name: 'IPET 1308',
    shortName: 'IPET 1308',
    type: 'instituto-superior',
    management: 'publica',
    website: 'https://www.ipet1308.com/main/',
    locations: ['obera'],
    units: [],
    sources: [src('https://www.ipet1308.com/main/', 'IPET 1308')],
    notes: null,
  },
  'san-agustin': {
    name: 'Instituto Superior San Agustín',
    shortName: 'San Agustín',
    type: 'instituto-superior',
    management: 'sin-datos',
    website: null,
    locations: ['apostoles'],
    units: [],
    sources: [src('https://apostoles.gob.ar/ofunim/', 'OFUNIM Apóstoles')],
    notes: null,
  },
  'silicon-misiones': {
    name: 'Silicon Misiones',
    shortName: 'Silicon Misiones',
    type: 'organismo',
    management: 'publica',
    website: 'https://siliconmisiones.gob.ar/',
    locations: ['posadas'],
    units: [],
    sources: [src('https://siliconmisiones.gob.ar/', 'Silicon Misiones')],
    notes: 'Propuesta desarrollada con convenio universitario.',
  },
};

const INSTITUTION_MATCHERS = [
  [/^Universidad Nacional de Misiones \(UNaM\) - FIO$/i, 'unam', 'fio'],
  [/^Universidad Nacional de Misiones \(UNaM\) - FCEQyN$/i, 'unam', 'fceqyn'],
  [/^Universidad Nacional de Misiones \(UNaM\) - FAyD$/i, 'unam', 'fayd'],
  [/^Universidad Gastón Dachary \(UGD Virtual\)$/i, 'ugd', 'ugd-virtual'],
  [/^Universidad Gastón Dachary \(UGD\)$/i, 'ugd', null],
  [/^Universidad de la Cuenca del Plata \(UCP\)$/i, 'ucp', null],
  [/^Universidad Católica de Santa Fe \(UCSF\)$/i, 'ucsf', null],
  [/^ISFDyT Escuela Secundaria de Innovación de Misiones$/i, 'esi', null],
  [/^Instituto Superior Politécnico Misiones N[º°] 1$/i, 'ispm1', null],
  [/^ITEC N[º°] 1$/i, 'itec1', null],
  [/^ITEC N[º°] 3$/i, 'itec3', null],
  [/^ITEC N[º°] 4$/i, 'itec4', null],
  [/^Escuela Normal Superior N[º°] 10$/i, 'ens10', null],
  [/^CENS N[º°] 176$/i, 'cens176', null],
  [/^Inst\. Sup\. de Formación Técnica Profesional ["“]?L\. Gral\. San Martín["”]?$/i, 'isftp-san-martin', null],
  [/^CEP N[º°] 62$/i, 'cep62', null],
  [/^EPET N[º°] 5$/i, 'epet5', null],
  [/^EPET N[º°] 7$/i, 'epet7', null],
  [/^EPET N[º°] 3 ["“]?Polonia["”]?$/i, 'epet3', null],
  [/^Instituto Superior Puerto Esperanza$/i, 'ispe', null],
  [/^ITEP N[º°] 1$/i, 'itep1', null],
  [/^INCADE$/i, 'incade', null],
  [/^Instituto Superior Espíritu Santo \(ISES\)$/i, 'ises', null],
  [/^Instituto Superior Verbo Divino$/i, 'verbo-divino', null],
  [/^Instituto Politécnico San Arnoldo Janssen \(IPSAJ\)$/i, 'ipsaj', null],
  [/^Instituto Superior Combate de Mbororé$/i, 'mborore', null],
  [/^Instituto Superior Lisandro de la Torre \(ISLT\)$/i, 'islt', null],
  [/^Instituto Superior Jesús de Nazareth$/i, 'jesus-de-nazareth', null],
  [/^Centro Educativo Integral San Jorge$/i, 'san-jorge', null],
  [/^Instituto Superior de Informática.*$/i, 'isi-puerto-piray', null],
  [/^Instituto Superior Cristo Rey$/i, 'cristo-rey', null],
  [/^IPESMI$/i, 'ipesmi', null],
  [/^Instituto Superior Hernando Arias de Saavedra$/i, 'saavedra', null],
  [/^ISIV Educación a Distancia$/i, 'isiv', null],
  [/^Instituto Superior Antonio Ruiz de Montoya \(ISARM\)$/i, 'isarm', null],
  [/^Instituto Superior Técnico Urugua-í$/i, 'urugua-i', null],
  [/^IPET 1308$/i, 'ipet1308', null],
  [/^Instituto Superior San Agustín$/i, 'san-agustin', null],
  [/^Silicon Misiones \(convenio universitario\)$/i, 'silicon-misiones', null],
];

const resolveInstitution = (raw) => {
  const text = clean(raw);
  for (const [matcher, id, unit] of INSTITUTION_MATCHERS) {
    if (matcher.test(text)) return { id, unit: unit ?? null };
  }
  throw new Error(`Institución sin mapeo: "${text}"`);
};

// ---------------------------------------------------------------------------
// Normalización académica
// ---------------------------------------------------------------------------

const parseLevelAndFormation = (levelRaw, name) => {
  const raw = clean(levelRaw);
  if (/^Tecnicatura Superior$/i.test(raw)) {
    return { level: 'superior-no-universitario', formationType: 'tecnicatura-superior' };
  }
  if (/^Tecnicatura Universitaria$/i.test(raw)) {
    return { level: 'universitario', formationType: 'tecnicatura-universitaria' };
  }
  if (/^Profesorado$/i.test(raw)) {
    return { level: 'superior-no-universitario', formationType: 'profesorado' };
  }
  if (/^Grado \(Profesorado\)$/i.test(raw)) {
    return { level: 'universitario', formationType: 'profesorado' };
  }
  if (/^Ciclo de Complementación/i.test(raw)) {
    return { level: 'universitario', formationType: 'ciclo-complementacion' };
  }
  if (/^Pregrado$/i.test(raw)) {
    return {
      level: 'universitario',
      formationType: /^Analista/i.test(name) ? 'analista' : 'otro',
    };
  }
  if (/^Grado$/i.test(raw)) {
    if (/^Ingeniería/i.test(name)) return { level: 'universitario', formationType: 'ingenieria' };
    if (/^Licenciatura/i.test(name)) return { level: 'universitario', formationType: 'licenciatura' };
    if (/^Profesorado/i.test(name)) return { level: 'universitario', formationType: 'profesorado' };
    return { level: 'universitario', formationType: 'otro' };
  }
  throw new Error(`Nivel académico sin mapeo: "${raw}" (${name})`);
};

const parseArea = (name) => {
  if (/ciencia de datos|inteligencia artificial/i.test(name)) return 'datos-ia';
  if (/ciberseguridad|seguridad informática/i.test(name)) return 'ciberseguridad';
  if (/telecomunicaciones/i.test(name)) return 'telecomunicaciones';
  if (/mecatrónica/i.test(name)) return 'mecatronica';
  if (/robótica|automatización/i.test(name)) return 'robotica-automatizacion';
  if (/electromecánica/i.test(name)) return 'electromecanica';
  if (/electrónica/i.test(name)) return 'electronica';
  if (/diseño gráfico|videojuegos|diseño digital/i.test(name)) return 'diseno-digital';
  if (/^profesorado/i.test(name) || /educación tecnológica/i.test(name)) return 'tecnologia-educativa';
  if (/redes/i.test(name)) return 'redes';
  if (/gestión de recursos tecnológicos|recursos tecnológicos/i.test(name)) return 'gestion-tecnologia';
  if (/ingeniería en computación|ingeniería en informática/i.test(name)) return 'ingenieria-informatica';
  if (/programación|programación e innovación/i.test(name)) return 'programacion';
  if (
    /sistemas de información|análisis de sistemas|analista|informática|tecnología de la información|tics|computación/i.test(
      name,
    )
  ) {
    return 'sistemas';
  }
  return 'otro';
};

const parseDuration = (raw) => {
  const text = normalizeText(raw);
  if (!text || text.includes('no informado') || text.includes('sin datos')) return null;
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(anos?|semestres?|mes(?:es)?)/);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  if (match[2].startsWith('semestre')) return Math.round(value * 6);
  if (match[2].startsWith('mes')) return Math.round(value);
  return Math.round(value * 12);
};

const parseModality = (raw) => {
  const text = normalizeText(raw);
  if (text.includes('virtual')) return 'virtual';
  if (text.includes('hibrid')) return 'hibrida';
  if (text.includes('semipresencial')) return 'semipresencial';
  if (text.includes('presencial')) return 'presencial';
  return 'sin-datos';
};

const extractYear = (raw) => {
  const match = clean(raw).match(/\b(20\d{2})\b/);
  return match ? Number(match[1]) : null;
};

const parseAdmission = (statusRaw, offerStatus) => {
  const text = normalizeText(statusRaw);
  const year = extractYear(statusRaw);
  if (offerStatus === 'discontinuada' || text.includes('finalizada')) {
    return { status: 'sin-convocatoria', year };
  }
  if (text.includes('inscripciones abiertas') || text.includes('abrio las inscripciones')) {
    return { status: 'abierta', year };
  }
  if (text.includes('sin convocatoria')) return { status: 'sin-convocatoria', year };
  if (
    /inscripcion|ingreso|inicio|oferta|nueva|actualizacion/.test(text) &&
    !text.includes('no informado')
  ) {
    return { status: 'anunciada', year };
  }
  return { status: 'sin-datos', year: null };
};

const parseOfferStatus = (statusRaw) => {
  const text = normalizeText(statusRaw);
  if (text.includes('discontinuada') || text.includes('finalizada')) return 'discontinuada';
  return 'vigente';
};

const verificationFor = (source, notes, pending = false) => {
  if (pending) return 'pendiente';
  if (!source) return 'parcial';
  if (source.type === 'tercero' || source.type === 'catalogo-oficial') return 'parcial';
  if (/verificar|confirmar|discrepancia|contradicción|posiblemente/i.test(notes ?? '')) return 'parcial';
  return 'verificado';
};

// ---------------------------------------------------------------------------
// Parseo de carreras
// ---------------------------------------------------------------------------

const parseCareerTable = (lines, headingMatcher, section) => {
  const { rows } = parseTable(lines, headingMatcher);
  return rows
    .filter((row) => row.length >= 14)
    .map((row) => {
      const [
        nameRaw,
        institutionRaw,
        managementRaw,
        titleRaw,
        levelRaw,
        durationRaw,
        modalityRaw,
        locationRaw,
        departmentRaw,
        addressRaw,
        statusRaw,
        sourceRaw,
        planRaw,
        notesRaw,
      ] = row;

      const name = clean(stripMarkdown(nameRaw));
      const institution = resolveInstitution(institutionRaw);
      const levelAndFormation = parseLevelAndFormation(levelRaw, name);
      const status = parseOfferStatus(statusRaw);
      const admission = parseAdmission(statusRaw, status);
      const source = sourceFromCell(sourceRaw);
      const notes = cellOrNull(notesRaw);
      const plan = clean(planRaw);

      if (source?.url && /abrio-las-inscripciones|inscripciones-abiertas/i.test(source.url)) {
        admission.status = 'abierta';
      }

      return {
        section,
        name,
        institution,
        title: clean(stripMarkdown(titleRaw)),
        managementRaw: clean(managementRaw),
        ...levelAndFormation,
        area: parseArea(name),
        durationMonths: parseDuration(durationRaw),
        modality: parseModality(modalityRaw),
        locations: findLocations(locationRaw),
        department: cellOrNull(departmentRaw),
        address: cellOrNull(addressRaw),
        status,
        admission,
        statusRaw: clean(statusRaw),
        source,
        curriculumUrl: /enlace oficial/i.test(plan) && source ? source.url : null,
        notes,
        verificationStatus: verificationFor(source, notes),
      };
    });
};

// Correcciones editoriales puntuales sobre el relevamiento.
const applyEditorialRules = (career) => {
  const notes = [];

  if (/profesorado de educación inicial, primaria y secundaria en tecnologías/i.test(career.name)) {
    notes.push('Denominación oficial a verificar.');
  }
  if (/tecniatura.*analista de sistemas|tecnicatura superior en analista de sistemas/i.test(career.name)) {
    notes.push('Denominación oficial a verificar.');
  }
  if (/seguridad pública con orientación en ciberseguridad/i.test(career.name)) {
    notes.push('Oferta de un instituto de formación técnica profesional; orientación específica en ciberseguridad.');
  }

  if (career.institution === 'ugd' && /^Ingeniería en Informática$/i.test(career.name)) {
    career.intermediateTitles = [
      { name: 'Analista Universitario de Sistemas', durationMonths: 36 },
    ];
  }
  if (career.institution === 'ucp' && /^Ingeniería en Sistemas de Información$/i.test(career.name)) {
    career.intermediateTitles = [
      { name: 'Analista Universitario en Sistemas de Información', durationMonths: 36 },
    ];
  }

  const requirement = career.notes?.match(/Requiere ([^.]+)\.?/i);
  if (requirement) career.admissionRequirements = `Requiere ${requirement[1].trim()}`;

  if (notes.length > 0) {
    career.notes = [career.notes, ...notes].filter(Boolean).join(' ');
  }
};

const parsePendingTable = (lines) => {
  const { rows } = parseTable(lines, /^## 4\./);
  return rows
    .filter((row) => row.length >= 5)
    .map((row) => {
      const [nameRaw, institutionRaw, locationRaw, situationRaw, referenceRaw] = row;
      return {
        name: clean(stripMarkdown(nameRaw)),
        institution: resolveInstitution(institutionRaw),
        locations: findLocations(locationRaw),
        situation: clean(stripMarkdown(situationRaw)),
        source: sourceFromCell(referenceRaw),
      };
    });
};

// ---------------------------------------------------------------------------
// Construcción del catálogo
// ---------------------------------------------------------------------------

const careersMarkdown = readFile('carreras.md').split(/\r?\n/);
const universities = parseCareerTable(careersMarkdown, /^## 1\./, 'universidades');
const tecnicaturas = parseCareerTable(careersMarkdown, /^## 2\./, 'tecnicaturas');
const profesorados = parseCareerTable(careersMarkdown, /^## 3\./, 'profesorados');
const pending = parsePendingTable(careersMarkdown);

const careersByKey = new Map();
const usedCareerIds = new Set();

const ensureUniqueId = (base, used) => {
  let candidate = base;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  used.add(candidate);
  return candidate;
};

const mergeSources = (sources) => {
  const seen = new Set();
  return sources.filter((source) => {
    if (!source || seen.has(source.url)) return false;
    seen.add(source.url);
    return true;
  });
};

const addParsedCareer = (row) => {
  const key = `${row.institution.id}|${row.institution.unit ?? ''}|${row.name}`;
  const isVenueNote = (value) => Boolean(value && /^sede\b/i.test(value));
  const careerNotes = isVenueNote(row.notes) ? null : row.notes;

  if (!careersByKey.has(key)) {
    const baseId = slugify(
      `${row.institution.id}-${row.institution.unit ? `${row.institution.unit}-` : ''}${row.name}`,
    );
    const id = ensureUniqueId(baseId, usedCareerIds);
    const institution = INSTITUTIONS[row.institution.id];
    const career = {
      id,
      institution: row.institution.id,
      unit: row.institution.unit,
      name: row.name,
      title: row.title,
      level: row.level,
      formationType: row.formationType,
      area: row.area,
      tags: [],
      durationMonths: row.durationMonths,
      intermediateTitles: [],
      admissionRequirements: null,
      curriculumUrl: row.curriculumUrl,
      sources: [],
      verifiedAt: VERIFIED_AT,
      verificationStatus: row.verificationStatus,
      notes: careerNotes,
      offerings: [],
      _management: institution.management,
      _section: row.section,
    };
    applyEditorialRules(career);
    careersByKey.set(key, career);
  }

  const career = careersByKey.get(key);
  career.sources = mergeSources([...career.sources, row.source]);

  if (careerNotes && !career.notes?.includes(careerNotes)) {
    career.notes = [career.notes, careerNotes].filter(Boolean).join(' ');
  }

  if (row.verificationStatus === 'pendiente') career.verificationStatus = 'pendiente';
  else if (row.verificationStatus === 'parcial' && career.verificationStatus === 'verificado') {
    career.verificationStatus = 'parcial';
  }

  const locations = row.locations.length > 0 ? row.locations : [];
  if (locations.length === 0) {
    throw new Error(`Carrera sin localidad: ${row.name} (${row.institution.id})`);
  }

  const addressParts = row.address ? row.address.split(/\s+\/\s+/) : [];
  const findAddressFor = (locationId) => {
    if (!row.address) return null;
    if (locations.length === 1) return row.address;
    const locationName = LOCATIONS[locationId]?.name;
    const normalized = normalizeText(locationName);
    const match = addressParts.find((part) => normalizeText(part).includes(normalized));
    return match ? clean(match) : null;
  };

  for (const locationId of locations) {
    const baseOfferingId = `${career.id}-${locationId}`;
    const existing = career.offerings.filter((offering) => offering.id.startsWith(baseOfferingId));
    const offeringId = existing.length === 0 ? baseOfferingId : `${baseOfferingId}-${existing.length + 1}`;

    career.offerings.push({
      id: offeringId,
      location: locationId,
      campus: findAddressFor(locationId),
      modality: row.modality,
      offerStatus: row.status,
      admissionStatus: row.admission.status,
      admissionYear: row.admission.year,
      durationMonths: null,
      sources: row.source ? [row.source] : [],
      verifiedAt: VERIFIED_AT,
      statusNote: row.statusRaw || null,
      notes: isVenueNote(row.notes) ? row.notes : null,
    });
  }
};

for (const row of [...universities, ...tecnicaturas, ...profesorados]) addParsedCareer(row);

// Pendientes y discontinuadas del relevamiento.
for (const row of pending) {
  const isDiscontinued = /discontinuada|finalizada|sin convocatoria/i.test(row.situation);
  const verificationStatus = isDiscontinued ? 'parcial' : 'pendiente';
  const names = row.name.split(/\s*\/\s*/);
  const name = row.name;
  const formationType = /^Profesorado/i.test(name)
    ? 'profesorado'
    : /^Tecnicatura Universitaria/i.test(name)
      ? 'tecnicatura-universitaria'
      : 'tecnicatura-superior';
  const level = /^Tecnicatura Universitaria|^Profesorado Universitario/i.test(name)
    ? 'universitario'
    : formationType === 'tecnicatura-superior'
      ? 'superior-no-universitario'
      : 'superior-no-universitario';

  const baseId = slugify(
    `${row.institution.id}-${row.institution.unit ? `${row.institution.unit}-` : ''}${name}`,
  );
  const id = ensureUniqueId(baseId, usedCareerIds);
  const source = row.source;

  const career = {
    id,
    institution: row.institution.id,
    unit: row.institution.unit,
    name,
    title: name,
    level,
    formationType,
    area: parseArea(name),
    tags: [],
    durationMonths: null,
    intermediateTitles: [],
    admissionRequirements: null,
    curriculumUrl: null,
    sources: source ? [source] : [],
    verifiedAt: VERIFIED_AT,
    verificationStatus,
    notes: row.situation,
    offerings: row.locations.map((locationId, index) => ({
      id: `${id}-${locationId}${index > 0 ? `-${index + 1}` : ''}`,
      location: locationId,
      campus: null,
      modality: 'sin-datos',
      offerStatus: isDiscontinued ? 'discontinuada' : 'vigente',
      admissionStatus: isDiscontinued ? 'sin-convocatoria' : 'sin-datos',
      admissionYear: null,
      durationMonths: null,
      sources: source ? [source] : [],
      verifiedAt: VERIFIED_AT,
      statusNote: row.situation,
      notes: null,
    })),
    _management: INSTITUTIONS[row.institution.id].management,
    _section: 'pendientes',
  };

  careersByKey.set(`${career.institution}|${career.unit ?? ''}|${career.name}`, career);
}

// ---------------------------------------------------------------------------
// Salida
// ---------------------------------------------------------------------------

const allCareers = [...careersByKey.values()].sort((a, b) =>
  normalizeText(a.name).localeCompare(normalizeText(b.name), 'es'),
);

const locationIds = new Set(Object.keys(LOCATIONS));

for (const career of allCareers) {
  for (const offering of career.offerings) locationIds.add(offering.location);

  const { id, _management, _section, ...output } = career;
  writeJson(`src/data/careers/${career.id}.json`, output);
}

const institutionsOutput = [];
for (const [id, definition] of Object.entries(INSTITUTIONS)) {
  const careers = allCareers.filter((career) => career.institution === id);
  const locations = new Set(definition.locations);
  for (const career of careers) {
    for (const offering of career.offerings) locations.add(offering.location);
  }

  institutionsOutput.push({
    id,
    ...definition,
    locations: [...locations].sort((a, b) => LOCATIONS[a].name.localeCompare(LOCATIONS[b].name, 'es')),
    sources: mergeSources(definition.sources ?? []),
    verifiedAt: VERIFIED_AT,
  });
}

for (const institution of institutionsOutput) {
  const { id, ...output } = institution;
  writeJson(`src/data/institutions/${id}.json`, output);
}

writeJson(
  'src/data/locations.json',
  [...locationIds]
    .map((id) => ({
      id,
      name: LOCATIONS[id].name,
      department: LOCATIONS[id].department,
      province: 'Misiones',
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es')),
);

// Limpiar archivos de una migración anterior que ya no existan.
for (const directory of ['src/data/careers', 'src/data/institutions']) {
  const absolute = path.join(ROOT, directory);
  if (!fs.existsSync(absolute)) continue;
  const valid = new Set(
    directory.endsWith('careers')
      ? allCareers.map((career) => `${career.id}.json`)
      : institutionsOutput.map((institution) => `${institution.id}.json`),
  );
  for (const file of fs.readdirSync(absolute)) {
    if (file.endsWith('.json') && !valid.has(file)) fs.unlinkSync(path.join(absolute, file));
  }
}

console.log(
  `Migración completa: ${allCareers.length} carreras, ${institutionsOutput.length} instituciones, ${locationIds.size} localidades.`,
);
console.log(
  `Ofertas: ${allCareers.reduce((total, career) => total + career.offerings.length, 0)}. ` +
    `Publicables: ${
      allCareers.filter(
        (career) =>
          career.verificationStatus !== 'pendiente' &&
          career.offerings.some((offering) => offering.offerStatus === 'vigente'),
      ).length
    }.`,
);
