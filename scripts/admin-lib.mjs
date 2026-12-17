/**
 * Lógica de datos del panel local de gestión (`npm run admin`).
 *
 * Centraliza lectura/escritura de los JSON del catálogo, normalización de
 * formularios, control de referencias y snapshots para rollback. La
 * validación estructural completa sigue siendo `scripts/validate-data.mjs`
 * (la invoca el servidor después de cada escritura). Este módulo es puro
 * respecto de HTTP: el servidor solo lo expone por la red local.
 */
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------------------------------
// Utilidades puras
// ---------------------------------------------------------------------------

export const slugify = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const isValidId = (id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? '');

/** Convención del repo: `<institución>[-<unidad>]-<slug de la carrera>`. */
export const careerIdFor = ({ institution, unit, name }) =>
  slugify([institution, unit, name].filter(Boolean).join(' '));

/** Convención del repo: `<id de carrera>-<localidad>`. */
export const offeringIdFor = (careerId, location) => `${careerId}-${location}`;

/** Replica el criterio de publicación de `src/lib/catalog.js`. */
export const deriveStatus = (career) => {
  if (career.verificationStatus === 'pendiente') return 'pendiente';
  const offerings = career.offerings ?? [];
  if (offerings.length > 0 && offerings.every((o) => o.offerStatus === 'discontinuada')) {
    return 'discontinuada';
  }
  if (!offerings.some((o) => o.offerStatus === 'vigente')) return 'sin-publicar';
  return 'publica';
};

const fail = (status, message, details) => {
  const error = new Error(message);
  error.status = status;
  if (details !== undefined) error.details = details;
  throw error;
};

const trim = (value) => (value == null ? '' : String(value).trim());
const trimOrNull = (value) => {
  const text = trim(value);
  return text ? text : null;
};
const intOrNull = (value) => {
  if (value == null || value === '') return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? null : parsed;
};
const stringList = (value) =>
  (Array.isArray(value) ? value : []).map((item) => trim(item)).filter(Boolean);

const normalizeSource = (source, fallbackScope) => {
  if (!source || (!trim(source.url) && !trim(source.label))) return null;
  return {
    url: trim(source.url),
    label: trim(source.label),
    type: trim(source.type) || 'oficial',
    scope: trim(source.scope) || fallbackScope,
  };
};
const normalizeSources = (sources, fallbackScope) =>
  (Array.isArray(sources) ? sources : [])
    .map((source) => normalizeSource(source, fallbackScope))
    .filter(Boolean);

const normalizeUnit = (unit) => {
  if (!unit || (!trim(unit.id) && !trim(unit.name))) return null;
  return { id: trim(unit.id), name: trim(unit.name), website: trimOrNull(unit.website) };
};

const normalizeOffering = (offering = {}) => {
  const normalized = {
    id: trim(offering.id),
    location: trim(offering.location),
    campus: trimOrNull(offering.campus),
    modality: trim(offering.modality) || 'sin-datos',
    offerStatus: trim(offering.offerStatus) || 'vigente',
    admissionStatus: trim(offering.admissionStatus) || 'sin-datos',
    admissionYear: intOrNull(offering.admissionYear),
  };
  // Opcionales: se omiten si no hay fecha cargada (convención del repo).
  if (trimOrNull(offering.admissionOpensAt)) normalized.admissionOpensAt = trim(offering.admissionOpensAt);
  if (trimOrNull(offering.admissionClosesAt)) normalized.admissionClosesAt = trim(offering.admissionClosesAt);
  normalized.durationMonths = intOrNull(offering.durationMonths);
  normalized.sources = normalizeSources(offering.sources, 'carrera');
  normalized.verifiedAt = trim(offering.verifiedAt);
  normalized.statusNote = trimOrNull(offering.statusNote);
  normalized.notes = trimOrNull(offering.notes);
  return normalized;
};

