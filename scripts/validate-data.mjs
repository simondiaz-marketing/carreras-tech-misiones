/**
 * Validación de integridad del catálogo.
 *
 * Astro valida la forma de cada archivo con Zod durante el build. Este script
 * agrega las reglas que ningún schema puede verificar solo: referencias entre
 * archivos, duplicados, fuentes y coherencia editorial.
 *
 * Uso: npm run validate
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  admissionStatusIds,
  formationTypeIds,
  institutionTypeIds,
  levelIds,
  managementIds,
  modalityIds,
  offerStatusIds,
  sourceTypeIds,
  verificationStatusIds,
} from '../src/lib/constants.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAREERS_DIR = path.join(ROOT, 'src/data/careers');
const INSTITUTIONS_DIR = path.join(ROOT, 'src/data/institutions');
const LOCATIONS_FILE = path.join(ROOT, 'src/data/locations.json');
const CATEGORIES_FILE = path.join(ROOT, 'src/data/categories.json');

const errors = [];
const warnings = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const listJson = (directory) =>
  fs
    .readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .map((file) => ({ file, data: readJson(path.join(directory, file)) }));

const careers = listJson(CAREERS_DIR);
const institutions = listJson(INSTITUTIONS_DIR);
const locations = readJson(LOCATIONS_FILE);
const categories = readJson(CATEGORIES_FILE);

const institutionById = new Map(institutions.map(({ file, data }) => [file.replace(/\.json$/, ''), data]));
const locationById = new Map(locations.map((location) => [location.id, location]));
const categoryIds = new Set(
  (Array.isArray(categories) ? categories : []).map((category) => category?.id),
);
const careerIdByFile = new Map(careers.map(({ file }) => [file, file.replace(/\.json$/, '')]));

const offeringIds = new Map();
const careerKeys = new Map();
const sourceUrls = new Set();

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const isIsoDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const enums = {
  level: new Set(levelIds),
  formationType: new Set(formationTypeIds),
  area: categoryIds,
  modality: new Set(modalityIds),
  offerStatus: new Set(offerStatusIds),
  admissionStatus: new Set(admissionStatusIds),
  verificationStatus: new Set(verificationStatusIds),
  institutionType: new Set(institutionTypeIds),
  management: new Set(managementIds),
  sourceType: new Set(sourceTypeIds),
};

const checkSources = (sources, context, { required }) => {
  if (!Array.isArray(sources) || sources.length === 0) {
    if (required) fail(`${context}: falta al menos una fuente`);
    return;
  }
  for (const source of sources) {
    if (!source?.url || !isHttpUrl(source.url)) fail(`${context}: URL de fuente inválida (${source?.url})`);
    if (!source?.label) fail(`${context}: fuente sin etiqueta`);
    if (!enums.sourceType.has(source?.type)) fail(`${context}: tipo de fuente inválido (${source?.type})`);
    if (source?.url) sourceUrls.add(source.url);
  }
};

for (const { file, data: career } of careers) {
  const id = careerIdByFile.get(file);
  const context = `carrera ${id}`;

  if (!career.name || !career.title) fail(`${context}: nombre o título vacío`);
  if (!institutionById.has(career.institution)) {
    fail(`${context}: institución inexistente "${career.institution}"`);
    continue;
  }

  const institution = institutionById.get(career.institution);
  if (career.unit && !institution.units?.some((unit) => unit.id === career.unit)) {
    fail(`${context}: unidad inexistente "${career.unit}" en ${career.institution}`);
  }

  if (!enums.level.has(career.level)) fail(`${context}: nivel inválido "${career.level}"`);
  if (!enums.formationType.has(career.formationType)) {
    fail(`${context}: tipo de formación inválido "${career.formationType}"`);
  }
  if (!enums.area.has(career.area)) fail(`${context}: área inválida "${career.area}"`);
  if (!enums.verificationStatus.has(career.verificationStatus)) {
    fail(`${context}: estado de verificación inválido "${career.verificationStatus}"`);
  }
  if (!isIsoDate(career.verifiedAt)) fail(`${context}: verifiedAt inválido "${career.verifiedAt}"`);
  if (career.durationMonths !== null && (!Number.isInteger(career.durationMonths) || career.durationMonths < 6)) {
    fail(`${context}: duración inválida "${career.durationMonths}"`);
  }

  checkSources(career.sources, context, { required: true });

  if (career.verificationStatus === 'verificado' && !career.sources.some((source) => source.type === 'oficial')) {
    fail(`${context}: marcada como verificada pero no tiene fuente oficial`);
  }
  if (career.verificationStatus === 'pendiente' && !career.notes) {
    fail(`${context}: pendiente de verificación sin nota explicativa`);
  }

  const careerKey = `${career.institution}|${career.unit ?? ''}|${career.name}`;
  if (careerKeys.has(careerKey)) {
    fail(`${context}: posible duplicado de "${careerKeys.get(careerKey)}"`);
  } else {
    careerKeys.set(careerKey, id);
  }

  if (!Array.isArray(career.offerings) || career.offerings.length === 0) {
    fail(`${context}: no tiene ofertas`);
    continue;
  }

  for (const offering of career.offerings) {
    const offeringContext = `${context} / oferta ${offering.id}`;
    if (!offering.id) fail(`${offeringContext}: falta id`);
    if (offeringIds.has(offering.id)) {
      fail(`${offeringContext}: id de oferta repetido (también en ${offeringIds.get(offering.id)})`);
    } else {
      offeringIds.set(offering.id, id);
    }
    if (!locationById.has(offering.location)) {
      fail(`${offeringContext}: localidad inexistente "${offering.location}"`);
    }
    if (!enums.modality.has(offering.modality)) fail(`${offeringContext}: modalidad inválida`);
    if (!enums.offerStatus.has(offering.offerStatus)) fail(`${offeringContext}: estado de oferta inválido`);
    if (!enums.admissionStatus.has(offering.admissionStatus)) {
      fail(`${offeringContext}: estado de inscripción inválido`);
    }
    if (
      offering.admissionYear !== null &&
      (!Number.isInteger(offering.admissionYear) || offering.admissionYear < 2020 || offering.admissionYear > 2100)
    ) {
      fail(`${offeringContext}: año de inscripción inválido`);
    }
    for (const field of ['admissionOpensAt', 'admissionClosesAt']) {
      if (offering[field] != null && !isIsoDate(offering[field])) {
        fail(`${offeringContext}: ${field} inválida "${offering[field]}"`);
      }
    }
    if (
      isIsoDate(offering.admissionOpensAt) &&
      isIsoDate(offering.admissionClosesAt) &&
      offering.admissionOpensAt > offering.admissionClosesAt
    ) {
      fail(`${offeringContext}: la fecha de apertura es posterior al cierre`);
    }
    if (!isIsoDate(offering.verifiedAt)) fail(`${offeringContext}: verifiedAt inválido`);
    checkSources(offering.sources, offeringContext, { required: false });
  }
}

for (const { file, data: institution } of institutions) {
  const id = file.replace(/\.json$/, '');
  const context = `institución ${id}`;
  if (!institution.name || !institution.shortName) fail(`${context}: nombre o sigla vacío`);
  if (!enums.institutionType.has(institution.type)) fail(`${context}: tipo inválido`);
  if (!enums.management.has(institution.management)) fail(`${context}: gestión inválida`);
  if (!isIsoDate(institution.verifiedAt)) fail(`${context}: verifiedAt inválido`);
  if (!Array.isArray(institution.locations) || institution.locations.length === 0) {
    fail(`${context}: sin localidades`);
  }
  for (const location of institution.locations ?? []) {
    if (!locationById.has(location)) fail(`${context}: localidad inexistente "${location}"`);
  }
  for (const unit of institution.units ?? []) {
    if (!unit.id || !unit.name) fail(`${context}: unidad incompleta`);
  }
  checkSources(institution.sources, context, { required: true });
}

for (const location of locations) {
  if (!location.id || !location.name || !location.department) {
    fail(`localidad ${location.id ?? '(sin id)'}: datos incompletos`);
  }
  if (location.province !== 'Misiones') fail(`localidad ${location.id}: provincia inválida`);
}

if (!Array.isArray(categories) || categories.length === 0) {
  fail('categorías: el archivo debe ser una lista no vacía');
} else {
  const seen = new Set();
  for (const category of categories) {
    const id = category?.id;
    const context = `categoría ${id ?? '(sin id)'}`;
    if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail(`${context}: id inválido`);
    if (seen.has(id)) fail(`${context}: id repetido`);
    seen.add(id);
    if (!category?.name || !String(category.name).trim()) fail(`${context}: nombre vacío`);
    if (!category?.accent || !/^#[0-9a-fA-F]{6}$/.test(category.accent)) {
      fail(`${context}: color de acento inválido (usar #rrggbb)`);
    }
    if (!category?.soft || !String(category.soft).trim()) fail(`${context}: falta el color suave`);
  }
}

const published = careers.filter(
  ({ data }) =>
    data.verificationStatus !== 'pendiente' &&
    data.offerings.some((offering) => offering.offerStatus === 'vigente'),
);

const pending = careers.filter(({ data }) => data.verificationStatus === 'pendiente');
const discontinued = careers.filter(
  ({ data }) =>
    data.verificationStatus !== 'pendiente' &&
    data.offerings.every((offering) => offering.offerStatus === 'discontinuada'),
);

if (errors.length > 0) {
  console.error(`\n✖ Validación fallida: ${errors.length} error(es)\n`);
  for (const error of errors) console.error(`  - ${error}`);
  if (warnings.length > 0) {
    console.error(`\nAdvertencias: ${warnings.length}`);
    for (const warning of warnings) console.error(`  - ${warning}`);
  }
  process.exit(1);
}

console.log('\n✓ Catálogo válido');
console.log(`  Carreras: ${careers.length}`);
console.log(`  Ofertas: ${[...offeringIds.keys()].length}`);
console.log(`  Publicables: ${published.length}`);
console.log(`  En revisión: ${pending.length}`);
console.log(`  Discontinuadas: ${discontinued.length}`);
console.log(`  Instituciones: ${institutions.length}`);
console.log(`  Localidades: ${locations.length}`);
console.log(`  Categorías: ${Array.isArray(categories) ? categories.length : 0}`);
console.log(`  Fuentes únicas: ${sourceUrls.size}`);

if (warnings.length > 0) {
  console.log(`\nAdvertencias: ${warnings.length}`);
  for (const warning of warnings) console.log(`  - ${warning}`);
}
