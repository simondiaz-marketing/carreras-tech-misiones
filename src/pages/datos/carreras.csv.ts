import fs from 'node:fs';
import path from 'node:path';

const dataDir = path.join(process.cwd(), 'src/data');

const readJsonDir = (dir) =>
  fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => ({
      id: file.replace(/\.json$/, ''),
      ...JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')),
    }));

const csvCell = (value) => {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const GET = () => {
  const institutions = new Map(readJsonDir(path.join(dataDir, 'institutions')).map((i) => [i.id, i]));
  const locations = new Map(
    JSON.parse(fs.readFileSync(path.join(dataDir, 'locations.json'), 'utf8')).map((l) => [l.id, l]),
  );
  const careers = readJsonDir(path.join(dataDir, 'careers'));

  const headers = [
    'carrera_id', 'carrera', 'titulo', 'institucion', 'institucion_sigla', 'unidad',
    'gestion', 'nivel', 'tipo_formacion', 'area', 'duracion_meses', 'modalidad',
    'localidad', 'departamento', 'direccion', 'estado_oferta', 'estado_inscripcion',
    'anio_inscripcion', 'verificacion', 'verificado_el', 'fuentes',
  ];

  const rows = [headers.join(',')];
  for (const career of careers) {
    const institution = institutions.get(career.institution);
    for (const offering of career.offerings ?? []) {
      const location = locations.get(offering.location);
      rows.push(
        [
          career.id,
          career.name,
          career.title,
          institution?.name ?? career.institution,
          institution?.shortName ?? '',
          career.unit ?? '',
          institution?.management ?? '',
          career.level,
          career.formationType,
          career.area,
          offering.durationMonths ?? career.durationMonths ?? '',
          offering.modality,
          location?.name ?? offering.location,
          location?.department ?? '',
          offering.campus ?? '',
          offering.offerStatus,
          offering.admissionStatus,
          offering.admissionYear ?? '',
          career.verificationStatus,
          career.verifiedAt,
          (offering.sources?.length ? offering.sources : career.sources)
            .map((source) => source.url)
            .join('; '),
        ]
          .map(csvCell)
          .join(','),
      );
    }
  }

  return new Response(rows.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="carreras-tech-misiones.csv"',
    },
  });
};
