/**
 * Tema visual por área de conocimiento.
 * Los acentos están pensados para superficies oscuras (tarjetas del feed).
 */

export const AREA_THEMES = {
  informatica: { accent: '#8fd3c0', soft: 'rgba(143, 211, 192, 0.16)' },
  programacion: { accent: '#9cb8f0', soft: 'rgba(156, 184, 240, 0.16)' },
  sistemas: { accent: '#8ecfc9', soft: 'rgba(142, 207, 201, 0.16)' },
  'ingenieria-informatica': { accent: '#a9d3a0', soft: 'rgba(169, 211, 160, 0.16)' },
  'datos-ia': { accent: '#c7a8ea', soft: 'rgba(199, 168, 234, 0.16)' },
  ciberseguridad: { accent: '#f0a18b', soft: 'rgba(240, 161, 139, 0.16)' },
  telecomunicaciones: { accent: '#93c7e8', soft: 'rgba(147, 199, 232, 0.16)' },
  'robotica-automatizacion': { accent: '#eac57c', soft: 'rgba(234, 197, 124, 0.16)' },
  electronica: { accent: '#e4a8c0', soft: 'rgba(228, 168, 192, 0.16)' },
  electromecanica: { accent: '#c9c98a', soft: 'rgba(201, 201, 138, 0.16)' },
  mecatronica: { accent: '#a9bae0', soft: 'rgba(169, 186, 224, 0.16)' },
  redes: { accent: '#8fd3c4', soft: 'rgba(143, 211, 196, 0.16)' },
  'diseno-digital': { accent: '#e6a6c4', soft: 'rgba(230, 166, 196, 0.16)' },
  'tecnologia-educativa': { accent: '#c2d69a', soft: 'rgba(194, 214, 154, 0.16)' },
  'gestion-tecnologia': { accent: '#d6b98f', soft: 'rgba(214, 185, 143, 0.16)' },
  'marketing-y-publicidad': { accent: '#f2c879', soft: 'rgba(242, 200, 121, 0.16)' },
  otro: { accent: '#cfc6b4', soft: 'rgba(207, 198, 180, 0.16)' },
};

export const areaTheme = (area) => AREA_THEMES[area] ?? AREA_THEMES.otro;

export const admissionBadgeClass = (status) =>
  ({
    abierta: 'badge--open',
    anunciada: 'badge--announced',
    'sin-convocatoria': 'badge--none',
    'sin-datos': 'badge--none',
  })[status] ?? 'badge--none';

export const verificationBadgeClass = (status) =>
  ({
    verificado: 'badge--open',
    parcial: 'badge--partial',
    pendiente: 'badge--warning',
  })[status] ?? 'badge--none';
