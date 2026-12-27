import { RetainedSlides } from "./RetainedSlides";
import { beginMathEditing, finishMathEditing } from "./mathEditing";
import BlankNotesSlide from "../../layouts/BlankNotesSlide";
import ActionItemsSlide from "../../layouts/ActionItemsSlide";
import CourseFeedbackSlide from "../../layouts/CourseFeedbackSlide";
import { ExerciseNumberContext } from "../ExerciseNumbering";
import { AnnotationStrokes } from "../AnnotationStrokes";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "liveGraph"
  | "stageRef"
  | "editMode"
  | "saveEdit"
  | "syncTextSelection"
  | "editsVersion"
  | "exerciseNext"
  | "titleFirst"
  | "slides"
  | "index"
  | "reveal"
  | "revealStep"
  | "actionItemsOpen"
  | "scratchpadOpen"
  | "activeNotesKey"
  | "notesPageList"
  | "animationVersion"
  | "scratchpadTable"
  | "actionItems"
  | "exerciseNumbers"
  | "renderSlide"
  | "includedSlideIndexes"
  | "activeSlideIndexes"
  | "printMode"
  | "titleSlideOverlay"
  | "finalSlideOverlay"
  | "titleSlideIndex"
  | "doodlesEnabled"
  | "doodleLightness"
  | "doodlePair"
  | "doodleSize"
  | "annotationTool"
  | "beginStroke"
  | "extendStroke"
  | "endStroke"
  | "cancelStroke"
  | "slideAnnotations"
  | "selectedShapeId"
  | "colorsInverted"
  | "feedbackOpen"
  | "feedbackDeadline"
  | "restartFeedbackClock"
>;

