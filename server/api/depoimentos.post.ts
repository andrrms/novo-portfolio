import { z } from 'zod';
import { testimonialInput } from '#shared/testimonial';

const body = testimonialInput.extend({
  turnstileToken: z.string().min(1),
  // Campo escondido: só robô preenche.
  website: z.string().max(0).optional(),
});

const LIMIT_PER_HOUR = 3;

/**
 * Recebe um depoimento e abre um PR com ele no repositório de depoimentos. O merge publica, fechar
 * o PR descarta. Antes, passa pelo Turnstile e por um limite de envios por IP.
 */
export default defineEventHandler(async (event) => {
  const repo = useTestimonialsRepo();
  // Em dev, sem token, finge o envio com a demora real, para dar para ver a animação inteira.
  if (import.meta.dev && !repo) {
    await new Promise(resolve => setTimeout(resolve, 3000));
    setResponseStatus(event, 201);
    return null;
  }
  const { turnstileSecretKey } = useRuntimeConfig();
  if (!repo || !turnstileSecretKey) throw createError({ statusCode: 503 });

  const { turnstileToken, website: _, ...input } = await readValidatedBody(event, body.parse);
  const ip = getRequestIP(event, { xForwardedFor: true }) ?? 'unknown';

  const storage = useStorage('cache');
  const key = `depoimentos:ip:${ip}`;
  // Janela guardada com o próprio vencimento: o storage em memória ignora ttl.
  const stored = await storage.getItem<{ count: number; resetAt: number }>(key);
  const quota = stored && stored.resetAt > Date.now() ? stored : { count: 0, resetAt: Date.now() + 60 * 60 * 1000 };
  if (quota.count >= LIMIT_PER_HOUR) throw createError({ statusCode: 429 });

  const verification = await $fetch<{ success: boolean }>('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: { secret: turnstileSecretKey, response: turnstileToken, remoteip: ip },
    timeout: 5000,
  });
  if (!verification.success) throw createError({ statusCode: 403 });

  await storage.setItem(key, { ...quota, count: quota.count + 1 });

  // Nome do arquivo e da branch vêm da data e de um id aleatório, nunca do que o visitante escreveu.
  const date = new Date().toISOString().slice(0, 10);
  const id = `${date}-${crypto.randomUUID().slice(0, 8)}`;
  const branch = `depoimento/${id}`;
  const content = `${JSON.stringify({ ...input, date }, null, 2)}\n`;

  const main = await repo<{ object: { sha: string } }>('/git/ref/heads/main');
  await repo('/git/refs', { method: 'POST', body: { ref: `refs/heads/${branch}`, sha: main.object.sha } });
  await repo(`/contents/${id}.json`, {
    method: 'PUT',
    body: {
      message: `Depoimento de ${input.name}`,
      content: btoa(String.fromCharCode(...new TextEncoder().encode(content))),
      branch,
    },
  });
  await repo('/pulls', {
    method: 'POST',
    body: {
      title: `Depoimento de ${input.name}`,
      head: branch,
      base: 'main',
      body: [input.text, input.role, input.link].filter(Boolean).join('\n\n'),
    },
  });

  setResponseStatus(event, 201);
  return null;
});
