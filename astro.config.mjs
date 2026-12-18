import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { mathMarkdown } from './src/lib/math-markdown.js';
import { postRedirects } from './src/config/post-redirects.js';

export default defineConfig({
  site: 'https://aviniy.github.io',
  base: '/',
  integrations: [
    sitemap({
      filter(page) {
        const path = new URL(page).pathname;
        return !postRedirects.has(path) && !/^\/(?:lab\/)?(?:posts|category|preview)\//.test(path);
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
