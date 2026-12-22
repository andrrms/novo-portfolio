<script lang="ts" setup>
import { FetchError } from 'ofetch';

interface Turnstile {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

/**
 * Depoimentos aprovados e o formulário para escrever um. O envio abre um PR no repositório de
 * depoimentos (server/api/depoimentos.post.ts); só aparece aqui depois do merge.
 * Sem a chave do Turnstile, o formulário não aparece.
 */
const { t, locale } = useI18n();
const { turnstileSiteKey } = useRuntimeConfig().public;
// Guardada no payload: a volta para a home, vindo de um projeto, não espera a rede.
const { data: testimonials } = await useFetch('/api/depoimentos', {
  getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key],
});

const form = reactive({ name: '', role: '', link: '', text: '', website: '' });
const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle');
const errorMessage = ref('');

// O Turnstile só carrega quando o formulário abre.
const widget = useTemplateRef<HTMLElement>('widget');
const confirmation = useTemplateRef<HTMLElement>('confirmation');
let widgetId: string | undefined;
// Pronto antes do envio na maioria das vezes: o desafio roda enquanto a pessoa escreve.
let token: string | undefined;
let failed = false;
let pendingToken: { resolve: (token: string) => void; reject: () => void } | undefined;

const { load } = useScriptTag('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', undefined, { manual: true });

async function onToggle(event: ToggleEvent) {
  if (event.newState !== 'open' || widgetId || !widget.value) return;
  await load();
  widgetId = window.turnstile?.render(widget.value, {
    'sitekey': turnstileSiteKey,
    // Só aparece quando precisa de interação.
    'appearance': 'interaction-only',
    'language': locale.value.toLowerCase(),
    'callback': (value: string) => {
      token = value;
      pendingToken?.resolve(value);
    },
    // O token vale 5 minutos; vencido, o Turnstile busca outro sozinho.
    'expired-callback': () => {
      token = undefined;
    },
    'error-callback': onFailure,
    'timeout-callback': onFailure,
    'unsupported-callback': onFailure,
  });
}

// Destrava o envio que estiver esperando, em vez de deixá-lo em "Enviando…".
function onFailure() {
  failed = true;
  pendingToken?.reject();
}

function restartChallenge() {
  token = undefined;
  failed = false;
  if (widgetId) window.turnstile?.reset(widgetId);
}

function getToken() {
  return new Promise<string>((resolve, reject) => {
    if (!widgetId) return reject();
    if (token) return resolve(token);
    pendingToken = { resolve, reject };
    if (failed) restartChallenge();
  });
}

async function submit() {
  status.value = 'sending';
  try {
    const turnstileToken = await getToken();
    // Campos opcionais vazios não vão: a API espera ausentes, não strings vazias.
    const body = Object.fromEntries(Object.entries({ ...form, turnstileToken }).filter(([, value]) => value.trim()));
    await $fetch('/api/depoimentos', { method: 'POST', body });
    status.value = 'sent';
    // O botão focado some junto com o formulário: o foco vai para a confirmação.
    await nextTick();
    confirmation.value?.focus();
  } catch (error) {
    status.value = 'error';
    // Cada token serve para um envio só.
    restartChallenge();
    errorMessage.value = error instanceof FetchError && error.statusCode === 429
      ? t('testimonials.tooMany')
      : t('testimonials.failed');
  }
}
</script>

<template>
  <template v-if="testimonials?.length || turnstileSiteKey">
  <UiSection id="depoimentos" :title="$t('testimonials.title')" class="scroll-mt-24">
    <ul v-if="testimonials?.length" class="divide-y divide-foreground-muted border-b border-foreground-muted">
      <li v-for="testimonial in testimonials" :key="`${testimonial.date}-${testimonial.name}`">
        <figure class="space-y-3 p-4">
          <blockquote class="whitespace-pre-line">{{ testimonial.text }}</blockquote>
          <figcaption class="text-sm text-foreground-accent">
            <a v-if="testimonial.link" :href="testimonial.link" target="_blank" rel="noopener noreferrer nofollow" class="font-medium text-foreground underline underline-offset-3 hover:text-primary">{{ testimonial.name }}</a>
            <span v-else class="font-medium text-foreground">{{ testimonial.name }}</span>
            <template v-if="testimonial.role">, {{ testimonial.role }}</template>
          </figcaption>
        </figure>
      </li>
    </ul>

    <details v-if="turnstileSiteKey" class="group" @toggle="onToggle">
      <summary class="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-mono font-medium text-primary hover:underline underline-offset-3 focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        {{ $t('testimonials.write') }}
        <Icon name="material-symbols:expand-more" size="1.5em" class="transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>

      <p v-if="status === 'sent'" ref="confirmation" tabindex="-1" class="px-4 pb-4 outline-none">{{ $t('testimonials.received') }}</p>

      <form v-else class="grid gap-4 px-4 pb-4 sm:grid-cols-2" @submit.prevent="submit">
        <label class="field">
          {{ $t('testimonials.name') }}
          <input v-model="form.name" required minlength="2" maxlength="80" autocomplete="name" />
        </label>
        <label class="field">
          <span>{{ $t('testimonials.role') }} <span class="text-foreground-accent">{{ $t('testimonials.optional') }}</span></span>
          <input v-model="form.role" maxlength="120" autocomplete="organization-title" />
        </label>
        <label class="field sm:col-span-2">
          <span>{{ $t('testimonials.link') }} <span class="text-foreground-accent">{{ $t('testimonials.optional') }}</span></span>
          <input v-model="form.link" type="url" maxlength="300" placeholder="https://www.linkedin.com/in/…" autocomplete="url" />
        </label>
        <label class="field sm:col-span-2">
          {{ $t('testimonials.text') }}
          <textarea v-model="form.text" required minlength="20" maxlength="800" rows="5" />
        </label>

        <div aria-hidden="true" class="absolute -left-[9999px]">
          <input v-model="form.website" name="website" tabindex="-1" autocomplete="off" />
        </div>

        <div ref="widget" class="empty:hidden sm:col-span-2" />

        <div class="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            type="submit"
            :disabled="status === 'sending'"
            class="cursor-pointer border border-primary bg-primary px-4 py-2 font-mono font-medium text-primary-foreground hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70"
          >
            {{ status === 'sending' ? $t('testimonials.sending') : $t('testimonials.send') }}
          </button>
          <p role="status" class="text-sm">{{ status === 'error' ? errorMessage : '' }}</p>
        </div>
      </form>
    </details>
  </UiSection>

  <UiDivider />
  </template>
</template>

<style scoped>
@reference "~/assets/css/tailwind.css";

.field {
  @apply flex flex-col gap-1.5 font-mono text-sm;
}

.field :is(input, textarea) {
  @apply border border-foreground-muted bg-background-muted px-3 py-2 font-sans text-base text-foreground placeholder:text-foreground-accent;
}

.field :is(input, textarea):focus-visible {
  @apply outline-2 outline-offset-0 outline-primary;
}
</style>
