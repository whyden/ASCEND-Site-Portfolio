const subtract = (a,b) => a.map((v,i) => v-b[i]);
function normal(a,b,c) {
  const [x,y,z] = subtract(b,a);
  const [u,v,w] = subtract(c,a);
  const n = [y*w-z*v,z*u-x*w,x*v-y*u];
  return n.map(value => value / Math.hypot(...n));
}

/** @type {Map<string, { vertices: number[][], parts: number[][][] }>} */
const markCache = new Map();

// The two convex solids use positive absolute OBJ vertex indices.
export function parseMark(source) {
  const cached = markCache.get(source);
  if (cached) return cached;
  /** @type {number[][]} */
  const vertices = [];
  /** @type {number[][][]} */
  const parts = [];
  for (const line of source.split(/\r?\n/)) {
    const [type,...fields] = line.trim().split(/\s+/);
    if (type === "o") parts.push([]);
    if (type === "v") vertices.push(fields.map(Number));
    if (type === "f") parts.at(-1).push(fields.map(index => Number(index)-1));
  }
  const result = { vertices, parts };
  markCache.set(source, result);
  return result;
}

// Two caps, four sides, then the narrow polished bands around each cap.
const satin = [
  [0, 133], [.18, 209], [.28, 177], [.39, 247], [.42, 252],
  [.49, 214], [.59, 157], [.64, 117], [.665, 126], [.76, 222], [.9, 164], [1, 233],
];
const side = [
  [0, 90], [.24, 193], [.38, 91], [.49, 224], [.53, 170],
  [.64, 87], [.76, 207], [.82, 133], [1, 68],
];
const polished = [
  [0, 120], [.24, 248], [.32, 132], [.46, 238], [.51, 255],
  [.58, 158], [.67, 94], [.73, 255], [.81, 185], [1, 245],
];

const graphite = [[0,12],[.19,42],[.34,17],[.48,7],[.61,35],[.69,64],[.73,37],[.86,14],[1,25]];
export function paintFace(ctx, points, index, shine = 0, dark = false) {
  const [nx, ny, nz] = normal(...points);
  if (!(nz > 1e-8)) return;
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, -y);
  path.closePath();

  const bevel = index >= 6;
  const stops = bevel ? polished : index < 2 ? (dark ? graphite : satin) : side;
  const diffuse = 0.32 + 0.64 * nz + 0.36 * ny - 0.19 * nx;
  const glint = Math.max(0, -0.5 * nx + 0.56 * ny + 0.66 * nz) ** 9;
  const light = bevel ? 0.5 + 0.52 * diffuse + glint : diffuse;
  const offset = (bevel ? 520 : 330) * nx + 180 * ny + shine;
  const gradient = ctx.createLinearGradient(-510 + offset, -225, 510 + offset, 225);
  for (const [stop, value] of stops) {
    const level = Math.round(Math.min(255, Math.max(dark ? 6 : 31, value * light * (dark && index>=2 && !bevel ? .55 : 1))));
    gradient.addColorStop(stop, `rgb(${level},${level},${level})`);
  }
  ctx.fillStyle = gradient;
  ctx.fill(path);
  // Seal subpixel seams between neighbouring polygons with the same metal.
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 0.75 / ctx.getTransform().a;
  ctx.lineJoin = "round";
  ctx.stroke(path);

  // A second softbox crosses the broad reflection as the face turns.
  if (!bevel) {
    const y = 320 * ny - 155 * nx - shine * .28;
    const strip = ctx.createLinearGradient(-55, y - 180, 55, y + 180);
    strip.addColorStop(0, "rgba(255,255,255,0)");
    strip.addColorStop(.46, "rgba(255,255,255,.04)");
    strip.addColorStop(.57, index < 2 ? "rgba(255,255,255,.19)" : "rgba(255,255,255,.32)");
    strip.addColorStop(.62, "rgba(255,255,255,.08)");
    strip.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = strip;
    ctx.fill(path);
  }
}
