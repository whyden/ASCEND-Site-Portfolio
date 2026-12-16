"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { flushScroll, observeMotionMode, prefersLiteEffects } from "@/lib/motion";
import { advanceScroll, setLenis } from "@/lib/scroll";

const HERO_LERP = .072;

export function SmoothScroll() {
  useEffect(() => observeMotionMode(() => {
    if (prefersLiteEffects()) return;
    let disposed = false;
    let frame = 0;
    const tick = (now: number) => {
      advanceScroll(now);
      frame = requestAnimationFrame(tick);
    };
    let instance: Lenis | null = null;
    const onIntroDone = () => instance?.start();
    window.addEventListener("ascend:intro-done", onIntroDone);

    void import("lenis").then(({ default: Lenis }) => {
      if (disposed) return;
      instance = new Lenis({
        lerp: HERO_LERP,
        syncTouch: true,
        touchMultiplier: 1.05,
        syncTouchLerp: .08,
        touchInertiaExponent: 1.55,
        prevent: node => node.tagName === "DIALOG",
        virtualScroll(data) {
          if ("touches" in data.event && data.event.touches.length > 1) return false;
          if (data.event.type !== "wheel" || data.event.ctrlKey) return true;
          const limit = window.innerHeight * .34;
          data.deltaY = limit * Math.tanh(.95 * data.deltaY / limit);
          return true;
        },
      });
      setLenis(instance);
      instance.on("scroll", flushScroll);
      frame = requestAnimationFrame(tick);
      if (window.__ascendIntro === "play") instance.stop();
    }).catch(() => {
      // Keep native scrolling if the optional chunk fails.
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("ascend:intro-done", onIntroDone);
      setLenis(null);
      instance?.destroy();
    };
  }), []);

  return null;
}
