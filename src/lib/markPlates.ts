import { paintFace } from "./mark3d.mjs";
import { smooth, range } from "./motion";
const { sin, cos, PI } = Math;
const travel = 0.32;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Each bevel loop of the OBJ has four corresponding corners. Cut along the
// long axis of each beam so every plate retains the original edge profiles.
function cutBeam(vertices: number[][], faces: number[][], beam: number) {
  const count = beam ? 7 : 12;
  const start = Math.min(...faces.flat());
  const pairs = beam
    ? [
        [3, 0],
        [2, 1],
      ]
    : [
        [0, 1],
        [3, 2],
      ];
  return Array.from({ length: count }, (_, i) => {
    const points: number[][] = [];
    const joined: number[][] = [];
    for (let loop = 0; loop < 6; loop++) {
      const base = loop * 4;
      for (const [a, b] of pairs) {
        const left = vertices[start + base + a],
          right = vertices[start + base + b];
        const at = (t: number) => left.map((v, k) => mix(v, right[k], t));
        points[base + a] = at(i / count);
        points[base + b] = at((i + 1) / count);
        joined[base + a] = left;
        joined[base + b] = points[base + b];
      }
    }
    const center = points.slice(0, 4).reduce((sum, p) => sum + p[0] / 4, 0);
    const delay = (0.62 * i) / (count - 1) + beam * 0.06;
    return { points, joined, center, delay, start };
  });
}

// Both ends of the graphite sequence use the same cuts, hinges and timing.
export function createBeamPainter(ctx: CanvasRenderingContext2D, vertices: number[][], parts: number[][][]) {
  const plates = parts.map((faces, beam) => cutBeam(vertices, faces, beam));
  return (
    beam: number,
    assembly: number,
    project: (p: number[]) => number[],
    shine: number,
    graphite = true,
  ) => {
    const slices = plates[beam];
    const start = slices[0].start;
    const alpha = ctx.globalAlpha;
    function paint(points: number[][], light: number, opacity: number) {
      ctx.globalAlpha = alpha * opacity;
      for (const [index, face] of parts[beam].entries()) {
        paintFace(ctx, face.map(id => points[id - start]), index, light, graphite);
      }
    }

    // Keep every stationary slice in a single mesh. Only the moving edge
    // exposes a cut, in either scroll direction.
    let settled = 0;
    while (settled < slices.length && assembly >= slices[settled].delay + travel) settled++;
    if (settled) paint(slices[settled - 1].joined.map(project), shine, 1);
    const sign = beam ? 1 : -1;
    for (let i = settled; i < slices.length; i++) {
      const { points, center, delay, joined } = slices[i];
      if (assembly <= delay) break;
      const u = smooth(range(assembly, delay, delay + travel));
      const free = 1 - u;
      const angle = sign * free * PI * 0.62;
      const c = cos(angle), s = sin(angle);
      const spun = points.map(([x, y, z]) =>
        project([
          center + (x - center) * c + z * s - sign * free * 92,
          y * (1 + 0.14 * free) + free * 65,
          z * c - (x - center) * s - free * 420,
        ]),
      );
      paint(spun, shine - 300 * free, smooth(range(u, 0, 0.32)));
      if (i === settled && u > 0.94) {
        paint(joined.map(project), shine, smooth(range(u, 0.94, 1)));
      }
    }
    ctx.globalAlpha = alpha;
  };
}
