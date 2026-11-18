import type { Quality } from "./store";

type Nav = Navigator & { deviceMemory?: number };

/** First guess at device power; PerformanceMonitor steps it down if frames are slow. */
export function detectQuality(): Quality {
  const nav = navigator as Nav;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  const small = Math.min(window.screen.width, window.screen.height) < 600;
  if (mem <= 3 || cores <= 4) return "low";
  if (!small && cores >= 8 && mem >= 8) return "high";
  return "mid";
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
