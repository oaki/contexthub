import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().max(60),
    description: z.string().max(160),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    kind: z.enum(['parents', 'making']),
    game: z.enum(['abacus', 'saskamath', 'memory', 'pinball']).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
