import type { AnnotationStroke, SlideAnnotations } from "./deckShared";

/** Fired on `window` when the browser refuses a write because storage is full. */
export const storageFullEvent = "deck-storage-full";

/**
 * Writes to localStorage without ever throwing. A full quota (about 5 MB per
 * site, shared by every lecture) or a blocked storage must never crash a
 * render or an event handler; the presenter keeps working for the session and
 * a banner explains that new changes are not being saved.
 */
export function saveToStorage(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (error) {
    const quota =
      error instanceof DOMException &&
      (error.name === "QuotaExceededError" ||
        error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        error.code === 22 ||
        error.code === 1014);
    if (quota) window.dispatchEvent(new Event(storageFullEvent));
    return false;
  }
}

const freehandTools = new Set(["pen", "highlighter", "blackout"]);
// Slide coordinates span 1000 × 562.5 units, so 0.5 units is under a pixel on
// a 1080p projector. Stylus input at 120–240 Hz produces many closer samples.
const minimumGap = 0.5;

const round = (value: number) => Math.round(value * 10) / 10;

function thinPoints(points: [number, number][]): [number, number][] {
  if (points.length <= 2) return points.map(([x, y]) => [round(x), round(y)]);
  const kept: [number, number][] = [[round(points[0][0]), round(points[0][1])]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    const [px, py] = kept[kept.length - 1];
    if (Math.hypot(x - px, y - py) >= minimumGap) kept.push([round(x), round(y)]);
  }
  const last = points[points.length - 1];
  kept.push([round(last[0]), round(last[1])]);
  return kept;
}

// Stroke updates replace the object. Undoing or clearing a stroke also lets
// its cached serialization be garbage-collected.
const storedStrokes = new WeakMap<AnnotationStroke, string>();

function serializeStroke(stroke: AnnotationStroke) {
  const cached = storedStrokes.get(stroke);
  if (cached !== undefined) return cached;
  const compact = freehandTools.has(stroke.tool)
    ? { ...stroke, points: thinPoints(stroke.points) }
    : stroke;
  const json = JSON.stringify(compact, (_key, value) =>
    typeof value === "number" && !Number.isInteger(value) ? round(value) : value,
  );
  storedStrokes.set(stroke, json);
  return json;
}

export function serializeAnnotations(annotations: SlideAnnotations): string {
  const pages = Object.entries(annotations).map(
    ([key, strokes]) =>
      `${JSON.stringify(key)}:[${strokes.map(serializeStroke).join(",")}]`,
  );
  return `{${pages.join(",")}}`;
}

export function saveAnnotations(key: string, annotations: SlideAnnotations) {
  return saveToStorage(key, serializeAnnotations(annotations));
}
