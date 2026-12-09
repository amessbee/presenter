import { keyShortcut, shortcutProps, extraShortcuts } from "../keyboardShortcuts";
import ShapePicker from "../ShapePicker";
import { ControlIcon } from "./ControlIcon";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "annotationTool"
  | "annotationToolbarRef"
  | "scratchpadOpen"
  | "endStroke"
  | "setAnnotationTool"
  | "scratchpadTable"
  | "toggleScratchpadTable"
  | "setScratchpadTableDimension"
  | "contextToolbarPinned"
  | "setContextToolbarPinned"
  | "annotationColor"
  | "setActiveAnnotationColor"
  | "annotationWidth"
  | "setActiveAnnotationWidth"
  | "canFillShape"
  | "activeShapeFill"
  | "setActiveShapeFill"
  | "shapeFillColor"
  | "rotateShape"
  | "stretchSelectedShape"
  | "selectedShape"
  | "deleteSelectedShape"
  | "removeLastBlackout"
  | "hasBlackouts"
  | "clearBlackouts"
  | "undoAnnotation"
  | "slideAnnotations"
  | "clearAnnotations"
  | "shapeKind"
  | "chooseShape"
>;

export function AnnotationToolbar({
  annotationTool,
  annotationToolbarRef,
  scratchpadOpen,
  endStroke,
  setAnnotationTool,
  scratchpadTable,
  toggleScratchpadTable,
  setScratchpadTableDimension,
  contextToolbarPinned,
  setContextToolbarPinned,
  annotationColor,
  setActiveAnnotationColor,
  annotationWidth,
  setActiveAnnotationWidth,
  canFillShape,
  activeShapeFill,
  setActiveShapeFill,
  shapeFillColor,
  rotateShape,
  stretchSelectedShape,
  selectedShape,
  deleteSelectedShape,
  removeLastBlackout,
  hasBlackouts,
  clearBlackouts,
  undoAnnotation,
  slideAnnotations,
  clearAnnotations,
  shapeKind,
  chooseShape,
}: Props) {
  return (
    <>
      {annotationTool !== "none" && (
        <aside
          className={`annotation-toolbar ${annotationTool === "blackout" ? "blackout-mode" : ""} ${annotationTool === "shape" ? "shape-mode" : ""}`}
          aria-label="Annotation controls"
          ref={annotationToolbarRef}
          tabIndex={-1}
        >
          <button
            className="annotation-done toolbar-close"
            aria-label="Close annotation toolbar"
            {...keyShortcut("Escape", "Done annotating")}
            onClick={() => {
              endStroke();
              setAnnotationTool("none");
            }}
          >
            <ControlIcon name="x" />
          </button>
          <span
            className="annotation-tool-mark"
            role="img"
            aria-label={
              annotationTool === "pen"
                ? "Pen"
                : annotationTool === "highlighter"
                  ? "Highlighter"
                  : annotationTool === "shape"
                    ? "Shapes"
                    : "Blackout mask"
            }
            title={
              annotationTool === "pen"
                ? "Pen"
                : annotationTool === "highlighter"
                  ? "Highlighter"
                  : annotationTool === "shape"
                    ? "Shapes"
                    : "Blackout mask"
            }
          >
            <ControlIcon
              name={
                annotationTool === "pen"
                  ? "pen-tool"
                  : annotationTool === "highlighter"
                    ? "highlighter"
                    : annotationTool === "shape"
                      ? "shapes"
                      : "paint-blob"
              }
            />
          </span>
          {scratchpadOpen && (
            <div
              className={`scratch-table-controls${
                scratchpadTable.visible ? " is-open" : ""
              }`}
              aria-label="Truth table controls"
            >
              <button
                className="scratch-table-toggle"
                aria-pressed={scratchpadTable.visible}
                aria-label={
                  scratchpadTable.visible ? "Remove truth table" : "Insert truth table"
                }
                {...shortcutProps(
                  extraShortcuts.table,
                  scratchpadTable.visible
                    ? "Remove truth table"
                    : `Insert a ${scratchpadTable.rows}-row, ${scratchpadTable.columns}-column truth table`,
                )}
                onClick={toggleScratchpadTable}
              >
                <ControlIcon name="table-2" />
              </button>
              {scratchpadTable.visible && (
                <>
                  <label title={keyShortcut("1", "Focus truth-value rows").title}>
                    <ControlIcon name="rows-3" />
                    <input
                      aria-label="Truth-value rows"
                      {...keyShortcut("1", "Focus truth-value rows")}
                      type="number"
                      min="1"
                      max="12"
                      value={scratchpadTable.rows}
                      onChange={(event) =>
                        setScratchpadTableDimension("rows", Number(event.target.value))
                      }
                    />
                  </label>
                  <label title={keyShortcut("2", "Focus truth table columns").title}>
                    <ControlIcon name="columns-3" />
                    <input
                      aria-label="Truth table columns"
                      {...keyShortcut("2", "Focus truth table columns")}
                      type="number"
                      min="2"
                      max="8"
                      value={scratchpadTable.columns}
                      onChange={(event) =>
                        setScratchpadTableDimension(
                          "columns",
                          Number(event.target.value),
                        )
                      }
                    />
                  </label>
                </>
              )}
            </div>
          )}
          <button
            className="context-toolbar-pin"
            aria-pressed={contextToolbarPinned}
            aria-label={
              contextToolbarPinned
                ? "Auto-hide annotation toolbar"
                : "Keep annotation toolbar visible"
            }
            {...shortcutProps(
              extraShortcuts.pin,
              contextToolbarPinned
                ? "Auto-hide at the top edge"
                : "Keep visible in full-bleed mode",
            )}
            onClick={() => setContextToolbarPinned((current) => !current)}
          >
            <ControlIcon name={contextToolbarPinned ? "pin-off" : "pin"} />
          </button>
          {annotationTool !== "blackout" && (
            <label
              className="annotation-setting annotation-color-setting"
              title={
                keyShortcut(
                  "L",
                  annotationTool === "shape"
                    ? "Focus shape color"
                    : annotationTool === "pen"
                      ? "Focus pen color"
                      : "Focus highlighter color",
                ).title
              }
            >
              <ControlIcon name="palette" />
              <input
                aria-label={
                  annotationTool === "shape"
                    ? "Shape color"
                    : annotationTool === "pen"
                      ? "Pen color"
                      : "Highlighter color"
                }
                type="color"
                {...keyShortcut("L", "Focus annotation color")}
                value={annotationColor}
                onChange={(event) => setActiveAnnotationColor(event.target.value)}
              />
            </label>
          )}
          <label
            className="annotation-setting annotation-size-setting"
            title={
              keyShortcut(
                "J",
                annotationTool === "blackout"
                  ? "Focus blackout size"
                  : "Focus stroke size",
              ).title
            }
          >
            <ControlIcon name="sliders-horizontal" />
            <input
              aria-label={
                annotationTool === "blackout" ? "Blackout size" : "Stroke size"
              }
              type="range"
              {...keyShortcut("J", "Focus annotation size; use arrow keys to adjust")}
              min={annotationTool === "blackout" ? 40 : 2}
              max={annotationTool === "blackout" ? 240 : 32}
              step={annotationTool === "blackout" ? 10 : 1}
              value={annotationWidth}
              onChange={(event) => setActiveAnnotationWidth(Number(event.target.value))}
            />
          </label>
          {annotationTool === "shape" && (
            <div className="shape-fill-controls" role="group" aria-label="Shape fill">
              <button
                type="button"
                aria-label="Toggle shape fill"
                aria-pressed={canFillShape && activeShapeFill !== "none"}
                {...keyShortcut("Shift+F", "Toggle fill for closed shapes")}
                disabled={!canFillShape}
                onClick={() =>
                  setActiveShapeFill(
                    activeShapeFill === "none" ? shapeFillColor : "none",
                  )
                }
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect
                    x="4"
                    y="4"
                    width="16"
                    height="16"
                    rx="3"
                    fill={
                      canFillShape && activeShapeFill !== "none"
                        ? activeShapeFill
                        : "none"
                    }
                  />
                  {(!canFillShape || activeShapeFill === "none") && (
                    <path d="M4 20L20 4" />
                  )}
                </svg>
              </button>
              <input
                type="color"
                aria-label="Shape fill color"
                {...keyShortcut("Shift+L", "Choose a fill color for closed shapes")}
                disabled={!canFillShape}
                value={activeShapeFill === "none" ? shapeFillColor : activeShapeFill}
                onChange={(event) => setActiveShapeFill(event.target.value)}
              />
            </div>
          )}
          {annotationTool === "shape" && (
            <div
              className="shape-actions"
              role="group"
              aria-label="Transform selected shape"
            >
              {[
                {
                  label: "Rotate shape left",
                  keys: "[",
                  icon: "↶",
                  run: () => rotateShape(-15),
                },
                {
                  label: "Rotate shape right",
                  keys: "] Shift+R",
                  icon: "↷",
                  run: () => rotateShape(15),
                },
                {
                  label: "Narrower shape",
                  keys: "Shift+ArrowLeft",
                  path: "M2 12h6m-3-3 3 3-3 3m17-3h-6m3-3-3 3 3 3M12 5v14",
                  run: () => stretchSelectedShape(0, 1 / 1.1),
                },
                {
                  label: "Wider shape",
                  keys: "Shift+ArrowRight",
                  path: "M9 12H2m3-3-3 3 3 3m10-3h7m-3-3 3 3-3 3M12 5v14",
                  run: () => stretchSelectedShape(0, 1.1),
                },
                {
                  label: "Shorter shape",
                  keys: "Shift+ArrowUp",
                  path: "M12 2v6m-3-3 3 3 3-3m-3 17v-6m-3 3 3-3 3 3M5 12h14",
                  run: () => stretchSelectedShape(1, 1 / 1.1),
                },
                {
                  label: "Taller shape",
                  keys: "Shift+ArrowDown",
                  path: "M12 9V2m-3 3 3-3 3 3m-3 10v7m-3-3 3 3 3-3M5 12h14",
                  run: () => stretchSelectedShape(1, 1.1),
                },
              ].map((action) => (
                <button
                  key={action.label}
                  type="button"
                  aria-label={action.label}
                  {...keyShortcut(action.keys, action.label)}
                  disabled={!selectedShape}
                  onClick={action.run}
                >
                  {action.icon ? (
                    <span aria-hidden="true">{action.icon}</span>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d={action.path} />
                    </svg>
                  )}
                </button>
              ))}
              <button
                type="button"
                aria-label="Delete selected shape"
                {...keyShortcut("Delete Backspace", "Delete selected shape")}
                disabled={!selectedShape}
                onClick={deleteSelectedShape}
              >
                <ControlIcon name="trash-2" />
              </button>
            </div>
          )}
          {annotationTool === "blackout" ? (
            <>
              <button
                onClick={removeLastBlackout}
                disabled={!hasBlackouts}
                aria-label="Remove last blackout mask"
                {...shortcutProps(extraShortcuts.undo, "Remove last blackout mask")}
              >
                <ControlIcon name="undo-2" />
              </button>
              <button
                onClick={clearBlackouts}
                disabled={!hasBlackouts}
                aria-label="Clear blackout masks"
                {...shortcutProps(extraShortcuts.clear, "Clear blackout masks")}
              >
                <ControlIcon name="trash-2" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={undoAnnotation}
                disabled={!slideAnnotations.length}
                aria-label="Undo last annotation"
                {...shortcutProps(extraShortcuts.undo, "Undo last annotation")}
              >
                <ControlIcon name="undo-2" />
              </button>
              <button
                onClick={clearAnnotations}
                disabled={!slideAnnotations.length}
                aria-label="Clear slide annotations"
                {...shortcutProps(extraShortcuts.clear, "Clear slide annotations")}
              >
                <ControlIcon name="trash-2" />
              </button>
            </>
          )}
          {annotationTool === "shape" && (
            <>
              <ShapePicker
                kind={selectedShape?.shape ?? shapeKind}
                onChoose={chooseShape}
              />
            </>
          )}
        </aside>
      )}
    </>
  );
}
