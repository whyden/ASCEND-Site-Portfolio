"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";
import { scrollToElement } from "@/lib/scroll";

function slideTravel(section: HTMLElement, stage: HTMLElement) {
  return section.offsetHeight - stage.offsetHeight;
}

// The sticky stage and its controls use the same positions, including on reverse scroll.
// Small or zoomed viewports use the controls without trapping content in a short stage.
export function useReel(count: number, wrapSides = false) {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => observeMotionMode(() => {
    const section = ref.current;
    const stage = section?.querySelector<HTMLElement>(".reel-stage");
    if (!section || !stage) return;
    let distance = 0, last = -1, lastFraction = -1;
    const orbit = stage.querySelector<HTMLElement>(".orbit-lines");
    const track = stage.querySelector<HTMLElement>(".case-track");
    const slides = Array.from(stage.querySelectorAll<HTMLElement>("[data-slide]"));
    const update = () => {
      if (!distance) return;
      const fraction = clamp(-section.getBoundingClientRect().top / distance);
      // The cases pause at each stop, but the indicator follows every scroll pixel.
      if (track && fraction !== lastFraction) {
        track.style.setProperty("--progress", String(fraction));
        lastFraction = fraction;
      }
      const progress = fraction * (count - 1);
      const n = Math.floor(progress);
      const position = n + smooth(range(progress - n, .14, .86));
      if (position === last) return;
      const current = Math.round(position);
      if (current !== Math.round(last)) setActive(current);
      last = position;
      orbit?.style.setProperty("--position",String(position));
      for (const slide of slides) {
        const offset = Number(slide.dataset.slide) - position;
        // Invisible devices stop at the edge instead of transforming their
        // entire 3D subtree on every frame of the other slides.
        const d = wrapSides ? offset - Math.round(offset / count) * count : clamp(offset,-1,1);
        slide.style.setProperty("--delta",d.toFixed(4));
        slide.style.setProperty("--away",Math.abs(d).toFixed(4));
      }
    };
    const measure = () => {
      const pin = !prefersLiteEffects() && stage.offsetHeight <= Math.ceil(innerHeight) + 28;
      if (pin === section.classList.contains("pinned") &&
        distance === (pin ? slideTravel(section,stage) : 0)) return;
      last = lastFraction = -1;
      if (!pin) track?.style.removeProperty("--progress");
      section.classList.toggle("pinned",pin);
      distance = pin ? slideTravel(section,stage) : 0;
      if (!pin) for (const slide of slides) {
        slide.style.removeProperty("--delta");
        slide.style.removeProperty("--away");
      }
      update();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    window.addEventListener("resize",measure);
    window.visualViewport?.addEventListener("resize",measure);
    measure();
    const stop = subscribeScroll(update);
    return () => {
      stop();
      section.classList.remove("pinned");
      track?.style.removeProperty("--progress");
      for (const slide of slides) {
        slide.style.removeProperty("--delta");
        slide.style.removeProperty("--away");
      }
      resize.disconnect();
      window.removeEventListener("resize",measure);
      window.visualViewport?.removeEventListener("resize",measure);
    };
  }), [count,wrapSides]);
  function go(index: number) {
    const section = ref.current;
    const stage = section?.querySelector<HTMLElement>(".reel-stage");
    if (!section || !stage) return;
    if (section.classList.contains("pinned")) {
      const travel = slideTravel(section,stage);
      scrollToElement(section, travel * index / (count - 1), 1.45);
    } else setActive(index);
  }
  return {ref, active, go};
}

export function Arrows({active, count, go, label}: {active: number; count: number; go: (i:number)=>void; label:string}) {
  return (
    <div className="reel-controls" role="group" aria-label={label}>
      <button type="button" disabled={!active} onClick={()=>go(active-1)} aria-label="Назад">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m8-8-8 8 8 8"/></svg>
      </button>
      <span>0{active+1} <i/> 0{count}</span>
      <button type="button" disabled={active===count-1} onClick={()=>go(active+1)} aria-label="Вперёд">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>
      </button>
    </div>
  );
}
