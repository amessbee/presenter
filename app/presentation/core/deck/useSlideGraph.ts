import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SlideMeta } from "../types";
import { follow } from "./slideTrail";

type Progress = { reveal: boolean; revealStep: number };

/** One session per mounted deck. Print and overview renderers never write to it. */
export function useSlideGraph(
  slides: SlideMeta[],
  index: number,
  reveal: boolean,
  revealStep: number,
  inSlide: boolean,
) {
  const positions = useMemo(() => {
    const map = new Map<string, number>();
    slides.forEach(({ anchor }, i) => {
      if (!anchor) return;
      if (map.has(anchor))
        throw new Error("Duplicate slide anchor in this deck: " + anchor);
      map.set(anchor, i);
    });
    return map;
  }, [slides]);
  const enabled = positions.size > 0;
  const progress = useRef(new Map<number, Progress>());
  const [path, setPath] = useState<number[]>([]);

  // The navigation callbacks must stay stable when a reveal changes. Preferences
  // use go() to load the initial URL and would otherwise re-run on every step.
  useLayoutEffect(() => {
    if (enabled && inSlide) progress.current.set(index, { reveal, revealStep });
  }, [enabled, inSlide, index, reveal, revealStep]);

  // Run only as part of a committed transition. A cancelled jump leaves no trail.
  const visit = useCallback(
    (from: number, to: number, jump: boolean) => {
      if (!enabled) return;
      setPath((current) => follow(current, from, to, jump));
      return progress.current.get(to);
    },
    [enabled],
  );

  const previewProgress = (id: number) =>
    id === index
      ? { reveal, revealStep }
      : (progress.current.get(id) ?? { reveal: false, revealStep: 0 });
  return { enabled, positions, visit, previewProgress, origin: path.at(-1) };
}
