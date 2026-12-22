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

// A carta está sendo dobrada e enviada (HomeTestimonialMail), no lugar do formulário.
const mailing = ref(false);
const reducedMotion = usePreferredReducedMotion();
const desk = useTemplateRef<HTMLElement>('desk');
const letterTop = useTemplateRef<HTMLElement>('letterTop');
const letterBody = useTemplateRef<HTMLElement>('letterBody');
const mail = useTemplateRef('mail');
// Com o mural vazio, a confirmação é escrita nele, e não em cima da caixa de correio.
const empty = useTemplateRef('empty');
const sending = useTemplateRef<HTMLElement>('sending');
const submitButton = useTemplateRef<HTMLElement>('submitButton');

// Um começo de frase para dar o tom. Sorteado a cada abertura, e não no servidor: o HTML fica em cache.
const noteId = useId();
const STARTERS = 7; // Quantos há em testimonials.starters, nos dois idiomas.
const starter = ref(0);

function drawStarter() {
  // Nunca repete o anterior.
  starter.value = (starter.value + 1 + Math.floor(Math.random() * (STARTERS - 1))) % STARTERS;
}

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
  if (event.newState !== 'open') return;
  drawStarter();
  if (widgetId || !widget.value) return;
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

// Como a pessoa chegou ao campo: o contorno de foco só aparece para quem navega pelo teclado.
const byKeyboard = ref(false);
onKeyStroke('Tab', () => { byKeyboard.value = true; });
useEventListener('pointerdown', () => { byKeyboard.value = false; });

async function sendForm() {
  // Antes da animação: se o Turnstile pedir interação, ele precisa estar visível.
  const turnstileToken = await getToken();
  // Campos opcionais vazios não vão: a API espera ausentes, não strings vazias.
  const body = Object.fromEntries(Object.entries({ ...form, turnstileToken }).filter(([, value]) => value.trim()));
  // Dentro de um objeto, para o await de quem chama não esperar a resposta.
  return { request: $fetch('/api/depoimentos', { method: 'POST', body }) };
}

