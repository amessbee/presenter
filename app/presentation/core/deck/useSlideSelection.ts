import { useEffect, useMemo, useState } from "react";
import type { SlideMeta } from "../types";
import { saveToStorage } from "./safeStorage";

/** Keep exclusions attached to their content when spotlight slides are inserted. */
export function useSlideSelection(deckId: string, slides: readonly SlideMeta[]) {
  const storageKey = `${deckId}-unchecked-slides-v1`;
  const [uncheckedKeys, setUncheckedKeys] = useState<string[]>([]);
  const slideKeys = useMemo(() => {
    const occurrences = new Map<string, number>();
    return slides.map((slide) => {
      const identity = JSON.stringify([
        slide.supplementGroup ?? "",
        slide.exerciseId ?? slide.title,
      ]);
      const occurrence = occurrences.get(identity) ?? 0;
      occurrences.set(identity, occurrence + 1);
      return `${identity}:${occurrence}`;
    });
  }, [slides]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        setUncheckedKeys(
          Array.isArray(saved)
            ? saved.filter((value): value is string => typeof value === "string")
            : [],
        );
      } catch {
        setUncheckedKeys([]);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [storageKey]);

  const uncheckedSlideSet = new Set(
    slideKeys.flatMap((key, index) => (uncheckedKeys.includes(key) ? [index] : [])),
  );
  const setSlidesSelected = (indexes: readonly number[], selected: boolean) => {
    const next = new Set(uncheckedKeys);
    for (const index of indexes) {
      const key = slideKeys[index];
      if (key === undefined) continue;
      if (selected) next.delete(key);
      else next.add(key);
    }
    const keys = [...next];
    setUncheckedKeys(keys);
    try {
      saveToStorage(storageKey, JSON.stringify(keys));
    } catch {
      // Selection still works for this session when browser storage is unavailable.
    }
  };
  return { uncheckedSlideSet, setSlidesSelected };
}
