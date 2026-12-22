"use client";

import { useEffect, useRef } from "react";
import { clamp, observeMotionMode, prefersLiteEffects, subscribeScroll } from "@/lib/motion";
import { paintFace, parseMark } from "@/lib/mark3d.mjs";
import { createMarkInteraction } from "@/lib/markInteraction";

type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  time: number,
  compact?: boolean,
) => void;
const { cos, sin, PI } = Math;

export function contactPose(p: number, time: number) {
  const angle = -0.46 + 0.12 * sin(time * 0.65) - 1.04 * (1 - p) ** 3;
  const pitch = 0.23 + 0.08 * cos(time * 0.49);
  return {
    angle,
    pitch,
    spread: 130 * (1 - p) ** 3 + 8 * sin(time * 0.75),
    bob: sin(time * 0.87) * 0.017,
    shine: 154 + 76 * sin(time * 0.48 + p * 5),
  };
}

function logo(source: string, context: CanvasRenderingContext2D) {
  const { vertices, parts } = parseMark(source);
  const control = createMarkInteraction(context, vertices, parts);
  const paint: Draw = (ctx, w, h, p, time) => {
    const pose = contactPose(p, time);
    const { spread, bob, shine } = pose;
    const pointer = control.begin(!ctx.canvas.closest(".landing"));
    const angle = pose.angle + pointer.yaw;
    const pitch = pose.pitch + pointer.pitch;
    const project = ([x, y, z]: number[]) => {
      const d = z * cos(angle) - x * sin(angle);
      return [
        x * cos(angle) + z * sin(angle),
        y * cos(pitch) - d * sin(pitch),
        y * sin(pitch) + d * cos(pitch),
      ];
    };
    const size = Math.min(w / 1120, h / 825);
    ctx.translate(w * 0.5, h * (0.5 + bob));
    ctx.scale(size, size);
    control.fit(project, [[-spread, -spread], [spread, spread]]);
    for (const beam of sin(angle) > 0 ? [1, 0] : [0, 1]) {
      ctx.save();
      ctx.translate(beam ? spread : -spread, beam ? spread : -spread);
      control.track(beam, project);
      for (const [i, face] of parts[beam].entries()) {
        paintFace(ctx, face.map(index => project(vertices[index])), i, shine);
      }
      ctx.restore();
    }
  };
  return { paint, control };
}

// A single edge separates the two planes. Its fine reflection lines fan out
// with the scroll position, then contract back into the next surface.
function edge(reverse: boolean): Draw {
  return (ctx, w, h, p, _time, compact = false) => {
    const bend = sin(p * PI);
    const dark = "#080808",
      light = "#f6f6f4";
    ctx.fillStyle = reverse ? dark : light;
    ctx.fillRect(0, 0, w, h);
    const curve = (i: number) => {
      const side = reverse ? -1 : 1;
      const t = i * side * bend;
      ctx.beginPath();
      ctx.moveTo(-2, h * (0.5 + 0.22 * side - t * 0.28));
      ctx.bezierCurveTo(
        w * 0.42,
        h * (0.5 + side * (0.5 - 0.7 * p) - t * 0.68),
        w * 0.56,
        h * (0.5 + side * (0.1 - 0.75 * p) - t * 0.45),
        w + 2,
        h * (0.5 - 0.22 * side + t * 0.32),
      );
    };
    curve(0);
    ctx.lineTo(w + 2, h + 2);
    ctx.lineTo(-2, h + 2);
    ctx.fillStyle = reverse ? light : dark;
    ctx.fill();
    const steps = compact ? 10 : 18;
    const alphaScale = compact ? 1.35 : 1;
    for (let i = -steps; i <= steps; i++) {
      curve(Math.sign(i) * (i / steps) ** 2 * 0.64);
      ctx.lineWidth = i === 0 ? 1.8 : 0.72;
      ctx.strokeStyle = `rgba(145,145,145,${Math.min(1, 0.72 * alphaScale * (1 - Math.abs(i / (steps + 1))))})`;
      ctx.stroke();
    }
    const x = w * (reverse ? 1 - p : p);
    const shine = ctx.createLinearGradient(x - w * 0.26, 0, x + w * 0.26, 0);
    shine.addColorStop(0, "#fff0");
    shine.addColorStop(0.5, "#fff");
    shine.addColorStop(1, "#fff0");
    curve(0);
    ctx.save();
    ctx.strokeStyle = shine;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };
}

export function Silver({
  model,
  divider,
}: { model: string; divider?: never } | { model?: never; divider: "light" | "dark" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      observeMotionMode(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const { paint, control } = divider ? { paint: edge(divider === "light"), control: null } : logo(model, ctx);
        const still = prefersLiteEffects();
        const coarsePointer = window.matchMedia("(pointer: coarse)");
        let visible = false,
          frame = 0,
          last = -Infinity;
        const draw = (now: number) => {
          frame = 0;
          if (!visible) return;
          if (!divider && !still) frame = requestAnimationFrame(draw);
          if (frame && !control?.active && now - last < 30) return;
          last = now;
          const { top, width, height } = canvas.getBoundingClientRect();
          if (!width || !height) return;
          const isTouchOrNarrow = coarsePointer.matches || width <= 740;
          const maxDpr = isTouchOrNarrow ? 1.25 : 1.5;
          const dpr = Math.min(maxDpr, window.devicePixelRatio, 1440 / width);
          const w = Math.round(width * dpr),
            h = Math.round(height * dpr);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const p = still ? 0.5 : clamp((innerHeight - top) / (innerHeight + height));
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, width, height);
          paint(ctx, width, height, p, still ? 0 : now * 0.001, isTouchOrNarrow);
          ctx.restore();
        };
        const request = () => {
          if (visible && !frame) frame = requestAnimationFrame(draw);
        };
        const observer = new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            request();
          },
          { rootMargin: "100px" },
        );
        observer.observe(canvas);
        const stopScroll = divider && !still ? subscribeScroll(request) : null;
        window.addEventListener("resize", request);
        return () => {
          control?.dispose();
          observer.disconnect();
          window.removeEventListener("resize", request);
          stopScroll?.();
          cancelAnimationFrame(frame);
        };
      }),
    [model, divider],
  );
  return (
    <canvas aria-hidden="true" ref={ref} className={divider ? "silver-edge to-" + divider : "silver-mark"} />
  );
}
