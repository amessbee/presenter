export type TimeMachineEventType =
  | "start"
  | "navigate"
  | "reveal"
  | "appearance"
  | "stop";

/** The subset of appearance preferences that change how a slide actually renders. */
export type TimeMachineAppearance = {
  theme: string;
  fontTheme: string;
  colorVariety: string;
  doodlesEnabled: boolean;
  doodleLightness: number;
  doodleSize: number;
  colorsInverted: boolean;
  frameShadow: boolean;
  roundedFrame: boolean;
  animationLevel: number;
  slideFullscreen: boolean;
};

export type TimeMachineEvent = TimeMachineAppearance & {
  seq: number;
  type: TimeMachineEventType;
  atMs: number;
  slideIndex: number;
  slideNumber: number;
  slideTitle: string;
  layout: string;
  /** Whether an exercise's answer was showing at this point. */
  revealed: boolean;
  /** Comma-joined CSS animation-names of the ambient loops running right now. */
  activeAnimations: string;
};

/**
 * Names the ambient (infinitely-looping) CSS animations currently playing
 * within the slide itself, e.g. a divider's background drift or a doodle's
 * bob -- as opposed to a one-shot entrance animation (finite iterations,
 * excluded) or presenter-only chrome outside .stage, such as the recording
 * indicator (excluded by scope). Reads the real, live DOM via the Web
 * Animations API, so it stays correct without hand-maintaining a catalog of
 * which layout animates what.
 */
export function activeAmbientAnimations(): string {
  const stage =
    typeof document === "undefined" ? null : document.querySelector(".stage");
  if (!stage?.getAnimations) return "";
  const names = new Set<string>();
  for (const animation of stage.getAnimations({ subtree: true })) {
    if (animation.playState !== "running") continue;
    const timing = animation.effect?.getComputedTiming();
    if (!timing || timing.iterations !== Infinity) continue;
    const name =
      "animationName" in animation
        ? (animation as unknown as { animationName: string }).animationName
        : "";
    if (name) names.add(name);
  }
  return [...names].sort().join(",");
}

export const appearanceKeys = [
  "theme",
  "fontTheme",
  "colorVariety",
  "doodlesEnabled",
  "doodleLightness",
  "doodleSize",
  "colorsInverted",
  "frameShadow",
  "roundedFrame",
  "animationLevel",
  "slideFullscreen",
] as const satisfies readonly (keyof TimeMachineAppearance)[];

export function sameAppearance(a: TimeMachineAppearance, b: TimeMachineAppearance) {
  return appearanceKeys.every((key) => a[key] === b[key]);
}

/** Pulls "07" out of a deckId like "discrete-math-lecture-07-v1". */
export function lectureNumberFromDeckId(deckId: string) {
  return deckId.match(/lecture-(\d+)/)?.[1] ?? "";
}

function csvField(value: string | number | boolean) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const csvColumns = [
  "seq",
  "event",
  "timestamp_iso",
  "elapsed_seconds",
  "slide_index",
  "slide_number",
  "slide_title",
  "layout",
  "revealed",
  "active_animations",
  "theme",
  "font_theme",
  "color_variety",
  "doodles_enabled",
  "doodle_lightness",
  "doodle_size",
  "colors_inverted",
  "frame_shadow",
  "rounded_frame",
  "animation_level",
  "slide_fullscreen",
  "deck_id",
  "lecture_number",
  "total_slides",
] as const;

export function buildTimeMachineCsv(
  events: TimeMachineEvent[],
  meta: { deckId: string; totalSlides: number },
) {
  const startMs = events[0]?.atMs ?? Date.now();
  const lectureNumber = lectureNumberFromDeckId(meta.deckId);
  const rows = events.map((event) =>
    [
      event.seq,
      event.type,
      new Date(event.atMs).toISOString(),
      ((event.atMs - startMs) / 1000).toFixed(2),
      event.slideIndex,
      event.slideNumber,
      event.slideTitle,
      event.layout,
      event.revealed,
      event.activeAnimations,
      event.theme,
      event.fontTheme,
      event.colorVariety,
      event.doodlesEnabled,
      event.doodleLightness,
      event.doodleSize,
      event.colorsInverted,
      event.frameShadow,
      event.roundedFrame,
      event.animationLevel,
      event.slideFullscreen,
      meta.deckId,
      lectureNumber,
      meta.totalSlides,
    ]
      .map(csvField)
      .join(","),
  );
  return [csvColumns.join(","), ...rows].join("\n") + "\n";
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function downloadTimeMachineCsv(
  events: TimeMachineEvent[],
  meta: { deckId: string; totalSlides: number },
) {
  const lectureNumber = lectureNumberFromDeckId(meta.deckId);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `timemachine-${lectureNumber || meta.deckId}-${stamp}.csv`;
  triggerDownload(
    filename,
    buildTimeMachineCsv(events, meta),
    "text/csv;charset=utf-8",
  );
}
