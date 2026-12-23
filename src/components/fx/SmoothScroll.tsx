"use client";

import type Lenis from "lenis";
import { useEffect } from "react";
import { flushScroll, observeMotionMode, prefersLiteEffects } from "@/lib/motion";
import { advanceScroll, setLenis } from "@/lib/scroll";
import { FINE_POINTER_QUERY } from "@/lib/effects";

const DESKTOP_LERP = 0.07;
const TOUCH_LERP = 0.065;
const MAX_TOUCH_DELTA = 180;

export function SmoothScroll() {
  useEffect(() => observeMotionMode(() => {
    if (prefersLiteEffects()) return;
    const isTouch = !matchMedia(FINE_POINTER_QUERY).matches;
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
        lerp: isTouch ? TOUCH_LERP : DESKTOP_LERP,
        wheelMultiplier: 0.9,
        smoothWheel: true,
        syncTouch: isTouch,
        syncTouchLerp: TOUCH_LERP,
        touchInertiaExponent: 1.62,
        touchMultiplier: 1.35,
        prevent: node =>
          node.tagName === "DIALOG" ||
          node.tagName === "INPUT" ||
          !!node.closest("dialog, .case-track"),
        virtualScroll(data) {
          if ("touches" in data.event && data.event.touches.length > 1) return false;
          if (data.event.ctrlKey) return false;
          if (isTouch && Math.abs(data.deltaY) > MAX_TOUCH_DELTA) {
            data.deltaY =
              Math.sign(data.deltaY) *
              (MAX_TOUCH_DELTA + (Math.abs(data.deltaY) - MAX_TOUCH_DELTA) * 0.5);
          }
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
