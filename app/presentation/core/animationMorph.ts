import { ease } from "./animationGeometry.mjs";

type Shape = HTMLElement | SVGElement;
type Snapshot = {
  node: Shape;
  attributes: Map<string, string>;
  styles: Map<string, string>;
  text: string | null;
};
const numberPattern = /[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi;

/** Interpolate matching SVG geometry/transform syntax; otherwise dissolve locally. */
function interpolate(from: string, to: string) {
  if (from === to) return () => from;
  const a = from.match(numberPattern)?.map(Number) ?? [];
  const b = to.match(numberPattern)?.map(Number) ?? [];
  if (
    !a.length ||
    a.length !== b.length ||
    /#[\da-f]/i.test(from + to) ||
    from.replace(numberPattern, "#") !== to.replace(numberPattern, "#")
  )
    return null;
  return (progress: number) => {
    let index = 0;
    return to.replace(numberPattern, () => {
      const i = index++;
      return String(a[i] + (b[i] - a[i]) * progress);
    });
  };
}

function snapshot(root: Shape): Snapshot[] {
  return [root, ...root.querySelectorAll<Shape>("*")].map((node) => ({
    node,
    attributes: new Map(
      [...node.attributes]
        .filter(
          ({ name }) =>
            name !== "style" &&
            (!name.startsWith("data-") ||
              ["data-state", "data-active", "data-witness"].includes(name)),
        )
        .map(({ name, value }) => [name, value]),
    ),
    styles: new Map(
      [...node.style].map((name) => [name, node.style.getPropertyValue(name)]),
    ),
    text: node.children.length ? null : node.textContent,
  }));
}

/** Build once per loop; frame rendering only updates the properties that differ. */
export function createAnimationMorph(
  root: Shape,
  draw: (time: number) => void,
  fromTime: number,
) {
  draw(fromTime);
  const from = snapshot(root);
  draw(0);
  const to = snapshot(root);
  const frames: ((progress: number) => void)[] = [];
  for (let i = 0; i < from.length; i++) {
    const a = from[i],
      b = to[i];
    if (!b || a.node !== b.node) continue;
    const node = a.node;
    const writes: ((progress: number) => void)[] = [];
    let dissolve = false;
    for (const kind of ["attributes", "styles"] as const) {
      for (const name of new Set([...a[kind].keys(), ...b[kind].keys()])) {
        const start = a[kind].get(name),
          end = b[kind].get(name);
        if (start === end) continue;
        // SVG arc flags are discrete, so paths containing arcs dissolve safely.
        const mix =
          start !== undefined &&
          end !== undefined &&
          !(name === "d" && /[aA]/.test(start + end))
            ? interpolate(start, end)
            : null;
        if (!mix) dissolve = true;
        writes.push((p) => {
          const value = mix ? mix(p) : p < 0.5 ? start : end;
          if (kind === "styles") {
            if (value === undefined) node.style.removeProperty(name);
            else node.style.setProperty(name, value);
          } else if (value === undefined) node.removeAttribute(name);
          else node.setAttribute(name, value);
        });
      }
    }
    if (a.text !== b.text && a.text !== null && b.text !== null) {
      dissolve = true;
      writes.push((p) => {
        node.textContent = p < 0.5 ? a.text : b.text;
      });
    }
    if (!writes.length) continue;
    frames.push((p) => {
      writes.forEach((write) => write(p));
      if (dissolve) {
        const start = a.styles.get("opacity"),
          end = b.styles.get("opacity");
        if (p === 0 || p === 1) {
          const value = p === 0 ? start : end;
          if (value === undefined) node.style.removeProperty("opacity");
          else node.style.opacity = value;
        } else {
          const base = Number(start ?? 1) + (Number(end ?? 1) - Number(start ?? 1)) * p;
          node.style.opacity = String(
            base * (p < 0.5 ? 1 - ease(p * 2) : ease(p * 2 - 1)),
          );
        }
      }
    });
  }
  const render = (progress: number) => {
    const p = ease(progress);
    frames.forEach((frame) => frame(p));
  };
  render(0);
  return render;
}
