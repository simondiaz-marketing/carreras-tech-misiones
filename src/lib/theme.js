/**
 * Tema visual por área de conocimiento.
 * Los acentos están pensados para superficies oscuras (tarjetas del feed).
 */

import categories from '../data/categories.json' with { type: 'json' };

const FALLBACK_THEME = { accent: '#cfc6b4', soft: 'rgba(207, 198, 180, 0.16)' };

export const AREA_THEMES = Object.fromEntries(
  categories.map((category) => [
    category.id,
    {
      accent: category.accent || FALLBACK_THEME.accent,
      soft: category.soft || FALLBACK_THEME.soft,
    },
  ]),
);

export const areaTheme = (area) => AREA_THEMES[area] ?? AREA_THEMES.otro ?? FALLBACK_THEME;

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
