import type { SlideMeta } from "./types";

/** Number exercises in presentation order, ignoring excluded slides and activities. */
export function getExerciseNumbers(slides: SlideMeta[], includedIndexes: number[]) {
  const numbers = new Map<number, number>();
  const included = new Set(includedIndexes);
  for (const [index, slide] of slides.entries()) {
    if (included.has(index) && slide.kind === "exercise") {
      numbers.set(index, numbers.size + 1);
    }
  }
  return numbers;
}

export function formatExerciseLabel(label: string, number: number) {
  const detail = label.replace(/^exercise(?:\s+\d+)?(?:\s*[·:-]\s*)?/i, "").trim();
  return `EXERCISE ${number}${detail ? ` · ${detail}` : ""}`;
}
