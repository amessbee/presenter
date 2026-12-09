import { ease } from "./animationGeometry.mjs";

/** Fade the whole figure through a hidden reset, with zero velocity at both ends. */
export function animationLoopOpacity(elapsedMs, durationMs, loop = true) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return 1;
  if (!loop) return ease(elapsedMs / 350);
  const time = ((elapsedMs % durationMs) + durationMs) % durationMs;
  const fadeMs = Math.min(1200, durationMs / 4);
  return ease(time / fadeMs) * ease((durationMs - time) / fadeMs);
}
