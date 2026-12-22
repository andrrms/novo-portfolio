import { z } from 'zod';

/**
 * Depoimento como o visitante envia. O mesmo schema valida o formulário, a API e os arquivos lidos do
 * repositório de depoimentos, que podem ter sido editados à mão no PR.
 */
export const testimonialInput = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().max(120).optional(),
  // Só http(s): o link vira href, e um "javascript:" passaria pelo escape do Vue.
  link: z.url({ protocol: /^https?$/ }).max(300).optional(),
  text: z.string().trim().min(20).max(800),
});

export const testimonial = testimonialInput.extend({
  date: z.iso.date(),
});

export type TestimonialInput = z.infer<typeof testimonialInput>;
export type Testimonial = z.infer<typeof testimonial>;
