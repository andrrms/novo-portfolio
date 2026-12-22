<script lang="ts" setup>
/** Lugar vago no mural, riscado a giz. Com `name`, fica reservado: o nome entra no lugar da assinatura. */
defineProps<{ pin?: number; name?: string }>();
</script>

<template>
  <div class="spot relative origin-top" :class="{ reserved: name }" aria-hidden="true">
    <svg viewBox="0 0 168 196">
      <path d="M5 6 C 50 3, 118 8, 163 5 C 166 60, 161 130, 164 190 C 110 193, 60 188, 4 191 C 2 130, 7 66, 4 5" stroke-width="2.4" stroke-dasharray="9 8" />
      <path d="M24 62 C 60 60, 110 64, 144 61 M24 90 C 70 92, 100 88, 144 90 M24 118 C 50 116, 72 120, 96 117" stroke-width="2" />
      <path v-if="!name" d="M96 160 C 104 146, 110 172, 118 158 S 132 152, 144 160" stroke-width="2" />
    </svg>
    <span v-if="name" class="name">{{ name }}</span>
    <HomeTestimonialPin v-if="pin !== undefined" :variant="pin" />
  </div>
</template>

<style scoped>
.spot {
  /* Os tamanhos do nome acompanham a largura do lugar. */
  container-type: inline-size;
}

svg:not(.pin) {
  overflow: visible;
  fill: none;
  stroke: var(--foreground);
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: .45;
  filter: url(#chalk);
}

.reserved svg:not(.pin) {
  opacity: .9;
}

/* Luz apagada: as linhas recuam para não atrapalhar as pichações (HomeTestimonialJinx). */
html[data-lights="off"] .spot:not(.reserved) svg:not(.pin) {
  opacity: .2;
}

.name {
  position: absolute;
  right: 12%;
  bottom: 9%;
  max-width: 76%;
  overflow: hidden;
  padding-inline: .15em;
  color: var(--primary);
  font: 700 17cqw/1.3 var(--font-hand);
  text-overflow: ellipsis;
  white-space: nowrap;
  filter: url(#chalk-text);
}

@media (prefers-reduced-motion: no-preference) {
  .reserved svg:not(.pin) {
    transition: opacity 500ms 2300ms;
  }

  /* Assinado por último, quando a seta chega ao lugar. */
  .name {
    animation: sign 600ms 2400ms ease-out both;
  }
}

@keyframes sign {
  from {
    clip-path: inset(0 100% 0 0);
  }

  to {
    clip-path: inset(0);
  }
}
</style>
