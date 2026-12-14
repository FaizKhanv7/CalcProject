import { clamp } from './timeline';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Goes from 0 to 1 between two values, slowing at both ends. */
export function smooth(from: number, to: number, value: number) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

const scrollKeys = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/** Scroll the page to `top`. Any scroll, touch, click or scroll key stops it, and so does calling the result. */
export function travel(top: number, duration: number) {
  if (reducedMotion()) {
    window.scrollTo({ top, behavior: 'instant' });
    return () => {};
  }
  const from = window.scrollY;
  let start: number | undefined;
  function step(time: number) {
    start ??= time;
    const t = clamp((time - start) / duration);
    const ease = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    window.scrollTo({ top: from + (top - from) * ease, behavior: 'instant' });
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  }
  function onKey(event: KeyboardEvent) {
    if (scrollKeys.has(event.key)) stop();
  }
  function stop() {
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchmove', stop);
    window.removeEventListener('pointerdown', stop);
    window.removeEventListener('keydown', onKey);
  }
  let frame = requestAnimationFrame(step);
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchmove', stop, { passive: true });
  window.addEventListener('pointerdown', stop);
  window.addEventListener('keydown', onKey);
  return stop;
}
