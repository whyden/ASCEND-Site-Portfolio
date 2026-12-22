import { FINE_POINTER_QUERY } from "./effects";
import { range, smooth } from "./motion";

// Two fans of curved light. Each strand shares the same sweep, but its
// handles twist through the fan, concentrating reflections along the fold.
function drawSilk(
  ctx: CanvasRenderingContext2D, w: number, h: number, phase: number,
  spread: number, intensity: number, reverse: boolean, dx: number, dy: number, compact: boolean,
) {
  ctx.save();
  if (reverse) {
    ctx.translate(w, h);
    ctx.scale(-1, -1);
  }
  ctx.scale(w, h);
  const wave = Math.sin(phase);
  const bend = Math.cos(phase * .73);
  const sheen = .46 + .22 * Math.sin(phase * 1.24);
  const light = ctx.createLinearGradient(-.05, .7, .74, -.12);
  light.addColorStop(0, "rgba(104,104,104,.08)");
  light.addColorStop(sheen - .22, "rgba(155,155,155,.34)");
  light.addColorStop(sheen, "#ededed");
  light.addColorStop(sheen + .22, "rgba(144,144,144,.42)");
  light.addColorStop(1, "rgba(99,99,99,.13)");
  ctx.strokeStyle = light;
  const unit = Math.sqrt(w * h);
  // The distant reflection bends more slowly and moves less than the bright rim.
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(dx * .35, dy * .35);
  const arc = .13 * Math.sin(phase * .61);
  const distant = compact ? 11 : 22;
  for (let j = 0; j < distant; j++) {
    const u = (j / distant) ** 2;
    ctx.beginPath();
    ctx.moveTo(-.15, .95 - .46 * u - spread);
    ctx.bezierCurveTo(.12, .29 + arc - spread, .54, .42 - .42 * u - spread, 1.08, -.12 + arc);
    ctx.lineWidth = (j === 0 ? 1.5 : compact ? 5.6 : 2.8) / unit;
    ctx.globalAlpha = intensity * (j === 0 ? .24 : .085 * (1 - u));
    ctx.stroke();
  }
  ctx.translate(dx * .65, dy * .65);
  const count = compact ? 38 : Math.min(110, Math.max(48, Math.ceil(unit * .12)));
  const fold = .42 + .1 * wave;
  const edge = (u: number) => {
    ctx.beginPath();
    ctx.moveTo(-.25, .48 + u * .59 - spread);
    ctx.bezierCurveTo(
      .1 + .21 * u + .08 * bend, .68 - u * .34 + wave * .07 - spread,
      .21 + u * .12 - spread, .06 + .15 * bend + u * .32 - spread,
      .48 + .58 * u - spread, -.32,
    );
    ctx.stroke();
  };
  for (let j = 0; j <= count; j++) {
    const u = j / count;
    const distance = Math.abs(u - fold);
    const reflection = (.085 * Math.exp(-distance * 6) + .22 * Math.exp(-distance * 54)
      + .038 * Math.exp(-Math.abs(u - .83) * 21)) * 1.45;
    ctx.globalAlpha = intensity * reflection * (.85 + .15 * Math.cos(j * 2.4));
    ctx.lineWidth = (compact ? 8 : 4.6) / unit;
    edge(u);
  }
  ctx.lineWidth = 1.1 / unit;
  for (const u of [fold, fold + .025, .83]) {
    ctx.globalAlpha = intensity * (u === fold ? .48 : .16);
    edge(u);
  }
  ctx.restore();
}


