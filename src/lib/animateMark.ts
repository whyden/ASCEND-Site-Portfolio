import { advanceScroll } from "./scroll";
import { createDive, type Flight } from "./markDive";
import { paintFace, parseMark } from "./mark3d.mjs";
import { createMarkInteraction } from "./markInteraction";

type Point = number[];
type Project = (point: Point) => Point;

// Each beam chooses a nearby destination and its own travel time.
function beamMotion(radius: number) {
  let from = [0, 0, 0];
  let to = from;
  let since = 0, duration = 0;
  return (time: number, strength: number) => {
    if (time - since >= duration) {
      from = to;
      const angle = Math.random() * Math.PI * 2;
      const distance = radius * (.55 + Math.random() * .45);
      to = [distance * Math.cos(angle), distance * Math.sin(angle), (Math.random() - .5) * radius];
      since = time;
      duration = 1650 + Math.random() * 2000;
    }
    const t = smooth((time - since) / duration);
    return from.map((value, i) => strength * (value + (to[i] - value) * t));
  };
}

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

// One soft reflection across both beams, masked by the finished silhouette.
const sweepGradients = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();
const blueprintGradients = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();

function getSweepGradient(ctx: CanvasRenderingContext2D) {
  let light = sweepGradients.get(ctx);
  if (!light) {
    light = ctx.createLinearGradient(-136, -44, 136, 44);
    light.addColorStop(0, "rgba(255,255,255,0)");
    light.addColorStop(.33, "rgba(255,255,255,.07)");
    light.addColorStop(.46, "rgba(255,255,255,.23)");
    light.addColorStop(.5, "rgba(255,255,255,.34)");
    light.addColorStop(.56, "rgba(255,255,255,.19)");
    light.addColorStop(.72, "rgba(255,255,255,.05)");
    light.addColorStop(1, "rgba(255,255,255,0)");
    sweepGradients.set(ctx, light);
  }
  return light;
}

function getBlueprintGradient(ctx: CanvasRenderingContext2D) {
  let grid = blueprintGradients.get(ctx);
  if (!grid) {
    grid = ctx.createRadialGradient(0, 0, 100, 0, 0, 470);
    grid.addColorStop(0, "#e8e8e8");
    grid.addColorStop(1, "rgba(232,232,232,0)");
    blueprintGradients.set(ctx, grid);
  }
  return grid;
}

