// One shared smooth scroll instance, used by links and dialogs.
import type Lenis from "lenis";
import { prefersReducedMotion, snapScrollY } from "./motion";

let instance: Lenis | null = null;
let lastFrame = -1;
let scrollClock = 0;
let locks = 0;
let previousOverflow = "";

export const setLenis = (value: Lenis | null) => {
  instance = value;
  lastFrame = -1;
  scrollClock = 0;
  if (locks) instance?.stop();
};

// The canvas loops can run before the page loop. Advance the shared position
// once per timestamp, before any of them samples its section bounds.
export function advanceScroll(now: number) {
  if (!instance || now === lastFrame) return;
  // Don't turn a stalled frame or a background-tab pause into a long jump.
  scrollClock += lastFrame < 0 ? 1 : Math.min(now - lastFrame, 34);
  lastFrame = now;
  instance.raf(scrollClock);
}

// Keep native scrolling locked in dialogs even in lite mode.
export const pauseScroll = () => {
  if (locks++ === 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
  }
  instance?.stop();
};
export const resumeScroll = () => {
  if (!locks || --locks) return;
  document.documentElement.style.overflow = previousOverflow;
  instance?.start();
};
export const refreshScroll = () => instance?.resize();

export function seekScroll(top: number) {
  if (locks || window.__ascendIntro === "play") return;
  if (instance) instance.scrollTo(top, { immediate: true });
  else {
    window.scrollTo(0, top);
    snapScrollY();
  }
}

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else {
    window.scrollTo(0, 0);
    snapScrollY();
  }
}

// Smooth way back to the top of the page, for the logo in the header.
export function scrollToStart() {
  if (instance) instance.scrollTo(0, { force: true, duration: 1.6 });
  else window.scrollTo(0, 0);
}

// Smoothly brings an element to the top of the screen, "offset" pixels away from it.
export function scrollToElement(element: HTMLElement, offset = 0, duration?: number) {
  if (instance) {
    // The hero already eases the model's rotation over its scroll distance.
    const easing = duration ? (t: number) => t : undefined;
    instance.scrollTo(element, { offset, force: true, duration: duration ?? 1, easing });
  } else {
    const top = element.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? "instant" : "smooth" });
  }
}

export function scrollToId(id: string, immediate = false) {
  const target = document.getElementById(id);
  if (!target) return;
  if (instance) {
    instance.scrollTo(target, { immediate, force: true, duration: 1.4 });
  } else {
    target.scrollIntoView({ behavior: immediate || prefersReducedMotion() ? "instant" : "smooth" });
  }
}
