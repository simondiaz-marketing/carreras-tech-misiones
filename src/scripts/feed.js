/**
 * Comportamiento del feed vertical.
 *
 * - Scroll-snap nativo para el avance entre tarjetas.
 * - Búsqueda y filtros del lado del cliente sobre ~60 ofertas.
 * - Estado compartible en la URL.
 * - Navegación con flechas sin secuestrar el teclado dentro de formularios.
 *
 * Sin JavaScript, todas las tarjetas siguen siendo visibles y navegables.
 */

import { normalizeForSearch } from '../lib/format.js';
import { animate } from 'motion/mini';

const GROUPS = [
  { key: 'area', param: 'area' },
  { key: 'formation', param: 'tipo' },
  { key: 'management', param: 'gestion' },
  { key: 'modality', param: 'modalidad' },
  { key: 'location', param: 'sede' },
  { key: 'admission', param: 'inscripcion' },
  { key: 'verification', param: 'verificacion' },
  { key: 'level', param: 'nivel' },
  { key: 'duration', param: 'duracion' },
];

const feed = document.querySelector('[data-feed]');
if (feed) initFeed();

function initFeed() {
  const cards = Array.from(feed.querySelectorAll('[data-feed-item]'));
  if (cards.length === 0) return;

  const search = document.querySelector('[data-feed-search]');
  const searchClear = document.querySelector('[data-search-clear]');
  const filterOpen = document.querySelector('[data-filter-open]');
  const filterBadge = document.querySelector('[data-filter-badge]');
  const resetButton = document.querySelector('[data-feed-reset]');
  const visibleCount = document.querySelector('[data-feed-visible]');
  const status = document.querySelector('[data-feed-status]');
  const emptyState = document.querySelector('[data-feed-empty]');
  const hint = document.querySelector('[data-feed-hint]');
  const cover = document.querySelector('[data-feed-cover]');
  const header = document.querySelector('.site-header');
  const toolbar = document.querySelector('.feed-toolbar');
  const dialog = document.querySelector('[data-filter-dialog]');
  const form = document.querySelector('[data-filter-form]');
  const preview = document.querySelector('[data-filter-preview]');
  const previewButtons = document.querySelectorAll('[data-filter-preview]');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cardAnimations = new Map();
  const state = {
    query: '',
    filters: new Map(GROUPS.map(({ key }) => [key, new Set()])),
  };

  let currentCard = null;
  let ready = false;

  const chromeOffset = () =>
    (header?.offsetHeight ?? 0) + (toolbar?.offsetHeight ?? 0);

  const stopCardAnimation = (inner) => {
    const animation = cardAnimations.get(inner);
    if (!animation) return;
    animation.stop();
    cardAnimations.delete(inner);
    inner.style.removeProperty('opacity');
    inner.style.removeProperty('transform');
  };

  const animateCardTransition = (card, direction) => {
    const inner = card.querySelector('.feed-card__inner');
    if (!inner || reducedMotion.matches) return;

    stopCardAnimation(inner);
    const animation = animate(
      inner,
      {
        opacity: [0.62, 1],
        y: [direction * 24, 0],
      },
      {
        duration: 0.52,
        ease: [0.22, 1, 0.36, 1],
      },
    );

    cardAnimations.set(inner, animation);
    animation.then(() => {
      if (cardAnimations.get(inner) !== animation) return;
      cardAnimations.delete(inner);
      inner.style.removeProperty('opacity');
      inner.style.removeProperty('transform');
    });
  };

  reducedMotion.addEventListener('change', (event) => {
    if (!event.matches) return;
    for (const inner of cardAnimations.keys()) stopCardAnimation(inner);
  });

  const normalize = (value) => normalizeForSearch(value ?? '');

  const readUrl = () => {
    const params = new URLSearchParams(window.location.search);
    state.query = params.get('q') ?? '';
    for (const { key, param } of GROUPS) {
      const value = params.get(param);
      if (!value) continue;
      const selected = state.filters.get(key);
      for (const item of value.split(',')) {
        if (item.trim()) selected.add(item.trim());
      }
    }
    if (search) search.value = state.query;
  };

  const matches = (card, query = state.query, filters = state.filters) => {
    const data = card.dataset;
    for (const { key } of GROUPS) {
      const selected = filters.get(key);
      if (selected.size > 0 && !selected.has(data[key])) return false;
    }
    if (query.trim()) {
      const haystack = data.search ?? '';
      const tokens = normalize(query).split(' ').filter(Boolean);
      if (tokens.some((token) => !haystack.includes(token))) return false;
    }
    return true;
  };

  const getVisible = () => cards.filter((card) => !card.hidden);

  const visibleCountLabel = (count) =>
    `${count} ${count === 1 ? 'oferta' : 'ofertas'}`;

  const totalSelected = () =>
    [...state.filters.values()].reduce((total, selected) => total + selected.size, 0);

  const updatePositions = (visible) => {
    visible.forEach((card, index) => {
      card.style.setProperty('--progress', `${((index + 1) / visible.length) * 100}%`);
      const position = card.querySelector('[data-feed-position]');
      if (position) position.textContent = String(index + 1).padStart(2, '0');
      const total = card.querySelector('.feed-card__counter-total');
      if (total) total.textContent = `/ ${visible.length}`;
    });
  };

  const scrollToCard = (card, smooth = false) => {
    const top = card.getBoundingClientRect().top + window.scrollY - chromeOffset();
    window.scrollTo({
      top: Math.max(0, top),
      behavior: smooth && !reducedMotion.matches ? 'smooth' : 'auto',
    });
  };

  const updateUrl = () => {
    if (!ready) return;
    const params = new URLSearchParams();
    if (state.query.trim()) params.set('q', state.query.trim());
    for (const { key, param } of GROUPS) {
      const selected = state.filters.get(key);
      if (selected.size > 0) params.set(param, [...selected].join(','));
    }
    const query = params.toString();
    const hash = currentCard && !currentCard.hidden ? `#${currentCard.id}` : '';
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${hash}`;
    window.history.replaceState(null, '', next);
  };

  const setCurrent = (card, { syncUrl = true } = {}) => {
    if (!card || card.hidden) return;
    const previousCard = currentCard;
    if (previousCard && previousCard !== card) {
      const previousInner = previousCard.querySelector('.feed-card__inner');
      if (previousInner) stopCardAnimation(previousInner);
      previousCard.removeAttribute('data-active');
    }

    currentCard = card;
    card.setAttribute('data-active', 'true');
    if (previousCard && previousCard !== card) {
      animateCardTransition(card, cards.indexOf(card) > cards.indexOf(previousCard) ? 1 : -1);
    }

    if (syncUrl) updateUrl();
  };

  const updateControls = (visible) => {
    const selected = totalSelected();
    const searching = Boolean(state.query.trim());
    document.querySelectorAll('[data-feed-filter]').forEach((button) => {
      const active = state.filters
        .get(button.dataset.feedFilter)
        ?.has(button.dataset.feedFilterValue);
      button.setAttribute('aria-pressed', String(Boolean(active)));
    });
    if (cover) cover.hidden = selected > 0 || searching;
    if (filterBadge) {
      filterBadge.textContent = String(selected);
      filterBadge.hidden = selected === 0;
    }
    if (filterOpen) {
      filterOpen.setAttribute(
        'aria-label',
        selected > 0 ? `Filtros, ${selected} activos` : 'Filtros',
      );
    }
    if (resetButton) resetButton.hidden = !ready || (selected === 0 && !state.query.trim());
    if (searchClear) searchClear.hidden = !state.query.trim();
    if (visibleCount) visibleCount.textContent = String(visible.length);
    if (status) {
      status.textContent = `${visibleCountLabel(visible.length)} visibles de ${cards.length} ofertas.`;
    }
  };

  const applyFilters = ({ scroll = true } = {}) => {
    const visible = [];
    for (const card of cards) {
      const show = matches(card);
      card.hidden = !show;
      if (show) visible.push(card);
    }

    updatePositions(visible);
    updateControls(visible);
    if (emptyState) emptyState.hidden = visible.length > 0;

    if (visible.length === 0) {
      currentCard = null;
      if (scroll) window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (scroll) {
      const target = visible[0];
      setCurrent(target, { syncUrl: false });
      scrollToCard(target);
      return;
    }

    if (!currentCard || currentCard.hidden) {
      setCurrent(visible[0], { syncUrl: false });
    }
  };

  // -------------------------------------------------------------------------
  // Diálogo de filtros
  // -------------------------------------------------------------------------

  const syncFormFromState = () => {
    if (!form) return;
    for (const input of form.querySelectorAll('[data-filter-input]')) {
      const selected = state.filters.get(input.dataset.filterInput);
      input.checked = Boolean(selected?.has(input.value));
    }
  };

  const readForm = () => {
    const filters = new Map(GROUPS.map(({ key }) => [key, new Set()]));
    if (!form) return filters;
    for (const input of form.querySelectorAll('[data-filter-input]')) {
      if (input.checked) filters.get(input.dataset.filterInput)?.add(input.value);
    }
    return filters;
  };

  const countFor = (filters) =>
    cards.filter((card) => matches(card, state.query, filters)).length;

  const updatePreview = () => {
    const count = countFor(readForm());
    previewButtons.forEach((element) => {
      element.textContent = String(count);
    });
  };

  const openDialog = () => {
    if (!dialog) return;
    syncFormFromState();
    updatePreview();
    dialog.showModal();
  };

  filterOpen?.addEventListener('click', openDialog);

  document.querySelector('[data-filter-close]')?.addEventListener('click', () => {
    dialog?.close();
  });

  dialog?.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  form?.addEventListener('change', updatePreview);

  document.querySelector('[data-filter-clear]')?.addEventListener('click', () => {
    if (!form) return;
    for (const input of form.querySelectorAll('[data-filter-input]')) {
      input.checked = false;
    }
    updatePreview();
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    state.filters = readForm();
    dialog?.close();
    ready = true;
    applyFilters({ scroll: true });
    updateUrl();
  });

  // -------------------------------------------------------------------------
  // Búsqueda
  // -------------------------------------------------------------------------

  let urlTimer = null;
  const scheduleUrl = () => {
    window.clearTimeout(urlTimer);
    urlTimer = window.setTimeout(updateUrl, 220);
  };

  search?.addEventListener('input', () => {
    state.query = search.value;
    ready = true;
    applyFilters({ scroll: true });
    scheduleUrl();
  });

  searchClear?.addEventListener('click', () => {
    if (!search) return;
    search.value = '';
    state.query = '';
    ready = true;
    applyFilters({ scroll: false });
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateUrl();
    search.focus();
  });

  const clearAll = () => {
    state.query = '';
    for (const selected of state.filters.values()) selected.clear();
    if (search) search.value = '';
    syncFormFromState();
    ready = true;
    applyFilters({ scroll: false });
    window.scrollTo({ top: 0, behavior: 'auto' });
    window.history.replaceState(null, '', window.location.pathname);
  };

  resetButton?.addEventListener('click', clearAll);

  document.querySelectorAll('[data-feed-clear]').forEach((button) => {
    button.addEventListener('click', clearAll);
  });

  cards.forEach((card) => {
    card.querySelectorAll('[data-feed-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        const selected = state.filters.get(button.dataset.feedFilter);
        const value = button.dataset.feedFilterValue;
        if (!selected || !value) return;

        selected.clear();
        selected.add(value);
        state.query = '';
        if (search) search.value = '';
        syncFormFromState();
        ready = true;
        applyFilters({ scroll: true });
        updateUrl();
      });
    });
  });

  // -------------------------------------------------------------------------
  // Tarjeta visible, URL e indicaciones
  // -------------------------------------------------------------------------

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
          setCurrent(entry.target);
        }
      }
    },
    { threshold: [0.55, 0.8] },
  );

  cards.forEach((card) => observer.observe(card));

  window.addEventListener(
    'scroll',
    () => {
      if (hint) hint.hidden = true;
    },
    { passive: true, once: true },
  );

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (dialog?.open) return;
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    if (
      event.target.closest(
        'input, textarea, select, button, a[href], [contenteditable="true"]',
      )
    ) {
      return;
    }

    const visible = getVisible();
    if (visible.length === 0) return;
    const index = visible.indexOf(currentCard);
    const nextIndex = Math.min(
      Math.max(index + (event.key === 'ArrowDown' ? 1 : -1), 0),
      visible.length - 1,
    );
    const next = visible[nextIndex];
    if (!next || next === currentCard) return;

    event.preventDefault();
    ready = true;
    setCurrent(next);
    scrollToCard(next, true);
  });

  // -------------------------------------------------------------------------
  // Arranque
  // -------------------------------------------------------------------------

  readUrl();
  syncFormFromState();
  applyFilters({ scroll: false });

  const hash = decodeURIComponent(window.location.hash.slice(1));
  const hashTarget = hash ? document.getElementById(hash) : null;
  if (hashTarget && cards.includes(hashTarget) && !hashTarget.hidden) {
    requestAnimationFrame(() => {
      scrollToCard(hashTarget);
      setCurrent(hashTarget, { syncUrl: false });
    });
  } else if (getVisible().length > 0) {
    setCurrent(getVisible()[0], { syncUrl: false });
  }

  ready = true;
  updateControls(getVisible());
  document.querySelectorAll('[data-feed-enhancement]').forEach((element) => {
    element.hidden = false;
  });
  const fallback = document.querySelector('[data-feed-fallback]');
  if (fallback) fallback.hidden = true;
}
