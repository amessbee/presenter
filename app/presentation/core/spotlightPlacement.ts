import type { SlideMeta } from "./types";

/** Defaults to the title; an authored review may precede the spotlight. */
export function spotlightInsertionIndex(slides: readonly SlideMeta[]) {
  const markedIndex = slides.findIndex((slide) => slide.spotlightAfter);
  return markedIndex < 0 ? 1 : markedIndex + 1;
}

export function spotlightSlideTarget(
  index: number,
  insertionIndex: number,
  spotlightCount: number,
) {
  if (index < insertionIndex) return { spotlight: false, index };
  if (index < insertionIndex + spotlightCount) {
    return { spotlight: true, index: index - insertionIndex };
  }
  return { spotlight: false, index: index - spotlightCount };
}
