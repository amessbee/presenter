"use client";

import { createContext, useContext, type ComponentProps } from "react";
import { formatExerciseLabel } from "./exerciseNumbers";
import type { SlideMeta } from "./types";

export const ExerciseNumberContext = createContext<number | undefined>(undefined);
export const ExampleLabelContext = createContext<string | undefined>(undefined);

export function useIsExercise(kind: SlideMeta["kind"]) {
  const exampleLabel = useContext(ExampleLabelContext);
  return kind === "exercise" && !exampleLabel;
}

/** Keep each layout's typography while deriving its exercise label from visibility. */
export function ExerciseKicker({ children, ...props }: ComponentProps<"p">) {
  const number = useContext(ExerciseNumberContext);
  const exampleLabel = useContext(ExampleLabelContext);
  return (
    <p {...props}>
      {exampleLabel && typeof children === "string"
        ? /^exercise(?:\s+\d+)?/i.test(children)
          ? children
              .replace(/^exercise(?:\s+\d+)?/i, exampleLabel)
              .replace(/\s*·\s*$/, "")
          : exampleLabel
        : number === undefined || typeof children !== "string"
          ? children
          : formatExerciseLabel(children, number)}
    </p>
  );
}
