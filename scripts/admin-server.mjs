/**
 * Panel local de gestión del catálogo (normal: solo esta computadora;
 * con `--lan`: también desde el celular en la misma red privada).
 *
 * Servidor mínimo, sin dependencias, que por defecto escucha solo en
 * 127.0.0.1 y expone un CRUD sobre los JSON de `src/data/`. Cada escritura
 * se valida con `scripts/validate-data.mjs`; si la validación falla, se
 * restaura el snapshot anterior (rollback) y el editor ve el error sin
 * romper el repo.
 *
 * El modo `--lan` acepta solo conexiones desde IPs privadas (LAN/WiFi o
 * Tailscale) y sigue SIN contraseña: cualquiera en esa red privada puede
 * editar mientras esté encendido. NO exponer en internet ni desplegar:
 * la "autenticación" es estar en la misma red privada. Para publicar
 * cambios: commitear los JSON y pushear (Vercel recompila el sitio).
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createStore, deriveStatus } from './admin-lib.mjs';
import {
  AREAS,
  FORMATION_TYPES,
  LEVELS,
  MODALITIES,
  OFFER_STATUSES,
  ADMISSION_STATUSES,
  VERIFICATION_STATUSES,
  INSTITUTION_TYPES,
  MANAGEMENTS,
  SOURCE_TYPES,
  SOURCE_SCOPES,
} from '../src/lib/constants.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'src/data');
const APP_DIR = path.join(ROOT, 'scripts/admin-app');
const PORT = Number(process.env.ADMIN_PORT || 4322);
/** Uso desde el celular: solo si se pide explícitamente (`--lan` o ADMIN_HOST=0.0.0.0). */
const LAN_MODE = process.argv.includes('--lan') || process.env.ADMIN_HOST === '0.0.0.0';
const HOST = process.env.ADMIN_HOST || (LAN_MODE ? '0.0.0.0' : '127.0.0.1');

const store = createStore(DATA_DIR);

const runValidate = () =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts/validate-data.mjs')], {
      cwd: ROOT,
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', (error) => resolve({ code: 1, output: String(error) }));
    child.on('close', (code) => resolve({ code, output: output.trim() }));
  });

/** Ejecuta una mutación y la revierte si el catálogo deja de ser válido. */
const mutate = async (operation) => {
  const snap = store.snapshot();
  let result;
  try {
    result = operation();
  } catch (error) {
    store.restore(snap);
    throw error;
  }
  const validation = await runValidate();
  if (validation.code !== 0) {
    store.restore(snap);
    const error = new Error(
      'La validación del catálogo falló; se revirtieron los cambios. Detalle:\n' + validation.output,
    );
    error.status = 422;
    throw error;
  }
  return { ...result, validation: validation.output };
};

const sendJson = (res, status, payload) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(Object.assign(new Error('La solicitud supera 1 MB.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('JSON inválido en la solicitud.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });

const STATIC_FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
};

const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

const isPrivateIp = (rawIp) => {
  const ip = String(rawIp ?? '').replace(/^::ffff:/, '');
  if (ip === '::1' || ip === '127.0.0.1') return true;
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) // Tailscale (CGNAT)
  );
};

/** Sin `--lan`: solo loopback. Con `--lan`: loopback + IPs privadas/nombres *.ts.net. */
const isAuthorized = (req) => {
  const host = req.headers.host ?? '';
  if (LOOPBACK_HOST.test(host)) return true;
  if (!LAN_MODE) return false;
  const hostName = host.replace(/:\d+$/, '');
  return isPrivateIp(req.socket.remoteAddress) && (isPrivateIp(hostName) || hostName.endsWith('.ts.net'));
};

