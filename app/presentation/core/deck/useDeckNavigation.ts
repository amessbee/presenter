import { useCallback, useEffect } from "react";
import { useSlideGraph } from "./useSlideGraph";
import {
  resolveSlideTransition,
  startSlideTransition,
} from "../slideTransitions";
import { flushSync } from "react-dom";
import { pickActionItems } from "../../layouts/ActionItemsSlide";
import {
  nearestSlideIndex,
  actionItemsAnnotationKey,
  getIncludedSlideIndexes,
} from "./deckShared";
import type { useDeckState } from "./useDeckState";
import type { getDeckSlides } from "./getDeckSlides";
import { saveAnnotations, saveToStorage } from "./safeStorage";

export function useDeckNavigation({
  pendingEdgeNavigationRef,
  slides,
  indexRef,
  slideTransitionRef,
  actionItemsOpenRef,
  scratchpadOpenRef,
  scratchpadOpen,
  activeViewTransitionRef,
  setActionItemsOpen,
  setEditMode,
  setEditToolsOpen,
  setScratchpadOpen,
  setAnnotationTool,
  setIndex,
  setSelectedShapeId,
  setReveal,
  setRevealStep,
  animationLevelRef,
  stageRef,
  stagedReveal,
  revealSteps,
  reveal,
  revealStep,
  previousPage,
  nextPage,
  activeNotesKey,
  notesPageList,
  setActiveNotesKey,
  updateNotesPages,
  skipExerciseTarget,
  index,
  exerciseOnly,
  setExerciseOnly,
  exerciseSlidesHidden,
  exerciseSlideIndexes,
  includedSlideIndexes,
  setExerciseSlidesHidden,
  exerciseSlidesHiddenKey,
  setOverviewOpen,
  setNotesOpen,
  setThemeOpen,
  setTransitionOpen,
  setPdfPanelOpen,
  actionItemsOpen,
  setActionItems,
  setAnnotations,
  annotationsKey,
  setTimerOpen,
  setSwipeHint,
  lectureSlideIndexes,
  hiddenSlideSet,
  uncheckedSlideSet,
  hiddenSlideIndexes,
  setHiddenSlideIndexes,
  hiddenSlidesKey,
  includeHiddenSlides,
  excludedSlideGroups,
  setIncludeHiddenSlides,
  includeHiddenSlidesKey,
}: Pick<
  ReturnType<typeof useDeckState> & ReturnType<typeof getDeckSlides>,
  | "pendingEdgeNavigationRef"
  | "slides"
  | "indexRef"
  | "slideTransitionRef"
  | "actionItemsOpenRef"
  | "scratchpadOpenRef"
  | "scratchpadOpen"
  | "activeViewTransitionRef"
  | "setActionItemsOpen"
  | "setEditMode"
  | "setEditToolsOpen"
  | "setScratchpadOpen"
  | "setAnnotationTool"
  | "setIndex"
  | "setSelectedShapeId"
  | "setReveal"
  | "setRevealStep"
  | "animationLevelRef"
  | "stageRef"
  | "stagedReveal"
  | "revealSteps"
  | "reveal"
  | "revealStep"
  | "previousPage"
  | "nextPage"
  | "activeNotesKey"
  | "notesPageList"
  | "setActiveNotesKey"
  | "updateNotesPages"
  | "skipExerciseTarget"
  | "index"
  | "exerciseOnly"
  | "setExerciseOnly"
  | "exerciseSlidesHidden"
  | "exerciseSlideIndexes"
  | "includedSlideIndexes"
  | "setExerciseSlidesHidden"
  | "exerciseSlidesHiddenKey"
  | "setOverviewOpen"
  | "setNotesOpen"
  | "setThemeOpen"
  | "setTransitionOpen"
  | "setPdfPanelOpen"
  | "actionItemsOpen"
  | "setActionItems"
  | "setAnnotations"
  | "annotationsKey"
  | "setTimerOpen"
  | "setSwipeHint"
  | "lectureSlideIndexes"
  | "hiddenSlideSet"
  | "uncheckedSlideSet"
  | "hiddenSlideIndexes"
  | "setHiddenSlideIndexes"
  | "hiddenSlidesKey"
  | "includeHiddenSlides"
  | "excludedSlideGroups"
  | "setIncludeHiddenSlides"
  | "includeHiddenSlidesKey"
>) {
  const {
    enabled: graphEnabled,
    positions,
    previewProgress,
    origin,
    visit,
  } = useSlideGraph(
    slides,
    index,
    reveal,
    revealStep,
    !scratchpadOpen && !actionItemsOpen,
  );
  const go = useCallback(
    (
      next: number,
      notesKey: string | null = null,
      editNotes = false,
      jump = false,
    ) => {
      if (pendingEdgeNavigationRef.current !== null) {
        window.clearTimeout(pendingEdgeNavigationRef.current);
        pendingEdgeNavigationRef.current = null;
      }
      const safe = Math.max(0, Math.min(slides.length - 1, next));
      const from = indexRef.current;
      const boundary = resolveSlideTransition(
        slides,
        from,
        safe,
        slideTransitionRef.current,
      );
      const isSlideView =
        !actionItemsOpenRef.current && !scratchpadOpenRef.current;
      activeViewTransitionRef.current?.cancel();
      activeViewTransitionRef.current = null;
      const commit = () => {
        indexRef.current = safe;
        flushSync(() => {
          if (actionItemsOpenRef.current) {
            actionItemsOpenRef.current = false;
            setActionItemsOpen(false);
            setEditMode(false);
          }
          const leavingNotes = scratchpadOpenRef.current;
          scratchpadOpenRef.current = notesKey !== null;
          setScratchpadOpen(notesKey !== null);
          setActiveNotesKey(notesKey);
          if (notesKey !== null || leavingNotes) {
            setEditMode(false);
            setAnnotationTool(editNotes ? "pen" : "none");
            setEditToolsOpen(false);
          }
          setIndex(safe);
          setSelectedShapeId(null);
          const saved =
            notesKey === null
              ? visit(from, safe, jump && isSlideView)
              : undefined;
          setReveal(saved?.reveal ?? false);
          setRevealStep(
            Math.min(saved?.revealStep ?? 0, slides[safe].revealSteps ?? 0),
          );
        });
        window.history.replaceState(
          null,
          "",
          `#slide-${safe + 1}${notesKey ? `-notes-${notesKey}` : ""}`,
        );
      };
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (
        safe === from ||
        boundary.effect === "cut" ||
        animationLevelRef.current === 0 ||
        prefersReducedMotion ||
        !document.startViewTransition ||
        !stageRef.current
      ) {
        commit();
        return;
      }

      activeViewTransitionRef.current = startSlideTransition({
        root: stageRef.current,
        boundary: {
          ...boundary,
          sharedElements: isSlideView ? boundary.sharedElements : [],
        },
        update: commit,
      });
    },
    [
      actionItemsOpenRef,
      activeViewTransitionRef,
      animationLevelRef,
      indexRef,
      pendingEdgeNavigationRef,
      scratchpadOpenRef,
      setActionItemsOpen,
      setAnnotationTool,
      setEditMode,
      setIndex,
      setReveal,
      setRevealStep,
      setScratchpadOpen,
      setActiveNotesKey,
      setEditToolsOpen,
      setSelectedShapeId,
      slideTransitionRef,
      visit,
      slides,
      stageRef,
    ],
  );

  useEffect(
    () => () => activeViewTransitionRef.current?.cancel(),
    [activeViewTransitionRef],
  );

  const openNotesPage = useCallback(
    (slideIndex: number, key = String(slideIndex + 1), edit = false) => {
      updateNotesPages([key]);
      setOverviewOpen(false);
      setNotesOpen(false);
      setThemeOpen(false);
      setTransitionOpen(false);
      setPdfPanelOpen(false);
      setTimerOpen(false);
      setEditMode(false);
      setSwipeHint(null);
      go(slideIndex, key, edit);
    },
    [
      go,
      updateNotesPages,
      setOverviewOpen,
      setNotesOpen,
      setThemeOpen,
      setTransitionOpen,
      setPdfPanelOpen,
      setTimerOpen,
      setEditMode,
      setSwipeHint,
    ],
  );

  const addNotesPage = () => {
    const hasNotes = notesPageList.some((page) => page.sourceIndex === index);
    const key = hasNotes
      ? `${index + 1}.${crypto.randomUUID()}`
      : String(index + 1);
    updateNotesPages(
      [key],
      true,
      scratchpadOpenRef.current ? activeNotesKey : null,
    );
    openNotesPage(index, key, true);
  };

  const stepSlide = useCallback(
    (direction: -1 | 1) => {
      if (stagedReveal && (direction === 1 ? !reveal : reveal)) {
        setReveal(direction === 1);
        return;
      }
      if (direction === 1 ? revealStep < revealSteps : revealStep > 0) {
        setRevealStep(revealStep + direction);
        return;
      }
      const target = direction === 1 ? nextPage : previousPage;
      if (target) go(target.index, target.notesKey);
    },
    [
      go,
      nextPage,
      previousPage,
      reveal,
      revealStep,
      revealSteps,
      setReveal,
      setRevealStep,
      stagedReveal,
    ],
  );

  const toggleExerciseOnly = useCallback(() => {
    if (exerciseOnly) {
      setExerciseOnly(false);
      return;
    }
    if (exerciseSlidesHidden || exerciseSlideIndexes.length === 0) return;
    const target =
      exerciseSlideIndexes.find((slideIndex) => slideIndex >= index) ??
      exerciseSlideIndexes.at(-1);
    setExerciseOnly(true);
    if (target !== undefined && target !== index) go(target);
  }, [
    exerciseOnly,
    exerciseSlideIndexes,
    exerciseSlidesHidden,
    go,
    index,
    setExerciseOnly,
  ]);

  const skipExercises = () => {
    if (skipExerciseTarget !== null) go(skipExerciseTarget);
  };

  const toggleExerciseSlidesHidden = useCallback(() => {
    const next = !exerciseSlidesHidden;
    const slidesWithoutExercises = includedSlideIndexes.filter(
      (slideIndex) =>
        !uncheckedSlideSet.has(slideIndex) &&
        slides[slideIndex].kind !== "exercise",
    );
    if (next && slidesWithoutExercises.length === 0) return;
    setExerciseSlidesHidden(next);
    saveToStorage(exerciseSlidesHiddenKey, String(next));
    if (!next) return;
    setExerciseOnly(false);
    if (slides[index].kind !== "exercise") return;
    const target = nearestSlideIndex(slidesWithoutExercises, index);
    if (target !== undefined) go(target);
  }, [
    exerciseSlidesHidden,
    exerciseSlidesHiddenKey,
    go,
    includedSlideIndexes,
    uncheckedSlideSet,
    index,
    setExerciseOnly,
    setExerciseSlidesHidden,
    slides,
  ]);

  const toggleActionItems = useCallback(() => {
    setOverviewOpen(false);
    setNotesOpen(false);
    setThemeOpen(false);
    setTransitionOpen(false);
    setPdfPanelOpen(false);
    scratchpadOpenRef.current = false;
    setScratchpadOpen(false);
    setAnnotationTool("none");
    if (actionItemsOpen) {
      actionItemsOpenRef.current = false;
      setActionItemsOpen(false);
      setEditMode(false);
      return;
    }
    setActionItems(pickActionItems());
    setAnnotations((current) => {
      if (!current[actionItemsAnnotationKey]) return current;
      const next = { ...current };
      delete next[actionItemsAnnotationKey];
      saveAnnotations(annotationsKey, next);
      return next;
    });
    actionItemsOpenRef.current = true;
    setActionItemsOpen(true);
    setEditMode(true);
  }, [
    actionItemsOpen,
    actionItemsOpenRef,
    annotationsKey,
    scratchpadOpenRef,
    setActionItems,
    setActionItemsOpen,
    setAnnotationTool,
    setAnnotations,
    setEditMode,
    setNotesOpen,
    setOverviewOpen,
    setPdfPanelOpen,
    setScratchpadOpen,
    setThemeOpen,
    setTransitionOpen,
  ]);

  useEffect(() => {
    if (
      !exerciseSlidesHidden ||
      exerciseOnly ||
      slides[index].kind !== "exercise"
    )
      return;
    const target = nearestSlideIndex(lectureSlideIndexes, index);
    if (target !== undefined) go(target);
  }, [
    exerciseOnly,
    exerciseSlidesHidden,
    go,
    index,
    lectureSlideIndexes,
    slides,
  ]);

  const toggleCurrentSlideHidden = () => {
    const hidingCurrentSlide = !hiddenSlideSet.has(index);
    const next = hidingCurrentSlide
      ? [...hiddenSlideIndexes, index].sort((a, b) => a - b)
      : hiddenSlideIndexes.filter((slideIndex) => slideIndex !== index);
    setHiddenSlideIndexes(next);
    saveToStorage(hiddenSlidesKey, JSON.stringify(next));
    if (hidingCurrentSlide && !includeHiddenSlides) {
      const nextIncluded = getIncludedSlideIndexes(
        slides,
        next,
        false,
        excludedSlideGroups,
      ).filter((slideIndex) => !uncheckedSlideSet.has(slideIndex));
      const nextActive = exerciseOnly
        ? nextIncluded.filter(
            (slideIndex) => slides[slideIndex].kind === "exercise",
          )
        : exerciseSlidesHidden
          ? nextIncluded.filter(
              (slideIndex) => slides[slideIndex].kind !== "exercise",
            )
          : nextIncluded;
      if (exerciseOnly && nextActive.length === 0) {
        setExerciseOnly(false);
        const fallback = nearestSlideIndex(nextIncluded, index);
        if (fallback !== undefined) go(fallback);
        return;
      }
      const target = nearestSlideIndex(nextActive, index);
      if (target !== undefined) go(target);
    }
  };

  const toggleIncludeHiddenSlides = () => {
    const next = !includeHiddenSlides;
    setIncludeHiddenSlides(next);
    saveToStorage(includeHiddenSlidesKey, String(next));
    if (!next && hiddenSlideSet.has(index)) {
      const nextIncluded = getIncludedSlideIndexes(
        slides,
        hiddenSlideIndexes,
        false,
        excludedSlideGroups,
      ).filter((slideIndex) => !uncheckedSlideSet.has(slideIndex));
      const nextActive = exerciseOnly
        ? nextIncluded.filter(
            (slideIndex) => slides[slideIndex].kind === "exercise",
          )
        : exerciseSlidesHidden
          ? nextIncluded.filter(
              (slideIndex) => slides[slideIndex].kind !== "exercise",
            )
          : nextIncluded;
      if (exerciseOnly && nextActive.length === 0) {
        setExerciseOnly(false);
        const fallback = nearestSlideIndex(nextIncluded, index);
        if (fallback !== undefined) go(fallback);
        return;
      }
      const target = nearestSlideIndex(nextActive, index);
      if (target !== undefined) go(target);
    }
  };
  const jumpTo = useCallback((to: number) => go(to, null, false, true), [go]);
  const liveGraph = graphEnabled
    ? {
        index,
        slides,
        origin,
        positions,
        previewProgress,
        number: (position: number) =>
          includedSlideIndexes.indexOf(position) + 1,
      }
    : null;
  return {
    go,
    jumpTo,
    liveGraph,
    stepSlide,
    skipExercises,
    toggleExerciseOnly,
    toggleExerciseSlidesHidden,
    toggleActionItems,
    openNotesPage,
    addNotesPage,
    toggleCurrentSlideHidden,
    toggleIncludeHiddenSlides,
  };
}
