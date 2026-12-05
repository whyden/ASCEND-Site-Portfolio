// Small helpers for animation, with no external libraries.

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

// 0..1 progress of a value between two points.
export const range = (value: number, from: number, to: number) =>
  clamp((value - from) / (to - from));

export const smooth = (t: number) => t * t * (3 - 2 * t);

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Keep this query aligned with the lightweight CSS mode in globals.css.
export const LITE_EFFECTS_QUERY =
  "(max-width: 999px), (hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)";

export const prefersLiteEffects = () => window.matchMedia(LITE_EFFECTS_QUERY).matches;

// Recreate effects when the viewport/input/motion mode changes, releasing the old owner first.
export function observeMotionMode(setup: () => void | (() => void)) {
  const media = window.matchMedia(LITE_EFFECTS_QUERY);
  let dispose = setup();
  const reset = () => {
    dispose?.();
    dispose = setup();
  };
  media.addEventListener("change", reset);
  return () => {
    media.removeEventListener("change", reset);
    dispose?.();
  };
}

let lastScrollAt = -Infinity;
let watchingScroll = false;

// True while the page is moving. Decorations step aside for that time, so scrolling gets the whole device.
export function scrolledRecently(ms = 160) {
  if (!watchingScroll) {
    watchingScroll = true;
    window.addEventListener(
      "scroll",
      () => {
        lastScrollAt = performance.now();
      },
      { passive: true },
    );
  }
  return performance.now() - lastScrollAt < ms;
}

// Calls the callback at most once per frame on scroll and resize, and once right away.
export function subscribeScroll(callback: () => void) {
  let frame: number | null = null;
  let disposed = false;
  const run = () => {
    frame = null;
    if (!disposed) callback();
  };
  const onChange = () => {
    if (disposed || frame !== null) return;
    frame = requestAnimationFrame(run);
  };
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  callback();
  return () => {
    disposed = true;
    if (frame !== null) cancelAnimationFrame(frame);
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}
