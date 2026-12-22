<script lang="ts" setup>
/**
 * Botão em forma de adesivo, com a borda branca dos adesivos das margens (UiSticker).
 * `variant` pode ser o índice da carta: vizinhas nunca saem iguais.
 */
const props = defineProps<{ variant: number }>();

const INK = '#1B2370';

// Contornos em 112×48, com folga para a borda; o texto fica centralizado por cima.
const STICKERS = [
  // Balão de fala
  { path: 'M14 5 H98 Q107 5 107 14 V28 Q107 37 98 37 H38 L26 45 L27 37 H14 Q5 37 5 28 V14 Q5 5 14 5 Z', background: '#F5C518', color: INK, rotate: -5, left: '0.25rem', lift: -3 },
  // Estrela de promoção
  { path: 'M56 3 L65 9 L76 4 L82 11 L95 8 L97 16 L109 18 L105 25 L109 32 L97 34 L95 42 L82 39 L76 45 L65 41 L56 46 L47 41 L36 45 L30 39 L17 42 L15 34 L3 32 L7 25 L3 18 L15 16 L17 8 L30 11 L36 4 L47 9 Z', background: '#C92F14', color: '#fff', rotate: 6, left: '1.5rem', lift: 0 },
  // Ingresso
  { path: 'M8 6 H104 V17 A7 7 0 0 0 104 31 V42 H8 V31 A7 7 0 0 0 8 17 Z', background: '#187A41', color: '#fff', rotate: -3, left: '0.75rem', lift: 0 },
  // Nuvem
  { path: 'M24 42 Q6 43 5 30 Q5 20 17 18 Q20 6 35 9 Q44 1 58 6 Q72 1 81 10 Q96 7 98 19 Q109 22 107 32 Q105 43 90 42 Z', background: '#FF9A3D', color: INK, rotate: 4, left: '0', lift: 2 },
  // Etiqueta com ponta
  { path: 'M8 6 H88 Q91 6 93 8 L106 22 Q108 24 106 26 L93 40 Q91 42 88 42 H8 Q5 42 5 39 V9 Q5 6 8 6 Z', background: '#2438C6', color: '#fff', rotate: -6, left: '1rem', lift: 0 },
];

const sticker = computed(() => STICKERS[props.variant % STICKERS.length]!);
</script>

<template>
  <button type="button" class="more" :style="{ 'left': sticker.left, 'color': sticker.color, '--rotate': `${sticker.rotate}deg` }">
    <svg viewBox="0 0 112 48" aria-hidden="true">
      <path :d="sticker.path" :fill="sticker.background" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke" />
    </svg>
    <span class="relative" :style="{ top: `${sticker.lift}px` }"><slot /></span>
  </button>
</template>

<style scoped>
.more {
  position: absolute;
  bottom: -1rem;
  display: grid;
  width: 112px;
  height: 48px;
  place-items: center;
  cursor: pointer;
  font: 700 1.25rem/1 var(--font-hand);
  white-space: nowrap;
  transform: rotate(var(--rotate));
  transition: transform 200ms cubic-bezier(.2, .8, .2, 1);
}

.more svg {
  position: absolute;
  inset: 0;
  overflow: visible;
  filter: drop-shadow(0 1px 0 rgb(10 16 80 / .35)) drop-shadow(0 2px 3px rgb(10 16 80 / .2));
}

.more:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 3px;
}

/* A carta inteira é clicável, então o adesivo responde ao mouse em qualquer ponto dela. */
.letter:hover .more {
  transform: rotate(0deg) scale(1.08);
}

@media (prefers-reduced-motion: reduce) {
  .more {
    transition: none;
  }
}
</style>
