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

export const GET = () => {
  const catalog = {
    name: 'Carreras Tech Misiones — catálogo de carreras de tecnología',
    license: 'CC BY 4.0 (ver DATA-LICENSE.md en el repositorio)',
    source: 'https://carreras-tech-misiones.vercel.app/',
    repository: 'https://github.com/simondiaz-marketing/carreras-tech-misiones',
    instituciones: readJsonDir(path.join(dataDir, 'institutions')),
    localidades: JSON.parse(fs.readFileSync(path.join(dataDir, 'locations.json'), 'utf8')),
    carreras: readJsonDir(path.join(dataDir, 'careers')),
  };

  return new Response(JSON.stringify(catalog, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="carreras-tech-misiones.json"',
    },
  });
};
