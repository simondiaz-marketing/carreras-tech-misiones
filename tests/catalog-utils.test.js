import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOfferingSearchText, resolveAdmissionStatus } from '../src/lib/catalog-utils.js';

test('la búsqueda de cada oferta solo incluye su propia localidad', () => {
  const careerSearchText = 'tecnicatura redes instituto';
  const posadas = buildOfferingSearchText(careerSearchText, {
    locationName: 'Posadas',
    locationDepartment: 'Capital',
    modalityLabel: 'Presencial',
  });
  const obera = buildOfferingSearchText(careerSearchText, {
    locationName: 'Oberá',
    locationDepartment: 'Oberá',
    modalityLabel: 'Presencial',
  });

  assert.match(obera, /obera/);
  assert.doesNotMatch(obera, /posadas/);
  assert.match(posadas, /posadas/);
  assert.doesNotMatch(posadas, /obera/);
});

test('una convocatoria anunciada pasa a abierta en su fecha de inicio', () => {
  assert.equal(
    resolveAdmissionStatus(
      { status: 'anunciada', opensAt: '2027-01-10', verifiedAt: '2026-12-14' },
      '2027-01-10',
    ),
    'abierta',
  );
});

test('una convocatoria cerrada deja de mostrarse como abierta tras la fecha de cierre', () => {
  const offering = {
    status: 'abierta',
    closesAt: '2027-02-01',
    verifiedAt: '2027-01-20',
  };

  assert.equal(resolveAdmissionStatus(offering, '2027-02-01'), 'abierta');
  assert.equal(resolveAdmissionStatus(offering, '2027-02-02'), 'sin-convocatoria');
});

test('una inscripción sin fecha de cierre queda como sin datos tras 30 días sin revisión', () => {
  const offering = {
    status: 'abierta',
    verifiedAt: '2026-12-01',
  };

  assert.equal(resolveAdmissionStatus(offering, '2026-12-31'), 'abierta');
  assert.equal(resolveAdmissionStatus(offering, '2027-01-01'), 'sin-datos');
});
