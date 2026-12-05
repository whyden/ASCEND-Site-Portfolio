"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { observeMotionMode, prefersLiteEffects } from "@/lib/motion";
import { setLenis } from "@/lib/scroll";
import { FINE_POINTER_QUERY } from "@/lib/effects";

// Native touch scrolling is kept in both quality modes. Lenis only enhances fine-pointer wheels.
export function SmoothScroll() {
  useEffect(() => observeMotionMode(() => {
    if (prefersLiteEffects() || !window.matchMedia(FINE_POINTER_QUERY).matches) return;
    let disposed = false;
    let instance: Lenis | null = null;
    const onIntroDone = () => instance?.start();
    window.addEventListener("ascend:intro-done", onIntroDone);

    void import("lenis").then(({ default: Lenis }) => {
      if (disposed) return;
      instance = new Lenis({ autoRaf: true, lerp: 0.11, wheelMultiplier: 1 });
      setLenis(instance);
      if (window.__ascendIntro === "play") instance.stop();
    }).catch(() => {
      // Native scrolling remains available if the optional desktop chunk fails.
    });

    return () => {
      disposed = true;
      window.removeEventListener("ascend:intro-done", onIntroDone);
      setLenis(null);
      instance?.destroy();
    };
  }), []);

  return null;
}
