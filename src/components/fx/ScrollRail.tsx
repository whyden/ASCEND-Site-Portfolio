"use client";

import { useLayoutEffect, useRef } from "react";
import { subscribeScroll } from "@/lib/motion";
import { seekScroll } from "@/lib/scroll";

const RAIL_QUERY = "(hover: hover) and (pointer: fine) and (forced-colors: none)";

export function ScrollRail() {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const rail = ref.current;
    if (!rail) return;
    const root = document.documentElement;
    const media = window.matchMedia(RAIL_QUERY);
    let teardown: (() => void) | null = null;

    const mount = () => {
      teardown?.();
      teardown = null;
      if (!media.matches) return;

      const sync = () => {
        rail.value = String(window.scrollY);
        rail.setAttribute("aria-valuetext", Math.round(rail.valueAsNumber / Number(rail.max) * 100) + "%");
      };
      const measure = () => {
        const limit = root.scrollHeight - root.clientHeight;
        rail.hidden = limit <= 0;
        rail.max = String(Math.max(1, limit));
        sync();
      };
      root.dataset.rail = "";
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(document.body);
      window.addEventListener("resize", measure);
      const stopScroll = subscribeScroll(sync);
      teardown = () => {
        delete root.dataset.rail;
        observer.disconnect();
        window.removeEventListener("resize", measure);
        stopScroll();
      };
    };

    mount();
    media.addEventListener("change", mount);
    return () => {
      media.removeEventListener("change", mount);
      teardown?.();
    };
  }, []);

  return (
    <input ref={ref} className="scroll-rail" type="range" min="0" defaultValue="0"
      aria-label="Прокрутка страницы" aria-orientation="vertical"
      onInput={event => seekScroll(event.currentTarget.valueAsNumber)} />
  );
}
