import { useState, useRef } from "react";
import type {
  ThemeName,
  FontTheme,
  ColorVariety,
  SlideTransition,
  PresentationDeckProps,
} from "../types";
import type { ShapeKind } from "../annotationShapes";
import type { ActionItemSelection } from "../../layouts/ActionItemsSlide";
import type { ActiveSlideTransition } from "../slideTransitions";
import {
  defaultSlideTransition,
  type AnnotationTool,
  type SlideAnnotations,
  type ScratchpadTables,
  type SwipeHint,
  defaultTimerSeconds,
  type PdfRange,
  type SwipeStart,
  type ShapeGesture,
  type InkTap,
  type PendingStroke,
  type SlideEdits,
} from "./deckShared";
import type { TimeMachineEvent } from "./timeMachine";
import { emptyPrintOptions, globalPdfOptions } from "../printOptions.mjs";
import { useSlideSelection } from "./useSlideSelection";
import { useNotesPages } from "./useNotesPages";

export function useDeckState({
  deckId,
  slides,
  renderSlide,
  excludedSlideGroups = [],
  titleSlideOverlay,
  finalSlideOverlay,
  titleSlideIndex = 0,
  printOptions = emptyPrintOptions,
}: PresentationDeckProps) {
  const slideSelection = useSlideSelection(deckId, slides);
  const notesPageState = useNotesPages(deckId);
  const editsKey = `${deckId}-slide-edits-v1`;
  const annotationsKey = `${deckId}-annotations-v1`;
  const scratchpadTablesKey = `${deckId}-scratchpad-tables-v1`;
  const hiddenSlidesKey = `${deckId}-hidden-slides-v1`;
  const hiddenSlideDefaultsKey = `${deckId}-hidden-slide-defaults-v1`;
  const includeHiddenSlidesKey = `${deckId}-include-hidden-slides-v1`;
  const exerciseSlidesHiddenKey = `${deckId}-exercise-slides-hidden-v1`;
  const [index, setIndex] = useState(0);
  const [notesOpen, setNotesOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editToolsOpen, setEditToolsOpen] = useState(false);
  const [editsVersion, setEditsVersion] = useState(0);
  const [theme, setTheme] = useState<ThemeName>("atelier");
  const [fontTheme, setFontTheme] = useState<FontTheme>("lecture-sans");
  const [colorVariety, setColorVariety] = useState<ColorVariety>("native");
  const [themeOpen, setThemeOpen] = useState(false);
  const [transitionOpen, setTransitionOpen] = useState(false);
  const [pdfPanelOpen, setPdfPanelOpen] = useState(false);
  const [slideTransition, setSlideTransition] =
    useState<SlideTransition>(defaultSlideTransition);
  const [doodlesEnabled, setDoodlesEnabled] = useState(true);
  const [doodleLightness, setDoodleLightness] = useState(72);
  const [doodleSize, setDoodleSize] = useState(100);
  const [colorsInverted, setColorsInverted] = useState(false);
  const [frameShadow, setFrameShadow] = useState(true);
  const [roundedFrame, setRoundedFrame] = useState(true);
  const [animationLevel, setAnimationLevel] = useState(2);
  const [animationVersion, setAnimationVersion] = useState(0);
  const [annotationTool, setAnnotationTool] = useState<AnnotationTool>("none");
  const [shapeKind, setShapeKind] = useState<ShapeKind>("circle");
  const [shapeFill, setShapeFill] = useState("none");
  const [shapeFillColor, setShapeFillColor] = useState("#60c9b4");
  const [selectedShapeId, setSelectedShapeId] = useState<number | null>(null);
  const [penColor, setPenColor] = useState("#ff3b30");
  const [penWidth, setPenWidth] = useState(4);
  const [highlighterColor, setHighlighterColor] = useState("#ffc62e");
  const [highlighterWidth, setHighlighterWidth] = useState(24);
  const [blackoutWidth, setBlackoutWidth] = useState(120);
  const [annotations, setAnnotations] = useState<SlideAnnotations>({});
  const [scratchpadTables, setScratchpadTables] = useState<ScratchpadTables>({});
  const [reveal, setReveal] = useState(false);
  const [revealStep, setRevealStep] = useState(0);
  const [timeMachineActive, setTimeMachineActive] = useState(false);
  const [timeMachineStartedAt, setTimeMachineStartedAt] = useState<number | null>(null);
  const [timeMachineEventCount, setTimeMachineEventCount] = useState(0);
  const [hiddenSlideIndexes, setHiddenSlideIndexes] = useState<number[]>(() =>
    slides.flatMap((slide, slideIndex) => (slide.hidden ? [slideIndex] : [])),
  );
  const [includeHiddenSlides, setIncludeHiddenSlides] = useState(false);
  const [exerciseOnly, setExerciseOnly] = useState(false);
  const [exerciseSlidesHidden, setExerciseSlidesHidden] = useState(false);
  const [actionItemsOpen, setActionItemsOpen] = useState(false);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [activeNotesKey, setActiveNotesKey] = useState<string | null>(null);
  const [swipeHint, setSwipeHint] = useState<SwipeHint>(null);
  const [actionItems, setActionItems] = useState<ActionItemSelection | null>(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(defaultTimerSeconds);
  const [timerSeconds, setTimerSeconds] = useState(defaultTimerSeconds);
  const [timerRunning, setTimerRunning] = useState(false);
  const [slideFullscreen, setSlideFullscreen] = useState(false);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [contextToolbarPinned, setContextToolbarPinned] = useState(false);
  const [printMode, setPrintMode] = useState(false);
  const [pdfReady, setPdfReady] = useState(false);
  const [pdfRange, setPdfRange] = useState<PdfRange>({
    from: 1,
    to: slides.length,
  });
  const [pdfExclusions, setPdfExclusions] = useState<Record<string, boolean>>({});
  const [exercisesOnlyForPdf, setExercisesOnlyForPdf] = useState(
    globalPdfOptions.exercisesOnlyForPdf.defaultChecked,
  );
  const [revealAnswersForPdf, setRevealAnswersForPdf] = useState(
    globalPdfOptions.revealAnswersForPdf.defaultChecked,
  );
  const [excludeExercisesFromPdf, setExcludeExercisesFromPdf] = useState(
    globalPdfOptions.excludeExercisesFromPdf.defaultChecked,
  );
  const [includeBlankNotesInPdf, setIncludeBlankNotesInPdf] = useState(
    globalPdfOptions.includeBlankNotesInPdf.defaultChecked,
  );
  const [includeUncheckedSlidesInPdf, setIncludeUncheckedSlidesInPdf] = useState(
    globalPdfOptions.includeUncheckedSlidesInPdf.defaultChecked,
  );
  const pointerStartRef = useRef<SwipeStart | null>(null);
  const indexRef = useRef(0);
  const timeMachineEventsRef = useRef<TimeMachineEvent[]>([]);
  const actionItemsOpenRef = useRef(false);
  const scratchpadOpenRef = useRef(false);
  const slideTransitionRef = useRef<SlideTransition>(defaultSlideTransition);
  const animationLevelRef = useRef(2);
  const activeViewTransitionRef = useRef<ActiveSlideTransition | null>(null);
  const activeStrokeIdRef = useRef<number | null>(null);
  const shapeGestureRef = useRef<ShapeGesture | null>(null);
  const inkTapRef = useRef<InkTap | null>(null);
  const recentInkTapsRef = useRef<(InkTap & { endedAt: number })[]>([]);
  const pendingStrokeRef = useRef<PendingStroke | null>(null);
  const strokeFrameRef = useRef<number | null>(null);
  const pendingEdgeNavigationRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const annotationToolbarRef = useRef<HTMLElement>(null);
  const editToolsRef = useRef<HTMLElement>(null);
  const editToolsButtonRef = useRef<HTMLButtonElement>(null);
  const printDeckRef = useRef<HTMLDivElement>(null);
  const automatedPdfRef = useRef(false);
  const timerDeadlineRef = useRef<number | null>(null);
  const editsRef = useRef<SlideEdits>({});
  return {
    ...slideSelection,
    ...notesPageState,
    deckId,
    editsKey,
    annotationsKey,
    scratchpadTablesKey,
    hiddenSlidesKey,
    hiddenSlideDefaultsKey,
    includeHiddenSlidesKey,
    exerciseSlidesHiddenKey,
    index,
    setIndex,
    notesOpen,
    setNotesOpen,
    overviewOpen,
    setOverviewOpen,
    helpOpen,
    setHelpOpen,
    editMode,
    setEditMode,
    editToolsOpen,
    setEditToolsOpen,
    editsVersion,
    setEditsVersion,
    theme,
    setTheme,
    fontTheme,
    setFontTheme,
    colorVariety,
    setColorVariety,
    themeOpen,
    setThemeOpen,
    transitionOpen,
    setTransitionOpen,
    pdfPanelOpen,
    setPdfPanelOpen,
    slideTransition,
    setSlideTransition,
    doodlesEnabled,
    setDoodlesEnabled,
    doodleLightness,
    setDoodleLightness,
    doodleSize,
    setDoodleSize,
    colorsInverted,
    setColorsInverted,
    frameShadow,
    setFrameShadow,
    roundedFrame,
    setRoundedFrame,
    animationLevel,
    setAnimationLevel,
    animationVersion,
    setAnimationVersion,
    annotationTool,
    setAnnotationTool,
    shapeKind,
    setShapeKind,
    shapeFill,
    setShapeFill,
    shapeFillColor,
    setShapeFillColor,
    selectedShapeId,
    setSelectedShapeId,
    penColor,
    setPenColor,
    penWidth,
    setPenWidth,
    highlighterColor,
    setHighlighterColor,
    highlighterWidth,
    setHighlighterWidth,
    blackoutWidth,
    setBlackoutWidth,
    annotations,
    setAnnotations,
    scratchpadTables,
    setScratchpadTables,
    reveal,
    setReveal,
    revealStep,
    setRevealStep,
    timeMachineActive,
    setTimeMachineActive,
    timeMachineStartedAt,
    setTimeMachineStartedAt,
    timeMachineEventCount,
    setTimeMachineEventCount,
    hiddenSlideIndexes,
    setHiddenSlideIndexes,
    includeHiddenSlides,
    setIncludeHiddenSlides,
    exerciseOnly,
    setExerciseOnly,
    exerciseSlidesHidden,
    setExerciseSlidesHidden,
    actionItemsOpen,
    setActionItemsOpen,
    scratchpadOpen,
    setScratchpadOpen,
    activeNotesKey,
    setActiveNotesKey,
    swipeHint,
    setSwipeHint,
    actionItems,
    setActionItems,
    timerOpen,
    setTimerOpen,
    timerDurationSeconds,
    setTimerDurationSeconds,
    timerSeconds,
    setTimerSeconds,
    timerRunning,
    setTimerRunning,
    slideFullscreen,
    setSlideFullscreen,
    controlsHidden,
    setControlsHidden,
    contextToolbarPinned,
    setContextToolbarPinned,
    printMode,
    setPrintMode,
    pdfReady,
    setPdfReady,
    pdfRange,
    setPdfRange,
    printOptions,
    pdfExclusions,
    setPdfExclusions,
    exercisesOnlyForPdf,
    setExercisesOnlyForPdf,
    revealAnswersForPdf,
    setRevealAnswersForPdf,
    excludeExercisesFromPdf,
    setExcludeExercisesFromPdf,
    includeBlankNotesInPdf,
    setIncludeBlankNotesInPdf,
    includeUncheckedSlidesInPdf,
    setIncludeUncheckedSlidesInPdf,
    pointerStartRef,
    indexRef,
    timeMachineEventsRef,
    actionItemsOpenRef,
    scratchpadOpenRef,
    slideTransitionRef,
    animationLevelRef,
    activeViewTransitionRef,
    activeStrokeIdRef,
    shapeGestureRef,
    inkTapRef,
    recentInkTapsRef,
    pendingStrokeRef,
    strokeFrameRef,
    pendingEdgeNavigationRef,
    stageRef,
    annotationToolbarRef,
    editToolsRef,
    editToolsButtonRef,
    printDeckRef,
    automatedPdfRef,
    timerDeadlineRef,
    editsRef,
    slides,
    renderSlide,
    excludedSlideGroups,
    titleSlideOverlay,
    finalSlideOverlay,
    titleSlideIndex,
  };
}
