<script lang="ts" setup>
/**
 * Pichações da Jinx no mural vazio (UiUvMark): ela preenche o lugar da esquerda com o próprio
 * depoimento, e o lança-foguetes assina o da direita. Com `sent`, o lugar dela vai para quem escreveu.
 */
defineProps<{ sent: boolean }>();
</script>

<template>
  <!-- Mesma posição e inclinação dos lugares vagos do HomeTestimonialEmpty. -->
  <UiUvMark class="top-10 left-6 h-49 w-42 origin-top -rotate-5 text-left">
    <template v-if="!sent">
      <!-- Nota: quatro estrelas e uma que explodiu. -->
      <svg viewBox="0 0 130 24" class="absolute top-3.5 left-4 w-33 overflow-visible text-uv-yellow" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3 L17 20 L3 9 L21 8 L7 20 Z M38 2 L42 20 L29 9 L46 8 L33 21 Z M63 3 L68 20 L54 10 L72 8 L58 20 Z M89 2 L93 20 L80 9 L97 8 L84 21 Z" />
        <path d="M117 1 l2 7 l7 -5 l-3 7 l8 2 l-8 3 l4 7 l-7 -4 l-3 7 l-2 -8 l-8 3 l5 -6 l-7 -4 l8 -1 l-3 -7 l6 5 Z" class="text-uv-pink" stroke="currentColor" />
      </svg>
      <span class="absolute top-11 left-4 font-hand text-2xl/7 font-bold whitespace-pre text-uv-cyan">{{ $t('jinx.testimonial') }}</span>
      <UiJinxTag class="absolute -right-3 -bottom-2 w-28 -rotate-3 text-uv-pink" />
    </template>
    <span v-else class="absolute top-9 -left-1 -rotate-4 font-marker text-xl/7 whitespace-pre text-uv-pink [paint-order:stroke] [-webkit-text-stroke:4px_var(--color-uv-ink)]">{{ $t('jinx.mySpot') }}</span>
  </UiUvMark>

  <UiUvMark class="top-10 right-6 h-49 w-42 origin-top rotate-4 text-left">
    <svg viewBox="0 0 168 100" class="absolute top-4 left-0 w-full overflow-visible" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <!-- Lança-foguetes com cara de tubarão, mordendo o ar. -->
      <g stroke="var(--color-uv-cyan)">
        <path d="M150 34 C 128 26, 100 22, 76 24 C 52 25, 30 32, 13 47 L 58 55 C 48 60, 36 66, 24 76 C 48 86, 82 82, 108 76 C 126 72, 140 70, 151 68" />
        <path d="M150 28 C 157 40, 157 60, 151 74 M150 28 C 143 40, 143 62, 151 74" />
        <path d="M84 23 C 90 12, 100 5, 113 3 C 109 12, 110 20, 115 26" />
        <path d="M96 78 L 100 95 L 110 94 L 109 76" />
        <path d="M108 40 q -5 9 0 18 M116 40 q -5 9 0 18 M124 41 q -5 8 0 16" stroke-width="2" />
      </g>
      <path d="M17 48 l5 7 l4 -6 l5 8 l4 -7 l5 8 l4 -6 l5 6 M28 74 l3 -8 l5 6 l4 -9 l5 6 l4 -8" stroke="var(--color-uv-lime)" stroke-width="2" />
      <path d="M66 36 a5 5 0 1 1 5 5 a8 8 0 1 1 -8 -8 M58 26 L 76 31" stroke="var(--color-uv-pink)" />
      <path d="M2 36 l-9 -5 M0 57 l-10 2 M10 82 l-8 7" stroke="var(--color-uv-yellow)" />
    </svg>
    <span class="absolute top-31 left-3 font-hand text-[1.375rem]/6 font-bold whitespace-pre text-uv-lime">{{ $t('jinx.launcher') }}</span>
  </UiUvMark>

  <!-- Risca o "Conte como foi" e pergunta outra coisa. -->
  <UiUvMark v-if="!sent" class="top-26 left-1/2 w-44 -translate-x-1/2">
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" class="h-6 w-full overflow-visible text-uv-cyan" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 12 C 20 5, 40 15, 60 8 S 90 6, 100 9 M98 12 C 70 18, 40 5, 4 15 M3 6 C 30 13, 60 3, 97 14" vector-effect="non-scaling-stroke" />
    </svg>
    <span class="absolute top-5 left-1/2 -translate-x-1/2 -rotate-5 font-marker text-3xl whitespace-nowrap text-uv-pink [paint-order:stroke] [-webkit-text-stroke:5px_var(--color-uv-ink)]">{{ $t('jinx.survived') }}</span>
  </UiUvMark>
</template>
