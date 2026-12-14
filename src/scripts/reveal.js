/**
 * Aparición progresiva al desplazarse.
 *
 * Es una mejora, no un requisito: sin JavaScript, sin IntersectionObserver o
 * con preferencia por menos movimiento, todo el contenido queda visible.
 * Los elementos se marcan con `data-reveal` en el HTML.
 */

const targets = Array.from(document.querySelectorAll('[data-reveal]'));

if (targets.length > 0) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const revealAll = () => {
    for (const target of targets) target.classList.add('is-revealed');
  };

  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.12,
      },
    );

    for (const target of targets) observer.observe(target);

    // Si el usuario cambia la preferencia con la página abierta, no dejamos
    // contenido a medio revelar.
    reducedMotion.addEventListener('change', (event) => {
      if (!event.matches) return;
      observer.disconnect();
      revealAll();
    });
  }
}
