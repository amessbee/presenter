import type { SlideMeta } from "./types";

/** Use the actual presentation order, including its visibility filters. */
export function getExerciseNavigation(
  slides: Pick<SlideMeta, "kind">[],
  activeSlideIndexes: number[],
  current: number,
) {
  const following = activeSlideIndexes.filter((index) => index > current);
  const exerciseNext = slides[following[0]]?.kind === "exercise";
  const skipExerciseTarget =
    exerciseNext || slides[current]?.kind === "exercise"
      ? (following.find((index) => slides[index].kind !== "exercise") ?? null)
      : null;
  return { exerciseNext, skipExerciseTarget };
}
