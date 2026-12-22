<script lang="ts" setup>
/**
 * Mural ainda sem cartas: lugares vagos riscados a giz e um convite, com uma seta que aponta para a
 * folha logo abaixo. Com `sent`, o convite é apagado, a confirmação é escrita no lugar dele e um dos
 * lugares fica reservado para quem enviou.
 */
const props = defineProps<{ sent: boolean; sender: string }>();

const root = useTemplateRef<HTMLElement>('root');
const confirmation = useTemplateRef<HTMLElement>('confirmation');
const seen = useElementVisibility(root, { once: true, threshold: 0.6 });
const reducedMotion = usePreferredReducedMotion();

// O lugar é pequeno: só o primeiro nome.
const firstName = computed(() => props.sender.trim().split(/\s+/)[0]);

/** Leva o foco à confirmação. Depois de um formulário alto, o mural pode ter ficado acima da tela. */
function confirm() {
  confirmation.value?.focus({ preventScroll: true });
  root.value?.scrollIntoView({ block: 'nearest', behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' });
}

defineExpose({ confirm });
</script>

<template>
  <div ref="root" class="relative scroll-mt-20 bg-dotted px-4 pt-12 text-center" :class="{ seen, sent }">
    <!-- O #chalk do layout abre falhas demais para letras: aqui o grão é mais leve. -->
    <svg width="0" height="0" class="absolute" aria-hidden="true">
      <filter id="chalk-text" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" result="displaced" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.2 2" result="holes" />
        <feComposite in="displaced" in2="holes" operator="in" />
      </filter>
    </svg>

    <HomeTestimonialSpot class="absolute! top-10 left-6 hidden w-42 -rotate-5 sm:block" :pin="0" :name="sent ? firstName : undefined" />
    <HomeTestimonialSpot class="absolute! top-10 right-6 hidden w-42 rotate-4 sm:block" :pin="1" />

    <HomeTestimonialJinx :sent />

    <!-- As duas mensagens dividem o mesmo lugar: o mural não muda de altura. -->
    <div class="grid justify-items-center *:[grid-area:1/1]">
      <div class="invite" :aria-hidden="sent">
        <p class="chalk-text">
          <span class="block text-[2.625rem]/12">{{ $t('testimonials.inviteTitle') }}</span>
          <span class="mt-1 block text-3xl">{{ $t('testimonials.inviteText') }}</span>
        </p>
        <svg viewBox="0 0 120 130" class="arrow chalk mx-auto mt-3 -mb-1 h-32" aria-hidden="true">
          <path pathLength="1" d="M60 5 C 22 16, 12 60, 46 66 C 74 70, 80 36, 55 37 C 28 39, 36 90, 64 119" />
          <path pathLength="1" d="M42 108 C 50 113, 58 117, 65 121 C 67 112, 70 104, 73 95" />
        </svg>
      </div>

      <div v-if="sent">
        <p ref="confirmation" tabindex="-1" class="chalk-text outline-none">
          <span class="write block text-[2.625rem]/12">{{ $t('testimonials.receivedTitle') }}</span>
          <span class="write mt-1 block max-w-64 text-3xl text-balance">{{ $t('testimonials.receivedText') }}</span>
        </p>
        <!-- No celular não há margem para os lugares: o reservado vem logo abaixo do texto. -->
        <HomeTestimonialSpot class="mx-auto mt-3 w-24 sm:hidden" :name="firstName" />
      </div>
    </div>

    <svg v-if="sent" viewBox="0 0 176 80" class="arrow chalk absolute top-46 left-52 hidden w-44 sm:block" aria-hidden="true">
      <path pathLength="1" d="M168 6 C 166 48, 118 78, 98 50 C 84 26, 122 12, 122 42 C 120 80, 52 72, 9 36" />
      <path pathLength="1" d="M31 31 C 23 33, 15 34, 8 35 C 11 43, 15 50, 21 58" />
    </svg>
  </div>
</template>

<style scoped>
.chalk {
  overflow: visible;
  fill: none;
  stroke: var(--foreground);
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: url(#chalk);
}

.chalk-text {
  color: var(--primary);
  font-family: var(--font-hand);
  font-weight: 700;
  -webkit-text-stroke: .5px;
  filter: url(#chalk-text);
}

.arrow path {
  stroke-width: 3.4;
  stroke-dasharray: 1;
}

.sent .invite {
  visibility: hidden;
}

/* Luz apagada: o convite recua e dá espaço para as pichações. */
html[data-lights="off"] .invite {
  opacity: .3;
}

@media (prefers-reduced-motion: no-preference) {
  /* A opacidade esconde o ponto que a ponta redonda deixa antes de o traço começar. */
  .arrow path {
    opacity: 0;
    stroke-dashoffset: 1;
  }

  .seen .arrow path {
    animation: draw 700ms var(--delay, 250ms) cubic-bezier(.5, 0, .3, 1) forwards;
  }

  .seen .arrow path:last-child {
    animation-duration: 260ms;
    animation-delay: calc(var(--delay, 250ms) + 700ms);
  }

  /* Passada de apagador, da esquerda para a direita; a confirmação vem escrita logo atrás. */
  .sent .invite {
    animation: erase 450ms ease-in-out both;
  }

  .write {
    animation: write 500ms 350ms ease-out both;
  }

  .write + .write {
    animation-duration: 800ms;
    animation-delay: 800ms;
  }

  .sent > .arrow {
    --delay: 1500ms;
  }
}

@keyframes draw {
  1% {
    opacity: 1;
  }

  to {
    opacity: 1;
    stroke-dashoffset: 0;
  }
}

@keyframes erase {
  from {
    clip-path: inset(-1rem -1rem -1rem -1rem);
    visibility: visible;
  }

  to {
    clip-path: inset(-1rem -1rem -1rem calc(100% + 1rem));
    visibility: hidden;
  }
}

/* Folga nas bordas: as letras de mão passam da caixa da linha. */
@keyframes write {
  from {
    clip-path: inset(-.5rem 100% -.5rem -.5rem);
  }

  to {
    clip-path: inset(-.5rem);
  }
}
</style>
