import { animationPrintPages } from "../animationPrint.mjs";
import { collectNotesPages, presentationPageOrder } from "./notesPages";
import { getExerciseNumbers } from "../exerciseNumbers";
import { getExerciseNavigation } from "../exerciseNavigation";
import { getPrintExcludedIndexes } from "../printOptions.mjs";
import { getIncludedSlideIndexes } from "./deckShared";
import type { useDeckState } from "./useDeckState";

export function getDeckSlides({
  hiddenSlideIndexes,
  slides,
  includeHiddenSlides,
  excludedSlideGroups,
  exercisesOnlyForPdf,
  excludeExercisesFromPdf,
  exerciseSlidesHidden,
  exerciseOnly,
  pdfRange,
  printOptions,
  pdfExclusions,
  includeBlankNotesInPdf,
  uncheckedSlideSet,
  includeUncheckedSlidesInPdf,
  annotations,
  scratchpadTables,
  notesPages,
  notesPageOrder,
  activeNotesKey,
  index,
  actionItemsOpen,
  scratchpadOpen,
  reveal,
  revealStep,
}: Pick<
  ReturnType<typeof useDeckState>,
  | "hiddenSlideIndexes"
  | "slides"
  | "includeHiddenSlides"
  | "excludedSlideGroups"
  | "exercisesOnlyForPdf"
  | "excludeExercisesFromPdf"
  | "exerciseSlidesHidden"
  | "exerciseOnly"
  | "pdfRange"
  | "printOptions"
  | "pdfExclusions"
  | "includeBlankNotesInPdf"
  | "uncheckedSlideSet"
  | "includeUncheckedSlidesInPdf"
  | "annotations"
  | "scratchpadTables"
  | "notesPages"
  | "notesPageOrder"
  | "activeNotesKey"
  | "index"
  | "actionItemsOpen"
  | "scratchpadOpen"
  | "reveal"
  | "revealStep"
>) {
  const hiddenSlideSet = new Set(hiddenSlideIndexes);
  const includedSlideIndexes = getIncludedSlideIndexes(
    slides,
    hiddenSlideIndexes,
    includeHiddenSlides,
    excludedSlideGroups,
  );
  const exerciseNumbers = getExerciseNumbers(slides, includedSlideIndexes);
  const allExerciseSlideCount = exerciseNumbers.size;
  const printExerciseNumbers = getExerciseNumbers(
    slides,
    includedSlideIndexes.filter((i) => exercisesOnlyForPdf || !slides[i].handoutHidden),
  );
  const selectedSlideIndexes = includedSlideIndexes.filter(
    (slideIndex) => !uncheckedSlideSet.has(slideIndex),
  );
  const overviewSlideIndexes = exerciseOnly
    ? includedSlideIndexes.filter(
        (slideIndex) => slides[slideIndex].kind === "exercise",
      )
    : includedSlideIndexes;
  const exerciseSlideIndexes = selectedSlideIndexes.filter(
    (slideIndex) => slides[slideIndex].kind === "exercise",
  );
  const lectureSlideIndexes = exerciseSlidesHidden
    ? selectedSlideIndexes.filter(
        (slideIndex) => slides[slideIndex].kind !== "exercise",
      )
    : selectedSlideIndexes;
  const activeSlideIndexes = exerciseOnly ? exerciseSlideIndexes : lectureSlideIndexes;
  const exerciseNavigation = getExerciseNavigation(slides, activeSlideIndexes, index);
  const canSkipExercises = !exerciseOnly && !actionItemsOpen && !scratchpadOpen;
  const excludedPdfSlideIndexes = getPrintExcludedIndexes(printOptions, pdfExclusions);
  const printableSlideIndexes = includedSlideIndexes.filter(
    (slideIndex) =>
      slideIndex + 1 >= pdfRange.from &&
      slideIndex + 1 <= pdfRange.to &&
      (includeUncheckedSlidesInPdf || !uncheckedSlideSet.has(slideIndex)) &&
      !excludedPdfSlideIndexes.has(slideIndex) &&
      (exercisesOnlyForPdf || !slides[slideIndex].handoutHidden) &&
      (!exercisesOnlyForPdf || slides[slideIndex].kind === "exercise") &&
      (!excludeExercisesFromPdf || slides[slideIndex].kind !== "exercise"),
  );
  const notesPageList = collectNotesPages(
    notesPages,
    notesPageOrder,
    annotations,
    scratchpadTables,
    slides.length,
  );
  const allPages = presentationPageOrder(
    slides.map((_, i) => i),
    notesPageList,
  );
  const presentationPages = presentationPageOrder(
    activeSlideIndexes,
    notesPageList.filter((page) => page.selected),
  );
  const currentKey = scratchpadOpen ? activeNotesKey : null;
  const currentOrder = allPages.findIndex(
    (page) => page.index === index && page.notesKey === currentKey,
  );
  const available = new Set(
    presentationPages.map((page) => `${page.index}:${page.notesKey}`),
  );
  const previousPage = allPages
    .slice(0, currentOrder)
    .reverse()
    .find((page) => available.has(`${page.index}:${page.notesKey}`));
  const nextPage = allPages
    .slice(currentOrder + 1)
    .find((page) => available.has(`${page.index}:${page.notesKey}`));
  const presentationPosition = presentationPages.findIndex(
    (page) => page.index === index && page.notesKey === currentKey,
  );
  const printableNotesPages = includeBlankNotesInPdf
    ? notesPageList.filter(
        (page) =>
          page.used &&
          printableSlideIndexes.includes(page.sourceIndex) &&
          (includeUncheckedSlidesInPdf || page.selected),
      )
    : [];
  const printableAnimationPages = new Map(
    printableSlideIndexes.map((sourceIndex) => [
      sourceIndex,
      animationPrintPages(slides[sourceIndex].animations),
    ]),
  );
  const printablePageCount = [...printableAnimationPages.values()].reduce(
    (count, pages) => count + pages.length,
    printableNotesPages.length,
  );
  const titleFirst =
    Boolean(slides[index].titleFirst) && !actionItemsOpen && !scratchpadOpen;
  const stagedReveal =
    !uncheckedSlideSet.has(index) &&
    (titleFirst || slides[index].revealMode === "solution") &&
    !actionItemsOpen &&
    !scratchpadOpen;
  const revealSteps =
    !uncheckedSlideSet.has(index) && !actionItemsOpen && !scratchpadOpen
      ? (slides[index].revealSteps ?? 0)
      : 0;
  const hasPreviousSlide =
    (stagedReveal && reveal) || revealStep > 0 || Boolean(previousPage);
  const hasNextSlide =
    (stagedReveal && !reveal) || revealStep < revealSteps || Boolean(nextPage);
  const progress = actionItemsOpen
    ? 100
    : (Math.max(0, presentationPosition + 1) / Math.max(1, presentationPages.length)) *
      100;
  return {
    hiddenSlideSet,
    includedSlideIndexes,
    exerciseNumbers,
    allExerciseSlideCount,
    printExerciseNumbers,
    exerciseSlideIndexes,
    lectureSlideIndexes,
    activeSlideIndexes,
    overviewSlideIndexes,
    notesPageList,
    presentationPages,
    previousPage,
    nextPage,
    printableSlideIndexes,
    printableAnimationPages,
    printablePageCount,
    printableNotesPages,
    presentationPosition,
    titleFirst,
    stagedReveal,
    revealSteps,
    hasPreviousSlide,
    hasNextSlide,
    exerciseNext: canSkipExercises && exerciseNavigation.exerciseNext,
    skipExerciseTarget: canSkipExercises ? exerciseNavigation.skipExerciseTarget : null,
    progress,
  };
}
