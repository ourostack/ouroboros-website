// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import codeWrap from './src/lib/code-wrap.mjs';
import pageMarkdown from './src/lib/page-markdown.mjs';
import postStyles from './src/lib/post-styles.mjs';
import { squircleCorners } from './src/lib/ouro/squircle-corners';
import { ownHosts } from './src/data/hosts.mjs';

export default defineConfig({
  site: 'https://ouroboros.bot',
  // React renders Ouro HX components on the server. The family bar and footer
  // take no client directive. The agent-loop guide hydrates its shell
  // switcher, code blocks and keys, and the home page its Agent view switch.
  // pageMarkdown writes each page /llms.txt lists as a Markdown twin from its
  // built HTML, after codeWrap has finished with it; src/lib/llms.mjs then
  // writes llms.txt, llms-full.txt and the twins' _headers rules.
  // postStyles then puts each post's own share of the stylesheet in its page.
  // A page with an address of its own (src/data/hosts.mjs) is listed by that host's sitemap, not
  // this one, since its path here is a 301.
  integrations: [sitemap({ filter: (page) => !Object.keys(ownHosts).some((route) => page === `https://ouroboros.bot${route}`) }), codeWrap(), pageMarkdown(), postStyles(), react()],
  redirects: {
    '/origin': '/blog/build-ai-agent-from-scratch/',
  },
  // Keeps the space between inline elements; Astro 7's default, 'jsx', drops it and joins words.
  compressHTML: true,
  vite: {
    // Vite 8 drops the prefixes older browsers need (Safari's -webkit-backdrop-filter) unless told which to support.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
    css: { postcss: { plugins: [squircleCorners()] } },
    plugins: [tailwindcss()]
  },
});
