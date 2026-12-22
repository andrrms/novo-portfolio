<script lang="ts" setup>
/**
 * Alfinete que prende a carta no mural. A ponta fica no ponto onde o componente é posicionado.
 * `variant` pode ser o índice da carta: vizinhas nunca saem iguais.
 *
 * O desenho é a projeção de um sólido de revolução espetado no papel: cada peça é uma pilha de discos
 * ao longo do eixo, e cada disco vira uma elipse. O eixo soma a inclinação do próprio alfinete com o
 * ângulo de onde ele é visto, que muda com a posição na tela. A sombra cai no papel, então não muda.
 */
const props = defineProps<{ variant: number }>();

// Inclinação e direções são tangentes: quanto se anda em x e y para cada unidade que sai do papel.
type Vector = readonly [x: number, y: number];
type Disc = readonly [height: number, radius: number];

const SHAPES: Record<'push' | 'ball' | 'tack', { metal?: boolean; discs: Disc[] }[]> = {
  push: [
    { metal: true, discs: [[0, 0.8], [12, 0.8]] },
    { discs: [[12, 8.5], [14, 9.5], [16, 8.5]] },
    { discs: [[16, 5.6], [22, 4.4], [34, 5.4]] },
    { discs: [[34, 8], [36, 8.8], [39, 8.2]] },
  ],
  ball: [{ metal: true, discs: [[0, 0.8], [22, 0.8]] }],
  tack: [{ discs: [[0, 10], [2, 10]] }],
};
// Partes arredondadas, desenhadas por cima: centro ao longo do eixo e raio.
const DOMES = { push: undefined, ball: [30, 9.5], tack: [4, 9] } as const;

// shade é a cor no escuro: misturar preto deixaria o amarelo cinza.
const PINS = [
  { shape: 'push', color: '#E2381B', shade: '#5A0A00', lean: [0.35, -0.95], left: 50 },
  { shape: 'ball', color: '#F5C518', shade: '#8A4B00', lean: [-0.3, -0.8], left: 46 },
  { shape: 'tack', color: '#D9A900', shade: '#5C3500', lean: [0, 0], left: 52 },
  { shape: 'push', color: '#1E8E4E', shade: '#04331A', lean: [-0.45, -0.9], left: 54 },
  { shape: 'ball', color: '#E2381B', shade: '#5A0A00', lean: [0.35, -0.75], left: 49 },
  { shape: 'push', color: '#F5C518', shade: '#8A4B00', lean: [0.12, -1], left: 45 },
  { shape: 'ball', color: '#3D8BFF', shade: '#0B2A73', lean: [-0.15, -0.85], left: 53 },
  { shape: 'tack', color: '#C9CDD6', shade: '#3B4052', lean: [0, 0], left: 47 },
] as const;

// Luz de cima e da esquerda, a mesma da fita cassete em repouso.
const LIGHT: Vector = [-0.55, -0.83];
const SHADOW: Vector = [0.6, 1.15];
// Distância de quem olha, em px: menor, a perspectiva muda mais com a rolagem.
const VIEW_DISTANCE = 1300;
const MAX_VIEW = 0.4;

const pin = computed(() => PINS[props.variant % PINS.length]!);
const id = useId();

const round = (value: number) => Math.round(value * 100) / 100;

/** Contorno do tronco de cone entre dois discos: as duas elipses e as tangentes que as ligam. */
function frustum([h1, r1]: Disc, [h2, r2]: Disc, slope: number, squash: number) {
  const y1 = -h1 * slope / squash;
  const y2 = -h2 * slope / squash;
  const distance = y1 - y2;
  // Visto quase de frente, um disco esconde o outro.
  if (distance <= Math.abs(r1 - r2)) return r1 > r2 ? ellipse([h1, r1], slope, squash) : ellipse([h2, r2], slope, squash);
  const sin = (r1 - r2) / distance;
  const cos = Math.sqrt(1 - sin ** 2);
  const point = (side: 1 | -1, y: number, r: number) => `${round(side * r * cos)} ${round((y - r * sin) * squash)}`;
  const arc = (r: number, large: boolean) => `A${r} ${round(r * squash)} 0 ${large ? 1 : 0} 0`;
  return `M${point(-1, y1, r1)} ${arc(r1, sin > 0)} ${point(1, y1, r1)} L${point(1, y2, r2)} ${arc(r2, sin < 0)} ${point(-1, y2, r2)} Z`;
}

