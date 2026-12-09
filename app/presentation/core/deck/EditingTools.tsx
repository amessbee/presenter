import { keyShortcut, shortcutProps, controlShortcuts } from "../keyboardShortcuts";
import { ControlIcon } from "./ControlIcon";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "editToolsRef"
  | "editToolsOpen"
  | "closeEditingTools"
  | "scratchpadOpen"
  | "editMode"
  | "endStroke"
  | "setAnnotationTool"
  | "setEditMode"
  | "annotationTool"
  | "setTool"
>;

export function EditingTools({
  editToolsRef,
  editToolsOpen,
  closeEditingTools,
  scratchpadOpen,
  editMode,
  endStroke,
  setAnnotationTool,
  setEditMode,
  annotationTool,
  setTool,
}: Props) {
  return (
    <>
      <aside
        ref={editToolsRef}
        id="editing-tools-panel"
        className="editing-tools-panel"
        aria-label="Editing tools"
        hidden={!editToolsOpen}
      >
        {editToolsOpen && (
          <button
            className="toolbar-close"
            aria-label="Close editing tools"
            {...keyShortcut("Escape", "Close editing tools")}
            onClick={closeEditingTools}
          >
            <ControlIcon name="x" />
          </button>
        )}
        <div className="editing-tools-options">
          <button
            className={editMode ? "active" : ""}
            aria-pressed={editMode}
            aria-label="Toggle slide text editing"
            {...shortcutProps(controlShortcuts.edit)}
            onClick={() => {
              endStroke();
              closeEditingTools();
              setAnnotationTool("none");
              setEditMode((v) => !v);
            }}
            disabled={scratchpadOpen}
          >
            <ControlIcon name="type" />
          </button>
          <button
            className={annotationTool === "pen" ? "active" : ""}
            aria-pressed={annotationTool === "pen"}
            aria-label="Toggle pen"
            {...shortcutProps(controlShortcuts.pen)}
            onClick={() => setTool("pen")}
          >
            <ControlIcon name="pen-tool" />
          </button>
          <button
            className={annotationTool === "highlighter" ? "active" : ""}
            aria-pressed={annotationTool === "highlighter"}
            aria-label="Toggle highlighter"
            {...shortcutProps(controlShortcuts.highlighter)}
            onClick={() => setTool("highlighter")}
          >
            <ControlIcon name="highlighter" />
          </button>
          <button
            className={annotationTool === "blackout" ? "active" : ""}
            aria-pressed={annotationTool === "blackout"}
            aria-label="Toggle blackout mask"
            {...shortcutProps(controlShortcuts.blackout)}
            onClick={() => setTool("blackout")}
          >
            <ControlIcon name="paint-blob" />
          </button>
          <button
            className={annotationTool === "shape" ? "active" : ""}
            aria-pressed={annotationTool === "shape"}
            aria-label="Toggle shapes"
            {...shortcutProps(controlShortcuts.shapes)}
            onClick={() => setTool("shape")}
          >
            <ControlIcon name="shapes" />
          </button>
        </div>
      </aside>
    </>
  );
}
