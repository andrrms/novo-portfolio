<script lang="ts" setup>
import type { Testimonial } from '#shared/testimonial';

/**
 * Um depoimento escrito em papel de carta. Com `clamped`, o texto tem altura máxima e, se não couber,
 * um adesivo oferece o resto; o clique vale na carta inteira e emite `expand`.
 */
const props = defineProps<{
  testimonial: Testimonial;
  clamped?: boolean;
  /** Qual adesivo usar no "ver mais". */
  variant?: number;
}>();

const emit = defineEmits<{ expand: [] }>();

const { locale } = useI18n();
const date = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(props.testimonial.date)));

const LINES = 7;
const text = useTemplateRef<HTMLElement>('text');
// O servidor não sabe se o texto cabe: o adesivo sempre vai no HTML, e o CSS só o mostra se não couber.
// A medida aqui apenas tira o que já estava escondido.
const overflows = ref(props.clamped);
useResizeObserver(text, () => {
  if (!props.clamped || !text.value) return;
  overflows.value = text.value.offsetHeight > LINES * Number.parseFloat(getComputedStyle(text.value).lineHeight) + 1;
});
</script>

<template>
  <!-- O clique do adesivo sobe até aqui: é por ele que o teclado abre a carta. -->
  <figure class="letter px-5 pt-5 pb-5 sm:px-7" :class="{ 'cursor-pointer': overflows }" @click="overflows && emit('expand')">
    <time :datetime="testimonial.date" class="block text-end font-hand text-xl/8">{{ date }}</time>
    <div :class="{ clamped }" :style="{ '--lines': LINES }">
      <div class="relative">
        <blockquote ref="text" class="ruled whitespace-pre-line wrap-break-word">{{ testimonial.text }}</blockquote>
        <HomeTestimonialSticker v-if="overflows" class="sticker-spot" :variant="variant ?? 0" :aria-label="`${$t('testimonials.more')}: ${testimonial.name}`">{{ $t('testimonials.more') }}</HomeTestimonialSticker>
      </div>
    </div>

    <!-- relative: fica por cima da folga do corte, para o link da assinatura receber o clique. -->
    <figcaption class="relative mt-4 text-end text-sm">
      <a v-if="testimonial.link" :href="testimonial.link" target="_blank" rel="noopener noreferrer nofollow" class="font-hand text-3xl font-bold underline decoration-1 underline-offset-4 hover:decoration-2" @click.stop>{{ testimonial.name }}</a>
      <span v-else class="font-hand text-3xl font-bold">{{ testimonial.name }}</span>
      <span v-if="testimonial.role" class="mt-1 block">{{ testimonial.role }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
/* Corta em --lines linhas, com folga em volta para o adesivo, que passa da borda do texto. */
.clamped {
  --limit: calc(var(--lines) * 2rem);

  max-height: calc(var(--limit) + 2rem);
  margin: 0 -1.25rem -2rem;
  padding: 0 1.25rem 2rem;
  overflow: clip;
}

/* 100% é a altura do texto inteiro. Multiplicada, a diferença até o limite vira um "se": o esmaecido só
   tem tamanho, e o adesivo só fica dentro do corte, quando o texto passa do limite. */
.clamped blockquote {
  mask-image: linear-gradient(#000 calc(var(--limit) - clamp(0px, (100% - var(--limit) - 1px) * 999, 6rem)), transparent var(--limit));
}

.clamped .sticker-spot {
  z-index: 1;
  top: calc(var(--limit) - 2rem + max(0px, (var(--limit) + 1px - 100%) * 999));
  bottom: auto;
}
</style>
