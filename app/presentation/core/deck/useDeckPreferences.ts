import { useEffect, useState } from "react";
import { readPrintExclusions } from "../printOptions.mjs";
import type { ThemeName, FontTheme, ColorVariety, SlideTransition } from "../types";
import { themes, doodleAssets } from "../theme";
import {
  type SlideEdits,
  slideTransitions,
  defaultSlideTransition,
  type SlideAnnotations,
  type ScratchpadTables,
} from "./deckShared";
import type { useDeckNavigation } from "./useDeckNavigation";
import type { useDeckState } from "./useDeckState";
import { saveToStorage } from "./safeStorage";

export function useDeckPreferences({
  go,
  slides,
  setPdfRange,
  setPdfExclusions,
  printOptions,
  setExercisesOnlyForPdf,
  setRevealAnswersForPdf,
  setExcludeExercisesFromPdf,
  setIncludeBlankNotesInPdf,
  setIncludeUncheckedSlidesInPdf,
  automatedPdfRef,
  setPrintMode,
  editsRef,
  editsKey,
  setEditsVersion,
  setTheme,
  setFontTheme,
  setColorVariety,
  setDoodlesEnabled,
  setDoodleLightness,
  setDoodleSize,
  setColorsInverted,
  setFrameShadow,
  setRoundedFrame,
  animationLevelRef,
  setAnimationLevel,
  slideTransitionRef,
  setSlideTransition,
  setAnnotations,
  annotationsKey,
  setScratchpadTables,
  scratchpadTablesKey,
  hiddenSlidesKey,
  hiddenSlideDefaultsKey,
  setHiddenSlideIndexes,
  setIncludeHiddenSlides,
  includeHiddenSlidesKey,
  setExerciseSlidesHidden,
  exerciseSlidesHiddenKey,
  slideTransition,
  roundedFrame,
  setSlideFullscreen,
  setNotesOpen,
  setContextToolbarPinned,
  setControlsHidden,
  setThemeOpen,
  setTransitionOpen,
  setPdfPanelOpen,
  colorVariety,
  setAnimationVersion,
  index,
}: Pick<
  ReturnType<typeof useDeckNavigation> & ReturnType<typeof useDeckState>,
  | "go"
  | "slides"
  | "setPdfRange"
  | "setPdfExclusions"
  | "printOptions"
  | "setExercisesOnlyForPdf"
  | "setRevealAnswersForPdf"
  | "setExcludeExercisesFromPdf"
  | "setIncludeBlankNotesInPdf"
  | "setIncludeUncheckedSlidesInPdf"
  | "automatedPdfRef"
  | "setPrintMode"
  | "editsRef"
  | "editsKey"
  | "setEditsVersion"
  | "setTheme"
  | "setFontTheme"
  | "setColorVariety"
  | "setDoodlesEnabled"
  | "setDoodleLightness"
  | "setDoodleSize"
  | "setColorsInverted"
  | "setFrameShadow"
  | "setRoundedFrame"
  | "animationLevelRef"
  | "setAnimationLevel"
  | "slideTransitionRef"
  | "setSlideTransition"
  | "setAnnotations"
  | "annotationsKey"
  | "setScratchpadTables"
  | "scratchpadTablesKey"
  | "hiddenSlidesKey"
  | "hiddenSlideDefaultsKey"
  | "setHiddenSlideIndexes"
  | "setIncludeHiddenSlides"
  | "includeHiddenSlidesKey"
  | "setExerciseSlidesHidden"
  | "exerciseSlidesHiddenKey"
  | "slideTransition"
  | "roundedFrame"
  | "setSlideFullscreen"
  | "setNotesOpen"
  | "setContextToolbarPinned"
  | "setControlsHidden"
  | "setThemeOpen"
  | "setTransitionOpen"
  | "setPdfPanelOpen"
  | "colorVariety"
  | "setAnimationVersion"
  | "index"
>) {
  const [doodleOrder, setDoodleOrder] = useState<string[]>([]);

  useEffect(() => {
    // Shuffle once in the browser so hydration and later rerenders stay stable.
    const frame = window.requestAnimationFrame(() => {
      const shuffled = [...doodleAssets];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      setDoodleOrder(shuffled);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editsKey]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const found = Number(window.location.hash.match(/slide-(\d+)/)?.[1] ?? 1) - 1;
      const noteKey =
        window.location.hash.match(/-notes-([1-9]\d*(?:\.[a-zA-Z0-9-]+)?)$/)?.[1] ??
        null;
      go(Number.isFinite(found) ? found : 0, noteKey);
      const search = new URLSearchParams(window.location.search);
      if (search.get("pdf") === "1") {
        const requestedFrom = Number(search.get("from") ?? 1);
        const requestedTo = Number(search.get("to") ?? slides.length);
        const from = Math.max(
          1,
          Math.min(slides.length, Number.isInteger(requestedFrom) ? requestedFrom : 1),
        );
        const to = Math.max(
          from,
          Math.min(
            slides.length,
            Number.isInteger(requestedTo) ? requestedTo : slides.length,
          ),
        );
        setPdfRange({ from, to });
        const exercisesOnly = search.get("exercises") === "1";
        setPdfExclusions(readPrintExclusions(printOptions, search));
        setExercisesOnlyForPdf(exercisesOnly);
        // An explicit ?solved= always wins; otherwise keep the historical
        // default of showing answers unless a solo exercises-only export
        // asked to hide them.
        setRevealAnswersForPdf(
          search.has("solved") ? search.get("solved") === "1" : !exercisesOnly,
        );
        setExcludeExercisesFromPdf(search.get("excludeExercises") === "1");
        setIncludeBlankNotesInPdf(search.get("includeBlankNotes") !== "0");
        setIncludeUncheckedSlidesInPdf(search.get("includeUncheckedSlides") === "1");
        automatedPdfRef.current = true;
        setPrintMode(true);
      }
      try {
        editsRef.current = JSON.parse(
          search.get("studio") === "1"
            ? "{}"
            : (window.localStorage.getItem(editsKey) ?? "{}"),
        ) as SlideEdits;
        setEditsVersion((value) => value + 1);
        const savedTheme = window.localStorage.getItem(
          "lecture-deck-theme",
        ) as ThemeName | null;
        if (savedTheme && themes.some((item) => item.id === savedTheme))
          setTheme(savedTheme);
        const savedFont = window.localStorage.getItem(
          "lecture-deck-font-theme",
        ) as FontTheme | null;
        if (savedFont === "lecture-sans" || savedFont === "math-ink")
          setFontTheme(savedFont);
        const savedVariety = window.localStorage.getItem("lecture-deck-color-variety");
        const migratedVariety =
          savedVariety === "full"
            ? "native"
            : savedVariety === "mono"
              ? "accent"
              : savedVariety;
        if (
          [
            "native",
            "accent",
            "duo",
            "smart",
            "vibrant",
            "spectrum",
            "prismatic",
          ].includes(migratedVariety ?? "")
        )
          setColorVariety(migratedVariety as ColorVariety);
        setDoodlesEnabled(
          window.localStorage.getItem("lecture-deck-doodles") !== "false",
        );
        setDoodleLightness(
          Number(window.localStorage.getItem("lecture-deck-doodle-lightness") ?? 72),
        );
        setDoodleSize(
          Number(window.localStorage.getItem("lecture-deck-doodle-size") ?? 100),
        );
        setColorsInverted(
          window.localStorage.getItem("lecture-deck-inverted") === "true",
        );
        setFrameShadow(
          window.localStorage.getItem("lecture-deck-frame-shadow") !== "false",
        );
        setRoundedFrame(
          window.localStorage.getItem("lecture-deck-rounded-frame") !== "false",
        );
        const savedAnimationLevel = Math.max(
          0,
          Math.min(
            3,
            Number(window.localStorage.getItem("lecture-deck-animation-level") ?? 2),
          ),
        );
        animationLevelRef.current = savedAnimationLevel;
        setAnimationLevel(savedAnimationLevel);
        const savedTransition = window.localStorage.getItem(
          "lecture-deck-slide-transition",
        ) as SlideTransition | null;
        const nextTransition = slideTransitions.some(
          (item) => item.id === savedTransition,
        )
          ? (savedTransition as SlideTransition)
          : defaultSlideTransition;
        slideTransitionRef.current = nextTransition;
        setSlideTransition(nextTransition);
        document.documentElement.dataset.slideTransition = nextTransition;
        setAnnotations(
          JSON.parse(
            window.localStorage.getItem(annotationsKey) ?? "{}",
          ) as SlideAnnotations,
        );
        setScratchpadTables(
          JSON.parse(
            window.localStorage.getItem(scratchpadTablesKey) ?? "{}",
          ) as ScratchpadTables,
        );
        const savedHiddenSlides = window.localStorage.getItem(hiddenSlidesKey);
        const defaultHiddenSlides = slides.flatMap((slide, slideIndex) =>
          slide.hidden ? [slideIndex] : [],
        );
        if (savedHiddenSlides !== null) {
          const savedIndexes = JSON.parse(savedHiddenSlides) as number[];
          const acknowledgedDefaults = JSON.parse(
            window.localStorage.getItem(hiddenSlideDefaultsKey) ?? "[]",
          ) as number[];
          const newlyHiddenByDefault = defaultHiddenSlides.filter(
            (slideIndex) => !acknowledgedDefaults.includes(slideIndex),
          );
          const migratedIndexes = [
            ...new Set([...savedIndexes, ...newlyHiddenByDefault]),
          ];
          setHiddenSlideIndexes(migratedIndexes);
          saveToStorage(hiddenSlidesKey, JSON.stringify(migratedIndexes));
        }
        saveToStorage(hiddenSlideDefaultsKey, JSON.stringify(defaultHiddenSlides));
        setIncludeHiddenSlides(
          window.localStorage.getItem(includeHiddenSlidesKey) === "true",
        );
        setExerciseSlidesHidden(
          window.localStorage.getItem(exerciseSlidesHiddenKey) === "true",
        );
      } catch {
        editsRef.current = {};
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [
    animationLevelRef,
    annotationsKey,
    automatedPdfRef,
    editsKey,
    editsRef,
    exerciseSlidesHiddenKey,
    go,
    hiddenSlideDefaultsKey,
    hiddenSlidesKey,
    includeHiddenSlidesKey,
    scratchpadTablesKey,
    setAnimationLevel,
    setAnnotations,
    setColorVariety,
    setColorsInverted,
    setDoodleLightness,
    setDoodleSize,
    setDoodlesEnabled,
    setEditsVersion,
    setExcludeExercisesFromPdf,
    setPdfExclusions,
    printOptions,
    setExerciseSlidesHidden,
    setExercisesOnlyForPdf,
    setFontTheme,
    setFrameShadow,
    setHiddenSlideIndexes,
    setIncludeBlankNotesInPdf,
    setIncludeUncheckedSlidesInPdf,
    setIncludeHiddenSlides,
    setPdfRange,
    setPrintMode,
    setRevealAnswersForPdf,
    setRoundedFrame,
    setScratchpadTables,
    setSlideTransition,
    setTheme,
    slideTransitionRef,
    slides,
  ]);

  useEffect(() => {
    document.documentElement.dataset.slideTransition = slideTransition;
  }, [slideTransition]);

  useEffect(() => {
    document.documentElement.dataset.slideFrameRounded = String(roundedFrame);
  }, [roundedFrame]);

  const toggleSlideFullscreen = () => {
    setSlideFullscreen((current) => {
      const next = !current;
      if (next) {
        setNotesOpen(false);
        setContextToolbarPinned(false);
      }
      return next;
    });
  };

  const toggleControlsHidden = () => {
    setControlsHidden((current) => {
      const next = !current;
      if (next) {
        setThemeOpen(false);
        setTransitionOpen(false);
        setPdfPanelOpen(false);
        window.requestAnimationFrame(() => {
          if (document.activeElement instanceof HTMLElement)
            document.activeElement.blur();
        });
      }
      return next;
    });
  };

  const selectTheme = (next: ThemeName) => {
    setTheme(next);
    saveToStorage("lecture-deck-theme", next);
  };

  const selectFontTheme = (next: FontTheme) => {
    setFontTheme(next);
    saveToStorage("lecture-deck-font-theme", next);
  };

  const colorVarieties: {
    id: ColorVariety;
    label: string;
    palette: string[];
  }[] = [
    {
      id: "native",
      label: "Theme native",
      palette: ["var(--blue)", "var(--coral)", "var(--yellow)"],
    },
    { id: "accent", label: "1 smart accent", palette: ["var(--smart-blue)"] },
    {
      id: "duo",
      label: "2 accents",
      palette: ["var(--smart-blue)", "var(--smart-coral)"],
    },
    {
      id: "smart",
      label: "Smart 4-color",
      palette: [
        "var(--smart-blue)",
        "var(--smart-coral)",
        "var(--smart-yellow)",
        "var(--smart-green)",
      ],
    },
    {
      id: "vibrant",
      label: "Vibrant 5-color",
      palette: [
        "var(--smart-blue)",
        "var(--smart-coral)",
        "var(--smart-yellow)",
        "var(--smart-green)",
        "var(--smart-red)",
      ],
    },
    {
      id: "spectrum",
      label: "Spectrum 7-color",
      palette: [
        "var(--smart-blue)",
        "var(--smart-teal)",
        "var(--smart-green)",
        "var(--smart-yellow)",
        "var(--smart-orange)",
        "var(--smart-coral)",
        "var(--smart-violet)",
      ],
    },
    {
      id: "prismatic",
      label: "Prismatic 9-color",
      palette: [
        "var(--smart-blue)",
        "var(--smart-teal)",
        "var(--smart-green)",
        "var(--smart-lime)",
        "var(--smart-yellow)",
        "var(--smart-orange)",
        "var(--smart-coral)",
        "var(--smart-pink)",
        "var(--smart-violet)",
      ],
    },
  ];
  const colorVarietyIndex = colorVarieties.findIndex(
    (item) => item.id === colorVariety,
  );
  const changeColorVariety = (direction: -1 | 1) => {
    const next =
      colorVarieties[
        Math.max(0, Math.min(colorVarieties.length - 1, colorVarietyIndex + direction))
      ].id;
    setColorVariety(next);
    saveToStorage("lecture-deck-color-variety", next);
  };

  const setDoodlePreference = (enabled: boolean) => {
    setDoodlesEnabled(enabled);
    saveToStorage("lecture-deck-doodles", String(enabled));
  };

  const invertColors = () => {
    setColorsInverted((value) => {
      saveToStorage("lecture-deck-inverted", String(!value));
      return !value;
    });
  };

  const setAnimationPreference = (next: number) => {
    const safe = Math.max(0, Math.min(3, next));
    animationLevelRef.current = safe;
    setAnimationLevel(safe);
    setAnimationVersion((value) => value + 1);
    saveToStorage("lecture-deck-animation-level", String(safe));
  };

  const selectSlideTransition = (next: SlideTransition) => {
    slideTransitionRef.current = next;
    setSlideTransition(next);
    saveToStorage("lecture-deck-slide-transition", next);
  };

  const setFrameShadowPreference = (enabled: boolean) => {
    setFrameShadow(enabled);
    saveToStorage("lecture-deck-frame-shadow", String(enabled));
  };

  const setRoundedFramePreference = (enabled: boolean) => {
    setRoundedFrame(enabled);
    saveToStorage("lecture-deck-rounded-frame", String(enabled));
  };

  const doodlePair = doodleOrder.length
    ? [
        doodleOrder[(index * 2) % doodleOrder.length],
        doodleOrder[(index * 2 + 5) % doodleOrder.length],
      ]
    : [];
  return {
    toggleSlideFullscreen,
    toggleControlsHidden,
    selectTheme,
    selectFontTheme,
    colorVarieties,
    colorVarietyIndex,
    changeColorVariety,
    setDoodlePreference,
    invertColors,
    setAnimationPreference,
    selectSlideTransition,
    setFrameShadowPreference,
    setRoundedFramePreference,
    doodlePair,
  };
}
