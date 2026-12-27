import { useEffect, useState } from "react";
import {
  activateControlShortcut,
  matchesShortcut,
  controlShortcuts,
  extraShortcuts,
} from "../keyboardShortcuts";
import type { useDeckState } from "./useDeckState";
import type { useDeckNavigation } from "./useDeckNavigation";
import type { getDeckSlides } from "./getDeckSlides";
import type { useCourseFeedback } from "./useCourseFeedback";

export function useDeckKeyboard({
  printMode,
  stageRef,
  scratchpadOpenRef,
  setOverviewOpen,
  setHelpOpen,
  setNotesOpen,
  setThemeOpen,
  setTransitionOpen,
  setPdfPanelOpen,
  setTimerOpen,
  actionItemsOpenRef,
  setActionItemsOpen,
  setEditMode,
  setEditToolsOpen,
  setAnnotationTool,
  go,
  liveGraph,
  presentationPages,
  slides,
  setReveal,
  feedbackOpen,
  toggleFeedback,
  closeFeedback,
}: Pick<
  ReturnType<typeof useDeckState> &
    ReturnType<typeof useDeckNavigation> &
    ReturnType<typeof getDeckSlides> &
    ReturnType<typeof useCourseFeedback>,
  | "printMode"
  | "stageRef"
  | "scratchpadOpenRef"
  | "setOverviewOpen"
  | "setHelpOpen"
  | "setNotesOpen"
  | "setThemeOpen"
  | "setTransitionOpen"
  | "setPdfPanelOpen"
  | "setTimerOpen"
  | "actionItemsOpenRef"
  | "setActionItemsOpen"
  | "setEditMode"
  | "setEditToolsOpen"
  | "setAnnotationTool"
  | "go"
  | "liveGraph"
  | "presentationPages"
  | "slides"
  | "setReveal"
  | "feedbackOpen"
  | "toggleFeedback"
  | "closeFeedback"
>) {
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        printMode ||
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      const root = stageRef.current?.closest<HTMLElement>(
        ".presentation-shell",
      );
      if (!root) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      // Embedded media and its supplemental controls keep their own shortcuts.
      if (
        target?.closest("[data-slide-interactive]") &&
        !target.closest("[data-graph-link]")
      )
        return;
      if (event.key === "Escape" && target?.closest(".presentation-timer")) {
        activateControlShortcut(root, event);
        return;
      }
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select, [role=textbox]")
      ) {
        if (event.key === "Escape") target.blur();
        return;
      }
      if (
        target?.closest("button") &&
        [" ", "Enter"].includes(event.key) &&
        !event.shiftKey
      )
        return;
      if (feedbackOpen) {
        // The feedback slide covers the deck. Leave the slide beneath it unchanged:
        // only its own key, Escape, fullscreen, and fill window act while it is open.
        if (
          matchesShortcut(event, extraShortcuts.feedback.keys) ||
          matchesShortcut(event, extraShortcuts.close.keys)
        ) {
          event.preventDefault();
          if (!event.repeat) closeFeedback();
        } else if (
          matchesShortcut(event, controlShortcuts.fullscreen.keys) ||
          matchesShortcut(event, controlShortcuts.fillWindow.keys)
        ) {
          activateControlShortcut(root, event);
        }
        return;
      }
      // Open panels claim their own digit keys first, such as timer presets.
      if (activateControlShortcut(root, event) || event.repeat) return;
      if (matchesShortcut(event, extraShortcuts.returnToOrigin.keys)) {
        if (
          liveGraph?.origin === undefined ||
          scratchpadOpenRef.current ||
          actionItemsOpenRef.current ||
          root.matches(".edit-mode, .annotating") ||
          root.querySelector("[role=dialog], .theme-panel")
        )
          return;
        event.preventDefault();
        go(liveGraph.origin);
        return;
      }
      if (matchesShortcut(event, extraShortcuts.feedback.keys)) {
        event.preventDefault();
        toggleFeedback();
        return;
      }
      if (matchesShortcut(event, extraShortcuts.close.keys)) {
        event.preventDefault();
        setOverviewOpen(false);
        setHelpOpen(false);
        setNotesOpen(false);
        setThemeOpen(false);
        setTransitionOpen(false);
        setPdfPanelOpen(false);
        setTimerOpen(false);
        actionItemsOpenRef.current = false;
        setActionItemsOpen(false);
        setEditMode(false);
        setEditToolsOpen(false);
        setAnnotationTool("none");
      } else {
        if (matchesShortcut(event, extraShortcuts.last.keys)) {
          event.preventDefault();
          const last = presentationPages.at(-1);
          if (last) go(last.index, last.notesKey);
        } else if (
          !scratchpadOpenRef.current &&
          matchesShortcut(event, extraShortcuts.reveal.keys)
        ) {
          event.preventDefault();
          setReveal((value) => !value);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    actionItemsOpenRef,
    closeFeedback,
    feedbackOpen,
    toggleFeedback,
    presentationPages,
    liveGraph,
    go,
    printMode,
    scratchpadOpenRef,
    setActionItemsOpen,
    setAnnotationTool,
    setEditMode,
    setEditToolsOpen,
    setHelpOpen,
    setNotesOpen,
    setOverviewOpen,
    setPdfPanelOpen,
    setReveal,
    setThemeOpen,
    setTimerOpen,
    setTransitionOpen,
    slides.length,
    stageRef,
  ]);
  return { mapOpen, setMapOpen };
}
