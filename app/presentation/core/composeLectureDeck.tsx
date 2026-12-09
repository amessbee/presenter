import type { ResolvedPrintExclusion, SlideMeta, SlideRendererProps } from "./types";
import { remapPrintOptions } from "./printOptions.mjs";
import { spotlightInsertionIndex as primarySpotlightIndex } from "./spotlightPlacement";
import { ExampleLabelContext } from "./ExerciseNumbering";

type SlideSource = {
  slides: readonly SlideMeta[];
  renderSlide: (props: SlideRendererProps) => React.ReactNode;
};

type SlideInclude = {
  source: SlideSource;
  sourceId: string;
  sourceIndexes: readonly number[];
  /** Zero-based boundary before a primary slide; primary length means append. */
  insertBeforeIndex: number;
  exampleLabel?: string;
};

type Composition = {
  primary: SlideSource;
  includes?: readonly SlideInclude[];
  printOptions?: readonly ResolvedPrintExclusion[];
};

type SlideEntry = {
  source: SlideSource;
  sourceIndex: number;
  exampleLabel?: string;
};

/**
 * Compose reusable slides without cloning their content or renderer. Imported
 * slides keep their source lecture's visuals, notes, references, and behavior.
 */
export function composeLectureDeck({
  primary,
  includes = [],
  printOptions = [],
}: Composition) {
  if (primary.slides.length === 0) {
    throw new Error("A composed lecture needs at least one primary slide.");
  }

  const includesByBoundary = new Map<number, SlideInclude[]>();
  for (const include of includes) {
    if (
      !Number.isInteger(include.insertBeforeIndex) ||
      include.insertBeforeIndex < 0 ||
      include.insertBeforeIndex > primary.slides.length
    ) {
      throw new Error(`Lecture ${include.sourceId} has an invalid insertion boundary.`);
    }
    for (const sourceIndex of include.sourceIndexes) {
      if (
        !Number.isInteger(sourceIndex) ||
        sourceIndex < 0 ||
        sourceIndex >= include.source.slides.length
      ) {
        throw new Error(
          `Lecture ${include.sourceId} slide index ${sourceIndex} is out of bounds.`,
        );
      }
    }
    const boundaryIncludes = includesByBoundary.get(include.insertBeforeIndex) ?? [];
    boundaryIncludes.push(include);
    includesByBoundary.set(include.insertBeforeIndex, boundaryIncludes);
  }

  const entries: SlideEntry[] = [];
  const primaryPositions: number[] = [];
  for (let boundary = 0; boundary <= primary.slides.length; boundary++) {
    for (const include of includesByBoundary.get(boundary) ?? []) {
      for (const sourceIndex of include.sourceIndexes) {
        entries.push({
          source: include.source,
          sourceIndex,
          exampleLabel:
            include.source.slides[sourceIndex].kind === "exercise"
              ? include.exampleLabel
              : undefined,
        });
      }
    }
    if (boundary < primary.slides.length) {
      primaryPositions[boundary] = entries.length;
      entries.push({
        source: primary,
        sourceIndex: boundary,
      });
    }
  }

  const spotlightAnchor = primarySpotlightIndex(primary.slides);
  const spotlightInsertionIndex = primaryPositions[spotlightAnchor - 1] + 1;
  const titleSlideIndex = primaryPositions[0];

  return {
    slides: entries.map((entry) => {
      const slide = entry.source.slides[entry.sourceIndex];
      return entry.exampleLabel ? { ...slide, kind: "activity" as const } : slide;
    }),
    renderSlide({ index, reveal, revealStep, number = index + 1 }: SlideRendererProps) {
      const entry = entries[index];
      if (!entry) throw new Error(`Composed slide index ${index} is out of bounds.`);
      const rendered = entry.source.renderSlide({
        index: entry.sourceIndex,
        // A source exercise reused as a worked example includes its answer.
        reveal: entry.exampleLabel ? true : reveal,
        revealStep: entry.exampleLabel ? undefined : revealStep,
        number,
      });
      return entry.exampleLabel ? (
        <ExampleLabelContext.Provider value={entry.exampleLabel}>
          {rendered}
        </ExampleLabelContext.Provider>
      ) : (
        rendered
      );
    },
    printOptions: remapPrintOptions(printOptions, (index) => {
      const position = primaryPositions[index];
      if (position === undefined) {
        throw new Error(`Primary print-option slide index ${index} is out of bounds.`);
      }
      return position;
    }),
    spotlightInsertionIndex,
    titleSlideIndex,
  };
}
