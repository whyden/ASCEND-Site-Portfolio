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

// Native scroll events run before animation callbacks. Lenis drives window.scrollY
// directly on both desktop and mobile, so window.scrollY is the single zero-desync
// source of truth for every canvas and sticky DOM layer.
const subscribers = new Set<(y: number) => void>();

export function getScrollY() {
  return window.scrollY;
}

export function snapScrollY() {
  flushScroll();
}

export function flushScroll() {
  const y = window.scrollY;
  for (const update of subscribers) update(y);
}

export function subscribeScroll(callback: () => void) {
  let frame: number | null = null;
  let disposed = false;
  let lastY = window.scrollY;
  const sync = (y: number) => {
    if (disposed || lastY === y) return;
    lastY = y;
    callback();
  };
  const resize = () => {
    lastY = NaN;
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      sync(window.scrollY);
    });
  };
  subscribers.add(sync);
  if (subscribers.size === 1) window.addEventListener("scroll", flushScroll, { passive: true });
  window.addEventListener("resize", resize);
  callback();
  return () => {
    disposed = true;
    subscribers.delete(sync);
    if (frame !== null) cancelAnimationFrame(frame);
    if (!subscribers.size) window.removeEventListener("scroll", flushScroll);
    window.removeEventListener("resize", resize);
  };
}
