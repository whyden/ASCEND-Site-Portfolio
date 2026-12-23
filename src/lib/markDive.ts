import { paintFace } from "./mark3d.mjs";
import { range, smooth } from "./motion";

type Point = number[];

const LIGHT_ALPHA = Array.from({ length: 129 }, (_, i) => `rgba(242,242,242,${+(i / 128).toFixed(3)})`);
const tunnelWalls = new WeakMap<CanvasRenderingContext2D, CanvasGradient>();
const depthLayers = [0.18, 0.42, 0.66, 0.88];

function getWallGradient(ctx: CanvasRenderingContext2D) {
  let wall = tunnelWalls.get(ctx);
  if (!wall) {
    wall = ctx.createLinearGradient(-1, -1, 1, 1);
    wall.addColorStop(0, "#eeeeee");
    wall.addColorStop(0.22, "#464646");
    wall.addColorStop(0.48, "#191919");
    wall.addColorStop(0.77, "#6e6e6e");
    wall.addColorStop(1, "#fafafa");
    tunnelWalls.set(ctx, wall);
  }
  return wall;
}

function tracePoly(ctx: CanvasRenderingContext2D, pts: Point[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], -pts[i][1]);
  ctx.closePath();
}

export type Flight = {
  width: number;
  height: number;
  x: number;
  y: number;
  unit: number;
  progress: number;
  transparentExit?: boolean;
  graphite?: boolean;
};

export function createDive(
  ctx: CanvasRenderingContext2D,
  vertices: Point[],
  parts: number[][][],
) {
  const front = parts[0][0].map(id => vertices[id]);
  const center = [0, 1, 2].map(axis =>
    front.reduce((sum, point) => sum + point[axis], 0) / front.length,
  );
  const depth = center[2] - vertices[parts[0][1][0]][2];

  const beamByVertex = new Uint8Array(vertices.length);
  parts.forEach((faces, beam) => {
    for (const face of faces) for (const id of face) beamByVertex[id] = beam;
  });

  // Pre-allocated scratch buffers so dive frames never allocate arrays.
  const projected: Point[] = vertices.map(() => [0, 0, 0]);
  const partPts: Point[][][] = parts.map(faces => faces.map(face => face.map(() => [0, 0, 0])));
  const lipPts: Point[] = front.map(() => [0, 0, 0]);
  const ringPts: Point[] = front.map(() => [0, 0, 0]);
  const insetBase = front.map(([x, y]) => [
    center[0] + (x - center[0]) * 0.91,
    center[1] + (y - center[1]) * 0.91,
  ]);

  return (view: Flight, yawStart: number, pitchStart: number, lift: number, reflection: number, offsets: Point[]) => {
    const { progress, unit } = view;
    const aim = smooth(range(progress, 0, 0.62));
    const straighten = smooth(range(progress, 0.21, 0.72));
    const arc = Math.sin(Math.PI * aim);
    const yaw = yawStart * (1 - straighten) - 0.26 * arc;
    const pitch = pitchStart * (1 - straighten) - 0.17 * arc;
    const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
    const cx = center[0] * aim, cy = center[1] * aim, cz = center[2] * aim;

    ctx.translate(
      view.x + (view.width / 2 - view.x) * aim,
      view.y + (view.height / 2 - view.y) * aim + lift * unit,
    );
    ctx.scale(unit, unit);

    // Begin with the orthographic pose used in the hero, then dolly through
    // the front plane. Keep the rear opening in view until it fills the frame.
    // Ease into a wider field of view to separate the near and far edges.
    const focal = 1350 - 540 * smooth(range(progress, 0.48, 0.74));
    const zoom = Math.pow(10, smooth(range(progress, 0, 0.84)));
    const travel = smooth(range(progress, 0.55, 1));
    const cover = Math.hypot(view.width, view.height) / (unit * 120);
    const distance = 1 / zoom - travel * (0.1 + depth / focal - 1 / cover);
    const invFocal = aim / focal;

    const projectInto = (x: number, y: number, z: number, out: Point) => {
      x -= cx;
      y -= cy;
      z -= cz;
      const side = x * cosYaw + z * sinYaw;
      const back = z * cosYaw - x * sinYaw;
      const up = y * cosPitch - back * sinPitch;
      const toward = y * sinPitch + back * cosPitch;
      const perspective = Math.max(0.012, distance - toward * invFocal);
      out[0] = side / perspective;
      out[1] = up / perspective;
      out[2] = toward;
    };

    for (let id = 0; id < vertices.length; id++) {
      const v = vertices[id];
      const off = offsets[beamByVertex[id]];
      projectInto(v[0] + off[0], v[1] + off[1], v[2] + off[2], projected[id]);
    }
    const shine = reflection - 550 * smooth(range(progress, 0.04, 0.52));
    const seamWidth = 0.75 / ctx.getTransform().a;
    for (let p = 0; p < parts.length; p++) {
      const faces = parts[p];
      const pPts = partPts[p];
      for (let f = 0; f < faces.length; f++) {
        const face = faces[f];
        const pts = pPts[f];
        for (let k = 0; k < face.length; k++) pts[k] = projected[face[k]];
        paintFace(ctx, pts, f, shine, view.graphite, seamWidth);
      }
    }

    const opening = smooth(range(progress, 0.26, 0.62));
    if (opening === 0) return;
    const projectInset = (z: number, out: Point[]) => {
      for (let i = 0; i < insetBase.length; i++) {
        projectInto(insetBase[i][0], insetBase[i][1], z, out[i]);
      }
    };
    projectInset(center[2], lipPts);
    ctx.save();
    ctx.globalAlpha = opening;
    tracePoly(ctx, lipPts);
    ctx.clip();
    const radius = 110 / Math.max(0.012, distance);
    const wall = getWallGradient(ctx);
    ctx.save();
    ctx.scale(radius, radius);
    ctx.fillStyle = wall;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // The light catches the inner edges at different depths as the camera passes.
    for (let i = 0; i < depthLayers.length; i++) {
      const layer = depthLayers[i];
      const refl = Math.exp(-45 * (travel - layer) ** 2);
      const alphaIdx = Math.round(Math.min(1, Math.max(0, 0.32 + refl * 0.5)) * 128);
      projectInset(center[2] - depth * layer, ringPts);
      tracePoly(ctx, ringPts);
      ctx.strokeStyle = LIGHT_ALPHA[alphaIdx];
      ctx.lineWidth = 1.6 + refl * 3;
      ctx.stroke();
    }
    projectInset(center[2] - depth, ringPts);
    tracePoly(ctx, ringPts);
    ctx.fillStyle = "#e8e8e8";
    if (view.transparentExit) {
      // Let the live gallery show through the far end of the metal passage.
      ctx.globalCompositeOperation = "destination-out";
    } else {
      ctx.strokeStyle = "rgba(248,248,248,0.28)";
      ctx.lineWidth = 22;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.fill();
    ctx.restore();
  };
}
