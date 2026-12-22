<script lang="ts" setup>
/**
 * A carta indo para o correio: dobra em três, entra no envelope e cai na caixa.
 * `pack` começa junto com a requisição e `post` só depois que ela dá certo; se falhar, `unpack`
 * volta o que já aconteceu e devolve a carta. Com `sent`, sobra a caixa e a confirmação (slot).
 */
const props = defineProps<{
  sender: string;
  sent: boolean;
  /** Sem confirmação em cima: no fim, a cena encolhe até a caixa. */
  compact?: boolean;
}>();

const root = useTemplateRef<HTMLElement>('root');
const letter = useTemplateRef<HTMLElement>('letter');
const panels = useTemplateRef<HTMLElement[]>('panels');
const flapOpen = useTemplateRef<SVGElement>('flapOpen');
const flapClosed = useTemplateRef<SVGElement>('flapClosed');
const front = useTemplateRef<HTMLElement>('front');
const frontInner = useTemplateRef<HTMLElement>('frontInner');
const slotClip = useTemplateRef<HTMLElement>('slotClip');
const mailbox = useTemplateRef<HTMLElement>('mailbox');

// Em px, iguais às medidas do CSS abaixo.
const STAGE_HEIGHT = 340;
const ENVELOPE_CENTER = 235;
const HOVER_CENTER = 78;
const LETTER_MAX = { width: 256, height: 140 };
const NAVBAR = 80;
const PACK_DURATION = 2400;

const EASE_IN_OUT = 'cubic-bezier(.6, 0, .3, 1)';
const EASE_OUT = 'cubic-bezier(.2, .8, .2, 1)';
const EASE_IN = 'cubic-bezier(.5, 0, 1, .6)';

type Step = [time: number, frame: Keyframe];

// Todas duram o mesmo tanto, com os tempos dentro dos quadros: assim voltam em sincronia de qualquer ponto.
function play(element: Element, duration: number, steps: Step[]) {
  return element.animate(
    steps.map(([time, frame]) => ({ ...frame, offset: time / duration })),
    { duration, fill: 'both' },
  );
}

const finished = (animations: Animation[]) => Promise.all(animations.map(animation => animation.finished));

let packing: Animation[] = [];
let floating: Animation | undefined;

