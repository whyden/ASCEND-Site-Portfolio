"use client";

import { DynamicBackground } from "./DynamicBackground";
import { useEffect, useRef } from "react";
import { Wordmark } from "@/components/brand/Logo";
import { createLandscape } from "@/lib/landscape";
import { TransitionLink } from "@/components/fx/TransitionLink";
import { hero } from "@/data/content";
import { clamp, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";

import type { Flight } from "@/lib/markDive";
import { Intro } from "@/components/fx/Intro";
import { scrollToElement, seekScroll } from "@/lib/scroll";

// The first scroll opens the split layout. Hold it before the existing dive.
const OPEN = 0.2;
const HOLD = 0.29;
const DIVE_END = 0.76;

function Statement() {
  return (
    <div className="hero-statement">
      <DynamicBackground scene="statement" />
      <div className="wrap st-inner">
        <h1 className="st-title">{hero.title}</h1>
        <p className="st-sub">{hero.subtitle}</p>
      </div>
    </div>
  );
}

export function HeroScene({ model }: { model: string }) {
  const sceneRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const landscapeRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef<((progress: number, view?: Flight) => void) | null>(null);

  useEffect(() => observeMotionMode(() => {
    const scene = sceneRef.current;
    const stage = stageRef.current;
    const body = bodyRef.current;
    const logo = stage?.querySelector<HTMLElement>(".smoke-logo");
    const background = landscapeRef.current;
    const services = document.getElementById("services");
    const menu = document.querySelector<HTMLElement>('.corner-menu[aria-controls="navigation"]');
    const rail = document.querySelector<HTMLElement>(".scroll-rail");
    const statement = stage?.querySelector<HTMLElement>(".hero-statement");
    const canvas = stage?.querySelector<HTMLCanvasElement>(".intro-mark");
    const hint = stage?.querySelector<HTMLElement>(".scroll-hint");
    if (!canvas || !hint) return;
    if (!scene || !stage || !body || !logo || !background || !statement) return;
    const landscape = createLandscape(background, prefersLiteEffects());
    const resetScene = () => {
      services?.style.removeProperty("--arrival");
      canvas.removeAttribute("style");
      hint.removeAttribute("style");
      stage.style.removeProperty("--open");
      menu?.style.removeProperty("--open");
      rail?.style.removeProperty("--open");
      stage.classList.remove("at-start", "show-actions");
      landscape.dispose();
      background.style.removeProperty("opacity");
      for (const property of ["opacity", "transform", "visibility"]) body.style.removeProperty(property);
      for (const property of ["opacity", "transform", "visibility", "--s", "--title-depth"]) statement.style.removeProperty(property);
      stage.style.removeProperty("--s");
      stage.classList.remove("is-through");
    };

    if (prefersLiteEffects()) {
      rotationRef.current?.(1);
      stage.style.setProperty("--s", "1");
      if (window.__ascendStartHero) {
        window.__ascendStartHero = false;
        window.scrollTo(0, 0);
      }
      return resetScene;
    }

    let placeIntro: (open: number, dive: number) => void;
    let distance = 1;
    let lastP = -1;
    let lastS = -1;
    let lastOpen = -1;
    let lastDive = -1;

    const measure = () => {
      const box = logo.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      const width = hint.offsetWidth;
      const left = box.left - stageBox.left;
      const top = box.top - stageBox.top;
      // The anchor only measures the resting pose. Both canvases share the stage origin.
      const cx = stageBox.width / 2;
      const cy = stageBox.height / 2 - width * 0.045;
      placeIntro = (open, dive) => {
        rotationRef.current?.(open, {
          width: stageBox.width,
          height: stageBox.height,
          x: cx + (left + box.width / 2 - cx) * open,
          y: cy + (top + box.height / 2 - cy) * open,
          unit: (width / 1.28 * (1 - open) + box.width * open) / 1000,
          progress: dive,
        });
      };
      distance = Math.max(1, scene.offsetHeight - stageBox.height);
      lastP = -1;
      lastS = -1;
      lastOpen = lastDive = -1;
    };

    const update = () => {
      const p = clamp(window.scrollY / distance);
      // Past the end of the scene nothing changes, so the rest of the page pays nothing for it.
      if (p === lastP && (p === 0 || p === 1)) return;
      lastP = p;
      const open = smooth(range(p, 0, OPEN));
      const d = range(p, HOLD, DIVE_END);
      if (open !== lastOpen || d !== lastDive) {
        placeIntro(open, d);
        landscape.update(open, d);
        lastDive = d;
      }
      if (open !== lastOpen) {
        lastOpen = open;
        stage.style.setProperty("--open", String(open));
        menu?.style.setProperty("--open", String(open));
        rail?.style.setProperty("--open", String(open));
        stage.classList.toggle("at-start", open < 0.36);
        stage.classList.toggle("show-actions", open > 0.55);
        hint.style.visibility = open >= 0.4 ? "hidden" : "visible";
        hint.style.opacity = String(1 - range(open, 0, 0.4));
      }
      const s = range(p, DIVE_END, 1);

      const leaving = smooth(range(d, 0, 0.24));
      body.style.opacity = (1 - leaving).toFixed(3);
      body.style.transform = `translateY(${(-leaving * 70).toFixed(1)}px)`;
      body.style.visibility = leaving >= 1 ? "hidden" : "visible";

      const through = d >= 1;
      stage.classList.toggle("is-through", through);

      // The offer: appears inside the logo, stays, then leaves upwards before the next section.
      if (s !== lastS) {
        lastS = s;
        statement.style.setProperty("--s", s.toFixed(4));
        services?.style.setProperty("--arrival", smooth(range(s, 0.53, 1)).toFixed(4));
      }
      // Resolve the title slightly after the camera clears the last rim.
      const approach = smooth(range(p, HOLD + (DIVE_END - HOLD) * 0.62, DIVE_END + 0.012));
      const appear = smooth(range(d, 0.64, 0.94));
      statement.style.setProperty("--title-depth", `${-1950 * (1 - approach)}px`);
      // Share the last part of the sticky scene with the incoming cards.
      const leave = smooth(range(s, 0.50, 1));
      const shown = appear * (1 - smooth(range(s, 0.69, 0.985)));
      statement.style.opacity = shown.toFixed(3);
      statement.style.visibility = shown > 0 ? "visible" : "hidden";
      statement.style.transform = `translateY(${-leave * 24}svh) scale(${1 - leave * 0.12})`;
    };

    measure();
    let alive = true;
    if (window.__ascendStartHero) {
      window.__ascendStartHero = false;
      const heroY = Math.round(distance * 0.24);
      window.scrollTo(0, heroY);
      seekScroll(heroY);
      requestAnimationFrame(() => {
        if (!alive) return;
        seekScroll(heroY);
        update();
      });
    }
    const stop = subscribeScroll(update);
    const onResize = () => {
      if (!alive) return;
      measure();
      update();
    };
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize).catch(() => {});

    return () => {
      alive = false;
      stop();
      window.removeEventListener("resize", onResize);
      resetScene();
    };
  }), [model]);

  return (
    <section ref={sceneRef} className="hero-scene" aria-label="Главный экран">
      <div ref={stageRef} className="hero-stage tone-dark">
        <canvas className="hero-landscape" ref={landscapeRef} aria-hidden="true" />
        <div className="smoke" aria-hidden="true">
          <div className="smoke-logo" />
          <Intro model={model} rotationRef={rotationRef} />
        </div>

        <div ref={bodyRef} className="hero-body">
          <div className="wrap hero-lockup">
            <p className="sr-only">ASCEND STUDIO</p>
            <Wordmark className="hero-word" aria-hidden="true" />
            <span className="hero-studio" aria-hidden="true">
              {hero.studio}
            </span>
            <div className="hero-actions">
              <TransitionLink href="/#cases" className="btn btn-solid">
                <span>{hero.primary}</span>
              </TransitionLink>
              <TransitionLink href="/#contact" className="btn"><span>{hero.secondary}</span></TransitionLink>
            </div>
          </div>
        </div>

        <div className="scroll-hint">
          <button type="button" onClick={() => {
            const scene = sceneRef.current;
            const stage = stageRef.current;
            if (scene && stage) scrollToElement(scene, (scene.offsetHeight - stage.offsetHeight) * OPEN, 1.75);
          }}>
            Листать
            <svg width="16" height="22" viewBox="0 0 16 22" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="M8 1v19m-6-6 6 6 6-6" />
            </svg>
          </button>
        </div>
        <Statement />
      </div>
    </section>
  );
}
