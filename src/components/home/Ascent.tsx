"use client";

import { useEffect, useRef } from "react";
import { clamp, getScrollY, observeMotionMode, prefersLiteEffects, range, smooth, subscribeScroll } from "@/lib/motion";
import { parseMark } from "@/lib/mark3d.mjs";
import { createBeamPainter } from "@/lib/markPlates";
import { createDive } from "@/lib/markDive";
import { advanceScroll } from "@/lib/scroll";
import { contactPose } from "./Silver";

const ease = (t: number, a: number, b: number) => smooth(range(t, a, b));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function Ascent({ model }: { model: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(
    () =>
      observeMotionMode(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        const faq = canvas?.closest<HTMLElement>("#faq");
        const root = faq?.parentElement;
        const stage = faq?.querySelector<HTMLElement>(".studio-stage");
        const cases = root?.querySelector<HTMLElement>("#cases");
        const reel = cases?.querySelector<HTMLElement>(".reel-stage");
        const end = root?.querySelector<HTMLElement>("#contact");
        const destination = end?.querySelector<HTMLElement>(".destination");
        const mark = end?.querySelector<HTMLElement>(".silver-mark");
        if (
          !canvas ||
          !ctx ||
          !faq ||
          !root ||
          !stage ||
          !cases ||
          !reel ||
          !end ||
          !destination ||
          !mark ||
          prefersLiteEffects()
        )
          return;
        const { vertices, parts } = parseMark(model);
        const coarsePointer = window.matchMedia("(pointer: coarse)");
        const paintBeam = createBeamPainter(ctx, vertices, parts);
        const dive = createDive(ctx, vertices, parts);
        let frame = 0,
          active = false,
          previous = -1,
          last = 0,
          casesBottom = 0,
          faqTop = 0,
          faqBottom = 0,
          endTop = 0,
          contactH = 0,
          viewW = document.documentElement.clientWidth,
          viewH = window.innerHeight,
          lastW = 0,
          canvasScale = 1,
          markLeft = 0,
          markTop = 0,
          markW = 0,
          markH = 0,
          markMeasuredForLanding = false;
        const zeroOffsets: number[][] = [[0, 0, 0], [0, 0, 0]];
        const projOut: number[] = [0, 0, 0];
        const measureMark = () => {
          const r = mark.getBoundingClientRect();
          const d = destination.getBoundingClientRect();
          // Relative to the destination box so coordinates remain exact once
          // .landing fixes .destination at (0, 0).
          markLeft = r.left - d.left;
          markTop = r.top - d.top;
          markW = r.width;
          markH = r.height;
          markMeasuredForLanding = true;
        };
        const applyMeasureLayout = () => {
          const sy = window.scrollY;
          const nextW = document.documentElement.clientWidth;
          casesBottom = cases.getBoundingClientRect().bottom + sy;
          const fb = faq.getBoundingClientRect();
          faqTop = fb.top + sy;
          faqBottom = fb.bottom + sy;
          endTop = end.getBoundingClientRect().top + sy;
          contactH = destination.offsetHeight;
          lastW = nextW;
          viewW = nextW;
          viewH = window.innerHeight;
          const isTouchOrNarrow = coarsePointer.matches || viewW <= 740;
          const maxScale = isTouchOrNarrow ? 1.25 : 1.5;
          canvasScale = Math.min(devicePixelRatio, maxScale, 1440 / Math.max(1, viewW));
          const nw = Math.round(viewW * canvasScale);
          const nh = Math.round(viewH * canvasScale);
          if (canvas.width !== nw || canvas.height !== nh) {
            canvas.width = nw;
            canvas.height = nh;
          }
          measureMark();
        };
        const reset = () => {
          if (!active) return;
          active = false;
          previous = -1;
          markMeasuredForLanding = false;
          cases.classList.remove("folding");
          end.classList.remove("landing");
          stage.inert = end.inert = false;
          if (!reel.classList.contains("unfolding")) reel.inert = false;
          for (const key of ["arrival", "read", "distance"]) faq.style.removeProperty("--" + key);
          for (const key of ["screens", "hide-labels", "retreat"]) cases.style.removeProperty("--" + key);
          for (const key of ["contact-height", "dusk", "mark", "words"]) end.style.removeProperty("--" + key);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          canvas.style.visibility = "hidden";
        };
        const draw = (timestamp?: number) => {
          if (timestamp !== undefined) advanceScroll(timestamp);
          const now = timestamp ?? performance.now();
          frame = 0;
          const sy = getScrollY();
          const w = viewW,
            h = viewH;
          const hold = h - (casesBottom - sy);
          const boxTop = faqTop - sy;
          const boxBottom = faqBottom - sy;
          const boxHeight = faqBottom - faqTop;
          const landing = endTop - sy;
          const lift = h - boxBottom;
          const entering = hold > 0 && boxTop > 0;
          const leaving = lift > 0 && landing > 0;
          if (!cases.classList.contains("pinned") || (!entering && !leaving)) {
            reset();
            return;
          }
          active = true;
          canvas.style.visibility = "visible";
          frame = requestAnimationFrame(draw);
          const t = entering ? clamp(hold / Math.max(1, hold + boxTop)) : clamp(lift / Math.max(1, lift + landing));
          const position = entering ? t : t + 1;
          if (position === previous && now - last < 16) return;
          previous = position;
          last = now;
          const time = now * 0.001;
          // Reserve the section before fixing it so the browser can't clamp scrollY.
          if (leaving) {
            if (!end.classList.contains("landing") || !markMeasuredForLanding) {
              end.style.setProperty("--contact-height", contactH + "px");
              end.classList.add("landing");
              measureMark();
            }
          } else {
            end.classList.remove("landing");
            markMeasuredForLanding = false;
          }
          cases.classList.toggle("folding", entering);
          reel.inert = entering && t > 0.04;
          end.inert = leaving && t < 0.9;
          const stacked = w < 900 && (h >= w || h > 580);
          const read = entering ? ease(t, 0.76, 1) : 1 - ease(t, 0, 0.27);
          stage.inert = read < 0.75;
          faq.style.setProperty("--read", String(read));
          faq.style.setProperty("--arrival", (entering ? -boxTop + h * 0.56 * (1 - read) : lift) + "px");
          faq.style.setProperty("--distance", String(entering ? 0.88 + 0.12 * read : 0.34 + 0.66 * read));
          if (entering) {
            cases.style.setProperty("--hide-labels", String(1 - ease(t, 0, 0.12)));
            cases.style.setProperty("--screens", String(1 - ease(t, 0.18, 0.425)));
            cases.style.setProperty("--retreat", String(1 - 0.92 * ease(t, 0.01, 0.36)));
          } else {
            end.style.setProperty("--dusk", String(ease(t, 0.23, 0.44)));
            end.style.setProperty("--mark", t >= 0.965 ? "1" : "0");
            end.style.setProperty("--words", String(ease(t, stacked ? 0.9 : 0.83, 1)));
          }

          // Reverse the same camera path as the two entries. The last pose
          // matches the contact canvas, including its independent idle movement.
          ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
          ctx.clearRect(0, 0, w, h);
          ctx.globalAlpha = 1;
          const progress = 1 - range(t, 0, entering ? 0.53 : 0.61);
          const unit = Math.min(w * 0.8, h * 0.95) / 1120;
          // The graphite logo stays centred. Only the silver exit needs contact geometry.
          const rTop = entering ? boxTop : markTop;
          const rHeight = entering ? boxHeight : markH;
          const pose = contactPose(clamp((h - rTop) / (h + rHeight)), time);
          const yaw = entering ? 0.32 + 0.08 * Math.sin(time * 0.6) : pose.angle;
          const pitch = entering ? -0.18 : pose.pitch;
          const shine = entering ? 260 - 300 * t : pose.shine;
          if (progress > 0) {
            // The tunnel cuts its rear opening out of this opaque surface.
            // Only pixels inside both projected rims can reveal the live gallery.
            if (entering) {
              ctx.fillStyle = "#f6f6f4";
              ctx.fillRect(0, 0, w, h);
            }
            dive(
              {
                width: w,
                height: h,
                x: w / 2,
                y: h / 2,
                unit,
                progress,
                graphite: entering,
                transparentExit: true,
              },
              yaw,
              pitch,
              0,
              shine,
              zeroOffsets,
            );
            return;
          }

          // Wait for the full silhouette before the hinges or the turn begin.
          const assembly = entering ? 1 - range(t, 0.55, 0.945) : 1;
          if (assembly === 0) return;
          const rise = entering ? ease(t, 0.57, 0.91) : 0;
          const settle = entering ? 0 : ease(t, 0.64, 0.965);
          const place = !entering && stacked ? ease(t, 0.64, 0.89) : settle;
          const angle = yaw + 2 * Math.PI * settle;
          const bank = pitch + 0.23 * Math.sin(Math.PI * settle);
          const spread = entering ? 8 * rise : pose.spread * settle;
          const x = mix(w / 2, markLeft + markW / 2, settle);
          const y = mix(h * (0.5 - 0.33 * rise), markTop + markH * (0.5 + pose.bob), place);
          const size = mix(unit * (1 - 0.28 * rise), Math.min(markW / 1120, markH / 825), place);
          ctx.translate(x, y);
          ctx.scale(size, size);
          if (!entering) ctx.globalAlpha = 1 - ease(t, 0.965, 0.998);
          const cosAngle = Math.cos(angle), sinAngle = Math.sin(angle);
          const cosBank = Math.cos(bank), sinBank = Math.sin(bank);
          const project = (pt: number[], out?: number[]) => {
            const px = pt[0], py = pt[1], pz = pt[2];
            const depth = pz * cosAngle - px * sinAngle;
            const target = out ?? projOut;
            target[0] = px * cosAngle + pz * sinAngle;
            target[1] = py * cosBank - depth * sinBank;
            target[2] = py * sinBank + depth * cosBank;
            return target;
          };
          const order = sinAngle > 0 ? [1, 0] : [0, 1];
          for (let i = 0; i < 2; i++) {
            const beam = order[i];
            ctx.save();
            ctx.translate(beam ? spread : -spread, beam ? spread : -spread);
            paintBeam(beam, assembly, project, shine, entering);
            ctx.restore();
          }
        };
        const request = () => {
          if (!frame) frame = requestAnimationFrame(draw);
        };
        let keepAscent = false;
        let stickTimer = 0;
        let lastStick = "";
        const applyStickAndLayout = () => {
          const pinned = cases.classList.contains("pinned");
          if (pinned) keepAscent = true;
          root.classList.toggle("with-ascent", !prefersLiteEffects() && (pinned || keepAscent));
          const stickVal = Math.min(0, window.innerHeight - stage.offsetHeight) + "px";
          if (stickVal !== lastStick) {
            lastStick = stickVal;
            stage.style.setProperty("--stick", stickVal);
          }
          applyMeasureLayout();
          previous = -1;
          request();
        };
        const onResize = () => {
          const nextW = document.documentElement.clientWidth;
          if (lastW > 0 && Math.abs(nextW - lastW) < 2 && canvas.width > 0) {
            window.clearTimeout(stickTimer);
            stickTimer = window.setTimeout(applyStickAndLayout, 260);
            return;
          }
          window.clearTimeout(stickTimer);
          applyStickAndLayout();
        };
        const onLayoutShift = () => {
          window.clearTimeout(stickTimer);
          applyStickAndLayout();
        };
        const resize = new ResizeObserver(onResize);
        resize.observe(cases);
        resize.observe(stage);
        resize.observe(end);
        resize.observe(destination);
        window.addEventListener("resize", onResize, { passive: true });
        window.addEventListener("load", onResize, { passive: true });
        window.addEventListener("ascend:layout-shift", onLayoutShift);
        // Pin on the crossing frame, before the next section can show at either edge.
        const stop = subscribeScroll(() => {
          if (!frame) draw();
        });
        return () => {
          stop();
          window.clearTimeout(stickTimer);
          resize.disconnect();
          window.removeEventListener("resize", onResize);
          window.removeEventListener("load", onResize);
          window.removeEventListener("ascend:layout-shift", onLayoutShift);
          cancelAnimationFrame(frame);
          canvas.width = canvas.height = 0;
          root.classList.remove("with-ascent");
          stage.style.removeProperty("--stick");
          canvas.style.removeProperty("visibility");
          reset();
        };
      }),
    [model],
  );
  return <canvas className="ascent" ref={ref} aria-hidden="true" />;
}
