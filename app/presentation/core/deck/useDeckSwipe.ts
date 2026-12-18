import { toggleFigureAnimation } from "../toggleFigureAnimation";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  hasTextSelection,
  slideEdgeNavigationDelayMs,
  slideEdgeNavigationRatio,
  isInteractiveControl,
  type SwipeHint,
} from "./deckShared";
import type { useDeckState } from "./useDeckState";
import type { useDeckNavigation } from "./useDeckNavigation";
import type { getDeckSlides } from "./getDeckSlides";

function hitsText(target: Element, x: number, y: number) {
  if (getComputedStyle(target).userSelect === "none") return false;
  const range = target.ownerDocument.createRange();
  for (const node of target.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    range.selectNodeContents(node);
    // Wrapped lines have separate rectangles. The block's box also includes
    // empty space where the browser would select the nearest unrelated text.
    for (const rect of range.getClientRects()) {
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom)
        return true;
    }
  }
  return false;
}

export function useDeckSwipe({
  pointerStartRef,
  setSwipeHint,
  pendingEdgeNavigationRef,
  stepSlide,
  stageRef,
  annotationTool,
  editMode,
  scratchpadOpen,
  swipeHint,
  hasNextSlide,
  hasPreviousSlide,
}: Pick<
  ReturnType<typeof useDeckState> &
    ReturnType<typeof useDeckNavigation> &
    ReturnType<typeof getDeckSlides>,
  | "pointerStartRef"
  | "setSwipeHint"
  | "pendingEdgeNavigationRef"
  | "stepSlide"
  | "stageRef"
  | "annotationTool"
  | "editMode"
  | "scratchpadOpen"
  | "swipeHint"
  | "hasNextSlide"
  | "hasPreviousSlide"
>) {
  const resetSwipe = () => {
    pointerStartRef.current = null;
    setSwipeHint(null);
  };

  const cancelPendingEdgeNavigation = () => {
    if (pendingEdgeNavigationRef.current === null) return;
    window.clearTimeout(pendingEdgeNavigationRef.current);
    pendingEdgeNavigationRef.current = null;
  };

  const scheduleEdgeNavigation = (direction: -1 | 1) => {
    cancelPendingEdgeNavigation();
    pendingEdgeNavigationRef.current = window.setTimeout(() => {
      pendingEdgeNavigationRef.current = null;
      if (hasTextSelection()) return;
      stepSlide(direction);
    }, slideEdgeNavigationDelayMs);
  };

  const slideEdgeDirection = (clientX: number, clientY: number): -1 | 1 | null => {
    const bounds = stageRef.current?.getBoundingClientRect();
    if (
      !bounds ||
      clientX < bounds.left ||
      clientX > bounds.right ||
      clientY < bounds.top ||
      clientY > bounds.bottom
    )
      return null;
    const horizontalPosition = (clientX - bounds.left) / bounds.width;
    if (horizontalPosition <= slideEdgeNavigationRatio) return -1;
    if (horizontalPosition >= 1 - slideEdgeNavigationRatio) return 1;
    return null;
  };

  const beginSwipe = (event: ReactPointerEvent<HTMLElement>) => {
    cancelPendingEdgeNavigation();
    const isFingerNavigation =
      event.pointerType === "touch" &&
      annotationTool !== "none" &&
      annotationTool !== "shape";
    const canSwipe =
      !editMode &&
      !event.defaultPrevented &&
      (annotationTool === "none" || isFingerNavigation) &&
      (!scratchpadOpen || annotationTool === "none") &&
      !isInteractiveControl(event.target) &&
      (event.pointerType !== "mouse" || event.button === 0);
    if (!canSwipe) {
      resetSwipe();
      return;
    }
    const target = event.target;
    let onText = false;
    if (
      event.pointerType === "mouse" &&
      target instanceof Element &&
      stageRef.current?.contains(target)
    ) {
      onText = hitsText(target, event.clientX, event.clientY);
      if (!onText) {
        window.getSelection()?.removeAllRanges();
        event.preventDefault();
      }
    }
    pointerStartRef.current = {
      x: event.clientX,
      y: event.clientY,
      startedAt: performance.now(),
      pointerId: event.pointerId,
      onText,
    };
    // Keep text presses eligible for taps, but let the browser own the drag.
    if (!onText) event.currentTarget.setPointerCapture(event.pointerId);
  };

  const previewSwipe = (event: ReactPointerEvent<HTMLElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.onText || start.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 28 || Math.abs(deltaX) < Math.abs(deltaY) * 1.2) {
      if (swipeHint !== null) setSwipeHint(null);
      return;
    }
    const nextHint: SwipeHint = deltaX < 0 ? "next" : "previous";
    const directionAvailable = nextHint === "next" ? hasNextSlide : hasPreviousSlide;
    if (swipeHint !== (directionAvailable ? nextHint : null))
      setSwipeHint(directionAvailable ? nextHint : null);
  };

  const finishSwipe = (event: ReactPointerEvent<HTMLElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    const elapsed = Math.max(1, performance.now() - start.startedAt);
    const horizontal = Math.abs(deltaX) > Math.abs(deltaY) * 1.25;
    const intentional = Math.abs(deltaX) > 88 || Math.abs(deltaX) / elapsed > 0.38;
    const isTap = Math.hypot(deltaX, deltaY) <= 16;
    const edgeDirection = isTap
      ? slideEdgeDirection(event.clientX, event.clientY)
      : null;
    resetSwipe();
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (hasTextSelection() || (start.onText && !isTap)) return;
    if (horizontal && Math.abs(deltaX) > 48 && intentional) {
      stepSlide(deltaX < 0 ? 1 : -1);
      return;
    }
    if (isTap && !editMode && annotationTool === "none" && !scratchpadOpen) {
      // Pointer capture routes the eventual click to the shell. Resolve the
      // figure under the tap here, after releasing capture, instead.
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const stage = stageRef.current;
      if (target && stage && toggleFigureAnimation(target, stage)) return;
    }
    if (edgeDirection !== null) scheduleEdgeNavigation(edgeDirection);
  };
  return {
    resetSwipe,
    cancelPendingEdgeNavigation,
    scheduleEdgeNavigation,
    slideEdgeDirection,
    beginSwipe,
    previewSwipe,
    finishSwipe,
  };
}
