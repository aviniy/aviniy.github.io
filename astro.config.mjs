import { open } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { mathMarkdown } from './src/lib/math-markdown.js';
import { postRedirects } from './src/config/post-redirects.js';
import { excludeDraftImages } from './scripts/draft-images.mjs';

let outputDirectory;

export default defineConfig({
  site: 'https://aviniy.github.io',
  base: '/',
  integrations: [
    {
      name: 'lab-draft-images',
      hooks: { 'astro:build:done': excludeDraftImages },
    },
    {
      name: 'lab-sitemap',
      hooks: {
        'astro:build:generated'({ dir }) { outputDirectory = dir; },
      },
    },
    sitemap({
      filter(page) {
        const path = new URL(page).pathname;
        return !postRedirects.has(path) && !/^\/(?:lab\/)?(?:posts|category|preview)\//.test(path);
      },
      async serialize(item) {
        const { pathname } = new URL(item.url);
        if (!pathname.startsWith('/lab/') || !pathname.endsWith('/')) return item;
        // LegacyRedirect emits noindex at the start of the generated head.
        const file = await open(new URL(`.${pathname}index.html`, outputDirectory));
        try {
          const { buffer, bytesRead } = await file.read({ length: 512 });
          if (!/<meta name="robots" content="noindex\b/i.test(buffer.toString('utf8', 0, bytesRead))) return item;
        } finally {
          await file.close();
        }
      },
    }),
  ],
  markdown: {
    processor: satteri({
      // Writeups contain shell variables; reserve double dollars for math.
      features: { math: { singleDollarTextMath: false } },
      mdastPlugins: [mathMarkdown],
    }),
    shikiConfig: { themes: { light: 'catppuccin-latte', dark: 'catppuccin-mocha' } },
  },
});
