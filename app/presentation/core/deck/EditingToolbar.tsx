import { extraShortcuts, shortcutProps } from "../keyboardShortcuts";
import { ControlIcon } from "./ControlIcon";
import type { DeckController } from "./useDeckController";
import { TextFormattingControls } from "./TextFormattingControls";

type Props = Pick<
  DeckController,
  | "editMode"
  | "annotationTool"
  | "slideFullscreen"
  | "contextToolbarPinned"
  | "setContextToolbarPinned"
  | "setEditMode"
  | "actionItemsOpen"
  | "resetSlide"
  | "textFormat"
  | "formatText"
>;

export function EditingToolbar({
  editMode,
  annotationTool,
  slideFullscreen,
  contextToolbarPinned,
  setContextToolbarPinned,
  setEditMode,
  actionItemsOpen,
  resetSlide,
  textFormat,
  formatText,
}: Props) {
  return (
    <>
      {(editMode || annotationTool !== "none") && (
        <button
          className="context-toolbar-reveal-zone"
          aria-label="Show editing toolbar"
          aria-keyshortcuts={extraShortcuts.pin.keys}
          title={shortcutProps(extraShortcuts.pin, "Show editing toolbar").title}
          tabIndex={slideFullscreen && !contextToolbarPinned ? 0 : -1}
          onClick={() => setContextToolbarPinned(true)}
        />
      )}
      {editMode && (
        <aside className="edit-toolbar" aria-label="Slide text editor">
          <button
            className="toolbar-close"
            aria-label="Close text editor"
            {...shortcutProps(extraShortcuts.close, "Done editing")}
            onClick={() => setEditMode(false)}
          >
            <ControlIcon name="x" />
          </button>
          <span
            className="annotation-tool-mark"
            role="img"
            aria-label="Text editing"
            title={
              actionItemsOpen
                ? "Click text to edit for this showing"
                : "Click text to edit; saves locally"
            }
          >
            <ControlIcon name="type" />
          </span>
          <button
            className="context-toolbar-pin"
            aria-pressed={contextToolbarPinned}
            aria-label={
              contextToolbarPinned
                ? "Auto-hide editing toolbar"
                : "Keep editing toolbar visible"
            }
            {...shortcutProps(extraShortcuts.pin)}
            onClick={() => setContextToolbarPinned((current) => !current)}
          >
            <ControlIcon name={contextToolbarPinned ? "pin-off" : "pin"} />
          </button>
          <button
            aria-label={actionItemsOpen ? "New placeholders" : "Restore slide text"}
            {...shortcutProps(
              extraShortcuts.restore,
              actionItemsOpen ? "New placeholders" : "Restore slide text",
            )}
            onClick={resetSlide}
          >
            <ControlIcon name="undo-2" />
          </button>
          <TextFormattingControls textFormat={textFormat} formatText={formatText} />
        </aside>
      )}
    </>
  );
}
