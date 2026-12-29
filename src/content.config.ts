import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Files starting with "_" are ignored, so _template.md never publishes.
const blog = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(), // set when a post is revised: shown as "Updated" and used as dateModified
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    image: z.string().optional(), // own link-preview picture, a file in src/assets/blog/
    imageAlt: z.string().optional(),
  }),
});

export const collections = { blog };