export const normalizeCareer = (data = {}) => ({
  institution: trim(data.institution),
  unit: trimOrNull(data.unit),
  name: trim(data.name),
  title: trim(data.title),
  level: trim(data.level),
  formationType: trim(data.formationType),
  area: trim(data.area),
  tags: stringList(data.tags),
  durationMonths: intOrNull(data.durationMonths),
  intermediateTitles: (Array.isArray(data.intermediateTitles) ? data.intermediateTitles : [])
    .filter((item) => item && (trim(item.name) || intOrNull(item.durationMonths) != null))
    .map((item) => ({ name: trim(item.name), durationMonths: intOrNull(item.durationMonths) })),
  admissionRequirements: trimOrNull(data.admissionRequirements),
  curriculumUrl: trimOrNull(data.curriculumUrl),
  sources: normalizeSources(data.sources, 'carrera'),
  verifiedAt: trim(data.verifiedAt),
  verificationStatus: trim(data.verificationStatus) || 'parcial',
  notes: trimOrNull(data.notes),
  offerings: (Array.isArray(data.offerings) ? data.offerings : []).map(normalizeOffering),
});

export const normalizeInstitution = (data = {}) => ({
  name: trim(data.name),
  shortName: trim(data.shortName),
  type: trim(data.type),
  management: trim(data.management),
  website: trimOrNull(data.website),
  locations: stringList(data.locations),
  units: (Array.isArray(data.units) ? data.units : []).map(normalizeUnit).filter(Boolean),
  sources: normalizeSources(data.sources, 'institucion'),
  notes: trimOrNull(data.notes),
  verifiedAt: trim(data.verifiedAt),
});

export const normalizeLocation = (data = {}) => ({
  id: trim(data.id),
  name: trim(data.name),
  department: trim(data.department),
  province: 'Misiones',
});

const NORMALIZERS = {
  careers: normalizeCareer,
  institutions: normalizeInstitution,
  locations: normalizeLocation,
};

// ---------------------------------------------------------------------------
// Store sobre el directorio de datos (testeable con un directorio temporal)
// ---------------------------------------------------------------------------

