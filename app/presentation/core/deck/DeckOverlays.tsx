import {
  keyShortcut,
  controlShortcuts,
  extraShortcuts,
  shortcutLabel,
} from "../keyboardShortcuts";
import { Fragment } from "react";
import { SlideOverview } from "./SlideOverview";
import { ControlIcon } from "./ControlIcon";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "notesOpen"
  | "setNotesOpen"
  | "slides"
  | "index"
  | "overviewOpen"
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
  | "helpOpen"
  | "setHelpOpen"
>;

export function DeckOverlays({
  notesOpen,
  setNotesOpen,
  slides,
  index,
  overviewOpen,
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
  helpOpen,
  setHelpOpen,
}: Props) {
  return (
    <>
      {notesOpen && (
        <aside className="notes-panel" aria-label="Speaker notes">
          <button
            className="toolbar-close"
            aria-label="Close speaker notes"
            {...keyShortcut("Escape N", "Close speaker notes")}
            onClick={() => setNotesOpen(false)}
          >
            <ControlIcon name="x" />
          </button>
          <div>
            <b>{slides[index].timing}</b>
            <h2>{slides[index].title}</h2>
          </div>
          <p>{slides[index].note}</p>
          {slides[index].source && (
            <small>
              <b>Sources</b>
              <br />
              {slides[index].source}
            </small>
          )}
        </aside>
      )}

      {overviewOpen && (
        <SlideOverview
          slides={slides}
          index={index}
          exerciseOnly={exerciseOnly}
          setOverviewOpen={setOverviewOpen}
          overviewSlideIndexes={overviewSlideIndexes}
          uncheckedSlideSet={uncheckedSlideSet}
          setSlidesSelected={setSlidesSelected}
          hiddenSlideSet={hiddenSlideSet}
          go={go}
          exerciseNumbers={exerciseNumbers}
          scratchpadOpen={scratchpadOpen}
          notesPageList={notesPageList}
          activeNotesKey={activeNotesKey}
          updateNotesPages={updateNotesPages}
          openNotesPage={openNotesPage}
        />
      )}
      {helpOpen && (
        <div className="modal help" role="dialog" aria-label="Keyboard shortcuts">
          <button
            className="modal-close"
            aria-label="Close keyboard help"
            {...keyShortcut("Escape ?", "Close keyboard help")}
            onClick={() => setHelpOpen(false)}
          >
            ×
          </button>
          <h2>Presentation controls</h2>
          <p>
            Shortcuts work outside text fields. Open a panel to use its local shortcuts,
            shown in each tooltip.
          </p>
          <dl>
            {[...Object.values(controlShortcuts), ...Object.values(extraShortcuts)].map(
              (shortcut) => (
                <Fragment key={shortcut.keys}>
                  <dt>{shortcutLabel(shortcut.keys)}</dt>
                  <dd>{shortcut.description}</dd>
                </Fragment>
              ),
            )}
            <dt>Tab / Enter</dt>
            <dd>
              Focus and activate panel choices. Arrow keys adjust a focused field.
            </dd>
            <dt>Swipe</dt>
            <dd>Swipe left or right to navigate. Stylus input draws.</dd>
          </dl>
        </div>
      )}
    </>
  );
}