function ellipse([height, r]: Disc, slope: number, squash: number) {
  const y = round(-height * slope);
  const ry = round(r * squash);
  return `M${-r} ${y} A${r} ${ry} 0 1 0 ${r} ${y} A${r} ${ry} 0 1 0 ${-r} ${y} Z`;
}

const pairs = (discs: Disc[]) => discs.slice(1).map((disc, index) => [discs[index]!, disc] as const);

const root = useTemplateRef<SVGSVGElement>('root');
const view = ref<Vector>([0, 0]);

const body = computed(() => {
  const x = pin.value.lean[0] + view.value[0];
  const y = pin.value.lean[1] + view.value[1];
  const squash = 1 / Math.hypot(1, x, y);
  const slope = Math.hypot(x, y) * squash;
  const angle = Math.atan2(x, -y);
  const dome = DOMES[pin.value.shape];
  return {
    // Tudo é desenhado com o eixo para cima e girado depois.
    rotate: round(angle * 180 / Math.PI),
    light: [
      LIGHT[0] * Math.cos(angle) + LIGHT[1] * Math.sin(angle),
      LIGHT[1] * Math.cos(angle) - LIGHT[0] * Math.sin(angle),
    ] as const,
    parts: SHAPES[pin.value.shape].map(({ metal, discs }) => ({
      metal,
      sides: pairs(discs).map(([a, b]) => frustum(a, b, slope, squash)),
      cap: ellipse(discs.at(-1)!, slope, squash),
    })),
    dome: dome && {
      y: round(-dome[0] * slope),
      rx: dome[1],
      // A bola é redonda de qualquer lado; a tachinha é rasa e achata um pouco.
      ry: pin.value.shape === 'ball' ? dome[1] : round(dome[1] * squash),
    },
  };
});

const shadow = computed(() => {
  const { lean, shape } = pin.value;
  const upright = 1 / Math.hypot(1, ...lean);
  const x = lean[0] + SHADOW[0];
  const y = lean[1] + SHADOW[1];
  const slope = Math.hypot(x, y) * upright;
  const dome = DOMES[shape];
  return {
    rotate: round(Math.atan2(x, -y) * 180 / Math.PI),
    paths: [
      ...SHAPES[shape].flatMap(({ discs }) => pairs(discs).map(([a, b]) => frustum(a, b, slope, 1))),
      ...(dome ? [ellipse(dome, slope, 1)] : []),
    ],
  };
});

const clamp = (value: number) => Math.min(Math.max(value, -MAX_VIEW), MAX_VIEW);

function angleOnScreen(): Vector {
  const rect = root.value?.getBoundingClientRect();
  if (!rect) return [0, 0];
  return [
    clamp((rect.left + rect.width / 2 - innerWidth / 2) / VIEW_DISTANCE),
    clamp((rect.top + rect.height / 2 - innerHeight / 2) / VIEW_DISTANCE),
  ];
}

// O servidor desenha o alfinete visto de frente, sem saber onde ele vai estar na tela. Se já estiver à
// vista ao carregar, corrigir o ângulo de uma vez daria um salto: a diferença some aos poucos, na rolagem.
let offset: Vector = [0, 0];
onMounted(() => {
  const rect = root.value?.getBoundingClientRect();
  if (rect && rect.bottom > 0 && rect.top < innerHeight) offset = angleOnScreen();
});

function look() {
  const [x, y] = angleOnScreen();
  view.value = [x - offset[0], y - offset[1]];
}

function onScroll() {
  offset = [offset[0] * 0.96, offset[1] * 0.96];
  look();
}

const isVisible = useElementVisibility(root);
const reducedMotion = usePreferredReducedMotion();
const follows = computed(() => isVisible.value && reducedMotion.value !== 'reduce');
watch(follows, value => value && look());
// Na captura, para ouvir também a rolagem do carrossel, que não sobe até o documento.
useEventListener(() => follows.value ? document : undefined, 'scroll', onScroll, { capture: true, passive: true });
useEventListener('resize', () => follows.value && look());
</script>

