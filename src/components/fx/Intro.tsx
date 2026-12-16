"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Flight } from "@/lib/markDive";
import { animateMark } from "@/lib/animateMark";
import { EFFECTS_EVENT } from "@/lib/effects";
import { prefersLiteEffects } from "@/lib/motion";

const ASSEMBLY = 2350;

type IntroProps = {
  model: string;
  rotationRef: RefObject<((progress: number, view?: Flight) => void) | null>;
};

export function Intro({ model, rotationRef }: IntroProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const playing = window.__ascendIntro === "play";
    const drawing = animateMark(canvas, model, ASSEMBLY, playing);
    rotationRef.current = drawing.rotate;

    function finish() {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("click", finish);
      window.removeEventListener("ascend:intro-done", finish);
      drawing.complete();
      if (window.__ascendIntro !== "play") return;
      window.__ascendIntro = "done";
      document.documentElement.dataset.intro = "done";
      window.dispatchEvent(new Event("ascend:intro-done"));
    }

    function onEffectsChange() {
      if (prefersLiteEffects()) {
        finish();
        drawing.rotate(1);
      }
    }

    const timer = playing ? window.setTimeout(finish, ASSEMBLY) : undefined;
    if (playing) {
      window.addEventListener("keydown", finish);
      window.addEventListener("click", finish);
      window.addEventListener("ascend:intro-done", finish);
    }
    window.addEventListener(EFFECTS_EVENT, onEffectsChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("click", finish);
      window.removeEventListener("ascend:intro-done", finish);
      window.removeEventListener(EFFECTS_EVENT, onEffectsChange);
      rotationRef.current = null;
      drawing.cancel();
    };
  }, [model, rotationRef]);

  return <canvas ref={ref} className="intro-mark" width="1280" height="960" />;
}
