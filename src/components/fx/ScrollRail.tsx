"use client";

import { useLayoutEffect, useRef } from "react";
import { subscribeScroll } from "@/lib/motion";
import { seekScroll } from "@/lib/scroll";

const RAIL_QUERY = "(hover: hover) and (pointer: fine) and (forced-colors: none)";

export function ScrollRail() {
  const ref = useRef<HTMLInputElement>(null);
  const thumbRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const rail = ref.current;
    const thumb = thumbRef.current;
    if (!rail || !thumb) return;
    const root = document.documentElement;
    const media = window.matchMedia(RAIL_QUERY);
    let teardown: (() => void) | null = null;

    const mount = () => {
      teardown?.();
      teardown = null;
      if (!media.matches) return;

      let raf = 0;
      let syncTimer = 0;
      let maxScroll = 1;
      let trackTravel = 0;
      let lastScrollY = -1;
      let lastPct = -1;
      const syncInput = () => {
        syncTimer = 0;
        const y = Math.round(window.scrollY);
        rail.value = String(y);
        const pct = Math.round((y / maxScroll) * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          rail.setAttribute("aria-valuetext", pct + "%");
        }
      };
      const apply = () => {
        raf = 0;
        const y = Math.round(window.scrollY);
        if (y === lastScrollY) return;
        lastScrollY = y;
        const ratio = Math.min(1, Math.max(0, y / maxScroll));
        thumb.style.transform = `translate3d(0, ${(ratio * trackTravel).toFixed(1)}px, 0)`;
        if (!syncTimer) syncTimer = window.setTimeout(syncInput, 120);
      };
      const sync = () => {
        if (!raf) raf = requestAnimationFrame(apply);
      };
      const measure = () => {
        const limit = root.scrollHeight - root.clientHeight;
        rail.hidden = limit <= 0;
        thumb.hidden = limit <= 0;
        maxScroll = Math.max(1, limit);
        trackTravel = Math.max(0, rail.clientHeight - thumb.offsetHeight);
        rail.max = String(maxScroll);
        lastScrollY = -1;
        lastPct = -1;
        apply();
        syncInput();
      };
      root.dataset.rail = "";
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(document.body);
      window.addEventListener("resize", measure);
      const stopScroll = subscribeScroll(sync);
      teardown = () => {
        delete root.dataset.rail;
        cancelAnimationFrame(raf);
        window.clearTimeout(syncTimer);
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
    <div className="scroll-rail-wrap">
      <input ref={ref} className="scroll-rail" type="range" min="0" defaultValue="0"
        aria-label="Прокрутка страницы" aria-orientation="vertical"
        onInput={event => seekScroll(event.currentTarget.valueAsNumber)} />
      <i ref={thumbRef} className="scroll-rail-thumb" aria-hidden="true" />
    </div>
  );
}
