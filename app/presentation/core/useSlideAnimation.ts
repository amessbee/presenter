import { useContext, useEffect, useRef, type RefObject } from "react";
import { animationLoopOpacity } from "./animationLoop.mjs";
import { createAnimationTextTransitions } from "./animationTextTransitions";
import { createAnimationMorph } from "./animationMorph";
import {
  animationTransitionMenu,
  type AnimationTransition,
} from "./animationTransitionMenu";
import { toggleFigureAnimation } from "./toggleFigureAnimation";

import {
  AnimationPrintContext,
  type AnimationDefinition,
} from "./AnimationPrintContext";

/** Animate only in the visible stage, respecting the deck's motion settings. */
export function useSlideAnimation<T extends HTMLElement | SVGElement>(
  ref: RefObject<T | null>,
  drawFrame: (elapsedMs: number) => void,
  drawStill: () => void,
  animation?: AnimationDefinition,
) {
  // React Activity disconnects effects when a graph slide is parked. Keep the
  // playback clock on the component, so time spent away never advances it.
  const playback = useRef<{
    id?: string;
    elapsed: number;
    paused: boolean;
    completed: boolean;
    speed: number;
    looping: boolean;
  } | null>(null);
  const printPage = useContext(AnimationPrintContext);
  const printFrame = animation ? printPage?.frames[animation.id] : undefined;
  const loop = animation?.loop ?? true;
  const durationMs = animation?.durationMs;
  const animationId = animation?.id;
  useEffect(() => {
    const element = ref.current;
    const fades = durationMs !== undefined;
    const originalOpacity = element?.style.opacity ?? "";
    const shell = element?.closest<HTMLElement>(".presentation-shell");
    const textTransitions =
      !printPage && shell && element?.closest(".stage")
        ? createAnimationTextTransitions(element)
        : undefined;
    let transition: AnimationTransition = "fade";
    let looping = loop;
    let morph: ReturnType<typeof createAnimationMorph> | undefined;
    let morphCycle = -1;
    const finishMorph = () => {
      morph?.(1);
      morph = undefined;
      element?.removeAttribute("data-animation-loop-transition");
    };
    const opacity = (value: number) => {
      if (element && fades) element.style.opacity = String(value);
    };
    const still = () => {
      finishMorph();
      textTransitions?.reset();
      drawStill();
      opacity(1);
    };
    const animate = (time: number) => {
      const phase = durationMs ? time % durationMs : 0;
      const transitionMs = Math.min(1200, (durationMs ?? 4800) / 4);
      // Adopt a new choice while fully visible, never halfway through a reset.
      if (
        durationMs &&
        phase >= transitionMs &&
        phase < durationMs - transitionMs
      ) {
        transition = menu?.mode() ?? "fade";
      }
      if (transition === "morph" && durationMs && looping && element) {
        opacity(1);
        const cycle = Math.floor(time / durationMs);
        if (phase >= durationMs - transitionMs) {
          if (!morph || morphCycle !== cycle) {
            finishMorph();
            textTransitions?.reset();
            morph = createAnimationMorph(
              element,
              drawFrame,
              durationMs - transitionMs,
            );
            morphCycle = cycle;
          }
          morph((phase - durationMs + transitionMs) / transitionMs);
          element.dataset.animationLoopTransition = "morph";
          return;
        }
      }
      finishMorph();
      textTransitions?.before();
      drawFrame(time);
      const visibility =
        looping && transition === "morph"
          ? 1
          : animationLoopOpacity(time, durationMs, looping);
      textTransitions?.after(time, visibility < 0.01);
      opacity(visibility);
    };
    const restoreOpacity = () => {
      if (element && fades) element.style.opacity = originalOpacity;
    };
    if (printPage) {
      if (printFrame?.state) {
        throw new Error(
          "Interactive PDF states must be rendered from AnimationPrintContext.",
        );
      }
      if (printFrame && "atMs" in printFrame && printFrame.atMs !== undefined) {
        drawFrame(printFrame.atMs);
      } else drawStill();
      opacity(1);
      element?.setAttribute(
        "data-animation-print-frame",
        printFrame?.id ?? "final",
      );
      return restoreOpacity;
    }
    still();
    if (!element?.closest(".stage")) return restoreOpacity;
    if (!shell) return restoreOpacity;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const print = window.matchMedia("print");
    let visible = false;
    let running = false;
    let frame = 0;
    let previousTime: number | undefined;
    const saved =
      playback.current?.id === animationId ? playback.current : null;
    let elapsed = saved?.elapsed ?? 0;
    let paused = saved?.paused ?? false;
    let completed = saved?.completed ?? false;
    let speed = saved?.speed ?? 1;
    if (saved) looping = saved.looping;
    if (paused) element.setAttribute("data-animation-paused", "true");
    if (completed) element.setAttribute("data-animation-complete", "true");
    const originalRates = new Map<Animation, number>();
    element.setAttribute("data-slide-animation", "");
    element.dataset.animationSpeed = String(speed);
    element.dataset.animationLooping = String(looping);
    const staticMode = () =>
      reducedMotion.matches ||
      print.matches ||
      shell.dataset.printMode === "true" ||
      Number(shell.dataset.animationLevel ?? 2) < 2;
    const applySpeed = () => {
      for (const animation of element.getAnimations({ subtree: true })) {
        if (!originalRates.has(animation))
          originalRates.set(animation, animation.playbackRate);
        animation.updatePlaybackRate(originalRates.get(animation)! * speed);
      }
    };

    const tick = (time: number) => {
      if (previousTime !== undefined) elapsed += (time - previousTime) * speed;
      previousTime = time;
      if (!looping && durationMs !== undefined && elapsed >= durationMs) {
        elapsed = durationMs;
        completed = true;
        running = false;
        previousTime = undefined;
        still();
        element.setAttribute("data-animation-complete", "true");
        menu?.refresh();
        return;
      }
      animate(elapsed);
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      const motionDisabled = staticMode();
      const nextRunning =
        visible && !document.hidden && !motionDisabled && !paused && !completed;
      if (nextRunning !== running) {
        running = nextRunning;
        cancelAnimationFrame(frame);
        previousTime = undefined;
        if (running) frame = requestAnimationFrame(tick);
      }
      if (motionDisabled) {
        elapsed = 0;
        completed = false;
        element.removeAttribute("data-animation-complete");
        still();
      }
      applySpeed();
      menu?.refresh();
    };
    const pause = (event: Event) => {
      paused = Boolean((event as CustomEvent<boolean>).detail);
      if (completed && !paused) {
        elapsed = 0;
        completed = false;
        previousTime = undefined;
        element.removeAttribute("data-animation-complete");
        animate(0);
      }
      update();
    };
    element.addEventListener("slide-animation-pause", pause);
    const togglePlayback = () => {
      if (!staticMode())
        toggleFigureAnimation(element, element.closest<HTMLElement>(".stage")!);
    };
    const restart = () => {
      if (staticMode()) return;
      if (paused || completed) togglePlayback();
      finishMorph();
      textTransitions?.reset();
      elapsed = 0;
      previousTime = undefined;
      completed = false;
      element.removeAttribute("data-animation-complete");
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.currentTime = 0;
      }
      transition = menu?.mode() ?? "fade";
      animate(0);
      update();
    };
    const menu = animationId
      ? animationTransitionMenu(element, animationId, {
          canLoop: durationMs !== undefined,
          state: () => ({
            paused,
            completed,
            speed,
            looping,
            motionEnabled: !staticMode(),
          }),
          togglePlayback,
          restart,
          setSpeed: (value) => {
            speed = value;
            previousTime = undefined;
            element.dataset.animationSpeed = String(speed);
            applySpeed();
          },
          setLoop: (value) => {
            if (looping && !value && durationMs && elapsed >= durationMs) {
              // Finish the current cycle when repetition is switched off.
              elapsed %= durationMs;
              previousTime = undefined;
              textTransitions?.reset();
            }
            looping = value;
            element.dataset.animationLooping = String(looping);
            if (looping && completed) restart();
          },
        })
      : undefined;
    transition = menu?.mode() ?? "fade";
    if (saved && !completed && !staticMode()) animate(elapsed);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const settings = new MutationObserver(update);
    visibility.observe(element);
    settings.observe(shell, {
      attributes: true,
      attributeFilter: ["data-animation-level", "data-print-mode"],
    });
    document.addEventListener("visibilitychange", update);
    reducedMotion.addEventListener("change", update);
    print.addEventListener("change", update);
    return () => {
      playback.current = {
        id: animationId,
        elapsed,
        paused,
        completed,
        speed,
        looping,
      };
      cancelAnimationFrame(frame);
      element.removeEventListener("slide-animation-pause", pause);
      element.removeAttribute("data-slide-animation");
      element.removeAttribute("data-animation-paused");
      element.removeAttribute("data-animation-complete");
      element.removeAttribute("data-animation-speed");
      element.removeAttribute("data-animation-looping");
      visibility.disconnect();
      settings.disconnect();
      document.removeEventListener("visibilitychange", update);
      reducedMotion.removeEventListener("change", update);
      print.removeEventListener("change", update);
      finishMorph();
      menu?.dispose();
      for (const [animation, rate] of originalRates)
        animation.updatePlaybackRate(rate);
      textTransitions?.dispose();
      restoreOpacity();
    };
  }, [
    ref,
    drawFrame,
    drawStill,
    printPage,
    printFrame,
    loop,
    durationMs,
    animationId,
  ]);
}
