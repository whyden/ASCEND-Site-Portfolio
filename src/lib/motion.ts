// Small helpers for animation, with no external libraries.
import { EFFECTS_EVENT, FINE_POINTER_QUERY } from "./effects";

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

// 0..1 progress of a value between two points.
export const range = (value: number, from: number, to: number) =>
  clamp((value - from) / (to - from));

export const smooth = (t: number) => t * t * (3 - 2 * t);

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Quality is selected before first paint and can be lowered if sustained frame drops are observed.
export const prefersLiteEffects = () =>
  prefersReducedMotion() || document.documentElement.dataset.effects !== "full";

export function observeMotionMode(setup: () => void | (() => void)) {
  const pointer = window.matchMedia(FINE_POINTER_QUERY);
  let dispose = setup();
  const reset = () => { dispose?.(); dispose = setup(); };
  window.addEventListener(EFFECTS_EVENT, reset);
  pointer.addEventListener("change", reset);
  return () => {
    window.removeEventListener(EFFECTS_EVENT, reset);
    pointer.removeEventListener("change", reset);
    dispose?.();
  };
}

// The native scroll event can arrive one paint after Lenis moved the page.
// Update pinned layers immediately, with native events as a fallback.
const subscribers = new Set<() => void>();
export function flushScroll() {
  for (const update of subscribers) update();
}

export function subscribeScroll(callback: () => void) {
  let frame: number | null = null;
  let disposed = false;
  let lastY = window.scrollY;
  const sync = () => {
    const y = window.scrollY;
    if (disposed || lastY === y) return;
    lastY = y;
    callback();
  };
  const run = () => {
    frame = null;
    sync();
  };
  const onChange = () => {
    if (disposed || frame !== null || lastY === window.scrollY) return;
    frame = requestAnimationFrame(run);
  };
  const resize = () => { lastY = NaN; onChange(); };
  subscribers.add(sync);
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", resize);
  callback();
  return () => {
    disposed = true;
    subscribers.delete(sync);
    if (frame !== null) cancelAnimationFrame(frame);
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", resize);
  };
}
