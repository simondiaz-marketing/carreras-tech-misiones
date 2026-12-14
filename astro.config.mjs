import fs from 'node:fs';
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * Los registros fuera del feed (pendientes o discontinuados) se publican con
 * `noindex`, así que tampoco deben aparecer en el sitemap. La regla replica la
 * de `src/lib/catalog.js`; si cambia allí, actualizarla también acá.
 */
const careersDirectory = new URL('./src/data/careers/', import.meta.url);
const hiddenCareers = new Set(
  fs
    .readdirSync(careersDirectory)
    .filter((file) => file.endsWith('.json'))
    .filter((file) => {
      const data = JSON.parse(fs.readFileSync(new URL(file, careersDirectory), 'utf8'));
      const isPending = data.verificationStatus === 'pendiente';
      const isDiscontinued =
        !isPending && data.offerings.every((offering) => offering.offerStatus === 'discontinuada');
      const hasCurrentOffering = data.offerings.some(
        (offering) => offering.offerStatus === 'vigente',
      );
      return isPending || isDiscontinued || !hasCurrentOffering;
    })
    .map((file) => file.replace(/\.json$/, '')),
);

export default defineConfig({
  site: 'https://carreras-tech-misiones.vercel.app',
  integrations: [
    sitemap({
      filter: (page) => {
        const match = page.match(/\/carreras\/([^/]+)\/?$/);
        return !match || !hiddenCareers.has(decodeURIComponent(match[1]));
      },
    }),
  ],
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Bricolage Grotesque',
      cssVariable: '--font-display',
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: [
              './node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
            ],
            weight: '200 800',
            style: 'normal',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Instrument Sans',
      cssVariable: '--font-body',
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: [
              './node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2',
            ],
            weight: '400 700',
            style: 'normal',
          },
        ],
      },
    },
  ],
});