<template>
  <!-- A classe sticker faz a luminária apagada escurecer o alfinete também. -->
  <svg ref="root" class="pin sticker" viewBox="-24 -24 48 48" :style="{ 'left': `${pin.left}%`, 'color': pin.color, '--shade': pin.shade }" aria-hidden="true">
    <defs>
      <!-- Lateral: brilho na faixa virada para a luz, escuro nas bordas. -->
      <linearGradient :id="`${id}-side`">
        <stop offset="0" :style="{ stopColor: `color-mix(in oklab, currentColor, var(--shade) ${50 + 35 * body.light[0]}%)` }" />
        <stop :offset="0.42 + 0.3 * body.light[0]" style="stop-color: color-mix(in oklab, currentColor, #fff 45%)" />
        <stop :offset="0.62 + 0.3 * body.light[0]" stop-color="currentColor" />
        <stop offset="1" :style="{ stopColor: `color-mix(in oklab, currentColor, var(--shade) ${50 - 35 * body.light[0]}%)` }" />
      </linearGradient>
      <linearGradient :id="`${id}-metal`">
        <stop offset="0" stop-color="#6B7080" />
        <stop offset=".4" stop-color="#F2F4F8" />
        <stop offset="1" stop-color="#5A5F6E" />
      </linearGradient>
      <linearGradient :id="`${id}-cap`" :x1="0.5 + body.light[0] / 2" :y1="0.5 + body.light[1] / 2" :x2="0.5 - body.light[0] / 2" :y2="0.5 - body.light[1] / 2">
        <stop offset="0" style="stop-color: color-mix(in oklab, currentColor, #fff 38%)" />
        <stop offset=".55" stop-color="currentColor" />
        <stop offset="1" style="stop-color: color-mix(in oklab, currentColor, var(--shade) 22%)" />
      </linearGradient>
      <radialGradient :id="`${id}-dome`" :cx="0.5 + 0.12 * body.light[0]" :cy="0.5 + 0.12 * body.light[1]" r=".62" :fx="0.5 + 0.3 * body.light[0]" :fy="0.5 + 0.3 * body.light[1]">
        <stop offset="0" stop-color="#fff" />
        <stop offset=".16" style="stop-color: color-mix(in oklab, currentColor, #fff 55%)" />
        <stop offset=".5" stop-color="currentColor" />
        <stop offset="1" style="stop-color: color-mix(in oklab, currentColor, var(--shade) 80%)" />
      </radialGradient>
    </defs>

    <g class="shadow" :transform="`rotate(${shadow.rotate})`">
      <path v-for="(path, index) in shadow.paths" :key="index" :d="path" />
    </g>
    <ellipse v-if="pin.shape !== 'tack'" rx="1.800" ry="1.200" fill="#1B2370" opacity=".45" />

    <g :transform="`rotate(${body.rotate})`">
      <g v-for="(part, index) in body.parts" :key="index">
        <path v-for="(side, sideIndex) in part.sides" :key="sideIndex" :d="side" :fill="`url(#${id}-${part.metal ? 'metal' : 'side'})`" />
        <path v-if="!part.metal" :d="part.cap" :fill="`url(#${id}-cap)`" stroke="#fff" stroke-opacity=".3" stroke-width=".5" />
      </g>
      <ellipse v-if="body.dome" :cy="body.dome.y" :rx="body.dome.rx" :ry="body.dome.ry" :fill="`url(#${id}-dome)`" />
    </g>
  </svg>
</template>

<style scoped>
.pin {
  position: absolute;
  z-index: 1;
  top: 14px;
  width: 48px;
  height: 48px;
  margin: -24px;
  overflow: visible;
  pointer-events: none;
}

/* Uma opacidade só no grupo: as peças se sobrepõem sem escurecer a sombra. */
.shadow {
  fill: #0A1050;
  opacity: .3;
  filter: blur(1.3px);
}

/* Luminária apagada: sem luz, sem sombra. */
html[data-lights="off"] .shadow {
  display: none;
}
</style>
