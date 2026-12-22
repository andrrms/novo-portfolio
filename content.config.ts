import { defineContentConfig, defineCollection, z } from '@nuxt/content';

const projectSchema = z.object({
  host: z.string(),
  tags: z.array(z.string()),
  order: z.number(),
});

export default defineContentConfig({
  collections: {
    content: defineCollection({
      type: 'page',
      source: {
        include: '**/*.md',
        exclude: ['projetos/**', 'en/**'],
      },
    }),
    // Cada arquivo vira um card na home e a página /projetos/<arquivo>.
    projetos: defineCollection({
      type: 'page',
      source: 'projetos/*.md',
      schema: projectSchema,
    }),
    // A versão em inglês, com o mesmo nome de arquivo: /en/projects/<arquivo>.
    projects: defineCollection({
      type: 'page',
      source: 'en/projects/*.md',
      schema: projectSchema,
    }),
  },
});