async function submit() {
  if (status.value === 'sending') return;
  status.value = 'sending';
  try {
    const { request } = await sendForm();
    // Uma recusa imediata mostra o erro direto, sem a carta começar a dobrar e voltar.
    await Promise.race([request, wait(250)]);
    await Promise.all([request, startMailing()]);
    if (mailing.value) await mail.value?.post();
    status.value = 'sent';
    mailing.value = false;
    // O botão focado some junto com o formulário: o foco vai para a confirmação.
    await nextTick();
    if (empty.value) empty.value.confirm();
    else confirmation.value?.focus({ preventScroll: true });
  } catch (error) {
    // A carta volta aberta, com tudo que a pessoa escreveu.
    if (mailing.value) {
      await mail.value?.unpack();
    }
    status.value = 'error';
    if (mailing.value) {
      mailing.value = false;
      // Só depois de o botão voltar a ficar habilitado.
      await nextTick();
      submitButton.value?.focus();
    }
    // Cada token serve para um envio só.
    restartChallenge();
    errorMessage.value = error instanceof FetchError && error.statusCode === 429
      ? t('testimonials.tooMany')
      : t('testimonials.failed');
  }
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function startMailing() {
  if (reducedMotion.value === 'reduce') return;
  mailing.value = true;
  await nextTick();
  if (!desk.value || !letterTop.value || !letterBody.value) return;
  sending.value?.focus({ preventScroll: true });
  await mail.value?.pack([letterTop.value, letterBody.value], desk.value);
}
</script>

<template>
  <template v-if="testimonials?.length || turnstileSiteKey">
  <UiSection id="depoimentos" :title="$t('testimonials.title')" class="scroll-mt-24">
    <HomeTestimonialCarousel v-if="testimonials?.length" :testimonials />
    <HomeTestimonialEmpty v-else ref="empty" :sent="status === 'sent'" :sender="form.name" />

    <div v-if="turnstileSiteKey" ref="desk" class="relative overflow-clip bg-dotted">
      <details v-if="status !== 'sent'" class="group px-4 pt-6 transition-transform not-open:has-[summary:hover]:-translate-y-1.5 motion-reduce:transition-none sm:px-8" :class="{ invisible: mailing }" @toggle="onToggle">
        <!-- Fechada, só a ponta da folha aparece; o passar do mouse puxa um pouco. -->
        <summary ref="letterTop" class="letter flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-hand text-2xl font-bold group-not-open:-mb-2 group-not-open:pb-6 focus-visible:outline-2 focus-visible:-outline-offset-6 focus-visible:outline-(--ink) sm:px-7 [&::-webkit-details-marker]:hidden">
          {{ $t('testimonials.write') }}
          <Icon name="material-symbols:expand-more" class="transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>

        <!-- O corte da abertura fica neste elemento, largo o bastante para não cortar a sombra da folha. -->
        <div class="-mx-4 min-h-0 overflow-clip px-4 sm:-mx-8 sm:px-8">
        <form class="pb-6" :class="{ 'by-keyboard': byKeyboard }" @submit.prevent="submit">
          <div ref="letterBody" class="letter letter-body grid gap-x-6 gap-y-5 px-5 pb-7 sm:grid-cols-2 sm:px-7">
            <p :id="noteId" class="font-hand text-xl/6 font-medium text-pretty sm:col-span-2">{{ $t('testimonials.note') }}</p>
            <label class="field sm:col-span-2">
              {{ $t('testimonials.text') }}
              <textarea v-model="form.text" class="ruled" :placeholder="$t(`testimonials.starters.${starter}`)" :aria-describedby="noteId" required minlength="20" maxlength="800" rows="5" />
            </label>
            <label class="field">
              {{ $t('testimonials.name') }}
              <input v-model="form.name" required minlength="2" maxlength="80" autocomplete="name" />
            </label>
            <label class="field">
              <span>{{ $t('testimonials.role') }} <span class="opacity-75">{{ $t('testimonials.optional') }}</span></span>
              <input v-model="form.role" maxlength="120" autocomplete="organization-title" />
            </label>
            <label class="field sm:col-span-2">
              <span>{{ $t('testimonials.link') }} <span class="opacity-75">{{ $t('testimonials.optional') }}</span></span>
              <input v-model="form.link" type="url" maxlength="300" placeholder="https://www.linkedin.com/in/…" autocomplete="url" />
            </label>
          </div>

          <div aria-hidden="true" class="absolute -left-[9999px]">
            <input v-model="form.website" name="website" tabindex="-1" autocomplete="off" />
          </div>

          <div ref="widget" class="mt-5 empty:hidden" />

          <div class="mt-5 flex flex-wrap items-center gap-3">
            <button
              ref="submitButton"
              type="submit"
              :disabled="status === 'sending'"
              class="cursor-pointer border border-primary bg-primary px-4 py-2 font-mono font-medium text-primary-foreground hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-70"
            >
              {{ status === 'sending' ? $t('testimonials.sending') : $t('testimonials.send') }}
            </button>
            <p role="status" class="text-sm">{{ status === 'error' ? errorMessage : '' }}</p>
          </div>
        </form>
        </div>
      </details>

      <HomeTestimonialMail v-if="mailing || status === 'sent'" ref="mail" :sender="form.name" :sent="status === 'sent'" :class="{ 'absolute! inset-x-0 top-0': status !== 'sent' }" :compact="!testimonials?.length">
        <p v-if="status === 'sent' && testimonials?.length" ref="confirmation" tabindex="-1" class="outline-none">{{ $t('testimonials.receivedTitle') }} {{ $t('testimonials.receivedText') }}.</p>
        <p v-else-if="status !== 'sent'" ref="sending" tabindex="-1" class="sr-only">{{ $t('testimonials.sending') }}</p>
      </HomeTestimonialMail>
    </div>
  </UiSection>

  <UiDivider />
  </template>
</template>

<style scoped>
@reference "~/assets/css/tailwind.css";

/* A folha desenrola ao abrir e recolhe ao fechar. Sem suporte a ::details-content, abre direto. */
details::details-content {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 350ms cubic-bezier(.32, .72, 0, 1), content-visibility 350ms allow-discrete;
}

details[open]::details-content {
  grid-template-rows: 1fr;
}

@media (prefers-reduced-motion: reduce) {
  details::details-content {
    transition: none;
  }
}

/* Continua a folha do summary: a sombra não pode subir na emenda. */
.letter-body {
  /* Sobrepõe 1px, para a emenda não aparecer em posições quebradas. */
  margin-top: -1px;
  clip-path: inset(0 -2rem -2rem);
}

/* Sem citar o details: vale também para a cópia que a animação dobra. */
[open] > .letter:first-child {
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  box-shadow: none;
}

.field {
  @apply relative flex flex-col gap-1 font-mono text-sm;
}

.field input {
  @apply h-9 border-b font-hand text-2xl font-medium;

  border-color: color-mix(in srgb, var(--ink) 65%, transparent);
}

.field ::placeholder {
  color: color-mix(in srgb, var(--ink) 50%, transparent);
}

.field textarea {
  field-sizing: content;
  min-height: 10rem;
  resize: none;
}

/* O campo em foco é passado a caneta: um traço à mão cobre a linha, da esquerda para a direita. */
.field::after {
  position: absolute;
  right: 0;
  bottom: -3px;
  left: 0;
  height: 7px;
  background: var(--ink);
  clip-path: inset(0 100% 0 0);
  content: '';
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 7' preserveAspectRatio='none'%3E%3Cpath d='M1 4.500C40 2 75 5 120 3.500S210 2.500 299 4' fill='none' stroke='%23000' stroke-width='2.600' stroke-linecap='round'/%3E%3C/svg%3E") 0 0 / 100% 100%;
  pointer-events: none;
  transition: clip-path 200ms ease-in;
}

.field:focus-within::after {
  clip-path: inset(0);
  transition: clip-path 450ms cubic-bezier(.3, .7, .2, 1);
}

/* No texto, a pauta também escurece. */
.field textarea {
  transition: --rule 300ms;
}

.field textarea:focus {
  --rule: 48%;
}

/* Campos de texto contam como :focus-visible até no clique; o contorno fica só para o teclado. */
.field :is(input, textarea) {
  outline: none;
}

.by-keyboard .field :is(input, textarea):focus {
  outline: 2px solid var(--ink);
  outline-offset: 5px;
}

/* Mais justo no topo, para não passar por cima do rótulo. */
.by-keyboard .field input:focus {
  outline-offset: 1px;
}

@media (prefers-reduced-motion: reduce) {
  .field::after,
  .field:focus-within::after,
  .field textarea {
    transition: none;
  }
}
</style>
