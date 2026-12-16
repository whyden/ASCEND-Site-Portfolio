"use client";

import { useEffect, type RefObject } from "react";
import { observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";

// Keep both section anchors in document flow. Only their inner stages meet.
export function useGalleryFlight(ref: RefObject<HTMLElement | null>) {
  useEffect(
    () =>
      observeMotionMode(() => {
        const gallery = ref.current;
        const film = document.querySelector<HTMLElement>("#process");
        const source = film?.querySelector<HTMLElement>(".production-stage");
        const stage = gallery?.querySelector<HTMLElement>(".reel-stage");
        const deck = stage?.querySelector<HTMLElement>(".exhibits");
        if (!gallery || !film || !source || !stage || !deck || prefersLiteEffects()) return;

        const clearStage = () => {
          if (!stage.classList.contains("unfolding") && !film.classList.contains("departing")) return;
          stage.classList.remove("unfolding", "revealing");
          film.classList.remove("departing");
          stage.inert = false;
          for (const key of [
            "night",
            "labels",
            "origin",
            "zoom",
            "fold",
            "wings",
            "centre",
            "shine",
          ]) {
            stage.style.removeProperty("--" + key);
          }
          film.style.removeProperty("--film-out");
          film.style.removeProperty("--flight");
        };
        const sync = () => {
          const top = gallery.getBoundingClientRect().top;
          const hold = innerHeight - film.getBoundingClientRect().bottom;
          const pinned = gallery.classList.contains("pinned");
          if (!pinned || hold <= 0) {
            const wasInCases = film.classList.contains("in-cases");
            film.classList.remove("in-cases");
            clearStage();
            if (wasInCases) film.dispatchEvent(new Event("ascend:process-sync"));
            return;
          }
          if (top <= 0) {
            const entered = !film.classList.contains("in-cases");
            film.classList.add("in-cases");
            clearStage();
            if (entered) film.dispatchEvent(new Event("ascend:process-sync"));
            return;
          }
          const t = hold / (hold + top);
          const ease = (a: number, b: number) => smooth(range(t, a, b));
          const fold = 1 - ease(0.62, 0.98);
          const origin = source.offsetHeight / 2 - deck.offsetTop - deck.offsetHeight / 2;
          if (t >= 0.88) {
            const entered = !film.classList.contains("in-cases");
            film.classList.add("in-cases");
            film.classList.remove("departing");
            film.style.removeProperty("--film-out");
            film.style.removeProperty("--flight");
            if (entered) film.dispatchEvent(new Event("ascend:process-sync"));
          } else {
            const leftCases = film.classList.contains("in-cases");
            film.style.setProperty("--film-out", String(1 - ease(0.02, 0.24)));
            film.style.setProperty("--flight", String(t));
            if (leftCases) {
              film.classList.remove("in-cases");
              film.dispatchEvent(new Event("ascend:process-sync"));
            }
            film.classList.add("departing");
          }
          stage.classList.add("unfolding");
          stage.classList.toggle("revealing", t < 0.8);
          stage.inert = t < 0.96;
          stage.style.setProperty("--night", String(ease(0.14, 0.46)));
          stage.style.setProperty("--labels", String(ease(0.82, 1)));
          stage.style.setProperty("--origin", origin * fold + "px");
          stage.style.setProperty("--zoom", String(0.12 + 0.88 * ease(0.47, 0.99)));
          stage.style.setProperty("--fold", String(fold));
          stage.style.setProperty("--wings", String(ease(0.74, 0.97)));
          stage.style.setProperty("--centre", String(ease(0.48, 0.8)));
          stage.style.setProperty("--shine", String(ease(0.68, 1)));
        };
        const resize = new ResizeObserver(sync);
        resize.observe(stage);
        resize.observe(source);
        const stop = subscribeScroll(sync);
        return () => {
          stop();
          resize.disconnect();
          film.classList.remove("in-cases");
          clearStage();
        };
      }),
    [ref],
  );
}