function sweepSilver(ctx: CanvasRenderingContext2D, age: number, turn: number) {
  const t = ((age - 1350) % 8500) / 2700;
  const strength = 1 - smooth(Math.min(turn, 1 - turn) / .16);
  if (t <= 0 || t >= 1 || !strength) return;

  const x = 1450 * (t - .5);
  const light = getSweepGradient(ctx);
  ctx.save();
  ctx.translate(x, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = strength * smooth(Math.min(t, 1 - t) / .18);
  ctx.fillStyle = light;
  ctx.fillRect(-270, -350, 540, 700);
  ctx.restore();
}

// Intersect each OBJ face with the rising build plane in model space.
function cutFace(
  face: Point[],
  height: number,
  solidOut: Point[],
  edgePool: Point[],
  edgeCursor: { i: number },
  rimOut: Point[],
  rimCursor: { i: number },
) {
  let solidCount = 0;
  let previous = face[face.length - 1];
  for (let k = 0; k < face.length; k++) {
    const point = face[k];
    if ((point[1] <= height) !== (previous[1] <= height)) {
      const t = (height - previous[1]) / (point[1] - previous[1]);
      const edge = edgePool[edgeCursor.i++];
      edge[0] = previous[0] + t * (point[0] - previous[0]);
      edge[1] = previous[1] + t * (point[1] - previous[1]);
      edge[2] = previous[2] + t * (point[2] - previous[2]);
      const rimPt = rimOut[rimCursor.i++];
      rimPt[0] = edge[0];
      rimPt[1] = edge[1];
      rimPt[2] = edge[2];
      solidOut[solidCount++] = edge;
    }
    if (point[1] <= height) solidOut[solidCount++] = point;
    previous = point;
  }
  return solidCount;
}

function drawBlueprint(
  ctx: CanvasRenderingContext2D,
  projectInto: (x: number, y: number, z: number, out: Point) => void,
  edges: Point[][],
  progress: number,
  tmpA: Point,
  tmpB: Point,
) {
  const fade = 1 - smooth((progress - 0.73) / 0.27);
  if (!fade) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#e8e8e8";
  const reveal = smooth(progress / 0.32);
  function line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, fraction: number) {
    projectInto(ax, ay, az, tmpA);
    projectInto(bx, by, bz, tmpB);
    ctx.moveTo(tmpA[0], -tmpA[1]);
    ctx.lineTo(tmpA[0] + (tmpB[0] - tmpA[0]) * fraction, -tmpA[1] - (tmpB[1] - tmpA[1]) * fraction);
  }

  // Construction lines follow the slope of the two strokes of the mark.
  ctx.strokeStyle = getBlueprintGradient(ctx);
  ctx.globalAlpha = 0.38 * fade * smooth(progress / 0.22);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  const span = 390 * reveal;
  for (let i = -6; i <= 6; i++) {
    const x = i * 138;
    line(x - span, span * 1.15, -90, x + span, -span * 1.15, -90, 1);
    line(x - span, -span * 1.15, -90, x + span, span * 1.15, -90, 1);
  }
  ctx.stroke();

  ctx.globalAlpha = fade * smooth(progress / 0.1);
  ctx.strokeStyle = "#e8e8e8";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (let i = 0; i < edges.length; i++) {
    const a = edges[i][0], b = edges[i][1];
    const delay = (a[1] + 297.5) / 595 * 0.14;
    line(a[0], a[1], a[2], b[0], b[1], b[2], smooth((progress - delay) / 0.23));
  }
  ctx.stroke();
  ctx.restore();
}

