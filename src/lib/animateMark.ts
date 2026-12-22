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
function sweepSilver(ctx: CanvasRenderingContext2D, age: number, turn: number) {
  const t = ((age - 1350) % 8500) / 2700;
  const strength = 1 - smooth(Math.min(turn, 1 - turn) / .16);
  if (t <= 0 || t >= 1 || !strength) return;

  const x = 1450 * (t - .5);
  const light = ctx.createLinearGradient(x - 136, -44, x + 136, 44);
  light.addColorStop(0, "rgba(255,255,255,0)");
  light.addColorStop(.33, "rgba(255,255,255,.07)");
  light.addColorStop(.46, "rgba(255,255,255,.23)");
  light.addColorStop(.5, "rgba(255,255,255,.34)");
  light.addColorStop(.56, "rgba(255,255,255,.19)");
  light.addColorStop(.72, "rgba(255,255,255,.05)");
  light.addColorStop(1, "rgba(255,255,255,0)");
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = strength * smooth(Math.min(t, 1 - t) / .18);
  ctx.fillStyle = light;
  ctx.fillRect(x - 270, -350, 540, 700);
  ctx.restore();
}

// Intersect each OBJ face with the rising build plane in model space.
function cutFace(face: Point[], height: number, rim: Point[]) {
  const solid: Point[] = [];
  let previous = face[face.length - 1];
  for (const point of face) {
    if ((point[1] <= height) !== (previous[1] <= height)) {
      const t = (height - previous[1]) / (point[1] - previous[1]);
      const edge = point.map((v, i) => previous[i] + t * (v - previous[i]));
      rim.push(edge);
      solid.push(edge);
    }
    if (point[1] <= height) solid.push(point);
    previous = point;
  }
  return solid;
}

function drawBlueprint(
  ctx: CanvasRenderingContext2D,
  project: Project,
  edges: Point[][],
  progress: number,
) {
  const fade = 1 - smooth((progress - 0.73) / 0.27);
  if (!fade) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#e8e8e8";
  const reveal = smooth(progress / 0.32);
  function line(a: Point, b: Point, fraction: number) {
    const [x, y] = project(a);
    const [endX, endY] = project(b);
    ctx.moveTo(x, -y);
    ctx.lineTo(x + (endX - x) * fraction, -y - (endY - y) * fraction);
  }

  // Construction lines follow the slope of the two strokes of the mark.
  const grid = ctx.createRadialGradient(0, 0, 100, 0, 0, 470);
  grid.addColorStop(0, "#e8e8e8");
  grid.addColorStop(1, "rgba(232,232,232,0)");
  ctx.strokeStyle = grid;
  ctx.globalAlpha = 0.38 * fade * smooth(progress / 0.22);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  const span = 390 * reveal;
  for (let i = -6; i <= 6; i++) {
    for (const sign of [-1, 1]) {
      const x = i * 138;
      line([x - span, -sign * span * 1.15, -90], [x + span, sign * span * 1.15, -90], 1);
    }
  }
  ctx.stroke();

  ctx.globalAlpha = fade * smooth(progress / 0.1);
  ctx.strokeStyle = "#e8e8e8";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  for (const [a, b] of edges) {
    const delay = (a[1] + 297.5) / 595 * 0.14;
    line(a, b, smooth((progress - delay) / 0.23));
  }
  ctx.stroke();
  ctx.restore();
}

function illuminateRim(ctx: CanvasRenderingContext2D, points: Point[], opacity: number) {
  if (points.length < 3) return;
  const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const angle = ([x, y]: Point) => Math.atan2(y - cy, x - cx);
  points.sort((a, b) => angle(a) - angle(b));
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, -y);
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
  let displayProgress = playing ? 0 : 1;
  let loadTarget = playing ? 0.08 : 1;
  let completedAt: number | null = playing ? null : performance.now() - assembly * 0.2;
  let completedNotified = !playing;
  let lastTick = performance.now();
  let turn = playing ? 0 : 1;
  let frame = 0;
  let view: Flight | undefined;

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
    const offsets = beams.map(move => move(afterComplete, drift));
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
    const project: Project = ([x, y, z]) => {
      const depth = z * Math.cos(angle) - x * Math.sin(angle);
      return [
        x * Math.cos(angle) + z * Math.sin(angle),
        y * Math.cos(pitch) - depth * Math.sin(pitch),
        y * Math.sin(pitch) + depth * Math.cos(pitch),
      ];
    };

    drawBlueprint(ctx, project, edges, progress);

    const build = (progress - 0.26) / 0.74;
    const height = 595 * (build - 0.5);
    if (build > 0) {
      if (control.active) control.fit(project, offsets.map(offset => {
        const [x, y] = project(offset);
        return [x, -y];
      }));
      // The plane through the diagonal gap separates the two convex pieces.
      const rightNear = -1.15 * Math.sin(angle) * Math.cos(pitch) - Math.sin(pitch) > 0;
      for (const { beam, faces } of rightNear ? solids : reversed) {
        const [dx, dy] = project(offsets[beam]);
        ctx.save();
        ctx.translate(dx, -dy);
        if (build >= 1) control.track(beam, project);
        const rim: Point[] = [];
        for (const [index, face] of faces.entries()) {
          const solid = build >= 1 ? face : cutFace(face, height, rim);
          if (solid.length < 3) continue;
          paintFace(ctx, solid.map(project), index, shine);
        }
        illuminateRim(ctx, rim.map(project), smooth(build / 0.06));
        ctx.restore();
      }
      if (view && !reducedMotion.matches) sweepSilver(ctx, afterComplete, turn);
    }
  };

  const tick = (rafNow?: number) => {
    if (rafNow !== undefined) advanceScroll(rafNow);
    frame = 0;
    const now = performance.now();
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
    if ((completedAt === null && playing) || (view && view.progress < 0.55)) {
      frame = requestAnimationFrame(tick);
    }
  };

  tick();
  return {
    cancel() {
      control.dispose();
      cancelAnimationFrame(frame);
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
        const maxDensity = isTouchOrNarrow ? 1.5 : 2;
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
