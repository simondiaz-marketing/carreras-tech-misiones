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
