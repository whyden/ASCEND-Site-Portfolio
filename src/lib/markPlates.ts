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
  const buffers = plates.map((slices, beam) => {
    const count = slices[0].joined.length;
    return {
      joined: Array.from({ length: count }, () => [0, 0, 0]),
      spun: Array.from({ length: count }, () => [0, 0, 0]),
      faces: parts[beam].map(face => face.map(() => [0, 0, 0])),
      tmp: [0, 0, 0],
    };
  });
  return (
    beam: number,
    assembly: number,
    project: (p: number[], out?: number[]) => number[],
    shine: number,
    graphite = true,
  ) => {
    const slices = plates[beam];
    const start = slices[0].start;
    const buf = buffers[beam];
    const beamFaces = parts[beam];
    const alpha = ctx.globalAlpha;
    const seamWidth = 0.75 / ctx.getTransform().a;

    function projectList(src: number[][], dst: number[][]) {
      for (let k = 0; k < src.length; k++) {
        const out = dst[k];
        const res = project(src[k], out);
        if (res !== out) {
          out[0] = res[0];
          out[1] = res[1];
          out[2] = res[2];
        }
      }
    }

    function paint(points: number[][], light: number, opacity: number) {
      ctx.globalAlpha = alpha * opacity;
      for (let f = 0; f < beamFaces.length; f++) {
        const face = beamFaces[f];
        const pts = buf.faces[f];
        for (let k = 0; k < face.length; k++) pts[k] = points[face[k] - start];
        paintFace(ctx, pts, f, light, graphite, seamWidth);
      }
    }

    // Keep every stationary slice in a single mesh. Only the moving edge
    // exposes a cut, in either scroll direction.
    let settled = 0;
    while (settled < slices.length && assembly >= slices[settled].delay + travel) settled++;
    if (settled) {
      projectList(slices[settled - 1].joined, buf.joined);
      paint(buf.joined, shine, 1);
    }
    const sign = beam ? 1 : -1;
    const tmp = buf.tmp;
    for (let i = settled; i < slices.length; i++) {
      const { points, center, delay, joined } = slices[i];
      if (assembly <= delay) break;
      const u = smooth(range(assembly, delay, delay + travel));
      const free = 1 - u;
      const angle = sign * free * PI * 0.62;
      const c = cos(angle), s = sin(angle);
      const yScale = 1 + 0.14 * free;
      const yShift = free * 65;
      const xShift = -sign * free * 92;
      const zShift = -free * 420;
      for (let k = 0; k < points.length; k++) {
        const pt = points[k];
        const dx = pt[0] - center;
        const z = pt[2];
        tmp[0] = center + dx * c + z * s + xShift;
        tmp[1] = pt[1] * yScale + yShift;
        tmp[2] = z * c - dx * s + zShift;
        const out = buf.spun[k];
        const res = project(tmp, out);
        if (res !== out) {
          out[0] = res[0];
          out[1] = res[1];
          out[2] = res[2];
        }
      }
      paint(buf.spun, shine - 300 * free, smooth(range(u, 0, 0.32)));
      if (i === settled && u > 0.94) {
        projectList(joined, buf.joined);
        paint(buf.joined, shine, smooth(range(u, 0.94, 1)));
      }
    }
    ctx.globalAlpha = alpha;
  };
}
