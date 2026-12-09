import { ramp, mix } from "../../core/animationGeometry.mjs";

/** Resolve a sparse authored timeline without changing the source scene. */
export function sceneAt(animation, time) {
  const values = Object.fromEntries(
    animation.elements.map((e) => [e.id, { opacity: 1, progress: 1, ...e }]),
  );
  for (const step of animation.steps) {
    const p = ramp(time, step.at - (step.travel ?? 1.1), step.at);
    if (p === 0) break;
    for (const [id, patch] of Object.entries(step.targets)) {
      const current = values[id];
      if (!current) throw new Error(`Unknown scene element ${id}`);
      for (const [key, value] of Object.entries(patch)) {
        current[key] =
          typeof value === "number" && typeof current[key] === "number"
            ? mix(current[key], value, p)
            : p >= 0.5
              ? value
              : current[key];
      }
    }
    if (p < 1) break;
  }
  return values;
}
export function sceneEdge(edge, values) {
  const a = values[edge.from],
    b = values[edge.to];
  const dx = b.x - a.x,
    dy = b.y - a.y,
    length = Math.hypot(dx, dy);
  if (!length) {
    const r = a.radius ?? 22;
    return `M${a.x - r * 0.7} ${a.y - r * 0.7} C${a.x - r - 30} ${a.y - r - 58} ${a.x + r + 30} ${a.y - r - 58} ${a.x + r * 0.7} ${a.y - r * 0.7}`;
  }
  const ux = dx / length,
    uy = dy / length,
    r = a.radius === 0 ? 80 : (a.radius ?? 22),
    tr = b.radius === 0 ? 80 : (b.radius ?? 22);
  const cx = (a.x + b.x) / 2 - uy * (edge.bend ?? 0),
    cy = (a.y + b.y) / 2 + ux * (edge.bend ?? 0);
  const sa = Math.hypot(cx - a.x, cy - a.y),
    sb = Math.hypot(cx - b.x, cy - b.y);
  return `M${a.x + ((cx - a.x) * (r + 3)) / sa} ${a.y + ((cy - a.y) * (r + 3)) / sa} Q${cx} ${cy} ${b.x + ((cx - b.x) * (tr + 5)) / sb} ${b.y + ((cy - b.y) * (tr + 5)) / sb}`;
}
