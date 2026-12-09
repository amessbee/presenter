import { AnimationPrintContext } from "../AnimationPrintContext";
import { Fragment } from "react";
import BlankNotesSlide from "../../layouts/BlankNotesSlide";
import { AnnotationStrokes } from "../AnnotationStrokes";
import { ExerciseNumberContext } from "../ExerciseNumbering";
import { defaultScratchpadTable, scratchpadAnnotationPrefix } from "./deckShared";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "printMode"
  | "pdfReady"
  | "pdfError"
  | "printableSlideIndexes"
  | "printableAnimationPages"
  | "printablePageCount"
  | "printableNotesPages"
  | "annotations"
  | "scratchpadTables"
  | "printDeckRef"
  | "slides"
  | "printExerciseNumbers"
  | "renderSlide"
  | "includedSlideIndexes"
  | "revealAnswersForPdf"
>;

export function PrintDeck({
  printMode,
  pdfReady,
  pdfError,
  printableSlideIndexes,
  printableAnimationPages,
  printablePageCount,
  printableNotesPages,
  annotations,
  scratchpadTables,
  printDeckRef,
  slides,
  printExerciseNumbers,
  renderSlide,
  includedSlideIndexes,
  revealAnswersForPdf,
}: Props) {
  return (
    <>
      {printMode && (
        <>
          {!pdfReady && (
            <div className="pdf-status" role={pdfError ? "alert" : "status"}>
              {pdfError ?? `Preparing ${printablePageCount} PDF pages…`}
            </div>
          )}
          <div className="print-deck" ref={printDeckRef}>
            {printableSlideIndexes.map((sourceIndex) => {
              const slide = slides[sourceIndex];
              return (
                <Fragment key={`${sourceIndex}-${slide.title}`}>
                  {printableAnimationPages.get(sourceIndex)!.map((page) => (
                    <section
                      key={page.index}
                      data-keyframe-index={page.index}
                      data-keyframe-count={page.count}
                      className="print-slide"
                      data-slide-kind={slide.kind}
                      data-slide-title={slide.title}
                      data-source-index={sourceIndex}
                    >
                      <AnimationPrintContext.Provider value={page}>
                        <div className="slide-motion">
                          <ExerciseNumberContext.Provider
                            value={printExerciseNumbers.get(sourceIndex)}
                          >
                            {renderSlide({
                              index: sourceIndex,
                              number: includedSlideIndexes.indexOf(sourceIndex) + 1,
                              reveal:
                                slides[sourceIndex].kind === "exercise"
                                  ? revealAnswersForPdf
                                  : true,
                            })}
                          </ExerciseNumberContext.Provider>
                        </div>
                      </AnimationPrintContext.Provider>
                    </section>
                  ))}
                  {printableNotesPages
                    .filter((page) => page.sourceIndex === sourceIndex)
                    .map((page) => {
                      const table = {
                        ...defaultScratchpadTable,
                        ...scratchpadTables[page.key],
                      };
                      return (
                        <section
                          key={page.key}
                          data-notes-key={page.key}
                          className="print-slide print-notes-page"
                          data-slide-title={`Notes ${page.number} for slide ${sourceIndex + 1}: ${slide.title}`}
                          data-source-index={sourceIndex}
                        >
                          <BlankNotesSlide
                            slideNumber={sourceIndex + 1}
                            notesNumber={page.number}
                            tableRows={table.rows}
                            tableColumns={table.columns}
                            showTable={table.visible}
                          />
                          <svg
                            className="annotation-layer"
                            viewBox="0 0 1000 562.5"
                            preserveAspectRatio="none"
                            aria-label={`Handwritten notes for slide ${sourceIndex + 1}`}
                          >
                            <AnnotationStrokes
                              strokes={
                                annotations[
                                  `${scratchpadAnnotationPrefix}-${page.key}`
                                ] ?? []
                              }
                            />
                          </svg>
                        </section>
                      );
                    })}
                </Fragment>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
