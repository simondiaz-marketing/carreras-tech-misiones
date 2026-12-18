import { getCollection } from 'astro:content';
import {
  ADMISSION_STATUSES,
  AREAS,
  FORMATION_TYPES,
  LEVELS,
  MANAGEMENTS,
  MODALITIES,
  OFFER_STATUSES,
  VERIFICATION_STATUSES,
  areaIds,
} from './constants.js';
import {
  formatAdmission,
  formatDate,
  formatDuration,
  normalizeForSearch,
} from './format.js';
import {
  buildOfferingSearchText,
  resolveAdmissionStatus,
  todayInArgentina,
} from './catalog-utils.js';

const SEARCH_SYNONYMS = {
  'datos-ia': 'ia inteligencia artificial ciencia de datos datos machine learning',
  ciberseguridad: 'ciber seguridad informatica hacking',
  programacion: 'programar desarrollo software coding',
  sistemas: 'informatica sistemas computacion',
  'ingenieria-informatica': 'ingenieria informatica computacion software',
  'robotica-automatizacion': 'robot robotica automatizacion control industrial',
  electronica: 'electronica circuitos',
  electromecanica: 'electromecanica electricidad mecanica',
  mecatronica: 'mecatronica robotica mecanica electronica',
  telecomunicaciones: 'telecomunicaciones redes comunicaciones',
  redes: 'redes networking infraestructura',
  'diseno-digital': 'diseno grafico videojuegos creatividad digital',
  'tecnologia-educativa': 'profesorado docencia ensenanza educacion tecnologia',
  'gestion-tecnologia': 'gestion recursos tecnologicos administracion tecnologia',
  'marketing-y-publicidad': 'marketing publicidad comercializacion ventas branding comunicacion institucional relaciones publicas periodismo',
};

const DURATION_LABELS = {
  'hasta-2': 'Hasta 2 años',
  3: '3 años',
  4: '4 años',
  'mas-4': 'Más de 4 años',
  'sin-datos': 'Sin datos',
};

const durationBucket = (months) => {
  if (months == null) return 'sin-datos';
  if (months <= 24) return 'hasta-2';
  if (months <= 36) return '3';
  if (months <= 48) return '4';
  return 'mas-4';
};

let catalogPromise;

export const getCatalog = () => {
  if (!catalogPromise) catalogPromise = buildCatalog();
  return catalogPromise;
};

