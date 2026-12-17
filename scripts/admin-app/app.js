/* Panel local del catálogo: SPA mínima sin build. Consume la API de scripts/admin-server.mjs. */
'use strict';

const KINDS = {
  careers: { label: 'Carreras', singular: 'carrera', endpoint: 'careers' },
  institutions: { label: 'Instituciones', singular: 'institución', endpoint: 'institutions' },
  locations: { label: 'Localidades', singular: 'localidad', endpoint: 'locations' },
};
const STATUS_LABELS = {
  publica: 'Publicada',
  pendiente: 'Pendiente',
  discontinuada: 'Discontinuada',
  'sin-publicar': 'Sin oferta vigente',
};

const state = { kind: 'careers', lists: {}, editingId: null };
let meta = null;

const $ = (selector, root = document) => root.querySelector(selector);
const esc = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const normalizeSearch = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
const slugify = (text) =>
  normalizeSearch(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const today = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
const valueOrEmpty = (value) => (value == null ? '' : value);

const api = async (path, options = {}) => {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Error ${response.status}`);
    error.details = data.details;
    throw error;
  }
  return data;
};

const showMessage = (text, type = 'error') => {
  const box = $('#message');
  box.textContent = text;
  box.className = `message ${type}`;
  box.hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
const hideMessage = () => { $('#message').hidden = true; };

const formatDetails = (details) => {
  if (!details) return '';
  const parts = [];
  if (Array.isArray(details.careers) && details.careers.length)
    parts.push(`Carreras: ${details.careers.join(', ')}`);
  if (Array.isArray(details.institutions) && details.institutions.length)
    parts.push(`Instituciones: ${details.institutions.join(', ')}`);
  if (Array.isArray(details.offerings) && details.offerings.length)
    parts.push(`Ofertas: ${details.offerings.join(', ')}`);
  return parts.length ? `\n${parts.join('\n')}` : '';
};

// ---------------------------------------------------------------------------
// Construcción de campos
// ---------------------------------------------------------------------------

const optionsHtml = (entries, selected) =>
  entries.map(([value, label]) =>
    `<option value="${esc(value)}" ${String(value) === String(selected ?? '') ? 'selected' : ''}>${esc(label)}</option>`,
  ).join('');

const textField = (label, attr, value, { type = 'text', span = false, hint = '', placeholder = '', id = false } = {}) => `
  <div class="field ${span ? 'span2' : ''}">
    <label for="${id ? `f-${attr}` : ''}">${label}</label>
    <input ${id ? `id="f-${attr}"` : ''} data-f="${attr}" type="${type}" value="${esc(valueOrEmpty(value))}" placeholder="${esc(placeholder)}" />
    ${hint ? `<small>${hint}</small>` : ''}
  </div>`;

const selectField = (label, attr, entries, value, { span = false, id = false, emptyLabel = null } = {}) => `
  <div class="field ${span ? 'span2' : ''}">
    <label for="${id ? `f-${attr}` : ''}">${label}</label>
    <select ${id ? `id="f-${attr}"` : ''} data-f="${attr}">
      ${emptyLabel !== null ? `<option value="" ${!valueOrEmpty(value) ? 'selected' : ''}>${esc(emptyLabel)}</option>` : ''}
      ${optionsHtml(entries, value)}
    </select>
  </div>`;

const textareaField = (label, attr, value, { span = false, hint = '' } = {}) => `
  <div class="field ${span ? 'span2' : ''}">
    <label>${label}</label>
    <textarea data-f="${attr}">${esc(valueOrEmpty(value))}</textarea>
    ${hint ? `<small>${hint}</small>` : ''}
  </div>`;

const locationEntries = () => meta.locations.map((l) => [l.id, `${l.name}`]);

const sourceRowHtml = (source = {}) => `
  <div class="group-item source-row">
    <button type="button" class="remove small danger" data-remove>Quitar</button>
    <div class="grid">
      ${textField('URL de la fuente', 'url', source.url, { span: true, placeholder: 'https://…' })}
      ${textField('Etiqueta visible', 'label', source.label, { placeholder: 'Ej.: Sitio oficial' })}
      ${selectField('Tipo', 'type', Object.entries(meta.SOURCE_TYPES), source.type || 'oficial')}
      ${selectField('Alcance', 'scope', Object.entries(meta.SOURCE_SCOPES), source.scope || 'carrera')}
    </div>
  </div>`;

const sourcesGroupHtml = ({ title, containerId, sources, addLabel }) => `
  <div class="group">
    <h3>${title}</h3>
    <div id="${containerId}" class="repeater">${(sources?.length ? sources : []).map((s) => sourceRowHtml(s)).join('')}</div>
    <button type="button" data-add="source" data-target="${containerId}">${addLabel}</button>
  </div>`;

const emptySource = () => ({ url: '', label: '', type: 'oficial', scope: 'carrera' });

const offeringRowHtml = (offering = {}) => `
  <div class="group-item offering-row">
    <button type="button" class="remove small danger" data-remove>Quitar oferta</button>
    <div class="grid">
      ${textField('Id de la oferta', 'id', offering.id, { hint: 'Único en todo el catálogo. Convención: <carrera>-<localidad>.' })}
      ${selectField('Localidad', 'location', locationEntries(), offering.location || meta.locations[0]?.id)}
      ${textField('Sede / campus', 'campus', offering.campus, { placeholder: 'Opcional' })}
      ${selectField('Modalidad', 'modality', Object.entries(meta.MODALITIES), offering.modality || 'sin-datos')}
      ${selectField('Estado de la oferta', 'offerStatus', Object.entries(meta.OFFER_STATUSES), offering.offerStatus || 'vigente')}
      ${selectField('Inscripción', 'admissionStatus', Object.entries(meta.ADMISSION_STATUSES), offering.admissionStatus || 'sin-datos')}
      ${textField('Año de inscripción', 'admissionYear', offering.admissionYear, { type: 'number' })}
      ${textField('Duración (meses, si difiere)', 'durationMonths', offering.durationMonths, { type: 'number' })}
      ${textField('Inscripción abre', 'admissionOpensAt', offering.admissionOpensAt, { type: 'date' })}
      ${textField('Inscripción cierra', 'admissionClosesAt', offering.admissionClosesAt, { type: 'date' })}
      ${textField('Verificado el', 'verifiedAt', offering.verifiedAt || today(), { type: 'date' })}
      ${textField('Nota de estado', 'statusNote', offering.statusNote)}
      ${textareaField('Notas de la oferta', 'notes', offering.notes, { span: true })}
    </div>
    <div class="repeater offering-sources">
      ${(offering.sources ?? []).map((s) => sourceRowHtml({ ...s, scope: s.scope || 'carrera' })).join('')}
    </div>
    <button type="button" class="small" data-add="source" data-target="offering">+ Fuente de esta oferta</button>
  </div>`;

const unitRowHtml = (unit = {}) => `
  <div class="group-item unit-row">
    <button type="button" class="remove small danger" data-remove>Quitar</button>
    <div class="grid">
      ${textField('Id', 'id', unit.id, { placeholder: 'ej.: fceqyn' })}
      ${textField('Nombre', 'name', unit.name, { placeholder: 'Ej.: Facultad…' })}
      ${textField('Sitio web', 'website', unit.website, { span: true, placeholder: 'https://… (opcional)' })}
    </div>
  </div>`;

const titleRowHtml = (item = {}) => `
  <div class="group-item title-row">
    <button type="button" class="remove small danger" data-remove>Quitar</button>
    <div class="grid">
      ${textField('Título intermedio', 'name', item.name)}
      ${textField('Duración (meses)', 'durationMonths', item.durationMonths, { type: 'number' })}
    </div>
  </div>`;

const formActionsHtml = (submitLabel) => `
  <div class="form-actions">
    <button type="submit" class="primary">${submitLabel}</button>
    <button type="button" data-cancel>Cancelar</button>
  </div>`;

// ---------------------------------------------------------------------------
// Formularios por tipo
// ---------------------------------------------------------------------------

const unitOptionsHtml = (institutionId, selected = '') => {
  const institution = meta.institutions.find((i) => i.id === institutionId);
  const units = institution?.units ?? [];
  return `<option value="">Sin unidad</option>` +
    units.map((u) => `<option value="${esc(u.id)}" ${u.id === selected ? 'selected' : ''}>${esc(u.name)}</option>`).join('');
};

const careerFormHtml = (career, isNew) => `
  ${isNew ? textField('Id del archivo (URL)', 'id', '', { id: true, hint: 'Minúsculas, números y guiones. Se genera desde institución + nombre; podés ajustarlo.' }) : ''}
  <div class="grid">
    <div class="field">
      <label for="f-institution">Institución</label>
      <select id="f-institution" data-f="institution">
        ${meta.institutions.map((i) => `<option value="${esc(i.id)}" ${i.id === career.institution ? 'selected' : ''}>${esc(i.shortName)} — ${esc(i.name)}</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <label for="f-unit">Unidad académica</label>
      <select id="f-unit" data-f="unit">${unitOptionsHtml(career.institution || meta.institutions[0]?.id, career.unit || '')}</select>
    </div>
    ${textField('Nombre de la carrera', 'name', career.name, { id: true, span: true })}
    ${textField('Título que otorga', 'title', career.title, { id: true, span: true, placeholder: 'Ej.: Técnico/a Superior en…' })}
    ${selectField('Nivel', 'level', Object.entries(meta.LEVELS), career.level || 'superior-no-universitario', { id: true })}
    ${selectField('Tipo de formación', 'formationType', Object.entries(meta.FORMATION_TYPES), career.formationType || 'tecnicatura-superior', { id: true })}
    ${selectField('Área', 'area', Object.entries(meta.AREAS), career.area || 'informatica', { id: true })}
    ${textField('Duración (meses)', 'durationMonths', career.durationMonths, { id: true, type: 'number', hint: 'Vacío si no se informa.' })}
    ${selectField('Verificación', 'verificationStatus', Object.entries(meta.VERIFICATION_STATUSES), career.verificationStatus || 'parcial', { id: true })}
    ${textField('Verificada el', 'verifiedAt', career.verifiedAt || today(), { id: true, type: 'date' })}
    ${textField('Etiquetas (tags)', 'tags', (career.tags ?? []).join(', '), { id: true, span: true, hint: 'Separadas por comas. Ayudan a la búsqueda.' })}
    ${textareaField('Requisitos de admisión', 'admissionRequirements', career.admissionRequirements, { span: true })}
    ${textField('URL del plan de estudios', 'curriculumUrl', career.curriculumUrl, { id: true, span: true, placeholder: 'https://… (opcional)' })}
    ${textareaField('Notas', 'notes', career.notes, { span: true, hint: 'Obligatorias si la verificación es «pendiente».' })}
  </div>
  <div id="f-notes-bridge" hidden></div>
  ${sourcesGroupHtml({ title: 'Fuentes de la carrera', containerId: 'career-sources', sources: career.sources?.length ? career.sources : [emptySource()], addLabel: '+ Agregar fuente' })}
  <div class="group">
    <h3>Ofertas (sede + modalidad + inscripción)</h3>
    <div id="offerings" class="repeater">${(career.offerings?.length ? career.offerings : [{}]).map((o) => offeringRowHtml(o)).join('')}</div>
    <button type="button" data-add="offering">+ Agregar oferta</button>
  </div>
  <div class="group">
    <h3>Títulos intermedios</h3>
    <div id="intermediate-titles" class="repeater">${(career.intermediateTitles ?? []).map((t) => titleRowHtml(t)).join('')}</div>
    <button type="button" data-add="title">+ Agregar título intermedio</button>
  </div>
  ${formActionsHtml(isNew ? 'Crear carrera' : 'Guardar cambios')}
`;

const institutionFormHtml = (institution, isNew) => `
  ${isNew ? textField('Id del archivo (URL)', 'id', '', { id: true, hint: 'Minúsculas, números y guiones. Se genera desde la sigla.' }) : ''}
  <div class="grid">
    ${textField('Nombre completo', 'name', institution.name, { id: true, span: true })}
    ${textField('Sigla', 'shortName', institution.shortName, { id: true })}
    ${selectField('Tipo', 'type', Object.entries(meta.INSTITUTION_TYPES), institution.type || 'instituto-superior', { id: true })}
    ${selectField('Gestión', 'management', Object.entries(meta.MANAGEMENTS), institution.management || 'publica', { id: true })}
    ${textField('Sitio web', 'website', institution.website, { id: true, placeholder: 'https://…' })}
    ${textField('Verificada el', 'verifiedAt', institution.verifiedAt || today(), { id: true, type: 'date' })}
    <div class="field span2">
      <label>Localidades donde dicta</label>
      <div class="checks">
        ${meta.locations.map((l) => `
          <label><input type="checkbox" class="loc-check" value="${esc(l.id)}" ${(institution.locations ?? []).includes(l.id) ? 'checked' : ''} /> ${esc(l.name)}</label>`).join('')}
      </div>
    </div>
    ${textareaField('Notas', 'notes', institution.notes, { span: true })}
  </div>
  <div class="group">
    <h3>Unidades académicas (facultades, sedes internas)</h3>
    <div id="units" class="repeater">${(institution.units ?? []).map((u) => unitRowHtml(u)).join('')}</div>
    <button type="button" data-add="unit">+ Agregar unidad</button>
  </div>
  ${sourcesGroupHtml({ title: 'Fuentes de la institución', containerId: 'institution-sources', sources: institution.sources?.length ? institution.sources : [{ ...emptySource(), scope: 'institucion' }], addLabel: '+ Agregar fuente' })}
  ${formActionsHtml(isNew ? 'Crear institución' : 'Guardar cambios')}
`;

const locationFormHtml = (location, isNew) => `
  <div class="grid">
    ${isNew
      ? textField('Id (lo referencian instituciones y ofertas)', 'id', '', { id: true, hint: 'Minúsculas, números y guiones, ej.: san-javier.' })
      : textField('Id', 'id', location.id, { id: true })}
    ${textField('Nombre', 'name', location.name, { id: true })}
    ${textField('Departamento', 'department', location.department, { id: true })}
    <div class="field">
      <label>Provincia</label>
      <input type="text" value="Misiones" disabled />
    </div>
  </div>
  ${formActionsHtml(isNew ? 'Crear localidad' : 'Guardar cambios')}
`;

// ---------------------------------------------------------------------------
// Lectura de formularios
// ---------------------------------------------------------------------------

const byId = (id) => document.getElementById(id);
const fieldValue = (root, name) => root.querySelector(`[data-f="${name}"]`)?.value ?? '';

const collectSources = (container) => {
  if (!container) return [];
  return [...container.querySelectorAll('.source-row')]
    .map((row) => ({
      url: fieldValue(row, 'url').trim(),
      label: fieldValue(row, 'label').trim(),
      type: fieldValue(row, 'type') || 'oficial',
      scope: fieldValue(row, 'scope') || 'carrera',
    }))
    .filter((source) => source.url || source.label);
};

const numOrNull = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return null;
  const parsed = Number.parseInt(text, 10);
  return Number.isNaN(parsed) ? null : parsed;
};
const textOrNull = (value) => {
  const text = String(value ?? '').trim();
  return text ? text : null;
};

const collectCareer = () => ({
  institution: byId('f-institution').value,
  unit: textOrNull(byId('f-unit')?.value),
  // admissionRequirements/notes no llevan id: se leen del formulario por data-f.
  name: byId('f-name').value.trim(),
  title: byId('f-title').value.trim(),
  level: byId('f-level').value,
  formationType: byId('f-formationType').value,
  area: byId('f-area').value,
  tags: byId('f-tags').value.split(',').map((t) => t.trim()).filter(Boolean),
  durationMonths: numOrNull(byId('f-durationMonths').value),
  intermediateTitles: [...document.querySelectorAll('.title-row')].map((row) => ({
    name: fieldValue(row, 'name').trim(),
    durationMonths: numOrNull(fieldValue(row, 'durationMonths')),
  })).filter((item) => item.name || item.durationMonths != null),
  admissionRequirements: textOrNull(fieldValue($('#editor-form'), 'admissionRequirements')),
  curriculumUrl: textOrNull(byId('f-curriculumUrl').value),
  sources: collectSources(byId('career-sources')),
  verifiedAt: byId('f-verifiedAt').value,
  verificationStatus: byId('f-verificationStatus').value,
  notes: textOrNull(fieldValue($('#editor-form'), 'notes')),
  offerings: [...document.querySelectorAll('.offering-row')].map((row) => {
    const offering = {
      id: fieldValue(row, 'id').trim(),
      location: fieldValue(row, 'location'),
      campus: textOrNull(fieldValue(row, 'campus')),
      modality: fieldValue(row, 'modality'),
      offerStatus: fieldValue(row, 'offerStatus'),
      admissionStatus: fieldValue(row, 'admissionStatus'),
      admissionYear: numOrNull(fieldValue(row, 'admissionYear')),
      durationMonths: numOrNull(fieldValue(row, 'durationMonths')),
      sources: collectSources(row.querySelector('.offering-sources')),
      verifiedAt: fieldValue(row, 'verifiedAt'),
      statusNote: textOrNull(fieldValue(row, 'statusNote')),
      notes: textOrNull(fieldValue(row, 'notes')),
    };
    const opensAt = textOrNull(fieldValue(row, 'admissionOpensAt'));
    const closesAt = textOrNull(fieldValue(row, 'admissionClosesAt'));
    if (opensAt) offering.admissionOpensAt = opensAt;
    if (closesAt) offering.admissionClosesAt = closesAt;
    return offering;
  }),
});

const collectInstitution = () => ({
  name: byId('f-name').value.trim(),
  shortName: byId('f-shortName').value.trim(),
  type: byId('f-type').value,
  management: byId('f-management').value,
  website: textOrNull(byId('f-website').value),
  locations: [...document.querySelectorAll('.loc-check:checked')].map((c) => c.value),
  units: [...document.querySelectorAll('.unit-row')].map((row) => ({
    id: fieldValue(row, 'id').trim(),
    name: fieldValue(row, 'name').trim(),
    website: textOrNull(fieldValue(row, 'website')),
  })).filter((unit) => unit.id || unit.name),
  sources: collectSources(byId('institution-sources')),
  notes: textOrNull(fieldValue($('#editor-form'), 'notes')),
  verifiedAt: byId('f-verifiedAt').value,
});

const collectLocation = () => ({
  id: byId('f-id').value.trim(),
  name: byId('f-name').value.trim(),
  department: byId('f-department').value.trim(),
});

// ---------------------------------------------------------------------------
// Listado
// ---------------------------------------------------------------------------

const refreshMeta = async () => { meta = await api('/api/meta'); };
const refreshLists = async () => {
  const [careers, institutions, locations] = await Promise.all([
    api('/api/careers'),
    api('/api/institutions'),
    api('/api/locations'),
  ]);
  state.lists = { careers, institutions, locations };
};

const renderTabs = () => {
  $('#tabs').innerHTML = Object.entries(KINDS).map(([key, kind]) => `
    <button type="button" data-tab="${key}" aria-selected="${state.kind === key}">
      ${kind.label} (${state.lists[key]?.length ?? 0})
    </button>`).join('');
  $('#new-btn').textContent = `+ Nueva ${KINDS[state.kind].singular}`;
};

const careerRow = (career) => `
  <div class="row">
    <div class="grow">
      <div class="title">${esc(career.name)}</div>
      <div class="sub">${esc(career.institutionShortName)}${career.unit ? ` · ${esc(career.unit)}` : ''} — ${esc(career.locations.join(', '))} · ${esc(meta.AREAS[career.area] ?? career.area)} · ${career.offeringsCount} oferta(s)</div>
    </div>
    <span class="badge ${esc(career.status)}">${esc(STATUS_LABELS[career.status] ?? career.status)}</span>
    <div class="actions">
      <button type="button" class="small" data-action="edit" data-kind="careers" data-id="${esc(career.id)}">Editar</button>
      ${career.status === 'discontinuada'
        ? `<button type="button" class="small" data-action="reactivar" data-id="${esc(career.id)}">Reactivar</button>`
        : `<button type="button" class="small" data-action="discontinuar" data-id="${esc(career.id)}">Dar de baja</button>`}
      ${career.verificationStatus !== 'pendiente'
        ? `<button type="button" class="small" data-action="pendiente" data-id="${esc(career.id)}">Pausar</button>` : ''}
      <button type="button" class="small danger" data-action="delete" data-kind="careers" data-id="${esc(career.id)}">Eliminar</button>
    </div>
  </div>`;

const institutionRow = (institution) => `
  <div class="row">
    <div class="grow">
      <div class="title">${esc(institution.name)} <span class="muted">(${esc(institution.id)})</span></div>
      <div class="sub">${esc(meta.INSTITUTION_TYPES[institution.type] ?? institution.type)} · ${esc(meta.MANAGEMENTS[institution.management] ?? institution.management)} — ${esc(institution.locations.join(', '))} · ${institution.careersCount} carrera(s) · ${institution.unitsCount} unidad(es)</div>
    </div>
    <div class="actions">
      <button type="button" class="small" data-action="edit" data-kind="institutions" data-id="${esc(institution.id)}">Editar</button>
      <button type="button" class="small danger" data-action="delete" data-kind="institutions" data-id="${esc(institution.id)}">Eliminar</button>
    </div>
  </div>`;

const locationRow = (location) => `
  <div class="row">
    <div class="grow">
      <div class="title">${esc(location.name)} <span class="muted">(${esc(location.id)})</span></div>
      <div class="sub">Departamento ${esc(location.department)} · ${location.institutionsCount} institución(es) · ${location.offeringsCount} oferta(s)</div>
    </div>
    <div class="actions">
      <button type="button" class="small" data-action="edit" data-kind="locations" data-id="${esc(location.id)}">Editar</button>
      <button type="button" class="small danger" data-action="delete" data-kind="locations" data-id="${esc(location.id)}">Eliminar</button>
    </div>
  </div>`;

const ROW_BUILDERS = { careers: careerRow, institutions: institutionRow, locations: locationRow };
const SEARCH_TEXT = {
  careers: (c) => `${c.name} ${c.title} ${c.institutionShortName} ${c.locations.join(' ')} ${c.area}`,
  institutions: (i) => `${i.name} ${i.shortName} ${i.id} ${i.locations.join(' ')}`,
  locations: (l) => `${l.name} ${l.department} ${l.id}`,
};

const renderList = () => {
  const query = normalizeSearch($('#search').value);
  const items = (state.lists[state.kind] ?? []).filter((item) =>
    !query || normalizeSearch(SEARCH_TEXT[state.kind](item)).includes(query),
  );
  $('#list').innerHTML = items.length
    ? items.map((item) => ROW_BUILDERS[state.kind](item)).join('')
    : '<p class="muted">Sin resultados para esa búsqueda.</p>';
};

const refreshAll = async () => {
  await refreshMeta();
  await refreshLists();
  renderTabs();
  renderList();
};

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

const BUILDERS = { careers: careerFormHtml, institutions: institutionFormHtml, locations: locationFormHtml };
const COLLECTORS = { careers: collectCareer, institutions: collectInstitution, locations: collectLocation };

const openEditor = async (kind, id = null) => {
  hideMessage();
  state.editingId = id;
  let data = {};
  if (id) {
    const response = await api(`/api/${KINDS[kind].endpoint}/${encodeURIComponent(id)}`);
    data = response.data;
  }
  $('#editor-title').textContent = id ? `Editar ${KINDS[kind].singular}` : `Nueva ${KINDS[kind].singular}`;
  const form = $('#editor-form');
  form.innerHTML = BUILDERS[kind](data, !id);
  form.dataset.kind = kind;
  $('#editor').hidden = false;
  $('#editor').scrollIntoView({ behavior: 'smooth' });
};

const closeEditor = () => {
  $('#editor').hidden = true;
  $('#editor-form').innerHTML = '';
  state.editingId = null;
};

const refreshUnitSelect = () => {
  const select = byId('f-unit');
  if (select) select.innerHTML = unitOptionsHtml(byId('f-institution')?.value, '');
};

const autoFillId = (kind) => {
  const idInput = byId('f-id');
  if (!idInput || document.activeElement === idInput) return;
  if (kind === 'careers') {
    idInput.value = slugify([byId('f-institution')?.value, byId('f-unit')?.value, byId('f-name')?.value].filter(Boolean).join(' '));
  } else if (kind === 'institutions') {
    idInput.value = slugify(byId('f-shortName')?.value || byId('f-name')?.value);
  } else if (kind === 'locations') {
    idInput.value = slugify(byId('f-name')?.value);
  }
};

const saveEditor = async () => {
  const kind = state.kind;
  const data = COLLECTORS[kind]();
  const isNew = !state.editingId;
  const payload = isNew ? { id: byId('f-id')?.value.trim(), data } : { data };
  const path = isNew
    ? `/api/${KINDS[kind].endpoint}`
    : `/api/${KINDS[kind].endpoint}/${encodeURIComponent(state.editingId)}`;
  const result = await api(path, { method: isNew ? 'POST' : 'PUT', body: JSON.stringify(payload) });
  closeEditor();
  await refreshAll();
  showMessage(`✓ Guardado correctamente (id: ${result.id}).\n${result.validation ?? ''}`, 'ok');
};

const handleRowAction = async (action, kind, id) => {
  try {
    if (action === 'edit') {
      state.kind = kind;
      renderTabs();
      await openEditor(kind, id);
    } else if (action === 'delete') {
      const item = (state.lists[kind] ?? []).find((entry) => entry.id === id);
      const label = item?.name || id;
      if (!confirm(`¿Eliminar "${label}"? Esta acción borra el archivo JSON; podés recuperarlo con git.`)) return;
      const result = await api(`/api/${KINDS[kind].endpoint}/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refreshAll();
      showMessage(`✓ Eliminado: ${result.id}.\n${result.validation ?? ''}`, 'ok');
    } else if (['discontinuar', 'reactivar', 'pendiente'].includes(action)) {
      const messages = {
        discontinuar: 'Se marcarán todas las ofertas como discontinuadas (la carrera sale del feed).',
        reactivar: 'Se marcarán todas las ofertas como vigentes.',
        pendiente: 'La carrera pasará a «pendiente de verificación» y saldrá del feed.',
      };
      if (!confirm(`${messages[action]} ¿Confirmás?`)) return;
      const result = await api(`/api/careers/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      await refreshAll();
      showMessage(`✓ Carrera actualizada (${result.id}).\n${result.validation ?? ''}`, 'ok');
    }
  } catch (error) {
    showMessage(`${error.message}${formatDetails(error.details)}`, 'error');
  }
};

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------

$('#tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  state.kind = tab.dataset.tab;
  closeEditor();
  renderTabs();
  renderList();
});
$('#search').addEventListener('input', renderList);
$('#new-btn').addEventListener('click', () => openEditor(state.kind));
$('#editor-close').addEventListener('click', closeEditor);
$('#validate-btn').addEventListener('click', async () => {
  try {
    const result = await api('/api/validate', { method: 'POST', body: '{}' });
    showMessage(result.output, 'ok');
  } catch (error) {
    showMessage(error.message, 'error');
  }
});

$('#list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  handleRowAction(button.dataset.action, button.dataset.kind || 'careers', button.dataset.id);
});

const form = $('#editor-form');
form.addEventListener('click', (event) => {
  if (event.target.closest('[data-cancel]')) { closeEditor(); return; }
  const removeButton = event.target.closest('[data-remove]');
  if (removeButton) { removeButton.closest('.group-item')?.remove(); return; }
  const addButton = event.target.closest('[data-add]');
  if (!addButton) return;
  const type = addButton.dataset.add;
  if (type === 'source') {
    const container = addButton.dataset.target === 'offering'
      ? addButton.parentElement.querySelector('.offering-sources')
      : byId(addButton.dataset.target);
    container?.insertAdjacentHTML('beforeend', sourceRowHtml(emptySource()));
  } else if (type === 'offering') {
    byId('offerings')?.insertAdjacentHTML('beforeend', offeringRowHtml({}));
  } else if (type === 'unit') {
    byId('units')?.insertAdjacentHTML('beforeend', unitRowHtml({}));
  } else if (type === 'title') {
    byId('intermediate-titles')?.insertAdjacentHTML('beforeend', titleRowHtml({}));
  }
});
form.addEventListener('change', (event) => {
  if (event.target.id === 'f-institution') {
    refreshUnitSelect();
    autoFillId(form.dataset.kind);
  }
  if (event.target.id === 'f-unit') autoFillId(form.dataset.kind);
});
form.addEventListener('input', (event) => {
  if (!state.editingId && ['f-name', 'f-shortName'].includes(event.target.id)) {
    autoFillId(form.dataset.kind);
  }
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await saveEditor();
  } catch (error) {
    showMessage(`${error.message}${formatDetails(error.details)}`, 'error');
  }
});

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------

refreshAll().catch((error) => showMessage(`No se pudo conectar con el panel local: ${error.message}`, 'error'));
