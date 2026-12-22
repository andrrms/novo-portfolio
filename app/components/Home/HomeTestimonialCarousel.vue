<script lang="ts" setup>
import type { Testimonial } from '#shared/testimonial';

/**
 * Mural de cartas presas com alfinetes, com rolagem horizontal. A que não cabe no tamanho máximo sai da fila e abre em
 * tela cheia, por cima da página (View Transition `letter`, em tailwind.css).
 */
const props = defineProps<{
  testimonials: Testimonial[];
}>();

const list = useTemplateRef<HTMLElement>('list');
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const reducedMotion = usePreferredReducedMotion();

const canGoBack = ref(false);
// Palpite para o servidor, para a seta não aparecer depois.
const canGoForward = ref(props.testimonials.length > 2);

function measure() {
  if (!list.value) return;
  const { scrollLeft, scrollWidth, clientWidth } = list.value;
  canGoBack.value = scrollLeft > 1;
  canGoForward.value = scrollLeft + clientWidth < scrollWidth - 1;
}
useResizeObserver(list, measure);
useEventListener(list, 'scroll', measure, { passive: true });

const { dragging } = useDragScroll(list);

function scroll(direction: 1 | -1) {
  const [first, second] = list.value?.children ?? [];
  if (!first || !second) return;
  const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
  list.value?.scrollBy({ left: step * direction, behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' });
}

const expanded = ref<number>();
// O alfinete some antes de a carta sair, senão ficaria parado por cima dela, e é espetado quando ela volta.
const unpinned = ref<number>();
const pinning = ref<number>();
const letter = computed(() => expanded.value === undefined ? undefined : props.testimonials[expanded.value]);

const cardAt = (index: number) => list.value?.children[index]?.querySelector<HTMLElement>('.letter');

// Sem a própria sombra na foto da transição: quem a desenha é o grupo.
const setTransitioning = (card: HTMLElement, active: boolean) =>
  Object.assign(card.style, { viewTransitionName: active ? 'letter' : '', boxShadow: active ? 'none' : '' });

async function transition(update: () => Promise<void>) {
  if (!document.startViewTransition || reducedMotion.value === 'reduce') return update();
  await document.startViewTransition(update).finished;
}

// O mesmo nome passa da carta da fila para a aberta, e na volta o contrário: nunca as duas juntas.
async function open(index: number) {
  const card = cardAt(index);
  if (!card) return;
  unpinned.value = index;
  await nextTick();
  setTransitioning(card, true);
  await transition(async () => {
    setTransitioning(card, false);
    expanded.value = index;
    await nextTick();
    dialog.value?.showModal();
  });
}

async function close() {
  const card = expanded.value === undefined ? undefined : cardAt(expanded.value);
  if (!card) return;
  await transition(async () => {
    pinning.value = expanded.value;
    expanded.value = undefined;
    unpinned.value = undefined;
    // A carta volta a aparecer antes de fechar, para o foco poder voltar ao botão dela.
    await nextTick();
    dialog.value?.close();
    setTransitioning(card, true);
  });
  setTransitioning(card, false);
  pinning.value = undefined;
}
</script>

<template>
  <div class="relative border-b border-foreground-muted">
    <ul ref="list" class="carousel flex min-h-124 items-start snap-x snap-proximity scroll-px-4 justify-center-safe gap-6 overflow-x-auto bg-dotted px-4 pt-10 pb-8 sm:scroll-px-8 sm:px-8" :class="{ grabbable: canGoBack || canGoForward, dragging }">
      <li v-for="(testimonial, index) in testimonials" :key="`${testimonial.date}-${testimonial.name}`" class="relative w-88 max-w-[85%] shrink-0 origin-top snap-start odd:-rotate-1 even:rotate-1">
        <HomeTestimonialLetter :testimonial :variant="index" clamped :class="{ invisible: expanded === index }" @expand="open(index)" />
        <HomeTestimonialPin v-show="unpinned !== index" :variant="index" :style="{ viewTransitionName: pinning === index ? 'letter-pin' : undefined }" />
      </li>
    </ul>

    <!-- Em cima da linha da coluna, para não cobrir o texto das cartas. No toque, basta arrastar. -->
    <button
      v-for="{ direction, enabled, label, icon, side } in [
        { direction: -1, enabled: canGoBack, label: $t('testimonials.previous'), icon: 'material-symbols:arrow-back-rounded', side: 'left-1 lg:-left-5.5' },
        { direction: 1, enabled: canGoForward, label: $t('testimonials.next'), icon: 'material-symbols:arrow-forward-rounded', side: 'right-1 lg:-right-5.5' },
      ] as const"
      :key="direction"
      type="button"
      class="absolute top-1/2 z-2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-[opacity,scale] duration-200 hover:scale-108 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary aria-disabled:pointer-events-none aria-disabled:opacity-0 motion-reduce:transition-none pointer-coarse:hidden"
      :class="side"
      :aria-label="label"
      :aria-disabled="!enabled"
      :tabindex="enabled ? undefined : -1"
      @click="scroll(direction)"
    >
      <Icon :name="icon" size="1.375em" />
    </button>

    <dialog
      ref="dialog"
      class="m-0 size-full max-h-none max-w-none overflow-y-auto overscroll-contain bg-transparent px-4 py-20 backdrop:bg-(--backdrop) open:grid"
      :aria-label="letter?.name"
      @cancel.prevent="close"
      @click.self="close"
    >
      <template v-if="letter">
        <HomeTestimonialLetter :testimonial="letter" class="expanded m-auto w-full max-w-2xl" />
        <!-- autofocus: sem ele o foco iria para o link da assinatura e a carta longa abriria pelo fim. -->
        <button type="button" autofocus class="fixed top-4 right-4 grid size-12 cursor-pointer place-items-center bg-primary text-primary-foreground hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" :aria-label="$t('testimonials.close')" @click="close">
          <Icon name="material-symbols:close-rounded" size="1.5em" />
        </button>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
/* As setas e a carta cortada na borda já mostram que há mais. */
.carousel {
  scrollbar-width: none;
}

/* Com o mouse, arrastar move a lista em vez de selecionar o texto. */
@media (pointer: fine) {
  .grabbable {
    cursor: grab;
    user-select: none;
  }

  .dragging,
  .dragging :deep(*) {
    cursor: grabbing;
  }
}

/* Carta mais alta que a tela: barra discreta sobre o fundo escuro. */
dialog {
  scrollbar-color: rgb(255 255 255 / .4) transparent;
  scrollbar-width: thin;
}

.expanded {
  view-transition-name: letter;
  box-shadow: none;
}
</style>
