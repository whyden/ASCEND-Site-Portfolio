import { paintFace } from "./mark3d.mjs";
import { range, smooth } from "./motion";

type Point = number[];

function outline(points: Point[]) {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, -y);
  path.closePath();
  return path;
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
  return (view: Flight, yawStart: number, pitchStart: number, lift: number, reflection: number, offsets: Point[]) => {
    const { progress, unit } = view;
    const aim = smooth(range(progress, 0, 0.62));
    const straighten = smooth(range(progress, 0.21, 0.72));
    const arc = Math.sin(Math.PI * aim);
    const yaw = yawStart * (1 - straighten) - 0.26 * arc;
    const pitch = pitchStart * (1 - straighten) - 0.17 * arc;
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
    function project([x, y, z]: Point) {
      x -= center[0] * aim;
      y -= center[1] * aim;
      z -= center[2] * aim;
      const side = x * Math.cos(yaw) + z * Math.sin(yaw);
      const back = z * Math.cos(yaw) - x * Math.sin(yaw);
      const up = y * Math.cos(pitch) - back * Math.sin(pitch);
      const toward = y * Math.sin(pitch) + back * Math.cos(pitch);
      const perspective = Math.max(0.012, distance - toward * aim / focal);
      return [side / perspective, up / perspective, toward];
    }

    const projected = vertices.map(([x, y, z], id) => {
      const [dx, dy, dz] = offsets[beamByVertex[id]];
      return project([x + dx, y + dy, z + dz]);
    });
    const shine = reflection - 550 * smooth(range(progress, 0.04, 0.52));
    for (const faces of parts) {
      for (const [index, face] of faces.entries()) {
        paintFace(ctx, face.map(id => projected[id]), index, shine, view.graphite);
      }
    }

    const opening = smooth(range(progress, 0.26, 0.62));
    if (opening === 0) return;
    const inset = (z: number) => front.map(([x, y]) => project([
      center[0] + (x - center[0]) * 0.91,
      center[1] + (y - center[1]) * 0.91,
      z,
    ]));
    const lip = outline(inset(center[2]));
    const exit = inset(center[2] - depth);
    ctx.save();
    ctx.globalAlpha = opening;
    ctx.clip(lip);
    const radius = 110 / Math.max(0.012, distance);
    const wall = ctx.createLinearGradient(-radius, -radius, radius, radius);
    wall.addColorStop(0, "#eeeeee");
    wall.addColorStop(0.22, "#464646");
    wall.addColorStop(0.48, "#191919");
    wall.addColorStop(0.77, "#6e6e6e");
    wall.addColorStop(1, "#fafafa");
    ctx.fillStyle = wall;
    ctx.fill(lip);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke(lip);

    // The light catches the inner edges at different depths as the camera passes.
    for (const layer of [0.18, 0.42, 0.66, 0.88]) {
      const reflection = Math.exp(-45 * (travel - layer) ** 2);
      ctx.strokeStyle = `rgba(242,242,242,${0.32 + reflection * 0.5})`;
      ctx.lineWidth = 1.6 + reflection * 3;
      ctx.stroke(outline(inset(center[2] - depth * layer)));
    }
    const exitPath = outline(exit);
    ctx.fillStyle = "#e8e8e8";
    if (view.transparentExit) {
      // Let the live gallery show through the far end of the metal passage.
      ctx.globalCompositeOperation = "destination-out";
    } else {
      ctx.strokeStyle = "rgba(248,248,248,0.28)";
      ctx.lineWidth = 22;
      ctx.lineJoin = "round";
      ctx.stroke(exitPath);
    }
    ctx.fill(exitPath);
    ctx.restore();
  };
}