export const createStore = (dataDir) => {
  const careersDir = path.join(dataDir, 'careers');
  const institutionsDir = path.join(dataDir, 'institutions');
  const locationsFile = path.join(dataDir, 'locations.json');
  const byKindDir = { careers: careersDir, institutions: institutionsDir };

  const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const writeJsonAtomic = (file, data) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
    fs.renameSync(tmp, file);
  };

  const listEntries = (dir) =>
    fs
      .readdirSync(dir)
      .filter((file) => file.endsWith('.json'))
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((file) => ({ id: file.replace(/\.json$/, ''), file, data: readJson(path.join(dir, file)) }));

  const readLocations = () => readJson(locationsFile);
  const writeLocations = (locations) =>
    writeJsonAtomic(
      locationsFile,
      [...locations].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    );

  const kindDir = (kind) => byKindDir[kind];
  const fileFor = (kind, id) => path.join(kindDir(kind), `${id}.json`);

  const assertValidId = (id) => {
    if (!isValidId(id)) fail(400, `Id inválido: "${id}". Usá minúsculas, números y guiones.`);
  };

  /** Referencias entrantes: quién apunta a este elemento (para bloquear borrados). */
  const references = (kind, id) => {
    assertValidId(id);
    const careers = listEntries(careersDir);
    if (kind === 'institutions') {
      return { careers: careers.filter((c) => c.data.institution === id).map((c) => c.id) };
    }
    if (kind === 'locations') {
      return {
        institutions: listEntries(institutionsDir)
          .filter((i) => (i.data.locations ?? []).includes(id))
          .map((i) => i.id),
        careers: careers.flatMap((c) =>
          (c.data.offerings ?? [])
            .filter((o) => o.location === id)
            .map((o) => ({ careerId: c.id, offeringId: o.id })),
        ),
      };
    }
    return {};
  };

  const unitReferences = (institutionId, unitId) =>
    listEntries(careersDir)
      .filter((c) => c.data.institution === institutionId && c.data.unit === unitId)
      .map((c) => c.id);

  /** Ofertas sin id (altas desde el panel): se genera `<carrera>-<localidad>`. */
  const fillOfferingIds = (data, careerId) => {
    if (!Array.isArray(data.offerings)) return data;
    data.offerings = data.offerings.map((offering) => ({
      ...offering,
      id: offering.id || offeringIdFor(careerId, offering.location),
    }));
    return data;
  };

  const generateId = (kind, data) => {
    if (kind === 'careers') return careerIdFor(data);
    if (kind === 'institutions') return slugify(data.shortName) || slugify(data.name);
    return slugify(data.id || data.name);
  };

  const create = (kind, id, rawData) => {
    const data = NORMALIZERS[kind](rawData);
    const finalId = trim(id) || generateId(kind, data);
    assertValidId(finalId);
    if (kind === 'locations') {
      const locations = readLocations();
      if (locations.some((location) => location.id === finalId)) {
        fail(409, `Ya existe una localidad con id "${finalId}".`);
      }
      locations.push({ ...data, id: finalId });
      writeLocations(locations);
      return { id: finalId, data: { ...data, id: finalId } };
    }
    const file = fileFor(kind, finalId);
    if (fs.existsSync(file)) fail(409, `Ya existe un elemento con id "${finalId}".`);
    if (kind === 'careers') fillOfferingIds(data, finalId);
    writeJsonAtomic(file, data);
    return { id: finalId, data };
  };

  const update = (kind, id, rawData) => {
    assertValidId(id);
    if (kind === 'locations') {
      if (trim(rawData?.id) && trim(rawData.id) !== id) {
        fail(400, 'El id de una localidad no se puede cambiar porque otras fichas lo referencian.');
      }
      const data = NORMALIZERS.locations({ ...rawData, id });
      const locations = readLocations();
      const index = locations.findIndex((location) => location.id === id);
      if (index === -1) fail(404, `Localidad inexistente: ${id}`);
      locations[index] = data;
      writeLocations(locations);
      return { id, data };
    }
    const file = fileFor(kind, id);
    if (!fs.existsSync(file)) fail(404, `Elemento inexistente: ${id}`);
    const data = NORMALIZERS[kind](rawData);
    if (kind === 'institutions') {
      const current = readJson(file);
      const keptUnitIds = new Set(data.units.map((unit) => unit.id));
      const removedUnits = (current.units ?? []).filter((unit) => !keptUnitIds.has(unit.id));
      for (const unit of removedUnits) {
        const referring = unitReferences(id, unit.id);
        if (referring.length > 0) {
          fail(
            409,
            `No se puede quitar la unidad "${unit.id}" porque la usan estas carreras: ${referring.join(', ')}.`,
          );
        }
      }
    }
    if (kind === 'careers') fillOfferingIds(data, id);
    writeJsonAtomic(file, data);
    return { id, data };
  };

  const remove = (kind, id) => {
    assertValidId(id);
    if (kind === 'locations') {
      const refs = references(kind, id);
      const total = refs.institutions.length + refs.careers.length;
      if (total > 0) {
        fail(
          409,
          `No se puede borrar la localidad "${id}": la usan ${refs.institutions.length} institución(es) y ${refs.careers.length} oferta(s).`,
          refs,
        );
      }
      const locations = readLocations().filter((location) => location.id !== id);
      if (locations.length === readLocations().length) fail(404, `Localidad inexistente: ${id}`);
      writeLocations(locations);
      return { id };
    }
    const refs = references(kind, id);
    if (refs.careers?.length > 0) {
      fail(
        409,
        `No se puede borrar la institución "${id}": todavía tiene ${refs.careers.length} carrera(s): ${refs.careers.join(', ')}.`,
        refs,
      );
    }
    const file = fileFor(kind, id);
    if (!fs.existsSync(file)) fail(404, `Elemento inexistente: ${id}`);
    fs.unlinkSync(file);
    return { id };
  };

  const get = (kind, id) => {
    assertValidId(id);
    if (kind === 'locations') {
      const found = readLocations().find((location) => location.id === id);
      if (!found) fail(404, `Localidad inexistente: ${id}`);
      return { id, data: found };
    }
    const file = fileFor(kind, id);
    if (!fs.existsSync(file)) fail(404, `Elemento inexistente: ${id}`);
    return { id, data: readJson(file) };
  };

  // --- Listados con resúmenes para la UI -----------------------------------
  const listCareers = () => {
    const institutions = new Map(listEntries(institutionsDir).map((e) => [e.id, e.data]));
    const locations = new Map(readLocations().map((l) => [l.id, l]));
    return listEntries(careersDir)
      .map((entry) => {
        const career = entry.data;
        const institution = institutions.get(career.institution);
        return {
          id: entry.id,
          name: career.name,
          title: career.title,
          institutionId: career.institution,
          institutionShortName: institution?.shortName ?? career.institution,
          unit: career.unit,
          area: career.area,
          formationType: career.formationType,
          verificationStatus: career.verificationStatus,
          status: deriveStatus(career),
          offeringsCount: career.offerings?.length ?? 0,
          locations: [...new Set((career.offerings ?? []).map((o) => o.location))]
            .map((locId) => locations.get(locId)?.name ?? locId),
          verifiedAt: career.verifiedAt,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  };

  const listInstitutions = () => {
    const locations = new Map(readLocations().map((l) => [l.id, l]));
    const careers = listEntries(careersDir);
    return listEntries(institutionsDir)
      .map((entry) => ({
        id: entry.id,
        name: entry.data.name,
        shortName: entry.data.shortName,
        type: entry.data.type,
        management: entry.data.management,
        locations: (entry.data.locations ?? []).map((locId) => locations.get(locId)?.name ?? locId),
        unitsCount: entry.data.units?.length ?? 0,
        careersCount: careers.filter((c) => c.data.institution === entry.id).length,
        verifiedAt: entry.data.verifiedAt,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  };

  const listLocations = () => {
    const institutions = listEntries(institutionsDir);
    const careers = listEntries(careersDir);
    return readLocations()
      .map((location) => ({
        ...location,
        institutionsCount: institutions.filter((i) => (i.data.locations ?? []).includes(location.id)).length,
        offeringsCount: careers.reduce(
          (count, c) => count + (c.data.offerings ?? []).filter((o) => o.location === location.id).length,
          0,
        ),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  };

  const institutionsForSelect = () =>
    listEntries(institutionsDir).map((entry) => ({
      id: entry.id,
      name: entry.data.name,
      shortName: entry.data.shortName,
      units: entry.data.units ?? [],
    }));

  // --- Snapshot / rollback (el servidor valida tras cada escritura) -------
  const snapshot = () => ({
    careers: new Map(
      fs.readdirSync(careersDir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => [f, fs.readFileSync(path.join(careersDir, f), 'utf8')]),
    ),
    institutions: new Map(
      fs.readdirSync(institutionsDir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => [f, fs.readFileSync(path.join(institutionsDir, f), 'utf8')]),
    ),
    locations: fs.readFileSync(locationsFile, 'utf8'),
  });

  const restore = (snap) => {
    const restoreDir = (dir, files) => {
      for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
        if (!files.has(file)) fs.unlinkSync(path.join(dir, file));
      }
      for (const [file, content] of files) fs.writeFileSync(path.join(dir, file), content);
    };
    restoreDir(careersDir, snap.careers);
    restoreDir(institutionsDir, snap.institutions);
    fs.writeFileSync(locationsFile, snap.locations);
  };

  return {
    create,
    update,
    remove,
    get,
    references,
    listCareers,
    listInstitutions,
    listLocations,
    institutionsForSelect,
    snapshot,
    restore,
  };
};
