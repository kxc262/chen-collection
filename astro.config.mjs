import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://thechencollection.com',
  integrations: [sitemap({ filter: (page) => !page.endsWith('/request/sent/') })],
  // The Content-Security-Policy in public/_headers blocks inline styles,
  // inline scripts, and data: fonts, so every asset stays in its own file.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
