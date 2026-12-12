// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import mermaid from './src/plugins/mermaid.mjs';
import pwa from './src/plugins/pwa.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://devan.gg',
  base: '/training',
  // Diagrams are pre-rendered to src/generated/mermaid, re-rendering any that are
  // stale as pages build; see src/plugins/mermaid.mjs
  markdown: {
    processor: satteri({ mdastPlugins: [mermaid] }),
  },
  integrations: [
    // Starlight adds its own sitemap unless one is configured here; this one
    // leaves out /bg, which is only reachable by its URL
    sitemap({ filter: (page) => !page.endsWith('/bg/') }),
    starlight({
      title: 'Training with Dev',
      favicon: 'https://devan.gg/compy-guy.png',
      head: [
        { tag: 'link', attrs: { rel: 'manifest', href: '/training/manifest.webmanifest' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/training/icons/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#f8faf3' } },
        { tag: 'meta', attrs: { property: 'og:image', content: 'https://devan.gg/training/homepage-screenshot.webp' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '800' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '374' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: 'https://devan.gg/training/homepage-screenshot.webp' } },
      ],
      lastUpdated: true,
      components: {
        Header: './src/components/Header.astro',
        PageTitle: './src/components/PageTitle.astro',
      },
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        {
          label: 'Overview',
          items: [
            { label: 'Training with Dev', slug: 'index' },
          ],
        },
        {
          label: 'Wiki & Reference',
          items: [
            { label: 'Vocabulary & Cues', slug: 'vocab' },
            { label: 'Games', slug: 'games' },
          ],
        },
        {
          label: 'Theory',
          items: [{ autogenerate: { directory: 'theory' } }],
        },
      ],
    }),
    // Last, so sw.js lists the search index Starlight builds when it finishes
    // Installable, works offline: manifest in public/, sw.js written at build
    pwa(),
  ],
});
