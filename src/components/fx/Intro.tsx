"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Flight } from "@/lib/markDive";
import { animateMark } from "@/lib/animateMark";
import { withBase } from "@/config/site";
import { EFFECTS_EVENT, FINE_POINTER_QUERY } from "@/lib/effects";
import { prefersLiteEffects } from "@/lib/motion";

const ASSEMBLY = 2350;
const MIN_INTRO_MS = 950;
const MAX_WAIT_MS = 5500;
const FORCE_DONE_MS = 6500;
const PRELOAD_SRCS = ["/cases/taranova/desktop.webp", "/cases/taranova/phone.webp"];

type IntroProps = {
  model: string;
  rotationRef: RefObject<((progress: number, view?: Flight) => void) | null>;
};

function decodeImg(img: HTMLImageElement) {
  if (img.loading === "lazy") img.loading = "eager";
  if (img.complete) return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  return new Promise<void>((resolve) => {
    const t = window.setTimeout(resolve, 3000);
    const done = () => {
      window.clearTimeout(t);
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", done);
      resolve();
    };
    const onLoad = () => {
      if (img.decode) img.decode().catch(() => {}).finally(done);
      else done();
    };
    img.addEventListener("load", onLoad, { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

function preloadUrl(url: string) {
  return new Promise<void>((resolve) => {
    const img = new window.Image();
    img.src = url;
    if (img.complete) {
      if (img.decode) img.decode().catch(() => {}).finally(resolve);
      else resolve();
      return;
    }
    const t = window.setTimeout(resolve, 3000);
    const done = () => {
      window.clearTimeout(t);
      resolve();
    };
    img.addEventListener("load", () => (img.decode ? img.decode().catch(() => {}).finally(done) : done()), { once: true });
    img.addEventListener("error", done, { once: true });
  });
}

export function Intro({ model, rotationRef }: IntroProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const playing = window.__ascendIntro === "play";
    let disposed = false;
    let minTimer = 0;
    let maxWaitTimer = 0;
    let forceDoneTimer = 0;

    function finish() {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxWaitTimer);
      window.clearTimeout(forceDoneTimer);
      window.removeEventListener("keydown", onSkip);
      window.removeEventListener("click", onSkip);
      window.removeEventListener("ascend:intro-done", finish);
      drawing.complete();
      if (window.__ascendIntro !== "play") return;
      window.__ascendIntro = "done";
      document.documentElement.dataset.intro = "done";
      window.dispatchEvent(new Event("ascend:intro-done"));
    }

    const drawing = animateMark(canvas, model, ASSEMBLY, playing, finish);
    rotationRef.current = drawing.rotate;

    function onSkip() {
      finish();
    }

    function onEffectsChange() {
      if (prefersLiteEffects()) {
        finish();
        drawing.rotate(1);
      }
    }

    let onLoadRef: (() => void) | null = null;

    if (playing) {
      const startedAt = performance.now();
      let weight = 0;
      const addWeight = (delta: number) => {
        if (disposed) return;
        weight = Math.min(0.94, weight + delta);
        drawing.setProgress(weight);
      };

      const loadPromise =
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              onLoadRef = () => resolve();
              window.addEventListener("load", onLoadRef, { once: true });
            });
      void loadPromise.then(() => addWeight(0.25));

      const fontsPromise = (document.fonts?.ready ?? Promise.resolve()).catch(() => {});
      void fontsPromise.then(() => addWeight(0.2));

      const desktop = matchMedia(FINE_POINTER_QUERY).matches;
      const lenisPromise = !prefersLiteEffects() ? import("lenis").catch(() => {}) : Promise.resolve();
      void lenisPromise.then(() => addWeight(0.15));

      // Avoid decoding the whole portfolio while the phone is drawing the intro.
      const domImgs = Array.from(document.querySelectorAll<HTMLImageElement>(desktop ? "main img" : "#services img"));
      const existingSrcs = new Set(domImgs.map((el) => el.currentSrc || el.getAttribute("src") || ""));
      const extraUrls = PRELOAD_SRCS.map((src) => withBase(src)).filter((url) => !existingSrcs.has(url));
      const imgTasks = [
        ...domImgs.map((img) => decodeImg(img)),
        ...extraUrls.map((url) => preloadUrl(url)),
      ];
      const perImgWeight = imgTasks.length ? 0.4 / imgTasks.length : 0.4;
      const imgsPromise = imgTasks.length
        ? Promise.all(imgTasks.map((p) => p.then(() => addWeight(perImgWeight)))).then(() => {})
        : Promise.resolve().then(() => addWeight(0.4));

      void Promise.all([loadPromise, fontsPromise, lenisPromise, imgsPromise]).then(() => {
        if (disposed) return;
        const left = Math.max(0, MIN_INTRO_MS - (performance.now() - startedAt));
        minTimer = window.setTimeout(() => {
          if (!disposed) drawing.setProgress(1);
        }, left);
      });

      maxWaitTimer = window.setTimeout(() => {
        if (!disposed) drawing.setProgress(1);
      }, MAX_WAIT_MS);
      forceDoneTimer = window.setTimeout(finish, FORCE_DONE_MS);

      window.addEventListener("keydown", onSkip);
      window.addEventListener("click", onSkip);
      window.addEventListener("ascend:intro-done", finish);
    }

    window.addEventListener(EFFECTS_EVENT, onEffectsChange);
    return () => {
      disposed = true;
      window.clearTimeout(minTimer);
      window.clearTimeout(maxWaitTimer);
      window.clearTimeout(forceDoneTimer);
      if (onLoadRef) window.removeEventListener("load", onLoadRef);
      window.removeEventListener("keydown", onSkip);
      window.removeEventListener("click", onSkip);
      window.removeEventListener("ascend:intro-done", finish);
      window.removeEventListener(EFFECTS_EVENT, onEffectsChange);
      rotationRef.current = null;
      drawing.cancel();
    };
  }, [model, rotationRef]);

  return <canvas ref={ref} className="intro-mark" width="1280" height="960" />;
}