/** `sheet` são os pedaços da folha, de cima para baixo; `desk` é a caixa em volta, que encolhe. */
async function pack(sheet: HTMLElement[], desk: HTMLElement) {
  const first = sheet[0]?.getBoundingClientRect();
  const last = sheet.at(-1)?.getBoundingClientRect();
  if (!root.value || !letter.value || !first || !last) return;

  const stage = root.value.getBoundingClientRect();
  const { width } = first;
  const height = last.bottom - first.top;
  const top = first.top - stage.top;

  Object.assign(letter.value.style, { top: `${top}px`, left: `${first.left - stage.left}px`, width: `${width}px`, height: `${height}px` });

  // Cada terço mostra a sua parte de uma cópia da folha, já preenchida.
  panels.value?.forEach((panel, index) => {
    const copy = document.createElement('div');
    copy.className = 'group';
    copy.toggleAttribute('open', true);
    copy.style.marginTop = `${-index * height / 3}px`;
    copy.append(...sheet.map(part => part.cloneNode(true)));
    panel.querySelector('.panel-front')?.replaceChildren(copy);
    // A cópia não leva a rolagem do texto.
    const scrollTop = sheet.map(part => part.querySelector('textarea')?.scrollTop ?? 0);
    copy.querySelectorAll('textarea').forEach((textarea) => { textarea.scrollTop = Math.max(...scrollTop); });
  });

  // Com o formulário alto, o topo pode estar fora da tela: é lá que a cena acontece.
  if (stage.top < NAVBAR) window.scrollBy({ top: stage.top - NAVBAR, behavior: 'smooth' });

  const scale = Math.min(LETTER_MAX.width / width, LETTER_MAX.height / (height / 3), 1);
  const center = top + height / 2;
  const letterAt = (y: number) => `translateY(${y - center}px) scale(${scale})`;
  const envelopes = root.value.querySelectorAll('.envelope-back');
  const [upper, , lower] = panels.value ?? [];
  if (!upper || !lower || !flapOpen.value || !flapClosed.value || !front.value) return;

  const step = (element: Element, steps: Step[]) => play(element, PACK_DURATION, steps);

  packing = [
    step(desk, [
      [0, { height: `${desk.offsetHeight}px` }],
      [250, { height: `${desk.offsetHeight}px`, easing: EASE_IN_OUT }],
      [1000, { height: `${STAGE_HEIGHT}px` }],
      [PACK_DURATION, { height: `${STAGE_HEIGHT}px` }],
    ]),
    step(lower, [
      [0, { transform: 'translateZ(0) rotateX(0deg)', easing: EASE_IN_OUT }],
      [480, { transform: 'translateZ(1px) rotateX(179deg)' }],
      [PACK_DURATION, { transform: 'translateZ(1px) rotateX(179deg)' }],
    ]),
    step(upper, [
      [0, { transform: 'translateZ(0) rotateX(0deg)' }],
      [320, { transform: 'translateZ(0) rotateX(0deg)', easing: EASE_IN_OUT }],
      [820, { transform: 'translateZ(8px) rotateX(-179deg)' }],
      [PACK_DURATION, { transform: 'translateZ(8px) rotateX(-179deg)' }],
    ]),
    step(letter.value, [
      [0, { transform: 'translateY(0) scale(1)', opacity: 1 }],
      [250, { transform: 'translateY(0) scale(1)', easing: EASE_IN_OUT }],
      [1000, { transform: letterAt(HOVER_CENTER), easing: EASE_IN_OUT }],
      [1450, { transform: letterAt(ENVELOPE_CENTER) }],
      [1820, { opacity: 1, easing: 'steps(1)' }],
      [1840, { opacity: 0 }],
      [PACK_DURATION, { transform: letterAt(ENVELOPE_CENTER), opacity: 0 }],
    ]),
    ...Array.from(envelopes, envelope => step(envelope, [
      [0, { transform: 'perspective(900px) translateY(220px) rotateY(0deg)' }],
      [500, { transform: 'perspective(900px) translateY(220px) rotateY(0deg)', easing: EASE_OUT }],
      [1000, { transform: 'perspective(900px) translateY(0) rotateY(0deg)' }],
      [1900, { transform: 'perspective(900px) translateY(0) rotateY(0deg)', easing: EASE_IN }],
      [2080, { transform: 'perspective(900px) translateY(0) rotateY(90deg)' }],
      [PACK_DURATION, { transform: 'perspective(900px) translateY(0) rotateY(90deg)' }],
    ])),
    step(flapOpen.value, [
      [0, { transform: 'scaleY(1)' }],
      [1450, { transform: 'scaleY(1)', easing: EASE_IN }],
      [1600, { transform: 'scaleY(0)' }],
      [PACK_DURATION, { transform: 'scaleY(0)' }],
    ]),
    step(flapClosed.value, [
      [0, { transform: 'scaleY(0)' }],
      [1600, { transform: 'scaleY(0)', easing: EASE_OUT }],
      [1800, { transform: 'scaleY(1)' }],
      [PACK_DURATION, { transform: 'scaleY(1)' }],
    ]),
    step(front.value, [
      [0, { transform: 'perspective(900px) rotateY(-90deg)' }],
      [2080, { transform: 'perspective(900px) rotateY(-90deg)', easing: EASE_OUT }],
      [PACK_DURATION, { transform: 'perspective(900px) rotateY(0deg)' }],
    ]),
  ];
  await finished(packing);

  // Flutua enquanto a resposta não chega.
  floating = frontInner.value?.animate(
    [{ transform: 'none' }, { transform: 'translateY(-6px) rotate(-1deg)' }],
    { duration: 900, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' },
  );
}

// O preenchimento da animação prenderia a mesa na altura da cena, sem deixá-la encolher.
watch(() => props.sent, () => packing.forEach(animation => animation.cancel()), { flush: 'post' });

async function unpack() {
  floating?.cancel();
  for (const animation of packing) {
    animation.updatePlaybackRate(-1.8);
    animation.play();
  }
  await finished(packing);
  packing.forEach(animation => animation.cancel());
}

async function post() {
  if (!front.value || !frontInner.value || !mailbox.value) return;
  const { transform } = getComputedStyle(frontInner.value);
  floating?.cancel();
  frontInner.value.animate([{ transform }, { transform: 'none' }], { duration: 250, easing: 'ease-out' });

  const ready = 'translateY(-70.7px) scale(.42)';
  await finished([
    play(mailbox.value, 660, [
      [0, { transform: 'translateY(110%)', easing: EASE_OUT }],
      [450, { transform: 'translateY(0)' }],
      [660, { transform: 'translateY(0)' }],
    ]),
    play(front.value, 660, [
      [0, { transform: 'translateY(0) scale(1)', easing: EASE_IN_OUT }],
      [560, { transform: ready }],
      [660, { transform: ready }],
    ]),
  ]);

  // Daqui em diante nada passa da linha da abertura: o envelope some dentro da caixa.
  slotClip.value?.classList.add('clipped');
  await finished([
    play(front.value, 640, [
      [0, { transform: ready, easing: EASE_IN }],
      [300, { transform: 'translateY(4px) scale(.42)' }],
      [640, { transform: 'translateY(4px) scale(.42)' }],
    ]),
    play(mailbox.value, 640, [
      [0, { transform: 'scale(1, 1)' }],
      [290, { transform: 'scale(1, 1)', easing: 'ease-out' }],
      [390, { transform: 'scale(1.04, .96)', easing: 'ease-in-out' }],
      [520, { transform: 'scale(.985, 1.015)', easing: 'ease-in-out' }],
      [640, { transform: 'scale(1, 1)' }],
    ]),
  ]);
}

defineExpose({ pack, unpack, post });
</script>

<template>
  <div ref="root" class="mail" :class="{ compact: compact && sent }">
    <div class="absolute inset-x-0 top-0 flex h-32 items-center justify-center px-6 text-center">
      <slot />
    </div>

    <div ref="mailbox" class="mailbox" :class="{ below: !sent }" aria-hidden="true">
      <svg viewBox="0 0 170 210" class="size-full">
        <path d="M8 210 V48 Q8 6 50 6 H120 Q162 6 162 48 V210 Z" fill="#F5C518" />
        <path d="M8 210 V48 Q8 6 50 6 H58 Q20 8 20 50 V210 Z" fill="#fff" opacity=".35" />
        <path d="M162 210 V48 Q162 6 120 6 H114 Q150 8 150 50 V210 Z" fill="#B98900" opacity=".45" />
        <rect x="17" y="54" width="136" height="24" rx="5" fill="#D9A900" />
        <rect x="22" y="59" width="126" height="13" rx="2" fill="#141A4A" />
        <rect x="17" y="70" width="136" height="8" rx="3" fill="#FFDC55" />
        <rect x="8" y="98" width="154" height="34" fill="#1B2FA0" />
        <path d="M74 106 h22 v18 h-22 z M74 107 l11 9 l11 -9" fill="none" stroke="#FFDC55" stroke-width="2" stroke-linejoin="round" />
        <rect x="36" y="146" width="98" height="80" rx="4" fill="none" stroke="#B98900" stroke-width="2" />
        <circle cx="122" cy="176" r="4" fill="#B98900" />
      </svg>
    </div>

    <div v-if="!sent" aria-hidden="true" inert>
      <div class="envelope envelope-back">
        <svg viewBox="0 0 280 170" class="size-full overflow-visible">
          <path ref="flapOpen" class="flap" d="M2 1 L132 -88 Q140 -93 148 -88 L278 1 Z" fill="#DDD3B8" />
          <rect width="280" height="170" rx="4" fill="#CFC4A6" />
        </svg>
      </div>

      <div ref="letter" class="sheet">
        <div v-for="index in 3" :key="index" ref="panels" class="panel" :style="{ top: `${(index - 1) * 100 / 3}%`, transformOrigin: index === 1 ? 'bottom' : 'top' }">
          <div class="panel-front" />
          <div class="panel-back" />
        </div>
      </div>

      <div class="envelope envelope-back">
        <svg viewBox="0 0 280 170" class="size-full overflow-visible">
          <path d="M0 4 L130 92 Q140 98 150 92 L280 4 V166 Q280 170 276 170 H4 Q0 170 0 166 Z" fill="#F4EEDD" />
          <path d="M2 168 L122 84 M278 168 L158 84" fill="none" stroke="#1B2370" stroke-opacity=".18" stroke-width="1.5" />
          <g ref="flapClosed" class="flap">
            <path d="M0 4 Q0 0 4 0 H276 Q280 0 280 4 L150 104 Q140 111 130 104 Z" fill="#FBF7EA" stroke="#1B2370" stroke-opacity=".18" stroke-width="1.5" />
            <circle cx="140" cy="98" r="15" fill="#E2381B" />
            <path d="M140 105 c-5 -4 -8 -6.500 -8 -10 c0 -4.500 6 -5.500 8 -1.500 c2 -4 8 -3 8 1.500 c0 3.500 -3 6 -8 10 z" fill="#B3260F" />
          </g>
        </svg>
      </div>

      <div ref="slotClip" class="absolute inset-0">
        <div ref="front" class="envelope envelope-front">
          <div ref="frontInner" class="airmail">
            <div class="address">
              <span class="self-start truncate text-base/5 opacity-75">{{ sender }}</span>
              <span class="mt-auto ps-16 text-2xl/6 font-bold">André Silveira</span>
              <span class="ps-16 text-lg/6">Campo Grande, MS</span>
              <span class="postage"><img src="~/assets/images/perfil.webp" alt="" /></span>
              <svg class="postmark" viewBox="0 0 80 40">
                <path v-for="y in [8, 16, 24, 32]" :key="y" :d="`M0 ${y} q10 -5 20 0 t20 0 t20 0 t20 0`" fill="none" stroke="currentColor" stroke-width="1.6" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mail {
  position: relative;
  height: 340px;
  overflow: clip;
  transition: height 500ms cubic-bezier(.32, .72, 0, 1);
}

/* A caixa e um respiro para a seta e os lugares do mural, logo acima. */
.compact {
  height: 234px;
}

@media (prefers-reduced-motion: reduce) {
  .mail {
    transition: none;
  }
}

.mailbox {
  position: absolute;
  bottom: 0;
  left: calc(50% - 85px);
  width: 170px;
  height: 210px;
  transform-origin: bottom;
}

.below {
  transform: translateY(110%);
}

.envelope {
  position: absolute;
  top: 150px;
  left: calc(50% - 140px);
  width: 280px;
  height: 170px;
}

.envelope-back {
  transform: translateY(220px);
}

.envelope-front {
  transform: rotateY(90deg);
}

/* A linha da abertura fica 140px acima da base da caixa. */
.clipped {
  clip-path: inset(0 0 140px);
}

.flap {
  transform-origin: 0 0;
}

.sheet {
  position: absolute;
  perspective: 1400px;
}

.panel {
  position: absolute;
  inset-inline: 0;
  height: calc(100% / 3);
  transform-style: preserve-3d;
}

.panel-front,
.panel-back {
  position: absolute;
  inset: 0;
  overflow: hidden;
  backface-visibility: hidden;
}

.panel-back {
  background: color-mix(in oklab, var(--paper), #000 7%);
  transform: rotateX(180deg);
}

/* Borda verde e amarela, a dos envelopes de via aérea do Brasil. */
.airmail {
  height: 100%;
  padding: 8px;
  border-radius: 4px;
  background: repeating-linear-gradient(-45deg, #1E8E4E 0 12px, #F4EEDD 12px 20px, #F5C518 20px 32px, #F4EEDD 32px 40px);
}

.address {
  position: relative;
  display: flex;
  height: 100%;
  flex-direction: column;
  padding: 8px 76px 18px 12px;
  background: #F4EEDD;
  color: #1B2370;
  font-family: var(--font-hand);
  white-space: nowrap;
}

.address > span:first-child {
  max-width: 100%;
}

.postage {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px;
  border: 1px dashed rgb(27 35 112 / .5);
  background: #fff;
}

.postage img {
  width: 44px;
  height: 52px;
  object-fit: cover;
}

.postmark {
  position: absolute;
  top: 24px;
  right: 34px;
  width: 72px;
  opacity: .55;
  transform: rotate(-12deg);
}
</style>
