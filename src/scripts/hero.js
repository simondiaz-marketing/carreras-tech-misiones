const textElement = document.querySelector('[data-hero-typewriter]');

if (textElement) {
  const cursor = document.querySelector('.hero__cursor');
  const text = textElement.textContent.replace(/\s+/g, ' ').trim();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (reducedMotion.matches) {
    textElement.textContent = text;
  } else {
    textElement.textContent = '';
    if (cursor) cursor.hidden = false;

    window.setTimeout(() => {
      let index = 0;
      const interval = window.setInterval(() => {
        index += 1;
        textElement.textContent = text.slice(0, index);

        if (index >= text.length) {
          window.clearInterval(interval);
          if (cursor) cursor.hidden = true;
        }
      }, 34);
    }, 500);
  }
}

const visual = document.querySelector('[data-hero-visual]');
const supportsPointerParallax = window.matchMedia('(hover: hover) and (pointer: fine)');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

if (visual && supportsPointerParallax.matches && !prefersReducedMotion.matches) {
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener('pointermove', (event) => {
    pointerX = event.clientX / window.innerWidth - 0.5;
    pointerY = event.clientY / window.innerHeight - 0.5;

    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      visual.style.setProperty('--parallax-x', `${pointerX * 18}px`);
      visual.style.setProperty('--parallax-y', `${pointerY * 14}px`);
      visual.style.setProperty('--parallax-rotate', `${pointerX * 3}deg`);
    });
  });

  window.addEventListener('pointerleave', () => {
    visual.style.setProperty('--parallax-x', '0px');
    visual.style.setProperty('--parallax-y', '0px');
    visual.style.setProperty('--parallax-rotate', '0deg');
  });
}
