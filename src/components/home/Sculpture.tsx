"use client";

import { useEffect, useRef } from "react";
import { advanceScroll } from "@/lib/scroll";
import { clamp, getScrollY, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";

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
type Piece = {
  points: Point[];
  count: number;
  depth: number;
  power: number;
  edge: number;
  alpha: number;
};
const focal = 4.9;
const near = 0.09;

const RGB = Array.from({ length: 256 }, (_, i) => `rgb(${i},${i},${i})`);
const WHITE_ALPHA = Array.from({ length: 65 }, (_, i) => `rgba(255,255,255,${+(i / 64).toFixed(3)})`);
const vaneGradients = new WeakMap<CanvasRenderingContext2D, Map<number, CanvasGradient>>();

function getVaneGradient(ctx: CanvasRenderingContext2D, power: number) {
  let cache = vaneGradients.get(ctx);
  if (!cache) {
    cache = new Map();
    vaneGradients.set(ctx, cache);
  }
  const bucket = Math.max(0, Math.round(power * 48));
  let metal = cache.get(bucket);
  if (!metal) {
    const qPower = bucket / 48;
    metal = ctx.createLinearGradient(0, 0, 1, 0);
    for (let i = 0; i < stops.length; i++) {
      const c = Math.round(Math.min(255, stops[i][1] * qPower));
      metal.addColorStop(stops[i][0], RGB[c]);
    }
    cache.set(bucket, metal);
  }
  return metal;
}

// Pre-allocated scratch buffers so drawVanes performs zero allocations per frame.
const scratchVertices: Vertex[] = Array.from({ length: 4 }, () => ({ x: 0, y: 0, distance: 0 }));
const piecePool: Piece[] = Array.from({ length: 64 }, () => ({
  points: Array.from({ length: 6 }, () => ({ x: 0, y: 0 })),
  count: 0,
  depth: 0,
  power: 0,
  edge: 0,
  alpha: 1,
}));
const activePieces: Piece[] = [];

// Cut a vane at the camera plane before projecting it. A corner behind the
// lens would otherwise flip across the centre as the camera passes it.
function projectInto(vertices: Vertex[], out: Point[]) {
  let count = 0;
  let prev = vertices[3];
  for (let i = 0; i < 4; i++) {
    const v = vertices[i];
    if (prev.distance < near !== v.distance < near) {
      const t = (near - prev.distance) / (v.distance - prev.distance);
      const p = out[count++];
      p.x = (mix(prev.x, v.x, t) * focal) / near;
      p.y = (mix(prev.y, v.y, t) * focal) / near;
    }
    if (v.distance >= near) {
      const p = out[count++];
      p.x = (v.x * focal) / v.distance;
      p.y = (v.y * focal) / v.distance;
    }
    prev = v;
  }
  return count;
}

function cameraDistance(flight: number) {
  return focal - (focal + 0.72) * ease(flight, 0.14, 0.95);
}

function plate(ctx: CanvasRenderingContext2D, piece: Piece) {
  const { points, count, power, edge, alpha } = piece;
  const start = points[0];
  const end = points[1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx * dx + dy * dy < 1e-12) return;
  const metal = getVaneGradient(ctx, power);
  if (alpha < 0.999) ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  for (let i = 1; i < count; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.save();
  ctx.transform(dx, dy, -dy, dx, start.x, start.y);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.restore();
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.0042;
  ctx.strokeStyle = WHITE_ALPHA[Math.round(clamp(edge) * 64)];
  ctx.stroke();
  if (alpha < 0.999) ctx.globalAlpha = 1;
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
  activePieces.length = 0;
  const count = 64;
  const half = count / 2;
  const widthBoost = compact ? 1.14 : 1.12;
  const sweep = sin(PI * focus);
  const tilt = (0.63 + 0.43 * sweep + 0.07 * cos(time * 0.42)) * (1 - ease(dive, 0, 0.5));
  const roll = -0.58 - 1.32 * (1 - focus) + 1.55 * ease(dive, 0, 0.94);
  const bank = 0.64 * ease(dive, 0.03, 0.5);
  const cosTilt = cos(tilt), sinTilt = sin(tilt);
  const cosRoll = cos(roll), sinRoll = sin(roll);
  const cosBank = cos(bank), sinBank = sin(bank);
  const camera = cameraDistance(dive);
  for (let i = 0; i < count; i++) {
    const row = (i % half) / half;
    const turn = ease(progress, row * 0.56, 0.42 + row * 0.56);
    if (!turn) continue;
    const a = (i * 2 * PI) / count + time * 0.042 + 0.58 * (1 - turn);
    const cosA = cos(a), sinA = sin(a);
    // A broad wave follows the turn without racing around the rim at mid-sweep.
    const crest = sweep * (0.5 + 0.5 * cos(a - 0.85 * PI * focus)) ** 3;
    const twist = 0.82 * crest + 1.5 * a + time * 0.13 + 1.5 * (1 - turn);
    const cosTwist = cos(twist), sinTwist = sin(twist);
    const size = (0.32 + 0.09 * sin(a * 2 + time * 0.29)) * widthBoost * turn;
    const baseR = 0.91 + 0.08 * crest + 0.48 * (1 - turn);
    const baseZ = 0.19 * crest + 0.15 * sin(2 * a + 1.8);
    let depth = 0;
    for (let c = 0; c < 4; c++) {
      const u = corners[c][0], v = corners[c][1];
      const r = baseR + u * size * cosTwist - v * 0.13 * turn * sinTwist;
      const localZ = u * size * sinTwist + v * 0.13 * turn * cosTwist;
      const tangent = localZ * sinBank;
      const z = baseZ + localZ * cosBank;
      const x = r * cosA - tangent * sinA;
      const y = r * sinA + tangent * cosA;
      const d = z * cosTilt + y * sinTilt;
      const py = y * cosTilt - z * sinTilt;
      const sv = scratchVertices[c];
      sv.x = x * cosRoll - py * sinRoll;
      sv.y = x * sinRoll + py * cosRoll;
      sv.distance = camera - d;
      depth += d * 0.25;
    }
    const piece = piecePool[activePieces.length];
    const pointCount = projectInto(scratchVertices, piece.points);
    if (pointCount < 3) continue;
    const glint = (0.5 + 0.5 * cos(4 * a + 1.2 * twist + time * 0.55 + dive * 6)) ** 4;
    piece.count = pointCount;
    piece.depth = depth + i * 1e-6;
    piece.alpha = smooth(range(turn, 0, 0.48));
    piece.power = turn * (0.58 + depth * 0.21 + 0.45 * glint + 0.44 * crest);
    piece.edge = turn * (0.52 + 0.23 * depth + 0.25 * glint);
    activePieces.push(piece);
  }
  activePieces.sort((a, b) => a.depth - b.depth);
  for (let i = 0; i < activePieces.length; i++) plate(ctx, activePieces[i]);
}

function revealProcess(
  section: HTMLElement,
  media: HTMLElement,
  dive: number,
  scale: number,
  viewW: number,
  viewH: number,
  fallbackX: number,
  fallbackY: number,
  fallbackW: number,
  fallbackH: number,
) {
  const approach = ease(dive, 0.62, 1);
  const innerHole = mix(0.36, 0.86, ease(dive, 0.25, 0.62));
  const aperture = (scale * innerHole * focal) / Math.max(near, cameraDistance(dive));
  section.classList.add("entering");
  section.classList.toggle("through-ring", aperture * 0.62 > Math.hypot(viewW, viewH) / 2 + 2);
  const mx = media.dataset.x ? Number(media.dataset.x) : fallbackX;
  const my = media.dataset.y ? Number(media.dataset.y) : fallbackY;
  const mw = media.dataset.w ? Number(media.dataset.w) : fallbackW;
  const mh = media.dataset.h ? Number(media.dataset.h) : fallbackH;
  const rise = viewH / 2 - my - mh / 2;
  const pan = viewW / 2 - mx - mw / 2;
  section.style.setProperty("--opening", `${Math.min(aperture, 2 * Math.hypot(viewW, viewH))}px`);
  section.style.setProperty("--light", String(ease(dive, 0.27, 0.56)));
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
          previous = -1,
          canvasW = canvas.clientWidth,
          canvasH = canvas.clientHeight,
          lastMeasuredW = 0,
          canvasRatio = 1,
          whyTop = 0,
          whyBottom = 0,
          whyH = 0,
          processTop = 0,
          viewW = window.innerWidth,
          viewH = window.innerHeight,
          mediaLeft = 0,
          mediaTop = 0,
          mediaW = 0,
          mediaH = 0;
        const updateCanvasSize = () => {
          if (canvasW > 0 && canvasH > 0) {
            const isTouchOrNarrow = coarsePointer.matches || canvasW <= 740;
            const maxRatio = isTouchOrNarrow ? 1.05 : 1.15;
            canvasRatio = Math.min(maxRatio, devicePixelRatio, 1280 / canvasW);
            const nw = Math.round(canvasW * canvasRatio);
            const nh = Math.round(canvasH * canvasRatio);
            if (canvas.width !== nw || canvas.height !== nh) {
              canvas.width = nw;
              canvas.height = nh;
            }
          }
        };
        let resizeTimer = 0;
        const applyMeasure = () => {
          const sy = window.scrollY;
          const wb = why.getBoundingClientRect();
          whyTop = wb.top + sy;
          whyBottom = wb.bottom + sy;
          whyH = wb.height;
          processTop = process.getBoundingClientRect().top + sy;
          const nextW = canvas.clientWidth;
          lastMeasuredW = nextW;
          viewW = window.innerWidth;
          viewH = window.innerHeight;
          canvasW = nextW;
          canvasH = canvas.clientHeight;
          mediaLeft = media.offsetLeft;
          mediaTop = media.offsetTop;
          mediaW = media.offsetWidth;
          mediaH = media.offsetHeight;
          updateCanvasSize();
        };
        const measure = () => {
          const sy = window.scrollY;
          const wb = why.getBoundingClientRect();
          whyTop = wb.top + sy;
          whyBottom = wb.bottom + sy;
          whyH = wb.height;
          processTop = process.getBoundingClientRect().top + sy;
          const nextW = canvas.clientWidth;
          if (coarsePointer.matches && lastMeasuredW > 0 && Math.abs(nextW - lastMeasuredW) < 2 && canvas.width > 0) {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
              applyMeasure();
              previous = -1;
              if (!frame) draw();
            }, 180);
            return;
          }
          window.clearTimeout(resizeTimer);
          applyMeasure();
        };
        measure();
        const sizeObserver = new ResizeObserver(measure);
        sizeObserver.observe(canvas);
        sizeObserver.observe(why);
        sizeObserver.observe(process);
        window.addEventListener("resize", measure, { passive: true });
        window.addEventListener("load", measure, { passive: true });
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
          const sy = getScrollY();
          const boundsTop = whyTop - sy;
          const bottom = whyBottom - sy;
          const top = processTop - sy;
          const w = canvasW,
            h = canvasH;
          if (!w || !h) return;
          const t = clamp((h - bottom) / (h + top - bottom));
          const assembly = range(h * 0.72 - boundsTop, 0, Math.max(1, whyH - h * 0.15));
          if (assembly <= 0 || top <= 0) {
            if (previous >= 0) {
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              canvas.style.visibility = "hidden";
              clear();
              previous = -1;
            }
            return;
          }
          canvas.style.visibility = "visible";
          frame = requestAnimationFrame(draw);
          if (previous === top && now - last < 16) return;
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
          ctx.setTransform(canvasRatio, 0, 0, canvasRatio, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.save();
          if (boundsTop > 0) {
            ctx.beginPath();
            ctx.rect(0, boundsTop, w, h);
            ctx.clip();
          }
          ctx.translate(w / 2 + size * 0.075 * sweep, h / 2 - size * 0.04 * sweep);
          ctx.scale(scale, scale);
          if (dive < 0.95) drawVanes(ctx, assembly, now * 0.001, dive, focus, isTouchOrNarrow);
          ctx.restore();
          if (dive > 0.25) {
            revealProcess(process, media, dive, scale, viewW, viewH, mediaLeft, mediaTop, mediaW, mediaH);
          } else if (process.classList.contains("entering")) {
            clearProcess();
          }
        };
        const stop = subscribeScroll(() => {
          // On reverse scroll the white stage must already cover the top edge.
          if (!frame) draw();
        });
        return () => {
          stop();
          window.clearTimeout(resizeTimer);
          sizeObserver.disconnect();
          window.removeEventListener("resize", measure);
          window.removeEventListener("load", measure);
          cancelAnimationFrame(frame);
          canvas.width = canvas.height = 0;
          canvas.style.removeProperty("visibility");
          clear();
        };
      }),
    [],
  );
  return <canvas ref={ref} className="silver-ring" aria-hidden="true" />;
}
