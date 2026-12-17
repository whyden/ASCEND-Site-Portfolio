// Local, approximate quality selection. No device model, network reporting or persistent storage.
export const EFFECTS_EVENT = "ascend:effects-change";
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
export const TOUCH_QUERY = "(hover: none), (pointer: coarse)";
const LOW_MEMORY_GB = 2;
const LOW_CORES = 2;
const LOW_CORE_MEMORY_GB = 4;

type QualityNavigator = Navigator & {
  deviceMemory?: number;
  connection?: EventTarget & { saveData?: boolean };
};
export type EffectsReason = "capable" | "hardware" | "save-data" | "reduced-motion" | "performance";

export function deviceEffectsReason(
  memory: number | undefined, cores: number | undefined, saveData: boolean, reduced: boolean,
): EffectsReason {
  if (reduced) return "reduced-motion";
  if (saveData) return "save-data";
  // Missing hints are unknown, not proof of a weak device. Browsers can limit reported core counts.
  if (memory && (memory <= LOW_MEMORY_GB || (cores && cores <= LOW_CORES && memory <= LOW_CORE_MEMORY_GB))) return "hardware";
  return "capable";
}

// Runs before the intro decision/first paint. Keep the hardware rule identical to deviceEffectsReason.
export const EFFECTS_BOOTSTRAP = `(function(){try{var n=navigator,m=n.deviceMemory,c=n.hardwareConcurrency,r=matchMedia("(prefers-reduced-motion: reduce)").matches,s=!!(n.connection&&n.connection.saveData),h=!!(m&&(m<=${LOW_MEMORY_GB}||(c&&c<=${LOW_CORES}&&m<=${LOW_CORE_MEMORY_GB}))),why=r?"reduced-motion":s?"save-data":h?"hardware":"capable";document.documentElement.dataset.effects=why==="capable"?"full":"lite";document.documentElement.dataset.effectsReason=why}catch(e){document.documentElement.dataset.effects="lite"}})();`;

// Two consecutive slow 2-second windows, rather than a single long frame during loading.
export class FrameHealth {
  private previous: number | null = null;
  private elapsed = 0;
  private frames = 0;
  private slow = 0;
  private badWindows = 0;

  reset() {
    this.previous = null;
    this.elapsed = this.frames = this.slow = this.badWindows = 0;
  }

  sample(now: number) {
    if (this.previous === null) { this.previous = now; return false; }
    const delta = now - this.previous;
    this.previous = now;
    if (delta <= 0) return false;
    this.elapsed += delta;
    this.frames++;
    if (delta > 34) this.slow++;
    if (this.elapsed < 2000) return false;
    const unhealthy = this.elapsed / this.frames > 34 && this.slow / this.frames > 0.35;
    this.badWindows = unhealthy ? this.badWindows + 1 : 0;
    this.elapsed = this.frames = this.slow = 0;
    return this.badWindows >= 2;
  }
}

function applyEffects(reason: EffectsReason) {
  const html = document.documentElement;
  const mode = reason === "capable" ? "full" : "lite";
  html.dataset.effectsReason = reason;
  if (html.dataset.effects === mode) return;

  // Anchor to the active document section (avoiding fixed overlays) so toggling full/lite never jumps across sections.
  const sections = Array.from(document.querySelectorAll<HTMLElement>(".hero-scene, main section[id]"));
  let anchor: HTMLElement | null = null;
  let anchorTop = 0;
  for (const section of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= innerHeight * 0.55 && rect.bottom > 0) {
      anchor = section;
      anchorTop = rect.top;
    }
  }
  if (!anchor && sections.length) {
    anchor = sections[0];
    anchorTop = anchor.getBoundingClientRect().top;
  }

  html.dataset.effects = mode;
  window.dispatchEvent(new Event(EFFECTS_EVENT));
  const align = () => {
    if (!anchor?.isConnected) return;
    const nextTop = anchor.getBoundingClientRect().top + window.scrollY;
    const targetTop =
      mode === "lite" && anchorTop < 0
        ? Math.max(0, nextTop - 24)
        : Math.max(0, nextTop - anchorTop);
    if (Math.abs(targetTop - window.scrollY) > 2) {
      window.scrollTo({ top: targetTop, behavior: "instant" });
    }
  };
  align();
  requestAnimationFrame(align);
}

export function startAdaptiveEffects() {
  const nav = navigator as QualityNavigator;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia(TOUCH_QUERY);
  const health = new FrameHealth();
  let limited = false;
  let frame: number | null = null;
  let warmupUntil = 0;
  let disposed = false;

  const tick = (now: number) => {
    frame = null;
    if (disposed || document.hidden || !touch.matches || document.documentElement.dataset.effects !== "full") return;
    if (now < warmupUntil || document.readyState !== "complete" || window.__ascendIntro === "play") {
      health.reset();
    } else if (health.sample(now)) {
      // One-way downgrade for this page lifecycle prevents full/lite oscillation.
      limited = true;
      sync();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const sync = () => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    health.reset();
    warmupUntil = performance.now() + 3500;
    const initial = deviceEffectsReason(nav.deviceMemory, nav.hardwareConcurrency, !!nav.connection?.saveData, reduce.matches);
    const reason = initial === "capable" && limited ? "performance" : initial;
    applyEffects(reason);
    // Measure real frame pacing only on visible touch devices running the full effects.
    if (!document.hidden && reason === "capable" && touch.matches) frame = requestAnimationFrame(tick);
  };

  reduce.addEventListener("change", sync);
  touch.addEventListener("change", sync);
  nav.connection?.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  sync();
  return () => {
    disposed = true;
    if (frame !== null) cancelAnimationFrame(frame);
    reduce.removeEventListener("change", sync);
    touch.removeEventListener("change", sync);
    nav.connection?.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}
