// One shared smooth scroll instance, used by links and dialogs.
import type Lenis from "lenis";
import { prefersReducedMotion } from "./motion";

let instance: Lenis | null = null;
let locks = 0;
let previousOverflow = "";

export const setLenis = (value: Lenis | null) => {
  instance = value;
  if (locks) instance?.stop();
};

// Dialogs must also lock the native document on phones, where Lenis is not installed.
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

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

// Smooth way back to the top of the page, for the logo in the header.
export function scrollToStart() {
  if (instance) instance.scrollTo(0, { force: true, duration: 1.6 });
  else window.scrollTo(0, 0);
}

// Smoothly brings an element to the top of the screen, "offset" pixels away from it.
export function scrollToElement(element: HTMLElement, offset = 0) {
  if (instance) {
    instance.scrollTo(element, { offset, force: true, duration: 1 });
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
