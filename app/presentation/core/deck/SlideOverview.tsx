import { Fragment } from "react";
import { keyShortcut } from "../keyboardShortcuts";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "slides"
  | "index"
  | "exerciseOnly"
  | "setOverviewOpen"
  | "overviewSlideIndexes"
  | "uncheckedSlideSet"
  | "setSlidesSelected"
  | "hiddenSlideSet"
  | "go"
  | "exerciseNumbers"
  | "scratchpadOpen"
  | "notesPageList"
  | "activeNotesKey"
  | "updateNotesPages"
  | "openNotesPage"
>;

export function SlideOverview({
  slides,
  index,
  exerciseOnly,
  setOverviewOpen,
  overviewSlideIndexes,
  uncheckedSlideSet,
  setSlidesSelected,
  hiddenSlideSet,
  go,
  exerciseNumbers,
  scratchpadOpen,
  notesPageList,
  activeNotesKey,
  updateNotesPages,
  openNotesPage,
}: Props) {
  const overviewNotes = notesPageList.filter((page) =>
    overviewSlideIndexes.includes(page.sourceIndex),
  );
  const selectedNotes = overviewNotes.filter((page) => page.selected);
  const selectedCount =
    overviewSlideIndexes.filter((slideIndex) => !uncheckedSlideSet.has(slideIndex))
      .length + selectedNotes.length;
  const selectAll = (selected: boolean) => {
    setSlidesSelected(overviewSlideIndexes, selected);
    updateNotesPages(
      overviewNotes.map((page) => page.key),
      selected,
    );
  };
  return (
    <div
      className="modal overview"
      role="dialog"
      aria-modal="true"
      aria-label={exerciseOnly ? "Exercise slide overview" : "Slide overview"}
    >
      <button
        className="modal-close"
        aria-label="Close slide overview"
        {...keyShortcut("Escape O", "Close slide overview")}
        onClick={() => setOverviewOpen(false)}
      >
        ×
      </button>
      <div className="overview-selection">
        <h2>{exerciseOnly ? "Exercise slide overview" : "Slide overview"}</h2>
        <p>
          Unchecked slides are skipped during presentation and omitted from PDF export
          unless included in export options.
        </p>
        <div className="overview-selection-actions">
          <span role="status">
            {selectedCount} of {overviewSlideIndexes.length + overviewNotes.length}{" "}
            selected
          </span>
          <button type="button" onClick={() => selectAll(true)}>
            Select all
          </button>
          <button type="button" onClick={() => selectAll(false)}>
            Deselect all
          </button>
        </div>
        {selectedCount === 0 && (
          <p>No slides selected. Select a slide to resume the presentation.</p>
        )}
      </div>
      <div className="overview-grid">
        {overviewSlideIndexes.map((slideIndex) => {
          const slide = slides[slideIndex];
          const selected = !uncheckedSlideSet.has(slideIndex);
          return (
            <Fragment key={slideIndex}>
              <div className={`overview-card ${selected ? "" : "unchecked-slide"}`}>
                <label className="overview-slide-selection">
                  <input
                    type="checkbox"
                    checked={selected}
                    aria-label={`Include slide ${slideIndex + 1}: ${slide.title}`}
                    onChange={(event) =>
                      setSlidesSelected([slideIndex], event.target.checked)
                    }
                  />
                </label>
                <button
                  type="button"
                  title={`Open slide ${slideIndex + 1}: ${slide.title} (Enter when focused)`}
                  aria-keyshortcuts="Enter"
                  className={`${slideIndex === index && !scratchpadOpen ? "current" : ""} ${hiddenSlideSet.has(slideIndex) ? "hidden-slide" : ""} ${slide.kind === "exercise" ? "exercise-slide" : ""}`}
                  onClick={() => {
                    go(slideIndex);
                    setOverviewOpen(false);
                  }}
                >
                  <span>{String(slideIndex + 1).padStart(2, "0")}</span>
                  <b>{slide.title}</b>
                  <small>
                    {hiddenSlideSet.has(slideIndex) ? "HIDDEN · " : ""}
                    {slide.kind === "exercise"
                      ? `EXERCISE ${exerciseNumbers.get(slideIndex)} · `
                      : ""}
                    {slide.timing}
                  </small>
                </button>
              </div>
              {overviewNotes
                .filter((page) => page.sourceIndex === slideIndex)
                .map((page) => (
                  <div
                    key={page.key}
                    data-notes-key={page.key}
                    className={`overview-card notes-card ${!page.selected ? "unchecked-slide" : ""}`}
                  >
                    <label className="overview-slide-selection">
                      <input
                        type="checkbox"
                        checked={page.selected}
                        aria-label={`Include notes for slide ${slideIndex + 1}${page.number > 1 ? `, page ${page.number}` : ""}`}
                        onChange={(event) =>
                          updateNotesPages([page.key], event.target.checked)
                        }
                      />
                    </label>
                    <button
                      type="button"
                      aria-label={`Open notes for slide ${slideIndex + 1}: ${slide.title}, page ${page.number}`}
                      title="Open notes (Enter when focused)"
                      aria-keyshortcuts="Enter"
                      className={
                        scratchpadOpen && page.key === activeNotesKey ? "current" : ""
                      }
                      onClick={() => openNotesPage(slideIndex, page.key)}
                    >
                      <span>NOTES · {String(slideIndex + 1).padStart(2, "0")}</span>
                      <b>{slide.title}</b>
                      <small>Notes page {page.number}</small>
                    </button>
                  </div>
                ))}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
