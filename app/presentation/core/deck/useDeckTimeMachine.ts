import { useEffect } from "react";
import type { useDeckState } from "./useDeckState";
import {
  activeAmbientAnimations,
  downloadTimeMachineCsv,
  sameAppearance,
  type TimeMachineAppearance,
  type TimeMachineEvent,
  type TimeMachineEventType,
} from "./timeMachine";

type Fields = Pick<
  ReturnType<typeof useDeckState>,
  | "index"
  | "reveal"
  | "slides"
  | "deckId"
  | "timeMachineActive"
  | "setTimeMachineActive"
  | "timeMachineEventsRef"
  | "setTimeMachineStartedAt"
  | "setTimeMachineEventCount"
  | "theme"
  | "fontTheme"
  | "colorVariety"
  | "doodlesEnabled"
  | "doodleLightness"
  | "doodleSize"
  | "colorsInverted"
  | "frameShadow"
  | "roundedFrame"
  | "animationLevel"
  | "slideFullscreen"
>;

/**
 * Logs a timestamp every time the active slide changes, from wherever the
 * change came from (next/previous, keyboard, or a jump from the overview
 * grid); every time an exercise's answer is revealed or hidden (the R
 * shortcut, or the built-in reveal step on a titled/staged-reveal slide);
 * and every time an appearance setting that changes how a slide actually
 * renders (theme, doodles, frame shadow/rounding, fullscreen, ...) changes.
 * That's enough for a presentation to be replayed later as a slide video
 * that looks like the live one, instead of a screen recording.
 */
export function useDeckTimeMachine(fields: Fields) {
  const {
    index,
    reveal,
    slides,
    deckId,
    timeMachineActive,
    setTimeMachineActive,
    timeMachineEventsRef,
    setTimeMachineStartedAt,
    setTimeMachineEventCount,
  } = fields;
  const appearance = captureAppearance(fields);

  useEffect(() => {
    if (!timeMachineActive) return;
    const events = timeMachineEventsRef.current;
    const last = events.at(-1);
    if (!last) return;
    const indexChanged = last.slideIndex !== index;
    const revealChanged = last.revealed !== reveal;
    const appearanceChanged = !sameAppearance(last, appearance);
    if (!indexChanged && !revealChanged && !appearanceChanged) return;
    const type: TimeMachineEventType = indexChanged
      ? "navigate"
      : revealChanged
        ? "reveal"
        : "appearance";
    events.push(makeEvent(events.length + 1, type, index, slides, reveal, appearance));
    setTimeMachineEventCount(events.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    index,
    reveal,
    appearance.theme,
    appearance.fontTheme,
    appearance.colorVariety,
    appearance.doodlesEnabled,
    appearance.doodleLightness,
    appearance.doodleSize,
    appearance.colorsInverted,
    appearance.frameShadow,
    appearance.roundedFrame,
    appearance.animationLevel,
    appearance.slideFullscreen,
    timeMachineActive,
    slides,
    timeMachineEventsRef,
    setTimeMachineEventCount,
  ]);

  const startTimeMachine = () => {
    const now = Date.now();
    timeMachineEventsRef.current = [
      { ...makeEvent(1, "start", index, slides, reveal, appearance), atMs: now },
    ];
    setTimeMachineStartedAt(now);
    setTimeMachineEventCount(1);
    setTimeMachineActive(true);
  };

  const stopTimeMachine = () => {
    if (!timeMachineActive) return;
    const events = timeMachineEventsRef.current;
    events.push(
      makeEvent(events.length + 1, "stop", index, slides, reveal, appearance),
    );
    setTimeMachineActive(false);
    setTimeMachineStartedAt(null);
    downloadTimeMachineCsv(events, { deckId, totalSlides: slides.length });
  };

  return { startTimeMachine, stopTimeMachine };
}

function captureAppearance(fields: Fields): TimeMachineAppearance {
  return {
    theme: fields.theme,
    fontTheme: fields.fontTheme,
    colorVariety: fields.colorVariety,
    doodlesEnabled: fields.doodlesEnabled,
    doodleLightness: fields.doodleLightness,
    doodleSize: fields.doodleSize,
    colorsInverted: fields.colorsInverted,
    frameShadow: fields.frameShadow,
    roundedFrame: fields.roundedFrame,
    animationLevel: fields.animationLevel,
    slideFullscreen: fields.slideFullscreen,
  };
}

function makeEvent(
  seq: number,
  type: TimeMachineEventType,
  index: number,
  slides: Fields["slides"],
  reveal: boolean,
  appearance: TimeMachineAppearance,
): TimeMachineEvent {
  const slide = slides[index];
  return {
    seq,
    type,
    atMs: Date.now(),
    slideIndex: index,
    slideNumber: index + 1,
    slideTitle: slide?.title ?? "",
    layout: slide?.layout ?? "",
    revealed: reveal,
    activeAnimations: activeAmbientAnimations(),
    ...appearance,
  };
}