export function createLandscape(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return { update() {}, dispose() {} };

  let open = reduced ? 1 : 0;
  let dive = 0;
  let frame = 0;
  let last = 0;
  const start = performance.now();
  const mouse = !reduced && window.matchMedia(FINE_POINTER_QUERY).matches;
  let targetX = 0, targetY = 0, x = 0, y = 0;
  const center = () => { targetX = targetY = 0; };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || dive >= .72) return;
    targetX = 2 * event.clientX / window.innerWidth - 1;
    targetY = 2 * event.clientY / window.innerHeight - 1;
  };
  if (mouse) {
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", center);
    window.addEventListener("blur", center);
  }
  const dust = Array.from({ length: 164 }, (_, i) => ({
    u: (i * .754877666) % 1, v: (i * .569840296) % 1,
    depth: .2 + .8 * ((i * .381966) % 1) ** 2,
  }));

  function draw(context: CanvasRenderingContext2D, now: number) {
    const w = canvas.width;
    const h = canvas.height;
    const time = reduced ? 0 : (now - start) / 1000;
    const reveal = reduced ? 1 : smooth(range(time, 0, 2.25));
    const flight = smooth(range(dive, 0, .72));
    const hero = open * (1 - flight);
    const stacked = canvas.clientWidth <= 740;
    const follow = 1 - Math.exp(-Math.min(now - last, 64) / 210);
    x += (targetX - x) * follow;
    y += (targetY - y) * follow;
    const dx = x * .019 * (1 - flight);
    const dy = y * .025 * (1 - flight);
    if (stacked) {
      context.fillStyle = "#000";
    } else {
      const focusX = w * (.5 + .21 * hero + dx * 2);
      const focusY = h * (.48 + dy * 2);
      const sky = context.createRadialGradient(focusX, focusY, 0, focusX, focusY, Math.max(w, h) * .68);
      sky.addColorStop(0, "#1a1a1a");
      sky.addColorStop(.58, "#060606");
      sky.addColorStop(1, "#000000");
      context.fillStyle = sky;
    }
    context.fillRect(0, 0, w, h);

    const spread = .16 * (1 - reveal) + .36 * flight;
    const phase = time * .36 + open * 1.6 + flight * 1.1;
    drawSilk(context, w, h, phase, spread + .075 * open, reveal * (1 - .5 * hero), false, dx, dy, stacked);
    drawSilk(context, w, h, phase + 2.3, spread + .04 * open, reveal, true, -dx * .72, -dy * .72, stacked);

    context.fillStyle = "#e5e5e5";
    const pixel = w / Math.max(1, canvas.clientWidth);
    const count = stacked ? 42 : dust.length;
    for (let i = 0; i < count; i++) {
      const { u, v, depth } = dust[i];
      const rise = (v + depth * (time * .012 + hero * .12)) % 1;
      const zoom = 1 + flight * depth * 1.5;
      const px = .5 + (u - .5) * zoom + depth * (dx * 2 + .022 * Math.sin(time * .24 + i));
      const py = .5 + (.5 - rise) * zoom + depth * dy * 2;
      const pulse = .55 + .35 * Math.sin(time * (.4 + depth) + i * 7);
      context.globalAlpha = reveal * depth * pulse * Math.sin(Math.PI * rise);
      context.beginPath();
      context.arc(px * w, py * h, pixel * (.35 + depth * .81) * zoom, 0, 2 * Math.PI);
      context.fill();
    }
    context.globalAlpha = 1;

    if (open > 0) {
      const veil = stacked
        ? context.createLinearGradient(0, h * 0.78, 0, h * 0.24)
        : context.createLinearGradient(0, 0, w, 0);
      veil.addColorStop(0, "rgba(0,0,0,.82)");
      veil.addColorStop(0.72, "rgba(0,0,0,0)");
      context.globalAlpha = open * (1 - flight);
      context.fillStyle = veil;
      context.fillRect(0, 0, w, h);
      context.globalAlpha = 1;
    }
    if (stacked) {
      // Keep a uniform field around both tips. Fade only the moving strands
      // and particles at its perimeter, without a rectangular mask or a halo.
      context.save();
      context.translate(w * .5, h * (.48 - .17 * hero));
      context.scale(w * .41, Math.min(w, h * .45));
      context.globalAlpha = hero;
      const shade = context.createRadialGradient(0, 0, .68, 0, 0, 1);
      shade.addColorStop(0, "#000");
      shade.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = shade;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
      context.globalCompositeOperation = "lighter";
      context.fillStyle = "#080808";
      context.fillRect(0, 0, w, h);
      context.globalCompositeOperation = "source-over";
    }
  }

  let dirty = false;
  const tick = (now: number) => {
    frame = 0;
    if (dive >= 0.72 || document.hidden) return;
    // The slow background can run independently from the foreground logo.
    if (now - last >= (mouse ? 14 : dirty ? 16 : 30)) {
      dirty = false;
      draw(ctx, now);
      last = now;
    }
    if (!reduced) frame = requestAnimationFrame(tick);
  };
  const resume = () => {
    if (!frame) tick(performance.now());
  };
  const resize = () => {
    const isTouchOrNarrow = window.matchMedia("(pointer: coarse)").matches || canvas.clientWidth <= 740;
    const maxRatio = isTouchOrNarrow ? 1 : 1.35;
    const ratio = Math.min(window.devicePixelRatio, maxRatio, 1440 / Math.max(canvas.clientWidth, canvas.clientHeight));
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width === width && canvas.height === height && last) return;
    canvas.width = width;
    canvas.height = height;
    // Resizing clears the bitmap. Repaint before the mobile toolbar's resize is presented.
    cancelAnimationFrame(frame);
    frame = 0;
    last = -Infinity;
    resume();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener("visibilitychange", resume);
  resize();

  return {
    update(nextOpen: number, nextDive: number) {
      if (nextOpen !== open || nextDive !== dive) dirty = true;
      open = nextOpen;
      dive = nextDive;
      if (dive >= .72) center();
      canvas.style.opacity = String(1 - smooth(range(dive, 0.24, 0.72)));
      resume();
    },
    dispose() {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", center);
      window.removeEventListener("blur", center);
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange", resume);
    },
  };
}