export function DeckStage({
  liveGraph,
  stageRef,
  editMode,
  saveEdit,
  syncTextSelection,
  editsVersion,
  exerciseNext,
  titleFirst,
  slides,
  index,
  reveal,
  revealStep,
  actionItemsOpen,
  scratchpadOpen,
  activeNotesKey,
  notesPageList,
  animationVersion,
  scratchpadTable,
  actionItems,
  exerciseNumbers,
  renderSlide,
  includedSlideIndexes,
  activeSlideIndexes,
  printMode,
  titleSlideOverlay,
  finalSlideOverlay,
  titleSlideIndex,
  doodlesEnabled,
  doodleLightness,
  doodlePair,
  doodleSize,
  annotationTool,
  beginStroke,
  extendStroke,
  endStroke,
  cancelStroke,
  slideAnnotations,
  selectedShapeId,
  colorsInverted,
  feedbackOpen,
  feedbackDeadline,
  restartFeedbackClock,
}: Props) {
  return (
    <>
      <div
        className="stage"
        data-slide-kind={
          scratchpadOpen || actionItemsOpen ? undefined : slides[index].kind
        }
        data-exercise-next={exerciseNext}
        data-notes-key={scratchpadOpen ? activeNotesKey : undefined}
        ref={stageRef}
        onClickCapture={(event) => {
          if (!editMode) return;
          const root = stageRef.current;
          const clicked = (event.target as HTMLElement).closest<HTMLElement>(
            "[data-edit-index]",
          );
          if (!root || !clicked || !root.contains(clicked)) return;
          root
            .querySelectorAll<HTMLElement>("[contenteditable='true']")
            .forEach((node) => {
              if (node !== clicked) {
                finishMathEditing(node);
                node.contentEditable = "false";
              }
            });
          beginMathEditing(clicked);
          clicked.contentEditable = "true";
          clicked.focus();
          syncTextSelection();
        }}
        onBeforeInputCapture={(event) => {
          if (editMode)
            event.target.dispatchEvent(
              new Event("slide-text-before-edit", { bubbles: true }),
            );
        }}
        onInputCapture={(event) => {
          if (editMode) saveEdit(event.target as HTMLElement);
        }}
        onBlurCapture={(event) => {
          if (editMode) {
            const target = (event.target as HTMLElement).closest<HTMLElement>(
              "[data-edit-index]",
            );
            const toolbar = (
              event.relatedTarget as HTMLElement | null
            )?.closest(".edit-toolbar");
            if (target && !toolbar) finishMathEditing(target);
            saveEdit(event.target as HTMLElement);
          }
        }}
      >
        <div className="stage-transition-content">
          <RetainedSlides
            enabled={!!liveGraph}
            index={scratchpadOpen || actionItemsOpen ? null : index}
          >
            <div
              data-title-first={titleFirst}
              data-reveal-mode={slides[index].revealMode}
              data-content-revealed={reveal}
              className={`slide-motion transition-${
                actionItemsOpen || scratchpadOpen
                  ? "default"
                  : (slides[index].transition ?? "default")
              }`}
              key={`${scratchpadOpen ? `blank-notes-${activeNotesKey}` : actionItemsOpen ? "action-items" : index}-${animationVersion}-${editsVersion}`}
            >
              {scratchpadOpen ? (
                <BlankNotesSlide
                  slideNumber={index + 1}
                  notesNumber={
                    notesPageList.find((page) => page.key === activeNotesKey)
                      ?.number
                  }
                  tableRows={scratchpadTable.rows}
                  tableColumns={scratchpadTable.columns}
                  showTable={scratchpadTable.visible}
                />
              ) : actionItemsOpen && actionItems ? (
                <ActionItemsSlide items={actionItems} />
              ) : (
                <ExerciseNumberContext.Provider
                  value={exerciseNumbers.get(index)}
                >
                  {renderSlide({
                    index,
                    reveal,
                    revealStep,
                    number: includedSlideIndexes.indexOf(index) + 1,
                  })}
                </ExerciseNumberContext.Provider>
              )}
            </div>
          </RetainedSlides>
          {!printMode &&
          index === titleSlideIndex &&
          !scratchpadOpen &&
          !actionItemsOpen
            ? titleSlideOverlay
            : null}
          {!printMode &&
          index === activeSlideIndexes.at(-1) &&
          !scratchpadOpen &&
          !actionItemsOpen
            ? finalSlideOverlay
            : null}
          {doodlesEnabled && !scratchpadOpen && (!titleFirst || reveal) && (
            <div
              className="theme-doodles"
              aria-hidden="true"
              style={{ opacity: Math.min(0.3, doodleLightness / 330) }}
            >
              {doodlePair.map((asset, position) => (
                <img
                  key={asset}
                  className={`doodle-${position === 0 ? "a" : "b"}`}
                  src={asset}
                  alt=""
                  style={{
                    transform: `scale(${doodleSize / 100}) rotate(${position === 0 ? -4 : 3}deg)`,
                  }}
                />
              ))}
            </div>
          )}
          <svg
            className={`annotation-layer ${
              annotationTool !== "none" ? `active tool-${annotationTool}` : ""
            }`}
            viewBox="0 0 1000 562.5"
            preserveAspectRatio="none"
            aria-label={
              annotationTool === "none"
                ? "Slide annotations"
                : annotationTool === "shape"
                  ? "Draw and edit shapes"
                  : `Draw with ${annotationTool}`
            }
            onPointerDown={beginStroke}
            onPointerMove={extendStroke}
            onPointerUp={endStroke}
            onPointerCancel={cancelStroke}
            onLostPointerCapture={endStroke}
          >
            <AnnotationStrokes
              strokes={slideAnnotations}
              selectedShapeId={
                annotationTool === "shape" ? selectedShapeId : null
              }
              colorsInverted={colorsInverted}
            />
          </svg>
          {!printMode && feedbackOpen && feedbackDeadline !== null ? (
            // Covers the current slide without replacing it; pointer events stop
            // here so swipes and double-clicks cannot change the slide beneath.
            <div
              className="course-feedback-overlay"
              onPointerDown={(event) => event.stopPropagation()}
              onPointerUp={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
            >
              <CourseFeedbackSlide
                deadline={feedbackDeadline}
                onRestartClock={restartFeedbackClock}
              />
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
