import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { allCategoryNames, normalizeUrlSlug } from './config/categories.js';

const urlSlug = z.string().nullish().transform((value, ctx) => {
  try {
    return normalizeUrlSlug(value);
  } catch (error) {
    ctx.addIssue({ code: 'custom', message: error.message });
    return z.NEVER;
  }
});
const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(''),
    category: z.enum(allCategoryNames()).default('Misc'),
    urlSlug,
    tags: z.array(z.string()).default([]),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date(),
    draft: z.boolean().default(false),
    bodyFont: z.string().nullish(),
    bodySize: z.string().nullish(),
    notionSource: z.string().optional(),
    importedHtml: z.string().optional()
  })
});
export const collections = { posts };
