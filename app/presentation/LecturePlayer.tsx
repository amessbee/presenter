"use client";

import { useMemo, useSyncExternalStore } from "react";
import PresentationDeck from "./core/PresentationDeck";
import { LectureNavigation } from "./core/LectureNavigation";
import { useLocalPreference } from "./core/useLocalPreference";
import { remapPrintOptions } from "./core/printOptions.mjs";
import { spotlightSlideTarget } from "./core/spotlightPlacement";
import type { PresentationDeckProps } from "./core/types";
type CourseDeck = Pick<
  PresentationDeckProps,
  "deckId" | "renderSlide" | "printOptions" | "titleSlideIndex"
> & {
  slides: readonly PresentationDeckProps["slides"][number][];
  mathematicianId?: string | null;
  spotlightInsertionIndex: number;
};
import {
  createMathematicianSpotlight,
  hasMathematician,
  mathematicianSupplementGroup,
  MathematicianPicker,
} from "./mathematicians";

export default function LecturePlayer({
  lectureId,
  deck,
}: {
  lectureId: string;
  deck?: CourseDeck;
}) {
  if (!deck) return <p className="lecture-missing">Lecture not found.</p>;

  const defaultMathematicianId = deck.mathematicianId;
  if (!defaultMathematicianId) {
    return (
      <PresentationDeck
        key={deck.deckId}
        deckId={deck.deckId}
        slides={[...deck.slides]}
        renderSlide={deck.renderSlide}
        printOptions={deck.printOptions}
        titleSlideIndex={deck.titleSlideIndex}
        finalSlideOverlay={<LectureNavigation lectureId={lectureId} />}
      />
    );
  }

  return (
    <LectureWithSpotlight
      key={deck.deckId}
      deck={{ ...deck, mathematicianId: defaultMathematicianId }}
      lectureId={lectureId}
    />
  );
}

type SpotlightDeck = CourseDeck & {
  mathematicianId: string;
};

function subscribeToSearch(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

const browserSearch = () => window.location.search;
const serverSearch = () => "";

function readSpotlightPreference(raw: string | null) {
  try {
    const value = JSON.parse(raw ?? "null");
    return {
      id: typeof value?.id === "string" ? value.id : undefined,
      included:
        typeof value?.included === "boolean" ? value.included : undefined,
    };
  } catch {
    return {};
  }
}

function LectureWithSpotlight({
  deck,
  lectureId,
}: {
  deck: SpotlightDeck;
  lectureId: string;
}) {
  const preferenceKey = `${deck.deckId}-mathematician-spotlight-v1`;
  const preference = useLocalPreference(preferenceKey);
  const search = useSyncExternalStore(
    subscribeToSearch,
    browserSearch,
    serverSearch,
  );
  const params = new URLSearchParams(search);
  const saved = readSpotlightPreference(preference.value);
  const queryId = params.get("mathematician");
  const selectedId =
    queryId && hasMathematician(queryId)
      ? queryId
      : saved.id && hasMathematician(saved.id)
        ? saved.id
        : deck.mathematicianId;
  const querySpotlight = params.get("spotlight");
  const included =
    querySpotlight === "0"
      ? false
      : querySpotlight === "1" || queryId
        ? true
        : (saved.included ?? true);

  const spotlight = useMemo(
    () => createMathematicianSpotlight(selectedId),
    [selectedId],
  );
  const baseSlides = [...deck.slides];
  const insertionIndex = deck.spotlightInsertionIndex;
  const slides = [
    ...baseSlides.slice(0, insertionIndex),
    ...spotlight.slides,
    ...baseSlides.slice(insertionIndex),
  ];
  const printOptions = useMemo(
    () =>
      remapPrintOptions(deck.printOptions ?? [], (index) =>
        index < insertionIndex ? index : index + spotlight.slides.length,
      ),
    [deck.printOptions, insertionIndex, spotlight.slides.length],
  );

  const savePreference = (id: string, isIncluded: boolean) => {
    const url = new URL(window.location.href);
    url.searchParams.set("mathematician", id);
    if (isIncluded) url.searchParams.delete("spotlight");
    else url.searchParams.set("spotlight", "0");
    window.history.replaceState(null, "", url);
    preference.setValue(JSON.stringify({ id, included: isIncluded }));
  };

  const selectMathematician = (id: string) => {
    savePreference(id, included);
  };

  const setSpotlightIncluded = (nextIncluded: boolean) => {
    savePreference(selectedId, nextIncluded);
  };

  return (
    <PresentationDeck
      key={`${deck.deckId}-${selectedId}-${included}`}
      deckId={deck.deckId}
      slides={slides}
      printOptions={printOptions}
      titleSlideIndex={deck.titleSlideIndex}
      finalSlideOverlay={<LectureNavigation lectureId={lectureId} />}
      excludedSlideGroups={included ? [] : [mathematicianSupplementGroup]}
      titleSlideOverlay={
        <MathematicianPicker
          positionKey={`${deck.deckId}-mathematician-position-v1`}
          selectedId={selectedId}
          included={included}
          onSelect={selectMathematician}
          onIncludedChange={setSpotlightIncluded}
        />
      }
      renderSlide={({ index, reveal, revealStep, number }) => {
        const target = spotlightSlideTarget(
          index,
          insertionIndex,
          spotlight.slides.length,
        );
        const render = target.spotlight
          ? spotlight.renderSlide
          : deck.renderSlide;
        return render({ index: target.index, reveal, revealStep, number });
      }}
    />
  );
}