const uniqueBy = (items, key) => {
  const seen = new Set();
  return items.filter((item) => {
    const value = key(item);
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
};

const buildCatalog = async () => {
  const today = todayInArgentina();
  const [careerEntries, institutionEntries, locationEntries] = await Promise.all([
    getCollection('careers'),
    getCollection('institutions'),
    getCollection('locations'),
  ]);

  const institutionMap = new Map(institutionEntries.map((entry) => [entry.id, { id: entry.id, ...entry.data }]));
  const locationMap = new Map(locationEntries.map((entry) => [entry.id, { id: entry.id, ...entry.data }]));

  const careers = careerEntries.map((entry) => {
    const { institution: institutionId, unit: unitId, ...data } = entry.data;
    const institution = institutionMap.get(institutionId);
    if (!institution) throw new Error(`Institución inexistente: ${institutionId} (${entry.id})`);

    const unit = unitId ? institution.units.find((item) => item.id === unitId) : null;
    if (unitId && !unit) throw new Error(`Unidad inexistente: ${unitId} (${entry.id})`);

    const offerings = data.offerings.map((offering) => {
      const location = locationMap.get(offering.location);
      if (!location) throw new Error(`Localidad inexistente: ${offering.location} (${entry.id})`);
      const admissionStatus = resolveAdmissionStatus(
        {
          status: offering.admissionStatus,
          opensAt: offering.admissionOpensAt,
          closesAt: offering.admissionClosesAt,
          verifiedAt: offering.verifiedAt,
        },
        today,
      );
      return {
        ...offering,
        admissionStatus,
        locationData: location,
        locationName: location.name,
        locationDepartment: location.department,
        modalityLabel: MODALITIES[offering.modality],
        admissionLabel: formatAdmission(
          admissionStatus,
          offering.admissionYear,
          offering.admissionClosesAt,
        ),
        offerStatusLabel: OFFER_STATUSES[offering.offerStatus],
        campusLabel: offering.campus ?? 'No informada',
        verifiedDateLabel: formatDate(offering.verifiedAt),
        sources: uniqueBy(offering.sources, (source) => source.url),
        url: `/carreras/${entry.id}/#oferta-${offering.id}`,
      };
    });

    const publicOfferings = offerings.filter((offering) => offering.offerStatus === 'vigente');
    const locations = uniqueBy(
      offerings.map((offering) => offering.locationData),
      (location) => location.id,
    );

    const sources = uniqueBy(
      [...data.sources, ...offerings.flatMap((offering) => offering.sources)],
      (source) => source.url,
    );
    const primarySource = sources.find((source) => source.type === 'oficial') ?? sources[0] ?? null;

    const institutionLabel = unit ? `${institution.shortName} · ${unit.name}` : institution.shortName;
    const locationLabel = locations.map((location) => location.name).join(' y ');

    const isPending = data.verificationStatus === 'pendiente';
    const isDiscontinued =
      !isPending && data.offerings.every((offering) => offering.offerStatus === 'discontinuada');
    const isPublic = !isPending && !isDiscontinued && publicOfferings.length > 0;

    const searchText = normalizeForSearch(
      [
        data.name,
        data.title,
        institution.name,
        institution.shortName,
        unit?.name,
        AREAS[data.area],
        FORMATION_TYPES[data.formationType],
        LEVELS[data.level],
        MANAGEMENTS[institution.management],
        ...publicOfferings.map((offering) => offering.modalityLabel),
        ...publicOfferings.map((offering) => offering.admissionLabel),
        ...data.tags,
        SEARCH_SYNONYMS[data.area],
      ]
        .filter(Boolean)
        .join(' '),
    );

    return {
      id: entry.id,
      ...data,
      institutionId,
      institution,
      unitId,
      unit,
      unitName: unit?.name ?? null,
      institutionLabel,
      institutionName: institution.name,
      institutionShortName: institution.shortName,
      managementLabel: MANAGEMENTS[institution.management],
      areaLabel: AREAS[data.area],
      formationLabel: FORMATION_TYPES[data.formationType],
      levelLabel: LEVELS[data.level],
      durationLabel: formatDuration(data.durationMonths),
      locationLabel,
      locations,
      offerings,
      publicOfferings,
      sources,
      primarySource,
      verifiedDateLabel: formatDate(data.verifiedAt),
      verificationLabel: VERIFICATION_STATUSES[data.verificationStatus],
      isPending,
      isDiscontinued,
      isPublic,
      searchText,
      url: `/carreras/${entry.id}/`,
    };
  });

  careers.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const careersById = new Map(careers.map((career) => [career.id, career]));

  const feedItems = [];
  for (const career of careers) {
    if (!career.isPublic) continue;
    for (const offering of career.publicOfferings) {
      feedItems.push({
        id: `${career.id}--${offering.id}`,
        careerId: career.id,
        offeringId: offering.id,
        career,
        offering,
        name: career.name,
        area: career.area,
        areaLabel: career.areaLabel,
        institutionName: career.institutionName,
        institutionLabel: career.institutionLabel,
        locationName: offering.locationName,
        locationLabel: career.locationLabel,
        modality: offering.modality,
        modalityLabel: offering.modalityLabel,
        management: career.institution.management,
        managementLabel: career.managementLabel,
        formationType: career.formationType,
        formationLabel: career.formationLabel,
        admissionStatus: offering.admissionStatus,
        admissionLabel: offering.admissionLabel,
        verificationStatus: career.verificationStatus,
        verificationLabel: career.verificationLabel,
        level: career.level,
        levelLabel: career.levelLabel,
        durationBucket: durationBucket(offering.durationMonths ?? career.durationMonths),
        durationLabel: formatDuration(offering.durationMonths ?? career.durationMonths),
        verificationDateLabel: career.verifiedDateLabel,
        url:
          career.offerings.length > 1
            ? `/carreras/${career.id}/#oferta-${offering.id}`
            : `/carreras/${career.id}/`,
        searchText: buildOfferingSearchText(career.searchText, offering),
        areaOrder: areaIds.indexOf(career.area),
      });
    }
  }

  // Orden de descubrimiento: round-robin por área y luego alfabético.
  // Evita que una misma área o institución monopolice el comienzo del feed.
  const groups = new Map();
  for (const item of feedItems) {
    if (!groups.has(item.area)) groups.set(item.area, []);
    groups.get(item.area).push(item);
  }
  for (const group of groups.values()) {
    group.sort(
      (a, b) =>
        a.name.localeCompare(b.name, 'es') ||
        a.locationName.localeCompare(b.locationName, 'es'),
    );
  }

  const orderedFeed = [];
  let remaining = true;
  while (remaining) {
    remaining = false;
    for (const area of areaIds) {
      const group = groups.get(area);
      if (group && group.length > 0) {
        orderedFeed.push(group.shift());
        remaining = true;
      }
    }
  }

  orderedFeed.forEach((item, index) => {
    item.index = index + 1;
    item.total = orderedFeed.length;
  });

  const publishedCareers = careers.filter((career) => career.isPublic);
  const pendingCareers = careers.filter((career) => !career.isPublic);

  const institutionViews = institutionEntries
    .map((entry) => {
      const institution = institutionMap.get(entry.id);
      const institutionCareers = careers.filter((career) => career.institutionId === entry.id);
      return {
        ...institution,
        careers: institutionCareers,
        publicCareerCount: institutionCareers.filter((career) => career.isPublic).length,
        pendingCareerCount: institutionCareers.filter((career) => !career.isPublic).length,
        locationsData: institution.locations.map((id) => locationMap.get(id)).filter(Boolean),
        primarySource: institution.sources.find((source) => source.type === 'oficial') ?? institution.sources[0],
        url: `/instituciones/${entry.id}/`,
        verifiedDateLabel: formatDate(institution.verifiedAt),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const locationViews = [...locationMap.values()]
    .map((location) => ({
      ...location,
      count: orderedFeed.filter((item) => item.offering.location === location.id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const buildOptions = (counts, labels, order = Object.keys(labels)) =>
    order
      .filter((value) => counts.has(value))
      .map((value) => ({ value, label: labels[value], count: counts.get(value) }));

  const countBy = (items, getValue) => {
    const counts = new Map();
    for (const item of items) {
      const value = getValue(item);
      if (!value) continue;
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return counts;
  };

  const filters = {
    formation: buildOptions(
      countBy(orderedFeed, (item) => item.formationType),
      FORMATION_TYPES,
    ),
    management: buildOptions(
      countBy(orderedFeed, (item) => item.management),
      MANAGEMENTS,
    ),
    modality: buildOptions(
      countBy(orderedFeed, (item) => item.modality),
      MODALITIES,
    ),
    location: buildOptions(
      countBy(orderedFeed, (item) => item.offering.location),
      Object.fromEntries(locationViews.map((location) => [location.id, location.name])),
      locationViews.map((location) => location.id),
    ),
    area: buildOptions(
      countBy(orderedFeed, (item) => item.area),
      AREAS,
    ),
    admission: buildOptions(
      countBy(orderedFeed, (item) => item.admissionStatus),
      ADMISSION_STATUSES,
    ),
    verification: buildOptions(
      countBy(orderedFeed, (item) => item.verificationStatus),
      VERIFICATION_STATUSES,
      ['verificado', 'parcial', 'pendiente'],
    ),
    level: buildOptions(
      countBy(orderedFeed, (item) => item.level),
      LEVELS,
    ),
    duration: buildOptions(
      countBy(orderedFeed, (item) => item.durationBucket),
      DURATION_LABELS,
      ['hasta-2', '3', '4', 'mas-4', 'sin-datos'],
    ),
  };

  const latestCareerVerifiedAt = careers
    .map((career) => career.verifiedAt)
    .sort()
    .at(-1);

  const stats = {
    careerCount: careers.length,
    publishedCareerCount: publishedCareers.length,
    offeringCount: orderedFeed.length,
    institutionCount: new Set(orderedFeed.map((item) => item.career.institutionId)).size,
    totalInstitutionCount: institutionViews.length,
    locationCount: locationViews.filter((location) => location.count > 0).length,
    areaCount: new Set(orderedFeed.map((item) => item.area)).size,
    openAdmissionCount: orderedFeed.filter((item) => item.offering.admissionStatus === 'abierta').length,
    pendingCount: pendingCareers.length,
    latestCareerVerifiedAt,
    latestCareerVerifiedLabel: formatDate(latestCareerVerifiedAt),
  };

  return {
    careers,
    careersById,
    publishedCareers,
    pendingCareers,
    feedItems: orderedFeed,
    institutions: institutionViews,
    institutionsById: new Map(institutionViews.map((institution) => [institution.id, institution])),
    locations: locationViews,
    locationsById: locationMap,
    filters,
    stats,
  };
};
