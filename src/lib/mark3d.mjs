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
    const [type, ...fields] = line.trim().split(/\s+/);
    if (type === "o") parts.push([]);
    if (type === "v") vertices.push(fields.map(Number));
    if (type === "f") parts.at(-1).push(fields.map(index => Number(index) - 1));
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
const graphite = [[0, 12], [.19, 42], [.34, 17], [.48, 7], [.61, 35], [.69, 64], [.73, 37], [.86, 14], [1, 25]];

const PALETTES = [satin, side, polished, graphite, side];
const RGB = Array.from({ length: 256 }, (_, i) => `rgb(${i},${i},${i})`);

/**
 * @typedef {{
 *   metal: Map<number, CanvasGradient>;
 *   stripCap: CanvasGradient;
 *   stripSide: CanvasGradient;
 * }} ContextCache
 */

/** @type {WeakMap<CanvasRenderingContext2D, ContextCache>} */
const ctxCaches = new WeakMap();

/** @param {CanvasRenderingContext2D} ctx */
function getCache(ctx) {
  let cache = ctxCaches.get(ctx);
  if (!cache) {
    const stripCap = ctx.createLinearGradient(-55, -180, 55, 180);
    stripCap.addColorStop(0, "rgba(255,255,255,0)");
    stripCap.addColorStop(.46, "rgba(255,255,255,.04)");
    stripCap.addColorStop(.57, "rgba(255,255,255,.19)");
    stripCap.addColorStop(.62, "rgba(255,255,255,.08)");
    stripCap.addColorStop(1, "rgba(255,255,255,0)");

    const stripSide = ctx.createLinearGradient(-55, -180, 55, 180);
    stripSide.addColorStop(0, "rgba(255,255,255,0)");
    stripSide.addColorStop(.46, "rgba(255,255,255,.04)");
    stripSide.addColorStop(.57, "rgba(255,255,255,.32)");
    stripSide.addColorStop(.62, "rgba(255,255,255,.08)");
    stripSide.addColorStop(1, "rgba(255,255,255,0)");

    cache = { metal: new Map(), stripCap, stripSide };
    ctxCaches.set(ctx, cache);
  }
  return cache;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ContextCache} cache
 * @param {number} paletteId
 * @param {number} light
 * @param {boolean} dark
 */
function getMetalGradient(ctx, cache, paletteId, light, dark) {
  const bucket = Math.max(0, Math.round(light * 48));
  const key = (paletteId << 16) | bucket;
  let gradient = cache.metal.get(key);
  if (!gradient) {
    const qLight = bucket / 48;
    const stops = PALETTES[paletteId];
    const minLevel = dark ? 6 : 31;
    const mult = paletteId === 4 ? 0.55 : 1;
    gradient = ctx.createLinearGradient(-510, -225, 510, 225);
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      const level = Math.round(Math.min(255, Math.max(minLevel, stop[1] * qLight * mult)));
      gradient.addColorStop(stop[0], RGB[level]);
    }
    cache.metal.set(key, gradient);
  }
  return gradient;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[][]} points
 * @param {number} index
 * @param {number} [shine]
 * @param {boolean} [dark]
 * @param {number} [seamWidth]
 */
export function paintFace(ctx, points, index, shine = 0, dark = false, seamWidth) {
  const p0 = points[0], p1 = points[1], p2 = points[2];
  const x = p1[0] - p0[0], y = p1[1] - p0[1], z = p1[2] - p0[2];
  const u = p2[0] - p0[0], v = p2[1] - p0[1], w = p2[2] - p0[2];
  const cx = y * w - z * v, cy = z * u - x * w, cz = x * v - y * u;
  const len = Math.hypot(cx, cy, cz);
  if (!(len > 0)) return;
  const nx = cx / len, ny = cy / len, nz = cz / len;
  if (!(nz > 1e-8)) return;

  ctx.beginPath();
  ctx.moveTo(p0[0], -p0[1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], -points[i][1]);
  ctx.closePath();

  const bevel = index >= 6;
  const paletteId = bevel ? 2 : index < 2 ? (dark ? 3 : 0) : (dark ? 4 : 1);
  const diffuse = 0.32 + 0.64 * nz + 0.36 * ny - 0.19 * nx;
  const glint = Math.max(0, -0.5 * nx + 0.56 * ny + 0.66 * nz) ** 9;
  const light = bevel ? 0.5 + 0.52 * diffuse + glint : diffuse;
  const offset = (bevel ? 520 : 330) * nx + 180 * ny + shine;

  const cache = getCache(ctx);
  const gradient = getMetalGradient(ctx, cache, paletteId, light, dark);
  ctx.lineWidth = seamWidth ?? 0.75 / ctx.getTransform().a;
  ctx.lineJoin = "round";
  ctx.save();
  ctx.translate(offset, 0);
  ctx.fillStyle = gradient;
  ctx.fill();
  // Seal subpixel seams between neighbouring polygons with the same metal.
  ctx.strokeStyle = gradient;
  ctx.stroke();
  ctx.restore();

  // A second softbox crosses the broad reflection as the face turns.
  if (!bevel) {
    const stripY = 320 * ny - 155 * nx - shine * 0.28;
    ctx.save();
    ctx.translate(0, stripY);
    ctx.fillStyle = index < 2 ? cache.stripCap : cache.stripSide;
    ctx.fill();
    ctx.restore();
  }
}
