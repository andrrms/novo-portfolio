/**
 * Arrastar uma lista horizontal com o mouse. No toque, a rolagem nativa já faz isso.
 * Ao soltar, segue no embalo e para no início do item mais próximo.
 */
export function useDragScroll(list: Readonly<Ref<HTMLElement | null>>) {
  // Menos que isso é um clique com a mão tremida.
  const THRESHOLD = 5;
  // Quanto do embalo vira distância, em ms de movimento na velocidade final.
  const MOMENTUM = 220;

  const dragging = ref(false);
  const reducedMotion = usePreferredReducedMotion();
  let start: { x: number; scroll: number } | undefined;
  let last = { x: 0, time: 0 };
  let velocity = 0;

  // Com o encaixe do CSS ligado, a lista pularia para um item a cada movimento.
  const setSnap = (enabled: boolean) => {
    if (list.value) list.value.style.scrollSnapType = enabled ? '' : 'none';
  };

  useEventListener(list, 'pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !list.value) return;
    start = { x: event.clientX, scroll: list.value.scrollLeft };
    last = { x: event.clientX, time: event.timeStamp };
    velocity = 0;
  });

  useEventListener(list, 'pointermove', (event) => {
    if (!start || !list.value) return;
    if (!dragging.value) {
      if (Math.abs(event.clientX - start.x) < THRESHOLD) return;
      dragging.value = true;
      list.value.setPointerCapture(event.pointerId);
      setSnap(false);
    }
    list.value.scrollLeft = start.scroll - (event.clientX - start.x);
    velocity = (event.clientX - last.x) / Math.max(event.timeStamp - last.time, 1);
    last = { x: event.clientX, time: event.timeStamp };
  });

  useEventListener(list, ['pointerup', 'pointercancel'], (event) => {
    start = undefined;
    if (!dragging.value) return;
    // O clique vem logo depois do pointerup e ainda precisa ser barrado.
    setTimeout(() => { dragging.value = false; });
    // Parado antes de soltar: sem embalo.
    settle(event.timeStamp - last.time > 80 ? 0 : velocity);
  });

  function settle(speed: number) {
    const element = list.value;
    if (!element) return;
    const max = element.scrollWidth - element.clientWidth;
    const target = Math.min(Math.max(element.scrollLeft - speed * MOMENTUM, 0), max);
    const origin = element.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(element).scrollPaddingLeft);
    const stops = Array.from(element.children, item => Math.min(item.getBoundingClientRect().left - origin + element.scrollLeft, max));
    const left = stops.reduce((best, stop) => Math.abs(stop - target) < Math.abs(best - target) ? stop : best, max);

    if (Math.abs(left - element.scrollLeft) < 1) return setSnap(true);
    element.addEventListener('scrollend', () => { if (!start) setSnap(true); }, { once: true });
    element.scrollTo({ left, behavior: reducedMotion.value === 'reduce' ? 'auto' : 'smooth' });
  }

  // Soltar em cima de uma carta não pode abri-la, nem seguir o link da assinatura.
  useEventListener(list, 'click', (event) => {
    if (!dragging.value) return;
    event.preventDefault();
    event.stopPropagation();
  }, { capture: true });
  // O arrastar nativo de links cancelaria o nosso.
  useEventListener(list, 'dragstart', event => event.preventDefault());

  return { dragging };
}
