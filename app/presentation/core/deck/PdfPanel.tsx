import { shortcutProps, extraShortcuts, keyShortcut } from "../keyboardShortcuts";
import type { DeckController } from "./useDeckController";
import { globalPdfOptions, isPrintOptionExcluded } from "../printOptions.mjs";
import { PdfOption } from "./PdfOption";

type Props = Pick<
  DeckController,
  | "pdfPanelOpen"
  | "setPdfPanelOpen"
  | "setPdfRange"
  | "slides"
  | "index"
  | "pdfRange"
  | "updatePdfRange"
  | "printOptions"
  | "pdfExclusions"
  | "setPdfExclusions"
  | "exercisesOnlyForPdf"
  | "setExercisesOnlyForPdf"
  | "revealAnswersForPdf"
  | "setRevealAnswersForPdf"
  | "excludeExercisesFromPdf"
  | "setExcludeExercisesFromPdf"
  | "includeUncheckedSlidesInPdf"
  | "setIncludeUncheckedSlidesInPdf"
  | "includeBlankNotesInPdf"
  | "setIncludeBlankNotesInPdf"
  | "printableNotesPages"
  | "printableSlideIndexes"
  | "printablePageCount"
  | "beginPdfExport"
>;

export function PdfPanel({
  pdfPanelOpen,
  setPdfPanelOpen,
  setPdfRange,
  slides,
  index,
  pdfRange,
  updatePdfRange,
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
  printableNotesPages,
  printableSlideIndexes,
  printablePageCount,
  beginPdfExport,
}: Props) {
  const values = {
    exercisesOnlyForPdf,
    revealAnswersForPdf,
    excludeExercisesFromPdf,
    includeBlankNotesInPdf,
    includeUncheckedSlidesInPdf,
  };
  const setters = {
    exercisesOnlyForPdf: (checked: boolean) => {
      setExercisesOnlyForPdf(checked);
      if (checked) setExcludeExercisesFromPdf(false);
    },
    revealAnswersForPdf: setRevealAnswersForPdf,
    excludeExercisesFromPdf: (checked: boolean) => {
      setExcludeExercisesFromPdf(checked);
      if (checked) setExercisesOnlyForPdf(false);
    },
    includeBlankNotesInPdf: setIncludeBlankNotesInPdf,
    includeUncheckedSlidesInPdf: setIncludeUncheckedSlidesInPdf,
  };
  return (
    <>
      {pdfPanelOpen && (
        <aside className="theme-panel pdf-panel" aria-label="PDF export options">
          <div className="theme-panel-title">
            <button
              aria-label="Close PDF export options"
              {...shortcutProps(extraShortcuts.close, "Close PDF export options")}
              onClick={() => setPdfPanelOpen(false)}
            >
              ×
            </button>
            <div>
              <b>EXPORT PDF</b>
            </div>
          </div>
          <div className="pdf-presets" aria-label="PDF range presets">
            <button
              type="button"
              aria-label="All slides"
              {...keyShortcut("1", "Select all slides")}
              onClick={() => setPdfRange({ from: 1, to: slides.length })}
            >
              All
            </button>
            <button
              type="button"
              aria-label="Through current"
              {...keyShortcut("2", "Select through current slide")}
              onClick={() => setPdfRange({ from: 1, to: index + 1 })}
            >
              Through here
            </button>
            <button
              type="button"
              aria-label="Current only"
              {...keyShortcut("3", "Select current slide only")}
              onClick={() => setPdfRange({ from: index + 1, to: index + 1 })}
            >
              Current
            </button>
          </div>
          <div className="pdf-range-fields">
            <label>
              <span>FROM</span>
              <input
                aria-label="First slide to export"
                {...keyShortcut("4", "Focus first slide to export")}
                type="number"
                min="1"
                max={slides.length}
                value={pdfRange.from}
                onChange={(event) => updatePdfRange("from", Number(event.target.value))}
              />
            </label>
            <i aria-hidden="true">→</i>
            <label>
              <span>TO</span>
              <input
                aria-label="Last slide to export"
                {...keyShortcut("5", "Focus last slide to export")}
                type="number"
                min="1"
                max={slides.length}
                value={pdfRange.to}
                onChange={(event) => updatePdfRange("to", Number(event.target.value))}
              />
            </label>
          </div>
          <fieldset className="pdf-option-group" aria-label="General options">
            <legend>General</legend>
            {Object.entries(globalPdfOptions).map(([key, option]) => {
              const id = key as keyof typeof globalPdfOptions;
              return (
                <PdfOption
                  key={id}
                  id={`pdf-global-${id}`}
                  {...option}
                  checked={values[id]}
                  onChange={setters[id]}
                />
              );
            })}
          </fieldset>
          {printOptions.length > 0 && (
            <fieldset className="pdf-option-group pdf-local-options">
              <legend>This lecture</legend>
              {printOptions.map((option, position) => (
                <PdfOption
                  key={option.id}
                  id={`pdf-local-${option.id}`}
                  label={option.label}
                  description={option.description}
                  shortcut={
                    position === 0
                      ? "6"
                      : position < 10
                        ? `Shift+${position}`
                        : undefined
                  }
                  checked={isPrintOptionExcluded(option, pdfExclusions)}
                  onChange={(checked) =>
                    setPdfExclusions((current) => ({
                      ...current,
                      [option.id]: checked,
                    }))
                  }
                />
              ))}
            </fieldset>
          )}
          <p className="pdf-range-summary">
            <span>
              <b>{printableSlideIndexes.length}</b> slide
              {printableSlideIndexes.length === 1 ? "" : "s"}
              {printableNotesPages.length > 0 && (
                <>
                  {" "}
                  + <b>{printableNotesPages.length}</b> notes page
                  {printableNotesPages.length === 1 ? "" : "s"}
                </>
              )}
            </span>
            {printablePageCount >
              printableSlideIndexes.length + printableNotesPages.length && (
              <span>
                {" "}
                · <b>{printablePageCount}</b> PDF pages including animation frames
              </span>
            )}
          </p>
          <button
            {...keyShortcut("Shift+Enter", "Export selected slides to PDF")}
            className="pdf-export-action"
            type="button"
            aria-label="Export selected slides to PDF"
            disabled={printableSlideIndexes.length === 0}
            onClick={beginPdfExport}
          >
            Export PDF
          </button>
        </aside>
      )}
    </>
  );
}
