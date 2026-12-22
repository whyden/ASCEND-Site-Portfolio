"use client";

import { useEffect, useRef } from "react";
import { advanceScroll } from "@/lib/scroll";
import { clamp, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";

const { sin, cos, PI } = Math;
const ease = (value: number, start: number, end: number) => smooth(range(value, start, end));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const stops = [
  [0, 236],
  [0.05, 122],
  [0.26, 32],
  [0.56, 168],
  [0.74, 250],
  [0.8, 206],
  [1, 42],
];
type Point = { x: number; y: number };
type Vertex = Point & { distance: number };
const focal = 4.9;
const near = 0.09;

// Cut a vane at the camera plane before projecting it. A corner behind the
// lens would otherwise flip across the centre as the camera passes it.
function project(vertices: Vertex[]) {
  const points: Point[] = [];
  let prev = vertices[vertices.length - 1];
  for (const v of vertices) {
    if (prev.distance < near !== v.distance < near) {
      const t = (near - prev.distance) / (v.distance - prev.distance);
      points.push({ x: (mix(prev.x, v.x, t) * focal) / near, y: (mix(prev.y, v.y, t) * focal) / near });
    }
    if (v.distance >= near) points.push({ x: (v.x * focal) / v.distance, y: (v.y * focal) / v.distance });
    prev = v;
  }
  return points;
}

function cameraDistance(flight: number) {
  return focal - (focal + 0.72) * ease(flight, 0.14, 0.95);
}

function plate(ctx: CanvasRenderingContext2D, points: Point[], power: number, edge: number, compact = false) {
  const [start, end] = points;
  const metal = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
  for (const [at, value] of stops) {
    const c = Math.round(Math.min(255, value * power));
    metal.addColorStop(at, `rgb(${c},${c},${c})`);
  }
  ctx.beginPath();
  for (const { x, y } of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.lineJoin = "round";
  if (!compact) {
    ctx.lineWidth = 0.009;
    ctx.strokeStyle = "#141414";
    ctx.stroke();
  }
  ctx.lineWidth = 0.0038;
  ctx.strokeStyle = `rgba(255,255,255,${edge})`;
  ctx.stroke();
}

// The blades arrive in opposing pairs and lock into a closed annulus.
function drawVanes(
  ctx: CanvasRenderingContext2D,
  progress: number,
  time: number,
  dive: number,
  focus: number,
  compact = false,
) {
  const pieces = [];
  const count = compact ? 56 : 80;
  const widthBoost = compact ? 1.18 : 1.06;
  const sweep = sin(PI * focus);
  const tilt = (0.63 + 0.43 * sweep + 0.07 * cos(time * 0.42)) * (1 - ease(dive, 0, 0.5));
  const roll = -0.58 - 1.32 * (1 - focus) + 1.55 * ease(dive, 0, 0.94);
  const bank = 0.64 * ease(dive, 0.03, 0.5);
  const camera = cameraDistance(dive);
  for (let i = 0; i < count; i++) {
    const row = (i % (count / 2)) / (count / 2);
    const turn = ease(progress, row * 0.56, 0.42 + row * 0.56);
    if (!turn) continue;
    const a = (i * 2 * PI) / count + time * 0.042 + 0.58 * (1 - turn);
    // A broad wave follows the turn without racing around the rim at mid-sweep.
    const crest = sweep * (0.5 + 0.5 * cos(a - 0.85 * PI * focus)) ** 3;
    const twist = 0.82 * crest + 1.5 * a + time * 0.13 + 1.5 * (1 - turn);
    const size = (0.32 + 0.09 * sin(a * 2 + time * 0.29)) * widthBoost * turn;
    const vertices: Vertex[] = [];
    let depth = 0;
    for (const [u, v] of corners) {
      const r =
        0.91 + 0.08 * crest + 0.48 * (1 - turn) + u * size * cos(twist) - v * 0.13 * turn * sin(twist);
      const localZ = u * size * sin(twist) + v * 0.13 * turn * cos(twist);
      const tangent = localZ * sin(bank);
      const z = 0.19 * crest + 0.15 * sin(2 * a + 1.8) + localZ * cos(bank);
      const x = r * cos(a) - tangent * sin(a);
      const y = r * sin(a) + tangent * cos(a);
      const d = z * cos(tilt) + y * sin(tilt);
      const py = y * cos(tilt) - z * sin(tilt);
      const distance = camera - d;
      const px = x * cos(roll) - py * sin(roll);
      const sy = x * sin(roll) + py * cos(roll);
      vertices.push({ x: px, y: sy, distance });
      depth += d / 4;
    }
    const points = project(vertices);
    if (points.length < 3) continue;
    const glint = (0.5 + 0.5 * cos(4 * a + 1.2 * twist + time * 0.55 + dive * 6)) ** 4;
    const power = turn * (0.58 + depth * 0.21 + 0.45 * glint + 0.44 * crest);
    pieces.push({ points, depth: depth * turn, power, edge: turn * (0.52 + 0.23 * depth + 0.25 * glint) });
  }
  pieces.sort((a, b) => a.depth - b.depth);
  for (const piece of pieces) plate(ctx, piece.points, piece.power, piece.edge, compact);
}

function revealProcess(section: HTMLElement, media: HTMLElement, dive: number, scale: number) {
  const approach = ease(dive, 0.62, 1);
  const aperture = (scale * 0.86 * focal) / Math.max(near, cameraDistance(dive));
  section.classList.add("entering");
  section.classList.toggle("through-ring", aperture * 0.62 > Math.hypot(innerWidth, innerHeight) / 2 + 2);
  const rise = innerHeight / 2 - media.offsetTop - media.offsetHeight / 2;
  const pan = innerWidth / 2 - media.offsetLeft - media.offsetWidth / 2;
  section.style.setProperty("--opening", `${Math.min(aperture, 2 * Math.hypot(innerWidth, innerHeight))}px`);
  section.style.setProperty("--light", String(ease(dive, 0.21, 0.49)));
  section.style.setProperty("--assembly", String(range(dive, 0.3, 0.72)));
  section.style.setProperty("--entry-turn", String(approach));
  section.style.setProperty("--captions", String(ease(dive, 0.84, 0.995)));
  section.style.setProperty("--film-size", String(0.56 + 0.39 * ease(dive, 0.3, 0.72) + 0.05 * approach));
  section.style.setProperty("--film-light", String(ease(dive, 0.28, 0.405)));
  section.style.setProperty("--film-rise", `${rise * (1 - approach)}px`);
  section.style.setProperty("--film-pan", `${pan * (1 - approach)}px`);
}

export function Sculpture() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      observeMotionMode(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        const why = canvas?.closest("section");
        const process = document.getElementById("process");
        const media = process?.querySelector<HTMLElement>(".process-mark");
        if (!canvas || !ctx || !why || !process || !media || prefersLiteEffects()) return;
        const coarsePointer = window.matchMedia("(pointer: coarse)");
        let frame = 0,
          last = -1,
          previous = -1;
        const clearProcess = () => {
          process.classList.remove("entering", "through-ring");
          for (const key of [
            "assembly",
            "entry-turn",
            "opening",
            "light",
            "captions",
            "film-size",
            "film-light",
            "film-rise",
            "film-pan",
          ])
            process.style.removeProperty("--" + key);
        };
        const clear = () => {
          clearProcess();
          why.style.removeProperty("--reading");
          canvas.style.removeProperty("opacity");
        };
        const draw = (timestamp?: number) => {
          if (timestamp !== undefined) advanceScroll(timestamp);
          const now = timestamp ?? performance.now();
          frame = 0;
          const bounds = why.getBoundingClientRect();
          const bottom = bounds.bottom;
          const top = process.getBoundingClientRect().top;
          const w = canvas.clientWidth,
            h = canvas.clientHeight;
          const t = clamp((h - bottom) / (h + top - bottom));
          const assembly = range(h * 0.64 - bounds.top, 0, Math.max(1, bounds.height - h * 0.36));
          if (assembly <= 0 || top <= 0) {
            if (previous >= 0) {
              canvas.width = canvas.height = 1;
              clear();
              previous = -1;
            }
            return;
          }
          frame = requestAnimationFrame(draw);
          if (previous === top && now - last < 30) return;
          previous = top;
          last = now;
          // Close the large background ring before bringing it into focus.
          const focus = ease(t, 0.038, 0.38);
          const sweep = sin(PI * focus);
          const dive = range(t, 0.36, 1);
          why.style.setProperty("--reading", String(1 - ease(t, 0.037, 0.106)));
          canvas.style.opacity = String(mix(w < h ? 0.115 : 0.15, 1, ease(t, 0.075, 0.24)));
          const size = Math.min(w, h);
          const scale = size * (mix(0.58, 1 / 3.18, ease(t, 0, 0.205)) - 0.035 * sweep);
          const isTouchOrNarrow = coarsePointer.matches || w <= 740;
          const maxRatio = isTouchOrNarrow ? 1.25 : 1.5;
          const ratio = Math.min(maxRatio, devicePixelRatio, 1440 / w);
          if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
            canvas.width = Math.round(w * ratio);
            canvas.height = Math.round(h * ratio);
          }
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.save();
          if (bounds.top > 0) {
            ctx.beginPath();
            ctx.rect(0, bounds.top, w, h);
            ctx.clip();
          }
          ctx.translate(w / 2 + size * 0.075 * sweep, h / 2 - size * 0.04 * sweep);
          ctx.scale(scale, scale);
          if (dive < 0.95) drawVanes(ctx, assembly, now * 0.001, dive, focus, isTouchOrNarrow);
          ctx.restore();
          if (dive > 0.18) revealProcess(process, media, dive, scale);
          else if (process.classList.contains("entering")) clearProcess();
        };
        const stop = subscribeScroll(() => {
          // On reverse scroll the white stage must already cover the top edge.
          if (!frame) draw();
        });
        return () => {
          stop();
          cancelAnimationFrame(frame);
          clear();
        };
      }),
    [],
  );
  return <canvas ref={ref} className="silver-ring" aria-hidden="true" />;
}
