import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const site = JSON.parse(readFileSync(here('./registry/site.json'), 'utf-8'));

/** Fill %SITE_URL% and friends in index.html from registry/site.json. */
const siteMeta = () => ({
  name: 'site-meta',
  transformIndexHtml: (html: string) =>
    html
      .replaceAll('%SITE_URL%', site.url)
      .replaceAll('%SITE_NAME%', site.name)
      .replaceAll('%SITE_TAGLINE%', site.tagline),
});

export default defineConfig({
  // Relative asset paths: the built site works under any folder, including
  // https://<user>.github.io/<repository>/ with no further configuration.
  base: './',
  plugins: [react(), siteMeta()],
  resolve: {
    alias: {
      '@registry': here('./registry'),
      '@python': here('./python'),
    },
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1200 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
