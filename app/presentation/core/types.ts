import type { AnimationDefinition } from "./AnimationPrintContext";
import type { ReactNode } from "react";
import type { TextAlignmentContent } from "./textAlignment";

export type SlideTransition =
  | "morph"
  | "crossfade"
  | "dissolve"
  | "slide-left"
  | "slide-right"
  | "push-up"
  | "push-down"
  | "zoom-in"
  | "zoom-out"
  | "flip"
  | "cube"
  | "iris"
  | "blur"
  | "cut";

/** The boundary after this slide; also used in reverse for x+1 → x. */
export type SlideBoundaryTransition = {
  effect?: SlideTransition;
  durationMs?: number;
  sharedElements?: string[];
};

export type SlideMeta = TextAlignmentContent & {
  editorStyles?: import("./AuthoredSlideStyle").AuthoredSlideStyles;
  /** Authored PDF snapshots; live navigation remains one slide per entry. */
  animations?: readonly AnimationDefinition[];
  /** A stable, deck-wide identifier opts the lecture into stateful navigation. */
  anchor?: string;
  /** Compact name for related links and the return control. */
  short?: string;
  graphGroup?: string;
  graphTargets?: readonly string[];
  title: string;
  timing: string;
  note: string;
  source?: string;
  label?: string;
  kind?: "exercise" | "activity";
  exerciseId?: string;
  hidden?: boolean;
  handoutHidden?: boolean;
  layout?: string;
  transition?: "default" | "details-reveal";
  transitionToNext?: SlideBoundaryTransition;
  titleFirst?: boolean;
  revealMode?: "solution";
  /**
   * Number of Next presses that reveal parts of this slide, one per press, before
   * moving on. Renderers receive the current `revealStep`; print shows every part.
   */
  revealSteps?: number;
  /** Optional slide bundle that can be included or excluded as a unit. */
  supplementGroup?: string;
  /** Place the optional mathematician spotlight after this authored slide. */
  spotlightAfter?: boolean;
  /**
   * Textbook section shown in the footer from this slide until the next `bookRef`,
   * e.g. "Rosen §9.4 · Transitive Closures, p. 600". An empty string clears it.
   */
  bookRef?: string;
  /** PDF URL, including its one-based #page= target, for this bookRef. */
  bookRefHref?: string;
  /** Additional linked readings for this slide only; never inherited. */
  readingRefs?: readonly { label: string; href: string }[];
};

export type SlideRendererProps = {
  index: number;
  reveal: boolean;
  /**
   * Parts revealed so far on a slide with `revealSteps`. Undefined (print, overview)
   * means every part is shown.
   */
  revealStep?: number;
  /** Display number after optional slides have been composed into the deck. */
  number?: number;
};

export type PresentationDeckProps = {
  deckId: string;
  slides: SlideMeta[];
  renderSlide: (props: SlideRendererProps) => ReactNode;
  excludedSlideGroups?: string[];
  titleSlideOverlay?: ReactNode;
  /** Live navigation on the last included slide; omitted from print and notes. */
  finalSlideOverlay?: ReactNode;
  /** Composed index of this lecture's own title slide. */
  titleSlideIndex?: number;
  printOptions?: readonly ResolvedPrintExclusion[];
};

/** One-based lecture slide numbers, before optional spotlight insertion. */
export type PrintExclusionOption = {
  id: string;
  label: string;
  description?: string;
  slides: (number | { from: number; to: number })[];
  defaultExcluded?: boolean;
  /** Compatibility with an existing PDF URL parameter, if needed. */
  legacyQueryParam?: string;
};

export type LecturePrintOptions = { exclusions?: PrintExclusionOption[] };

/** Validated, deduplicated targets used by the shared player. */
export type ResolvedPrintExclusion = {
  id: string;
  label: string;
  description: string;
  slideIndexes: readonly number[];
  defaultExcluded: boolean;
  legacyQueryParam?: string;
};

export type ThemeName =
  | "atelier"
  | "deep-blue"
  | "spacetime"
  | "sunset"
  | "dawn"
  | "paper"
  | "math";
export type FontTheme = "lecture-sans" | "math-ink";
export type ColorVariety =
  | "native"
  | "accent"
  | "duo"
  | "smart"
  | "vibrant"
  | "spectrum"
  | "prismatic";
