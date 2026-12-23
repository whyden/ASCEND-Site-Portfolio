"use client";

import { useEffect, useRef, useState } from "react";
import { clamp, getScrollY, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";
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
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    let sectionTop = 0, distance = 0, last = -1, lastFraction = -1;
    let lastViewW = 0, stableViewH = window.innerHeight, lastSectionH = 0, resizeTimer = 0;
    const orbit = stage.querySelector<HTMLElement>(".orbit-lines");
    const track = stage.querySelector<HTMLElement>(".case-track");
    const slides = Array.from(stage.querySelectorAll<HTMLElement>("[data-slide]"));
    const devices = slides.map(s => s.querySelector<HTMLElement>(".device"));
    const phones = slides.map(s => s.querySelector<HTMLElement>(".device-phone"));
    const prevDelta = slides.map(() => "");
    const prevAway = slides.map(() => "");
    const prevOpacity = slides.map(() => "");
    const clearSlideStyles = () => {
      for (let i = 0; i < slides.length; i++) {
        slides[i].style.removeProperty("--delta");
        slides[i].style.removeProperty("--away");
        slides[i].style.removeProperty("opacity");
        devices[i]?.style.removeProperty("transform");
        phones[i]?.style.removeProperty("transform");
      }
    };
    const update = () => {
      if (!distance) return;
      const fraction = clamp((getScrollY() - sectionTop) / distance);
      if (fraction === lastFraction && (fraction === 0 || fraction === 1)) return;
      // The cases pause at each stop, but the indicator follows every scroll pixel.
      if (track && fraction !== lastFraction) {
        track.style.setProperty("--progress", String(fraction));
      }
      lastFraction = fraction;
      const progress = fraction * (count - 1);
      const n = Math.floor(progress);
      const raw = range(progress - n, .05, .95);
      const position = n + raw * .35 + smooth(raw) * .65;
      if (position === last) return;
      const current = Math.round(position);
      if (current !== Math.round(last)) setActive(current);
      last = position;
      orbit?.style.setProperty("--position", String(position));
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        const offset = Number(slide.dataset.slide) - position;
        // Invisible devices stop at the edge instead of transforming their
        // entire 3D subtree on every frame of the other slides.
        const d = wrapSides ? offset - Math.round(offset / count) * count : clamp(offset, -1, 1);
        const away = Math.abs(d);
        if (wrapSides) {
          const deltaStr = d.toFixed(4);
          const awayStr = away.toFixed(4);
          if (deltaStr !== prevDelta[i]) {
            prevDelta[i] = deltaStr;
            slide.style.setProperty("--delta", deltaStr);
          }
          if (awayStr !== prevAway[i]) {
            prevAway[i] = awayStr;
            slide.style.setProperty("--away", awayStr);
          }
        } else {
          // Write directly on leaf 3D nodes instead of inherited CSS vars so
          // sibling .chassis subtrees never suffer style-recalc cascades.
          const deltaStr = d.toFixed(4);
          if (deltaStr !== prevDelta[i]) {
            prevDelta[i] = deltaStr;
            const opStr = clamp(2.4 - away * 2.8).toFixed(3);
            if (opStr !== prevOpacity[i]) {
              prevOpacity[i] = opStr;
              slide.style.opacity = opStr;
            }
            const device = devices[i];
            if (device) {
              const clampedAway = away < 1 ? away : 1;
              device.style.transform =
                `translate3d(${(d * 64).toFixed(3)}%,${(d * -36).toFixed(3)}%,${(away * -355).toFixed(2)}px) ` +
                `scale(${(1 - clampedAway * 0.56).toFixed(4)}) ` +
                `rotateY(${(-32 + d * 88).toFixed(3)}deg) rotateX(14deg) rotateZ(${(-4 - d * 9).toFixed(3)}deg)`;
            }
            const phone = phones[i];
            if (phone) {
              phone.style.transform =
                `translateZ(${(12 + away * 12).toFixed(3)}cqw) rotateY(48deg) rotateZ(-6deg)`;
            }
          }
        }
      }
    };
    const applyMeasure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      lastViewW = vw;
      stableViewH = vh;
      lastSectionH = section.offsetHeight;
      const nextTop = section.getBoundingClientRect().top + window.scrollY;
      const pin =
        !prefersLiteEffects() &&
        (coarsePointer.matches
          ? stage.offsetHeight <= Math.ceil(vh) + 48
          : stage.offsetHeight <= Math.ceil(vh) + 28);
      const nextDist = pin ? slideTravel(section, stage) : 0;
      if (pin === section.classList.contains("pinned") && distance === nextDist && sectionTop === nextTop) return;
      sectionTop = nextTop;
      last = lastFraction = -1;
      prevDelta.fill("");
      prevAway.fill("");
      prevOpacity.fill("");
      if (!pin) track?.style.removeProperty("--progress");
      section.classList.toggle("pinned", pin);
      distance = nextDist;
      if (!pin) clearSlideStyles();
      update();
    };
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const widthChanged = Math.abs(vw - lastViewW) >= 2 || !lastViewW;
      const nextSectionH = section.offsetHeight;
      const nextTop = section.getBoundingClientRect().top + window.scrollY;
      if (
        coarsePointer.matches &&
        !widthChanged &&
        Math.abs(vh - stableViewH) < 180 &&
        nextSectionH === lastSectionH &&
        section.classList.contains("pinned")
      ) {
        if (sectionTop !== nextTop) {
          sectionTop = nextTop;
          update();
        }
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(applyMeasure, 180);
        return;
      }
      window.clearTimeout(resizeTimer);
      applyMeasure();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    resize.observe(section);
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("load", measure, { passive: true });
    window.visualViewport?.addEventListener("resize", measure);
    measure();
    const stop = subscribeScroll(update);
    return () => {
      stop();
      window.clearTimeout(resizeTimer);
      section.classList.remove("pinned");
      track?.style.removeProperty("--progress");
      clearSlideStyles();
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("load", measure);
      window.visualViewport?.removeEventListener("resize", measure);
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
