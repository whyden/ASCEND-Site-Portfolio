"use client";

import { useLayoutEffect, useRef } from "react";
import { seekScroll } from "@/lib/scroll";

export function ScrollRail() {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    const rail = ref.current!;
    const root = document.documentElement;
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
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      delete root.dataset.rail;
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", sync);
    };
  }, []);

  return (
    <input ref={ref} className="scroll-rail" type="range" min="0" defaultValue="0"
      aria-label="Прокрутка страницы" aria-orientation="vertical"
      onInput={event => seekScroll(event.currentTarget.valueAsNumber)} />
  );
}
