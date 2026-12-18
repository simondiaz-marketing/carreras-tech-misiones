import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  careerIdFor,
  createStore,
  deriveStatus,
  offeringIdFor,
  slugify,
} from '../scripts/admin-lib.mjs';

test('slugify quita acentos y normaliza guiones', () => {
  assert.equal(
    slugify('Tecnicatura Superior en Programación y Análisis de Sistemas'),
    'tecnicatura-superior-en-programacion-y-analisis-de-sistemas',
  );
  assert.equal(slugify('  ITEC Nº 1 — Sede Posadas '), 'itec-n-1-sede-posadas');
  assert.equal(slugify(''), '');
});

test('los ids siguen la convención del catálogo', () => {
  assert.equal(
    careerIdFor({ institution: 'unam', unit: 'fio', name: 'Ingeniería en Computación' }),
    'unam-fio-ingenieria-en-computacion',
  );
  assert.equal(
    offeringIdFor('unam-fio-ingenieria-en-computacion', 'obera'),
    'unam-fio-ingenieria-en-computacion-obera',
  );
});

test('deriveStatus replica el criterio de publicación', () => {
  const base = { verificationStatus: 'parcial', offerings: [{ offerStatus: 'vigente' }] };
  assert.equal(deriveStatus(base), 'publica');
  assert.equal(deriveStatus({ ...base, verificationStatus: 'pendiente' }), 'pendiente');
  assert.equal(
    deriveStatus({ ...base, offerings: [{ offerStatus: 'discontinuada' }] }),
    'discontinuada',
  );
  assert.equal(deriveStatus({ ...base, offerings: [] }), 'sin-publicar');
});

const makeStore = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-lib-test-'));
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(path.join(dataDir, 'careers'), { recursive: true });
  fs.mkdirSync(path.join(dataDir, 'institutions'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'locations.json'), '[]\n');
  fs.writeFileSync(path.join(dataDir, 'categories.json'), '[]\n');
  return { root, store: createStore(dataDir) };
};

const location = { id: 'posadas', name: 'Posadas', department: 'Capital' };
const institution = {
  name: 'Instituto de Ejemplo',
  shortName: 'IDE',
  type: 'instituto-superior',
  management: 'publica',
  website: 'https://ejemplo.edu.ar/',
  locations: ['posadas'],
  units: [{ id: 'sede-central', name: 'Sede Central', website: null }],
  sources: [{ url: 'https://ejemplo.edu.ar/', label: 'IDE', type: 'oficial', scope: 'institucion' }],
  notes: null,
  verifiedAt: '2026-12-17',
};
const career = {
  institution: 'ide',
  unit: 'sede-central',
  name: 'Tecnicatura Superior en Programación',
  title: 'Técnico Superior en Programación',
  level: 'superior-no-universitario',
  formationType: 'tecnicatura-superior',
  area: 'programacion',
  tags: ['software'],
  durationMonths: 36,
  intermediateTitles: [],
  admissionRequirements: null,
  curriculumUrl: null,
  sources: [{ url: 'https://ejemplo.edu.ar/', label: 'IDE', type: 'oficial', scope: 'carrera' }],
  verifiedAt: '2026-12-17',
  verificationStatus: 'verificado',
  notes: null,
  offerings: [
    {
      id: '',
      location: 'posadas',
      campus: '',
      modality: 'presencial',
      offerStatus: 'vigente',
      admissionStatus: 'abierta',
      admissionYear: '2027',
      durationMonths: '',
      sources: [],
      verifiedAt: '2026-12-17',
      statusNote: null,
      notes: null,
    },
  ],
};

test('CRUD con control de referencias y rollback por snapshot', () => {
  const { root, store } = makeStore();
  try {
    assert.equal(store.create('locations', null, location).id, 'posadas');
    assert.equal(store.create('institutions', 'ide', institution).id, 'ide');
    assert.equal(
      store.create('categories', null, {
        name: 'Programación',
        accent: '#9cb8f0',
        soft: 'rgba(156, 184, 240, 0.16)',
      }).id,
      'programacion',
    );
    const created = store.create('careers', null, career);
    assert.equal(created.id, 'ide-sede-central-tecnicatura-superior-en-programacion');
    // La normalización convierte vacíos en null y strings numéricos en enteros.
    assert.equal(created.data.offerings[0].campus, null);
    assert.equal(created.data.offerings[0].admissionYear, 2027);
    // Sin id cargado, la oferta se genera con la convención del catálogo.
    assert.equal(
      created.data.offerings[0].id,
      'ide-sede-central-tecnicatura-superior-en-programacion-posadas',
    );

    // Resúmenes para la UI.
    assert.equal(store.listCareers()[0].status, 'publica');
    assert.equal(store.listInstitutions()[0].careersCount, 1);
    assert.equal(store.listLocations()[0].offeringsCount, 1);
    assert.equal(store.listCategories()[0].careersCount, 1);
    assert.equal(store.listCategories()[0].publishedCount, 1);

    // Borrados bloqueados mientras haya referencias.
    assert.throws(() => store.remove('categories', 'programacion'), /todavía tiene 1 carrera/);
    assert.throws(() => store.update('categories', 'programacion', { id: 'otro', name: 'Otro' }), /no se puede cambiar/);
    assert.throws(() => store.remove('institutions', 'ide'), /todavía tiene 1 carrera/);
    assert.throws(() => store.remove('locations', 'posadas'), /No se puede borrar la localidad/);
    assert.throws(
      () => store.update('institutions', 'ide', { ...institution, units: [] }),
      /No se puede quitar la unidad/,
    );

    // Snapshot + restore deshace una escritura (base del rollback del servidor).
    const snap = store.snapshot();
    store.remove('careers', created.id);
    assert.equal(store.listCareers().length, 0);
    store.restore(snap);
    assert.equal(store.listCareers().length, 1);

    // Con la carrera fuera, se puede borrar la institución y luego la localidad.
    store.remove('careers', created.id);
    store.remove('institutions', 'ide');
    store.remove('locations', 'posadas');
    assert.equal(store.listLocations().length, 0);

    // La categoría también queda libre al no tener carreras.
    const renamed = store.update('categories', 'programacion', {
      name: 'Programación y Software',
      accent: '#9cb8f0',
      soft: 'rgba(156, 184, 240, 0.16)',
    });
    assert.equal(renamed.data.name, 'Programación y Software');
    store.remove('categories', 'programacion');
    assert.equal(store.listCategories().length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