const handleApi = async (req, res, pathname) => {
  const method = req.method ?? 'GET';

  if (method === 'GET' && pathname === '/api/meta') {
    return sendJson(res, 200, {
      AREAS,
      FORMATION_TYPES,
      LEVELS,
      MODALITIES,
      OFFER_STATUSES,
      ADMISSION_STATUSES,
      VERIFICATION_STATUSES,
      INSTITUTION_TYPES,
      MANAGEMENTS,
      SOURCE_TYPES,
      SOURCE_SCOPES,
      locations: store.listLocations().map(({ id, name, department }) => ({ id, name, department })),
      institutions: store.institutionsForSelect(),
    });
  }

  if (method === 'POST' && pathname === '/api/validate') {
    const validation = await runValidate();
    return sendJson(res, validation.code === 0 ? 200 : 422, { ok: validation.code === 0, output: validation.output });
  }

  const listMatch = pathname.match(/^\/api\/(careers|institutions|locations)$/);
  if (method === 'GET' && listMatch) {
    const kind = listMatch[1];
    const data =
      kind === 'careers'
        ? store.listCareers()
        : kind === 'institutions'
          ? store.listInstitutions()
          : store.listLocations();
    return sendJson(res, 200, data);
  }

  if (method === 'POST' && listMatch) {
    const body = await readBody(req);
    const result = await mutate(() => store.create(listMatch[1], body.id, body.data ?? {}));
    return sendJson(res, 201, { ok: true, ...result });
  }

  const statusMatch = pathname.match(/^\/api\/careers\/([^/]+)\/status$/);
  if (method === 'POST' && statusMatch) {
    const body = await readBody(req);
    const result = await mutate(() => {
      const { data } = store.get('careers', decodeURIComponent(statusMatch[1]));
      if (body.action === 'discontinuar') {
        data.offerings = data.offerings.map((o) => ({ ...o, offerStatus: 'discontinuada' }));
      } else if (body.action === 'reactivar') {
        data.offerings = data.offerings.map((o) => ({ ...o, offerStatus: 'vigente' }));
        if (data.verificationStatus === 'pendiente') data.verificationStatus = 'parcial';
      } else if (body.action === 'pendiente') {
        data.verificationStatus = 'pendiente';
        if (!data.notes) data.notes = 'Pasada a pendiente de verificación desde el panel local.';
      } else {
        throw Object.assign(new Error(`Acción desconocida: ${body.action}`), { status: 400 });
      }
      return store.update('careers', decodeURIComponent(statusMatch[1]), data);
    });
    return sendJson(res, 200, { ok: true, ...result, status: deriveStatus(result.data) });
  }

  const itemMatch = pathname.match(/^\/api\/(careers|institutions|locations)\/([^/]+)$/);
  if (itemMatch) {
    const [, kind, rawId] = itemMatch;
    const id = decodeURIComponent(rawId);
    if (method === 'GET') return sendJson(res, 200, store.get(kind, id));
    if (method === 'PUT') {
      const body = await readBody(req);
      const result = await mutate(() => store.update(kind, id, body.data ?? {}));
      return sendJson(res, 200, { ok: true, ...result });
    }
    if (method === 'DELETE') {
      const result = await mutate(() => store.remove(kind, id));
      return sendJson(res, 200, { ok: true, ...result });
    }
  }

  return sendJson(res, 404, { error: 'Ruta no encontrada.' });
};

const server = http.createServer(async (req, res) => {
  if (!isAuthorized(req)) {
    return sendJson(res, 403, {
      error: LAN_MODE
        ? 'Solo se aceptan conexiones desde tu red privada (WiFi de tu casa o Tailscale).'
        : 'Este panel solo se puede usar desde esta computadora.',
    });
  }
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }
    const staticFile = STATIC_FILES[pathname];
    if (staticFile && (req.method ?? 'GET') === 'GET') {
      const [file, contentType] = staticFile;
      res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
      res.end(fs.readFileSync(path.join(APP_DIR, file)));
      return;
    }
    sendJson(res, 404, { error: 'Página no encontrada.' });
  } catch (error) {
    sendJson(res, error.status ?? 500, {
      error: error.message ?? 'Error interno del panel.',
      ...(error.details !== undefined ? { details: error.details } : {}),
    });
  }
});

const lanAddresses = () =>
  Object.entries(os.networkInterfaces()).flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter((address) => address.family === 'IPv4' && !address.internal)
      .map((address) => ({ name, address: address.address })),
  );

server.listen(PORT, HOST, () => {
  if (!LAN_MODE) {
    console.log(`\n  Panel local del catálogo:  http://localhost:${PORT}`);
    console.log('  Solo accesible desde esta computadora. Ctrl+C para salir.\n');
    return;
  }
  console.log(`\n  Modo celular activado. En tu teléfono abrí una de estas direcciones:`);
  for (const { name, address } of lanAddresses()) {
    console.log(`    http://${address}:${PORT}   (${name})`);
  }
  console.log('  Solo desde tu red privada: no compartas el link ni abras puertos en el router.');
  console.log('  Sin contraseña: cerra esta ventana al terminar. Ctrl+C para salir.\n');
});
