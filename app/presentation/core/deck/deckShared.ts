import type { ShapeKind, ShapePoint } from "../annotationShapes";
import type { SlideTransition, PresentationDeckProps } from "../types";
import { editableSelector } from "../theme";

export type SlideEdits = Record<string, Record<string, string>>;

export type AnnotationTool = "none" | "pen" | "highlighter" | "blackout" | "shape";

export type AnnotationStroke = {
  id: number;
  tool: Exclude<AnnotationTool, "none">;
  color: string;
  width: number;
  points: [number, number][];
  shape?: ShapeKind;
  rotation?: number;
  angle?: number;
  fill?: string;
};

export type SlideAnnotations = Record<string, AnnotationStroke[]>;

export type ScratchpadTableSize = {
  rows: number;
  columns: number;
  visible: boolean;
};

export type ScratchpadTables = Record<string, ScratchpadTableSize>;

export type PdfRange = { from: number; to: number };

export const slideTransitions: {
  id: SlideTransition;
  label: string;
  description: string;
}[] = [
  { id: "morph", label: "Slow morph", description: "Blur and reshape" },
  { id: "crossfade", label: "Crossfade", description: "Quiet blend" },
  { id: "dissolve", label: "Dissolve", description: "Soft diffusion" },
  { id: "slide-left", label: "Slide left", description: "Glide forward" },
  { id: "slide-right", label: "Slide right", description: "Glide backward" },
  { id: "push-up", label: "Push up", description: "Vertical lift" },
  { id: "push-down", label: "Push down", description: "Vertical drop" },
  { id: "zoom-in", label: "Zoom in", description: "Move closer" },
  { id: "zoom-out", label: "Zoom out", description: "Pull away" },
  { id: "flip", label: "Flip", description: "Turn the page" },
  { id: "cube", label: "Cube", description: "Rotate the room" },
  { id: "iris", label: "Iris", description: "Circular reveal" },
  { id: "blur", label: "Blur", description: "Focus shift" },
  { id: "cut", label: "Cut", description: "No transition" },
];

export const animationLabels = ["Off", "Calm", "Balanced", "Playful"] as const;

export const animationDescriptions = [
  "No motion.",
  "Simple fades for titles and key text.",
  "Staggered reveals, image drift, and graph drawing.",
  "Breathing text, moving diagrams, pulsing nodes, and animated graph builds.",
] as const;

export const defaultTimerSeconds = 10 * 60;

export const defaultSlideTransition: SlideTransition = "slide-left";

export const slideEdgeNavigationRatio = 0.2;

export const slideEdgeNavigationDelayMs = 500;

export const actionItemsAnnotationKey = "__action-items__";

export const scratchpadAnnotationPrefix = "__blank-notes__";

export const defaultScratchpadTable: ScratchpadTableSize = {
  rows: 4,
  columns: 8,
  visible: false,
};

export type SwipeStart = {
  onText: boolean;
  x: number;
  y: number;
  startedAt: number;
  pointerId: number;
};

export type SwipeHint = "previous" | "next" | null;

export type PendingStroke = {
  id: number;
  slideKey: string;
  points: [number, number][];
  replacePoints?: boolean;
  angle?: number;
};

export type ShapeGesture = {
  id: number;
  slideKey: string;
  kind: ShapeKind;
  mode: "draw" | "move" | "resize" | "rotate";
  handle: number;
  start: ShapePoint;
  original: ShapePoint[];
  latest: ShapePoint[];
  originalAngle: number;
  latestAngle: number;
};

export type InkTap = { id: number; slideKey: string; point: ShapePoint };

export function editableTextNodes(root: HTMLElement) {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>(editableSelector)).filter(
    // Browser formatting and pasted markup must not introduce new edit positions.
    (node) =>
      !node.closest(".katex") && !node.parentElement?.closest("[data-edit-index]"),
  );
  const blocks = nodes.filter(
    (node) => !nodes.some((other) => other !== node && node.contains(other)),
  );
  // Standalone formulas also need an editor, without splitting mixed prose blocks.
  return [
    ...blocks,
    ...Array.from(root.querySelectorAll<HTMLElement>(".math-inline")).filter(
      (math) => !blocks.some((block) => block.contains(math)),
    ),
  ];
}

export function isInteractiveControl(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      "button,input,textarea,select,label,a,summary,[role='button'],[contenteditable='true'],video[controls],audio[controls],[draggable='true']",
    )
  )
    return true;
  const presentationUi = target.closest("aside,nav,[role='dialog']");
  return Boolean(presentationUi && !presentationUi.closest(".slide"));
}

export function hasTextSelection() {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && selection.toString().trim());
}

export function getIncludedSlideIndexes(
  slides: PresentationDeckProps["slides"],
  hiddenSlideIndexes: number[],
  includeHiddenSlides: boolean,
  excludedSlideGroups: string[] = [],
) {
  const hiddenSlideSet = new Set(hiddenSlideIndexes);
  const excludedGroups = new Set(excludedSlideGroups);
  return slides.flatMap((slide, slideIndex) => {
    if (slide.supplementGroup && excludedGroups.has(slide.supplementGroup)) return [];
    return includeHiddenSlides || !hiddenSlideSet.has(slideIndex) ? [slideIndex] : [];
  });
}

export function nearestSlideIndex(indexes: number[], current: number) {
  return (
    indexes.find((slideIndex) => slideIndex > current) ??
    [...indexes].reverse().find((slideIndex) => slideIndex < current) ??
    indexes[0]
  );
}

// Per-deck localStorage entries that hold presenter-made content: pen and
// highlighter strokes, shapes, blackout masks, text edits, extra notes pages,
// and scratchpad tables. Appearance preferences are left alone.
const savedContentSuffixes = [
  "-annotations-v1",
  "-slide-edits-v1",
  "-notes-pages-v1",
  "-scratchpad-tables-v1",
];

export function clearSavedDeckContent() {
  const message =
    "Erase all saved pen writing, highlights, shapes, notes pages, and slide " +
    "text edits for every lecture in this browser? This cannot be undone.";
  if (!window.confirm(message)) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && savedContentSuffixes.some((suffix) => key.endsWith(suffix)))
        keys.push(key);
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Storage may be unavailable (private mode); reloading still resets state.
  }
  window.location.hash = "";
  window.location.reload();
}
