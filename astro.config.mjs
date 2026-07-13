// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { sitemapFilter } from './scripts/site-publication.mjs';

export default defineConfig({
  site: 'https://freecostofliving.com',
  integrations: [sitemap({ filter: sitemapFilter })],
  vite: {
    plugins: [tailwindcss()],
  },
});