function illuminateRim(ctx: CanvasRenderingContext2D, points: Point[], count: number, opacity: number) {
  if (count < 3) return;
  let cx = 0, cy = 0;
  for (let i = 0; i < count; i++) { cx += points[i][0]; cy += points[i][1]; }
  cx /= count; cy /= count;
  const active = points.slice(0, count);
  active.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  ctx.moveTo(active[0][0], -active[0][1]);
  for (let i = 1; i < count; i++) ctx.lineTo(active[i][0], -active[i][1]);
  ctx.closePath();
  ctx.fillStyle = "#eeeeee";
  ctx.lineJoin = "round";
  ctx.fill();
  ctx.strokeStyle = "rgba(232,232,232,0.22)";
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

export function animateMark(
  canvas: HTMLCanvasElement,
  model: string,
  assembly = 2350,
  playing = true,
  onComplete?: () => void,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { cancel() {}, complete() {}, rotate() {}, setProgress() {} };
  const { vertices, parts } = parseMark(model);
  const control = createMarkInteraction(ctx, vertices, parts);
  const drawDive = createDive(ctx, vertices, parts);
  const edges: Point[][] = [];
  // Keep the construction drawing legible by tracing only the four side walls.
  const solids = parts.map((part, beam) => {
    const seen = new Set<string>();
    for (const wall of part.slice(2, 6)) {
      wall.forEach((id, i) => {
        const next = wall[(i + 1) % wall.length];
        const key = [id, next].sort().join("-");
        if (seen.has(key)) return;
        seen.add(key);
        edges.push([vertices[id], vertices[next]].sort((a, b) => a[1] - b[1]));
      });
    }
    return { beam, faces: part.map(face => face.map(id => vertices[id])) };
  });
  const reversed = [...solids].reverse();
  const beams = [beamMotion(17), beamMotion(22)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");

  // Pre-allocated scratch buffers to eliminate per-frame GC churn.
  const projectedFacePool: Point[] = Array.from({ length: 12 }, () => [0, 0, 0]);
  const solidScratch: Point[] = new Array(12);
  const edgePool: Point[] = Array.from({ length: 48 }, () => [0, 0, 0]);
  const rimPool: Point[] = Array.from({ length: 48 }, () => [0, 0, 0]);
  const rimProj: Point[] = Array.from({ length: 48 }, () => [0, 0, 0]);
  const faceSlice: Point[] = [];
  const tmpA: Point = [0, 0, 0];
  const tmpB: Point = [0, 0, 0];
  const edgeCursor = { i: 0 };
  const rimCursor = { i: 0 };
  const offsets: Point[] = [[0, 0, 0], [0, 0, 0]];
  const trackOffsets: Point[] = [[0, 0], [0, 0]];

  let displayProgress = playing ? 0 : 1;
  let loadTarget = playing ? 0.08 : 1;
  let completedAt: number | null = playing ? null : performance.now() - assembly * 0.2;
  let completedNotified = !playing;
  let lastTick = performance.now();
  let lastRender = -Infinity;
  let lastTurn = playing ? 0 : 1;
  let turn = playing ? 0 : 1;
  let frame = 0;
  let view: Flight | undefined;
  let inView = true;

  const shouldLoop = () =>
    (completedAt === null && playing) || (inView && !!view && view.progress < 0.55);

  const render = (now: number) => {
    const afterComplete = completedAt === null ? 0 : Math.max(0, now - completedAt);
    const progress = completedAt === null ? displayProgress : 1 + afterComplete / assembly;
    const growth = smooth(progress);
    const scale = 0.32 + 0.68 * growth;
    const phase = afterComplete * Math.PI / 3400;
    const dive = view?.progress ?? 0;
    const idle = view ? smooth((progress - 1) / 0.32) * (1 - smooth(dive / 0.55)) : 0;
    const lift = -idle * 6 * Math.sin(phase);
    // Both pieces settle into the original silhouette before the opening appears.
    const drift = idle * (1 - smooth(dive / .26));
    offsets[0] = beams[0](afterComplete, drift);
    offsets[1] = beams[1](afterComplete, drift);
    const pointer = control.begin(!!view && progress >= 1 && !dive, dive);
    const yaw = -0.39 - 0.52 * (1 - growth) + 0.095 * idle * Math.sin(phase) + pointer.yaw;
    const pitch = 0.21 + 0.28 * (1 - growth) + 0.045 * idle * Math.cos(phase) + pointer.pitch;
    const shine = 420 * (smooth((progress - 0.55) / 0.65) - 0.5);

    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (view) {
      ctx.scale(canvas.width / view.width, canvas.height / view.height);
      if (dive > 0) {
        if (dive < 1) drawDive(view, yaw, pitch, lift, shine, offsets);
        return;
      }
      ctx.translate(view.x, view.y);
      ctx.scale(view.unit, view.unit);
    } else {
      ctx.translate(canvas.width / 2, canvas.height / 2);
    }
    ctx.translate(0, 60 * (1 - growth) + lift);
    ctx.scale(scale, scale);

    const angle = yaw - Math.PI * 2 * turn;
    const cosAngle = Math.cos(angle), sinAngle = Math.sin(angle);
    const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
    const projectInto = (x: number, y: number, z: number, out: Point) => {
      const depth = z * cosAngle - x * sinAngle;
      out[0] = x * cosAngle + z * sinAngle;
      out[1] = y * cosPitch - depth * sinPitch;
      out[2] = y * sinPitch + depth * cosPitch;
    };
    const project: Project = ([x, y, z]) => [
      x * cosAngle + z * sinAngle,
      y * cosPitch - (z * cosAngle - x * sinAngle) * sinPitch,
      y * sinPitch + (z * cosAngle - x * sinAngle) * cosPitch,
    ];

    drawBlueprint(ctx, projectInto, edges, progress, tmpA, tmpB);

    const build = (progress - 0.26) / 0.74;
    const height = 595 * (build - 0.5);
    if (build > 0) {
      if (control.active) {
        for (let b = 0; b < 2; b++) {
          projectInto(offsets[b][0], offsets[b][1], offsets[b][2], tmpA);
          trackOffsets[b][0] = tmpA[0];
          trackOffsets[b][1] = -tmpA[1];
        }
        control.fit(project, trackOffsets);
      }
      // The plane through the diagonal gap separates the two convex pieces.
      const rightNear = -1.15 * sinAngle * cosPitch - sinPitch > 0;
      const seamWidth = 0.75 / ctx.getTransform().a;
      const order = rightNear ? solids : reversed;
      for (let s = 0; s < order.length; s++) {
        const { beam, faces } = order[s];
        const off = offsets[beam];
        projectInto(off[0], off[1], off[2], tmpA);
        ctx.save();
        ctx.translate(tmpA[0], -tmpA[1]);
        if (build >= 1) control.track(beam, project);
        edgeCursor.i = 0;
        rimCursor.i = 0;
        for (let index = 0; index < faces.length; index++) {
          const face = faces[index];
          let pts: Point[];
          let len: number;
          if (build >= 1) {
            pts = face;
            len = face.length;
          } else {
            len = cutFace(face, height, solidScratch, edgePool, edgeCursor, rimPool, rimCursor);
            pts = solidScratch;
          }
          if (len < 3) continue;
          faceSlice.length = len;
          for (let k = 0; k < len; k++) {
            const p = pts[k];
            const out = projectedFacePool[k];
            projectInto(p[0], p[1], p[2], out);
            faceSlice[k] = out;
          }
          paintFace(ctx, faceSlice, index, shine, false, seamWidth);
        }
        if (rimCursor.i >= 3) {
          for (let k = 0; k < rimCursor.i; k++) {
            const rp = rimPool[k];
            projectInto(rp[0], rp[1], rp[2], rimProj[k]);
          }
          illuminateRim(ctx, rimProj, rimCursor.i, smooth(build / 0.06));
        }
        ctx.restore();
      }
      if (view && !reducedMotion.matches) sweepSilver(ctx, afterComplete, turn);
    }
  };

  const tick = (rafNow?: number) => {
    if (rafNow !== undefined) advanceScroll(rafNow);
    frame = 0;
    const now = performance.now();
    if (
      rafNow !== undefined &&
      completedAt !== null &&
      !control.active &&
      turn === lastTurn &&
      !view?.progress &&
      rafNow - lastRender < 15.5
    ) {
      if (shouldLoop()) frame = requestAnimationFrame(tick);
      return;
    }
    lastTurn = turn;
    lastRender = rafNow ?? now;
    const dt = Math.min(50, Math.max(1, now - lastTick));
    lastTick = now;
    if (completedAt === null) {
      displayProgress += (loadTarget - displayProgress) * (1 - Math.exp(-dt * 0.0065));
      if (loadTarget >= 1 && displayProgress >= 0.992) {
        displayProgress = 1;
        completedAt = now;
      }
    }
    render(now);
    if (completedAt !== null && !completedNotified) {
      completedNotified = true;
      onComplete?.();
    }
    if (shouldLoop()) {
      frame = requestAnimationFrame(tick);
    }
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      if (!inView && !control.active && completedAt !== null) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (inView && !frame && shouldLoop()) {
        lastTick = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    { threshold: 0 },
  );
  io.observe(canvas);

  tick();
  return {
    cancel() {
      io.disconnect();
      control.dispose();
      cancelAnimationFrame(frame);
      canvas.width = canvas.height = 0;
    },
    setProgress(value: number) {
      loadTarget = Math.max(loadTarget, Math.min(1, value));
      if (!frame) tick();
    },
    complete() {
      loadTarget = 1;
      displayProgress = 1;
      completedAt = completedAt ?? performance.now();
      completedNotified = true;
      if (!frame) tick();
    },
    rotate(progress: number, nextView?: Flight) {
      turn = progress;
      view = nextView;
      if (view) {
        const isTouchOrNarrow = coarsePointer.matches || view.width <= 740;
        const maxDensity = isTouchOrNarrow ? 1.25 : 1.5;
        const density = Math.min(maxDensity, window.devicePixelRatio, 2000 / Math.max(view.width, view.height));
        const width = Math.round(view.width * density);
        const height = Math.round(view.height * density);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
      } else {
        canvas.width = 1280;
        canvas.height = 960;
      }
      if (!frame) tick();
    },
  };
}
