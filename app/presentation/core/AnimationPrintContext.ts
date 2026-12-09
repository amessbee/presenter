"use client";

import { createContext } from "react";

export type AnimationPrintFrame = {
  id: string;
} & (
  | { atMs: number; final?: never; state?: never }
  | { final: true; atMs?: never; state?: never }
  | { state: Record<string, number>; atMs?: never; final?: never }
);

export type AnimationDefinition = {
  id: string;
  durationMs?: number;
  /** Defaults to true. False holds the final state until clicked to replay. */
  loop?: boolean;
  pdf: { count: number; frames: readonly AnimationPrintFrame[] };
};

export type AnimationPrintPage = {
  index: number;
  count: number;
  frames: Record<string, AnimationPrintFrame>;
};

export const AnimationPrintContext = createContext<AnimationPrintPage | null>(null);
