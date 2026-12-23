"use client";

import { DynamicBackground } from "./DynamicBackground";
import { useEffect, useRef } from "react";
import { advanceScroll } from "@/lib/scroll";
import { createDive } from "@/lib/markDive";
import { workflow } from "@/data/content";
import { createBeamPainter } from "@/lib/markPlates";
import { createMarkInteraction } from "@/lib/markInteraction";
import { parseMark } from "@/lib/mark3d.mjs";
import { clamp, getScrollY, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";

const { sin, cos, PI } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const stops = workflow.steps.length;
const stride = 126;

// Linear Y control points let scroll progress sample the same cubic as the SVG.
function route(portrait: boolean) {
  const count = portrait ? 4 : 1;
  const delta = stride / count;
  const bends = [
    [50, 50, 79, 89],
    [89, 99, 97, 97],
    [97, 97, 99, 89],
    [89, 79, 50, 50],
  ];
  const segment = (i: number) => (portrait ? bends[i % count] : i % 2 ? [72, 72, 28, 28] : [28, 28, 72, 72]);
  let d = portrait ? "M 94 -60 V -20 C 94 -8 50 -17 50 0" : "M 87 -80 C 109 -5 28 -50 28 0";
  for (let i = 0; i < (stops + Number(portrait)) * count; i++) {
    const [, a, b, end] = segment(i);
    d += ` C ${a} ${(i + 1 / 3) * delta} ${b} ${(i + 2 / 3) * delta} ${end} ${(i + 1) * delta}`;
  }
  if (!portrait) d += " c 0 45 -68 35 -83 88";
  return {
    d,
    point(position: number) {
      const i = Math.min(stops * count - 1, Math.floor(position * count));
      const t = position * count - i,
        s = 1 - t;
      const [start, a, b, end] = segment(i);
      const px = start * s ** 3 + 3 * a * s * s * t + 3 * b * s * t * t + end * t ** 3;
      const py = portrait ? 38 : mix(62, 50, Math.min(1, position));
      return { x: px, y: py, pan: portrait ? (50 - px) * 0.82 : 0, offset: py - position * stride };
    },
  };
}

function renderer(
  { vertices, parts }: ReturnType<typeof parseMark>,
  ctx: CanvasRenderingContext2D,
  control: ReturnType<typeof createMarkInteraction>,
) {
  const dive = createDive(ctx, vertices, parts);
  const paintBeam = createBeamPainter(ctx, vertices, parts);
  const diveOffsets: number[][] = [[0, 0, 0], [0, 0, 0]];
  const beamOffsets: number[][] = [[0, 0], [0, 0]];
  const projOut: number[] = [0, 0, 0];
  return (
    position: number,
    time: number,
    flight: number,
    mark: HTMLElement,
    ratio: number,
    assembly: number,
    entryTurn: number,
  ) => {
    const concept = Math.exp(-((position - 1) ** 2) * 3.4);
    const integrate = range(position, 1.04, 1.98);
    const launch = range(position, 2.04, 2.96);
    const turn = Math.sin(PI * integrate);
    const pointer = control.begin(!flight && assembly === 1 && entryTurn === 0, flight);
    const pitch = 0.2 + 0.09 * cos(time * 0.7) + 0.39 * turn - 0.37 * launch + pointer.pitch;
    // A full left turn during the move preserves both endpoint poses.
    const yaw =
      -2 * PI * entryTurn -
      0.48 +
      0.85 * concept +
      2 * PI * integrate +
      0.74 * launch +
      0.11 * sin(time * 0.59) + pointer.yaw;
    const roll = 0.19 * sin(position * PI) + 0.028 * sin(time * 0.76) * (1 - launch);
    const split = 9 + 70 * concept + 54 * turn;
    const shine = 120 * sin(time * 0.8) + 200 * sin(position * PI * 1.6) + 450 * launch;
    if (flight > 0) {
      const idle = 1 - smooth(range(flight, 0, 0.32));
      const progress = range(flight, 0.02, 0.94);
      const { width, height } = ctx.canvas;
      const mx = Number(mark.dataset.x ?? mark.offsetLeft);
      const my = Number(mark.dataset.y ?? mark.offsetTop);
      const mw = Number(mark.dataset.w ?? mark.offsetWidth);
      const mh = Number(mark.dataset.h ?? mark.offsetHeight);
      const bob = 7 * sin(time * 0.91);
      diveOffsets[0][0] = -split * idle;
      diveOffsets[0][1] = (split * 0.52 + bob) * idle;
      diveOffsets[1][0] = split * idle;
      diveOffsets[1][1] = -(split * 0.52 + bob) * idle;
      ctx.globalAlpha = 1 - smooth(range(flight, 0.87, 0.94));
      dive(
        {
          width,
          height,
          progress,
          transparentExit: true,
          graphite: true,
          x: (mx + mw / 2) * ratio,
          y: (my + mh / 2) * ratio,
          unit: (mw * ratio) / 1220,
        },
        yaw - 2 * PI,
        pitch,
        (-40 + 12 * sin(time * 0.82)) * idle,
        shine,
        diveOffsets,
      );
      return;
    }
    const cosYaw = cos(yaw), sinYaw = sin(yaw);
    const cosPitch = cos(pitch), sinPitch = sin(pitch);
    const cosRoll = cos(roll), sinRoll = sin(roll);
    const pFactor = (1 - launch) / 2550;
    const project = (p: number[], out?: number[]) => {
      const x = p[0], y = p[1], z = p[2];
      const side = x * cosYaw + z * sinYaw;
      const depth = z * cosYaw - x * sinYaw;
      const up = y * cosPitch - depth * sinPitch;
      const forward = y * sinPitch + depth * cosPitch;
      const perspective = 1 / (1 - forward * pFactor);
      const target = out ?? projOut;
      target[0] = (side * cosRoll - up * sinRoll) * perspective;
      target[1] = (up * cosRoll + side * sinRoll) * perspective;
      target[2] = forward;
      return target;
    };
    const order = sinYaw > 0 ? [1, 0] : [0, 1];
    const bob = split * 0.52 + 7 * sin(time * 0.91);
    const lift = -launch * 40 + 12 * sin(time * 0.82);
    beamOffsets[0][0] = -split * cosYaw;
    beamOffsets[0][1] = -bob + lift;
    beamOffsets[1][0] = split * cosYaw;
    beamOffsets[1][1] = bob + lift;
    control.fit(project, beamOffsets);
    for (let i = 0; i < 2; i++) {
      const beam = order[i];
      ctx.save();
      ctx.translate(beamOffsets[beam][0], beamOffsets[beam][1]);
      control.track(beam, project);
      paintBeam(beam, assembly, project, shine);
      ctx.restore();
    }
  };
}

export function Process({ model }: { model: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(
    () =>
      observeMotionMode(() => {
        const section = ref.current;
        const stage = section?.querySelector<HTMLElement>(".production-stage");
        const canvas = stage?.querySelector("canvas");
        const path = stage?.querySelector(".process-route path");
        const ctx = canvas?.getContext("2d");
        if (!section || !stage || !canvas || !path || !ctx) return;
        const captions = stage.querySelectorAll<HTMLElement>(".route-caption");
        const captionOpacity = Array.from(captions, () => -1);
        const still = prefersLiteEffects();
        const coarsePointer = window.matchMedia("(pointer: coarse)");
        const mark = canvas.parentElement!;
        const mesh = parseMark(model);
        const control = createMarkInteraction(ctx, mesh.vertices, mesh.parts);
        const paint = renderer(mesh, ctx, control);
        let previousTurn = 0,
          previousFlight = 0,
          previousAssembly = -1;
        const sizeCanvas = () => {
          const cw = canvas.clientWidth;
          const ch = canvas.clientHeight;
          const isTouchOrNarrow = coarsePointer.matches || cw <= 740;
          const isFlight = canvas.classList.contains("flight-canvas");
          const maxScale = isFlight ? (isTouchOrNarrow ? 1.0 : 1.15) : isTouchOrNarrow ? 1.25 : 1.5;
          const capW = isFlight ? 1280 : 1440;
          const scale = Math.min(maxScale, devicePixelRatio, capW / Math.max(1, cw));
          const width = Math.max(1, Math.round(cw * scale));
          const height = Math.max(1, Math.round(ch * scale));
          if (canvas.width === width && canvas.height === height) return false;
          canvas.width = width;
          canvas.height = height;
          return true;
        };
        let frame = 0,
          position = 0,
          visible = false,
          last = -1,
          previous = -1,
          lastW = -1,
          lastH = -1,
          markW = 0,
          markH = 0,
          sectionTop = 0,
          travel = 1;
        let track = route(false);
        const renderFrame = (now: number, force = false) => {
          if (section.classList.contains("in-cases")) {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
          }
          const flight = Number(section.style.getPropertyValue("--flight"));
          const entryTurn = Number(section.style.getPropertyValue("--entry-turn"));
          const assembly = Number(section.style.getPropertyValue("--assembly") || 1);
          if (
            !force &&
            entryTurn === previousTurn &&
            position === previous &&
            flight === previousFlight &&
            previousAssembly === assembly &&
            !control.active && now - last < 16
          )
            return;
          previousTurn = entryTurn;
          previousAssembly = assembly;
          if (!!flight !== !!previousFlight) {
            canvas.classList.toggle("flight-canvas", flight > 0);
            sizeCanvas();
          }
          if (flight && (previousFlight === 0 || previous === -1)) {
            const mx = Number(mark.dataset.x ?? mark.offsetLeft);
            const my = Number(mark.dataset.y ?? mark.offsetTop);
            canvas.style.setProperty("--canvas-x", -mx + "px");
            canvas.style.setProperty("--canvas-y", -my + "px");
          }
          previousFlight = flight;
          last = now;
          previous = position;
          const w = canvas.width,
            h = canvas.height;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, w, h);
          if (flight >= 0.88) return;
          ctx.save();
          if (!flight) {
            const scale = Math.min(w / 1220, h / 900);
            ctx.translate(w / 2, h / 2);
            ctx.scale(scale, scale);
          }
          paint(
            position,
            still ? 0 : now * 0.001,
            flight,
            mark,
            flight ? w / canvas.clientWidth : 1,
            assembly,
            entryTurn,
          );
          ctx.restore();
        };
        const draw = (now: number) => {
          if (!still) advanceScroll(now);
          frame = 0;
          if (!visible && !still) return;
          if (!still) frame = requestAnimationFrame(draw);
          renderFrame(now);
        };
        const sync = () => {
          if (still) return;
          const p = clamp((getScrollY() - sectionTop) / travel) * stops;
          const part = Math.floor(p);
          const raw = range(p - part, 0.05, 0.95);
          const next = part + raw * 0.35 + smooth(raw) * 0.65;
          if (next === position && stage.style.getPropertyValue("--route-x")) return;
          if (visible && !still && !frame) frame = requestAnimationFrame(draw);
          position = next;
          const { x, y, pan, offset } = track.point(position);
          const markX = (lastW * (x + pan)) / 100 - markW * 0.5;
          const markY = (lastH * y) / 100 - markH * 0.5;
          stage.style.setProperty("--route-x", x + pan + "%");
          stage.style.setProperty("--route-y", y + "%");
          stage.style.setProperty("--mark-x", `${markX.toFixed(1)}px`);
          stage.style.setProperty("--mark-y", `${markY.toFixed(1)}px`);
          mark.dataset.x = String(markX);
          mark.dataset.y = String(markY);
          mark.dataset.w = String(markW);
          mark.dataset.h = String(markH);
          stage.style.setProperty("--pan", pan + "%");
          stage.style.setProperty("--rise", offset + "%");
          stage.style.setProperty("--start", String(1 - smooth(range(position, 0, 0.17))));
          captions.forEach((caption, i) => {
            const distance = i - position;
            const opacity = 1 - smooth(range(Math.abs(distance), 0.05, 0.34));
            if (opacity === 0 && captionOpacity[i] === 0) return;
            captionOpacity[i] = opacity;
            caption.style.opacity = String(opacity);
            caption.style.transform = `translate3d(0, calc(-50% + ${clamp(distance, -1, 1) * 18}svh), 0)`;
          });
        };
        let resizeTimer = 0;
        const applyMeasure = () => {
          sectionTop = section.getBoundingClientRect().top + window.scrollY;
          travel = Math.max(1, section.offsetHeight - stage.offsetHeight);
          const sw = stage.clientWidth;
          const sh = stage.clientHeight;
          const resized = sizeCanvas();
          if (sw !== lastW || sh !== lastH) {
            lastW = sw;
            lastH = sh;
            markW = mark.offsetWidth;
            markH = mark.offsetHeight;
            track = route(sw <= sh);
            path.setAttribute("d", track.d);
            captionOpacity.fill(-1);
            stage.style.removeProperty("--route-x");
          }
          sync();
          if (resized || still) {
            renderFrame(still ? 0 : performance.now(), true);
          }
        };
        const measure = () => {
          sectionTop = section.getBoundingClientRect().top + window.scrollY;
          travel = Math.max(1, section.offsetHeight - stage.offsetHeight);
          const sw = stage.clientWidth;
          const widthChanged = Math.abs(sw - lastW) >= 2 || lastW <= 0;
          const isFlight = canvas.classList.contains("flight-canvas");
          if (coarsePointer.matches && !widthChanged && canvas.width > 0 && !isFlight) {
            sync();
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(applyMeasure, 180);
            return;
          }
          window.clearTimeout(resizeTimer);
          applyMeasure();
        };
        const observer = new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !still) {
              renderFrame(performance.now(), true);
              if (!frame) frame = requestAnimationFrame(draw);
            }
          },
          { rootMargin: "100px 0px" },
        );
        // The fixed stage is visible long before its scroll anchor on phones.
        observer.observe(stage);
        const resize = new ResizeObserver(measure);
        resize.observe(stage);
        resize.observe(section);
        window.addEventListener("resize", measure, { passive: true });
        window.addEventListener("load", measure, { passive: true });
        measure();
        const stop = subscribeScroll(sync);
        const onProcessSync = () => renderFrame(still ? 0 : performance.now(), true);
        section.addEventListener("ascend:process-sync", onProcessSync);
        return () => {
          control.dispose();
          stop();
          section.removeEventListener("ascend:process-sync", onProcessSync);
          resize.disconnect();
          observer.disconnect();
          window.removeEventListener("resize", measure);
          window.removeEventListener("load", measure);
          cancelAnimationFrame(frame);
          window.clearTimeout(resizeTimer);
          canvas.width = canvas.height = 0;
          canvas.classList.remove("flight-canvas");
          canvas.style.removeProperty("--canvas-x");
          canvas.style.removeProperty("--canvas-y");
          for (const caption of captions) caption.removeAttribute("style");
          for (const key of ["route-x", "route-y", "mark-x", "mark-y", "pan", "rise", "start"])
            stage.style.removeProperty("--" + key);
          delete mark.dataset.x;
          delete mark.dataset.y;
          delete mark.dataset.w;
          delete mark.dataset.h;
        };
      }),
    [model],
  );
  return (
    <section ref={ref} id="process" className="production">
      <div className="production-stage">
        <DynamicBackground scene="process" />
        <div className="process-route-wrap" aria-hidden="true">
          <svg className="process-route" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="route-metal" x1="0" x2="1" y1="0" y2=".1">
                <stop stopColor="#0b0b0b" />
                <stop offset=".36" stopColor="#161616" />
                <stop offset=".52" stopColor="#777" />
                <stop offset=".68" stopColor="#1c1c1c" />
                <stop offset="1" stopColor="#050505" />
              </linearGradient>
            </defs>
            <path fill="none" stroke="url(#route-metal)" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <h2 className="journey-title">{workflow.title}</h2>
        <div className="process-mark" aria-hidden="true">
          <canvas />
        </div>
        <p className="production-intro route-caption">От первого прототипа до запуска сайта</p>
        <ol className="production-steps">
          {workflow.steps.map((step, i) => (
            <li className="route-caption" key={step.title}>
              <span>
                0{i + 1} <i /> 0{stops}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
