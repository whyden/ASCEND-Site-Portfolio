"use client";

import { useEffect, useRef } from "react";
import { clamp, getScrollY, observeMotionMode, prefersLiteEffects, subscribeScroll } from "@/lib/motion";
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
  const partPts = parts.map(faces => faces.map(face => face.map(() => [0, 0, 0])));
  const projPool = vertices.map(() => [0, 0, 0]);
  const offsets: number[][] = [[0, 0], [0, 0]];
  const paint: Draw = (ctx, w, h, p, time) => {
    const pose = contactPose(p, time);
    const { spread, bob, shine } = pose;
    const pointer = control.begin(!ctx.canvas.closest(".landing"));
    const angle = pose.angle + pointer.yaw;
    const pitch = pose.pitch + pointer.pitch;
    const cosAngle = cos(angle), sinAngle = sin(angle);
    const cosPitch = cos(pitch), sinPitch = sin(pitch);
    const project = (pt: number[], out?: number[]) => {
      const x = pt[0], y = pt[1], z = pt[2];
      const d = z * cosAngle - x * sinAngle;
      const target = out ?? projPool[0];
      target[0] = x * cosAngle + z * sinAngle;
      target[1] = y * cosPitch - d * sinPitch;
      target[2] = y * sinPitch + d * cosPitch;
      return target;
    };
    const size = Math.min(w / 1120, h / 825);
    ctx.translate(w * 0.5, h * (0.5 + bob));
    ctx.scale(size, size);
    offsets[0][0] = -spread;
    offsets[0][1] = -spread;
    offsets[1][0] = spread;
    offsets[1][1] = spread;
    control.fit(project, offsets);
    const seamWidth = 0.75 / ctx.getTransform().a;
    for (let id = 0; id < vertices.length; id++) project(vertices[id], projPool[id]);
    const order = sinAngle > 0 ? [1, 0] : [0, 1];
    for (let b = 0; b < 2; b++) {
      const beam = order[b];
      ctx.save();
      ctx.translate(offsets[beam][0], offsets[beam][1]);
      control.track(beam, project);
      const faces = parts[beam];
      const fPts = partPts[beam];
      for (let i = 0; i < faces.length; i++) {
        const face = faces[i];
        const pts = fPts[i];
        for (let k = 0; k < face.length; k++) pts[k] = projPool[face[k]];
        paintFace(ctx, pts, i, shine, false, seamWidth);
      }
      ctx.restore();
    }
  };
  return { paint, control };
}

// A single edge separates the two planes. Its fine reflection lines fan out
// with the scroll position, then contract back into the next surface.
const edgeGradients = new WeakMap<CanvasRenderingContext2D, { width: number; shine: CanvasGradient }>();
function getEdgeShine(ctx: CanvasRenderingContext2D, width: number) {
  let cached = edgeGradients.get(ctx);
  if (!cached || cached.width !== width) {
    const shine = ctx.createLinearGradient(-width * 0.26, 0, width * 0.26, 0);
    shine.addColorStop(0, "#fff0");
    shine.addColorStop(0.5, "#fff");
    shine.addColorStop(1, "#fff0");
    cached = { width, shine };
    edgeGradients.set(ctx, cached);
  }
  return cached.shine;
}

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
    const shine = getEdgeShine(ctx, w);
    curve(0);
    ctx.save();
    ctx.translate(x, 0);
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
          last = -Infinity,
          cachedW = 0,
          cachedH = 0,
          lastW = 0,
          canvasTop = 0,
          viewH = window.innerHeight;
        let resizeTimer = 0;
        const applyMeasure = () => {
          const nextW = canvas.clientWidth;
          canvasTop = canvas.getBoundingClientRect().top + window.scrollY;
          lastW = nextW;
          cachedW = nextW;
          cachedH = canvas.clientHeight;
          viewH = window.innerHeight;
        };
        const measure = () => {
          const nextW = canvas.clientWidth;
          canvasTop = canvas.getBoundingClientRect().top + window.scrollY;
          if (coarsePointer.matches && lastW > 0 && Math.abs(nextW - lastW) < 2 && canvas.width > 0) {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(() => {
              applyMeasure();
              if (visible) request();
            }, 180);
            return;
          }
          window.clearTimeout(resizeTimer);
          applyMeasure();
        };
        measure();
        const sizeCanvas = () => {
          const width = cachedW || canvas.clientWidth;
          const height = cachedH || canvas.clientHeight;
          if (!width || !height) return null;
          const isTouchOrNarrow = coarsePointer.matches || width <= 740;
          const maxDpr = isTouchOrNarrow ? 1.25 : 1.5;
          const dpr = Math.min(maxDpr, window.devicePixelRatio, 1440 / width);
          const w = Math.round(width * dpr),
            h = Math.round(height * dpr);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          return { width, height, dpr, isTouchOrNarrow };
        };
        const paintNow = (now: number) => {
          const size = sizeCanvas();
          if (!size) return;
          const { width, height, dpr, isTouchOrNarrow } = size;
          const top = canvasTop - getScrollY();
          const p = still ? 0.5 : clamp((viewH - top) / (viewH + height));
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, width, height);
          paint(ctx, width, height, p, still ? 0 : now * 0.001, isTouchOrNarrow);
          ctx.restore();
        };
        const draw = (now: number) => {
          frame = 0;
          if (!visible) return;
          if (!divider && !still) frame = requestAnimationFrame(draw);
          if (frame && !control?.active && now - last < 16) return;
          last = now;
          paintNow(now);
        };
        const request = () => {
          if (!visible) return;
          if (divider) paintNow(performance.now());
          else if (!frame) frame = requestAnimationFrame(draw);
        };
        const onResize = () => {
          measure();
          if (visible) request();
        };
        const sizeObserver = new ResizeObserver(onResize);
        sizeObserver.observe(canvas);
        const observer = new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            request();
          },
          { rootMargin: "100px" },
        );
        observer.observe(canvas);
        const stopScroll = divider && !still ? subscribeScroll(request) : null;
        window.addEventListener("resize", onResize, { passive: true });
        window.addEventListener("load", onResize, { passive: true });
        window.addEventListener("ascend:layout-shift", onResize);
        return () => {
          control?.dispose();
          sizeObserver.disconnect();
          observer.disconnect();
          window.removeEventListener("resize", onResize);
          window.removeEventListener("load", onResize);
          window.removeEventListener("ascend:layout-shift", onResize);
          stopScroll?.();
          window.clearTimeout(resizeTimer);
          cancelAnimationFrame(frame);
          canvas.width = canvas.height = 0;
        };
      }),
    [model, divider],
  );
  return (
    <canvas aria-hidden="true" ref={ref} className={divider ? "silver-edge to-" + divider : "silver-mark"} />
  );
}
