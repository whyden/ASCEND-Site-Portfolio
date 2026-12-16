import { FINE_POINTER_QUERY } from "./effects";
import { clamp, range, smooth } from "./motion";

type Point = number[];
type Project = (point: Point) => Point;
type Hit = { transform: DOMMatrix; project: Project; beam: number };
const tau = 2 * Math.PI;

export function createMarkInteraction(
  ctx: CanvasRenderingContext2D,
  vertices: Point[],
  parts: number[][][],
) {
  const { canvas } = ctx;
  const fine = matchMedia(FINE_POINTER_QUERY);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const hits: Hit[] = [];
  const corners = parts.map(faces => faces.slice(0, 2).flat().map(i => vertices[i]));
  let ready = false, hover = false, last = 0;
  let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
  let strength = 1;
  let drag: { id: number; x: number; y: number; width: number; owner: Element } | undefined;

  function release() {
    if (!hover && !drag) return;
    if (drag?.owner.hasPointerCapture(drag.id)) drag.owner.releasePointerCapture(drag.id);
    drag = undefined;
    hover = false;
    delete root.dataset.markCursor;
    // Return by the shortest arc, even after several full turns.
    yaw -= Math.round(yaw / tau) * tau;
    targetYaw = targetPitch = 0;
  }

  // Hit-test projected caps and side walls only on pointer movement. The
  // intro canvas fills the viewport, including the empty gap and the links.
  function locate(event: PointerEvent) {
    if (!ready || !hits.length || !(event.target instanceof Element) ||
        event.target.closest("a,button,dialog,input,textarea,[role=scrollbar]") ||
        canvas.closest(".landing,[inert]")) return;
    const rect = canvas.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom || !rect.width || !rect.height) return;
    const x = (event.clientX - rect.left) * canvas.width / rect.width;
    const y = (event.clientY - rect.top) * canvas.height / rect.height;
    ctx.save();
    try {
      for (const { transform, project, beam } of hits) {
        ctx.setTransform(transform);
        ctx.lineWidth = hover ? 90 : 5;
        const inside = parts[beam].slice(0, 6).some(face => {
          const path = new Path2D();
          face.forEach((id, i) => {
            const [px, py] = project(vertices[id]);
            if (i) path.lineTo(px, -py);
            else path.moveTo(px, -py);
          });
          path.closePath();
          return ctx.isPointInPath(path, x, y) || ctx.isPointInStroke(path, x, y);
        });
        if (inside) {
          const unit = transform.a;
          return {
            x: clamp((x - transform.e) / (unit * 500), -1, 1),
            y: clamp((y - transform.f) / (unit * 310), -1, 1),
            width: unit * 1000 * rect.width / canvas.width,
          };
        }
      }
    } finally {
      ctx.restore();
    }
  }

  function point(event: PointerEvent) {
    if (!ready || event.pointerType !== "mouse" || !event.isPrimary) return;
    if (drag) {
      if (!(event.buttons & 1)) return release();
      targetYaw = drag.x + (event.clientX / drag.width) * tau;
      targetPitch = clamp(drag.y + (event.clientY / drag.width) * 3, -0.65, 0.65);
      return;
    }
    const press = event.type === "pointerdown" && event.button === 0;
    if (!press && event.buttons) return release();
    const hit = locate(event);
    if (!hit) return release();
    hover = true;
    if (press && event.target instanceof Element) {
      event.preventDefault();
      event.target.setPointerCapture(event.pointerId);
      drag = {
        id: event.pointerId, owner: event.target, width: hit.width,
        x: yaw - (event.clientX / hit.width) * tau,
        y: pitch - (event.clientY / hit.width) * 3,
      };
      targetYaw = yaw;
      targetPitch = pitch;
    } else {
      targetYaw = 0.42 * hit.x;
      targetPitch = 0.23 * hit.y;
    }
    root.dataset.markCursor = drag ? "grabbing" : "grab";
  }

  const controller = new AbortController();
  const options = { signal: controller.signal };
  window.addEventListener("pointermove", point, options);
  window.addEventListener("pointerdown", point, options);
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
  window.addEventListener("lostpointercapture", release, options);
  window.addEventListener("blur", release, options);
  window.addEventListener("scroll", release, options);
  document.addEventListener("pointerleave", release, options);

  return {
    get active() { return hover || yaw !== 0 || pitch !== 0; },
    begin(available: boolean, flight = 0) {
      hits.length = 0;
      const enabled = fine.matches && !reduced.matches && root.dataset.effects === "full";
      ready = available && enabled;
      if (!ready) release();
      strength = enabled ? 1 - smooth(range(flight, 0, 0.19)) : 0;
      const now = performance.now();
      const dt = Math.min(64, now - last);
      last = now;
      const follow = 1 - Math.exp(-dt / (drag ? 52 : hover ? 125 : 155));
      yaw += (targetYaw - yaw) * follow;
      pitch += (targetPitch - pitch) * follow;
      if (!hover && Math.abs(yaw) < 0.003 && Math.abs(pitch) < 0.003) pitch = yaw = 0;
      return { yaw: yaw * strength, pitch: pitch * strength };
    },
    // At steep angles the projected tips can exceed the local canvas.
    fit(project: Project, offsets: number[][]) {
      if (!this.active || !strength) return;
      const { a, d, e, f } = ctx.getTransform();
      let fit = 1;
      corners.forEach((points, beam) => {
        const [dx, dy] = offsets[beam];
        for (const point of points) {
          const [px, py] = project(point);
          const xExtent = a * (dx + px);
          const yExtent = d * (dy - py);
          fit = Math.min(fit,
            ((xExtent < 0 ? e : canvas.width - e) - 16 * a) / Math.max(1, Math.abs(xExtent)),
            ((yExtent < 0 ? f : canvas.height - f) - 16 * d) / Math.max(1, Math.abs(yExtent)),
          );
        }
      });
      ctx.scale(fit, fit);
    },
    track(beam: number, project: Project) {
      if (ready) hits.push({ transform: ctx.getTransform(), project, beam });
    },
    dispose() {
      release();
      controller.abort();
    },
  };
}
