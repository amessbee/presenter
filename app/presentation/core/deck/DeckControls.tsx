import type { ReactNode } from "react";
import {
  controlShortcuts,
  extraShortcuts,
  shortcutProps,
} from "../keyboardShortcuts";
import SmartTextZoom from "../SmartTextZoom";
import { ControlIcon } from "./ControlIcon";
import { clearSavedDeckContent } from "./deckShared";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "liveGraph"
  | "setMapOpen"
  | "controlsHidden"
  | "setControlsHidden"
  | "toggleControlsHidden"
  | "stageRef"
  | "deckId"
  | "actionItemsOpen"
  | "index"
  | "slides"
  | "theme"
  | "fontTheme"
  | "reveal"
  | "setReveal"
  | "titleFirst"
  | "animationVersion"
  | "editsVersion"
  | "scratchpadOpen"
  | "printMode"
  | "stepSlide"
  | "hasPreviousSlide"
  | "exerciseOnly"
  | "setOverviewOpen"
  | "presentationPosition"
  | "activeSlideIndexes"
  | "presentationPages"
  | "hasNextSlide"
  | "skipExerciseTarget"
  | "skipExercises"
  | "go"
  | "toggleActionItems"
  | "allExerciseSlideCount"
  | "exerciseSlidesHidden"
  | "exerciseSlideIndexes"
  | "toggleExerciseOnly"
  | "includedSlideIndexes"
  | "toggleExerciseSlidesHidden"
  | "notesOpen"
  | "setNotesOpen"
  | "editToolsButtonRef"
  | "editToolsOpen"
  | "addNotesPage"
  | "editMode"
  | "annotationTool"
  | "setThemeOpen"
  | "setTransitionOpen"
  | "setPdfPanelOpen"
  | "setEditToolsOpen"
  | "themeOpen"
  | "transitionOpen"
  | "timerOpen"
  | "timerRunning"
  | "timerDurationSeconds"
  | "openAndStartTimer"
  | "timeMachineActive"
  | "timeMachineEventCount"
  | "startTimeMachine"
  | "stopTimeMachine"
  | "hiddenSlideSet"
  | "toggleCurrentSlideHidden"
  | "includeHiddenSlides"
  | "hiddenSlideIndexes"
  | "toggleIncludeHiddenSlides"
  | "slideFullscreen"
  | "toggleSlideFullscreen"
  | "pdfPanelOpen"
  | "setHelpOpen"
> & { tabletControl?: ReactNode };

export function DeckControls({
  liveGraph,
  setMapOpen,
  tabletControl,
  controlsHidden,
  setControlsHidden,
  toggleControlsHidden,
  stageRef,
  deckId,
  actionItemsOpen,
  index,
  slides,
  theme,
  fontTheme,
  reveal,
  setReveal,
  titleFirst,
  animationVersion,
  editsVersion,
  scratchpadOpen,
  printMode,
  stepSlide,
  hasPreviousSlide,
  exerciseOnly,
  setOverviewOpen,
  presentationPosition,
  activeSlideIndexes,
  presentationPages,
  hasNextSlide,
  skipExerciseTarget,
  skipExercises,
  go,
  toggleActionItems,
  allExerciseSlideCount,
  exerciseSlidesHidden,
  exerciseSlideIndexes,
  toggleExerciseOnly,
  includedSlideIndexes,
  toggleExerciseSlidesHidden,
  notesOpen,
  setNotesOpen,
  editToolsButtonRef,
  editToolsOpen,
  addNotesPage,
  editMode,
  annotationTool,
  setThemeOpen,
  setTransitionOpen,
  setPdfPanelOpen,
  setEditToolsOpen,
  themeOpen,
  transitionOpen,
  timerOpen,
  timerRunning,
  timerDurationSeconds,
  openAndStartTimer,
  timeMachineActive,
  timeMachineEventCount,
  startTimeMachine,
  stopTimeMachine,
  hiddenSlideSet,
  toggleCurrentSlideHidden,
  includeHiddenSlides,
  hiddenSlideIndexes,
  toggleIncludeHiddenSlides,
  slideFullscreen,
  toggleSlideFullscreen,
  pdfPanelOpen,
  setHelpOpen,
}: Props) {
  const revealLabel = `${reveal ? "Hide" : "Show"} ${titleFirst ? "content" : "answer"}`;
  const showAnswer =
    slides[index]?.kind === "exercise" &&
    !actionItemsOpen &&
    !scratchpadOpen &&
    !printMode;
  return (
    <>
      <button
        className="controls-reveal-zone"
        aria-label="Show presentation controls"
        aria-keyshortcuts={controlShortcuts.controls.keys}
        title={
          shortcutProps(controlShortcuts.controls, "Show presentation controls")
            .title
        }
        tabIndex={controlsHidden ? 0 : -1}
        onClick={() => setControlsHidden(false)}
      />
      <div className="controls-dock">
        <nav className="controls" aria-label="Presentation controls">
          <button
            aria-pressed={controlsHidden}
            aria-label={
              controlsHidden ? "Keep control bar visible" : "Hide control bar"
            }
            {...shortcutProps(
              controlShortcuts.controls,
              controlsHidden
                ? "Keep control bar visible"
                : "Hide control bar; move the cursor to the bottom edge to reveal it",
            )}
            onClick={toggleControlsHidden}
          >
            <ControlIcon
              name={controlsHidden ? "panel-bottom-open" : "panel-bottom-close"}
            />
          </button>
          <SmartTextZoom
            stageRef={stageRef}
            slideKey={`${deckId}-${actionItemsOpen ? "action-items" : index}`}
            revision={`${theme}-${fontTheme}-${reveal}-${animationVersion}-${editsVersion}`}
            disabled={scratchpadOpen || printMode}
          />
          <span className="control-divider" />
          <button
            aria-label="Previous slide"
            {...shortcutProps(controlShortcuts.previous)}
            onClick={() => stepSlide(-1)}
            disabled={actionItemsOpen || !hasPreviousSlide}
          >
            <ControlIcon name="chevron-left" />
          </button>
          <button
            className={`counter ${exerciseOnly ? "exercise-counter" : ""}`}
            {...shortcutProps(controlShortcuts.overview)}
            onClick={() => {
              if (!actionItemsOpen) setOverviewOpen(true);
            }}
            aria-disabled={actionItemsOpen}
            aria-label={
              scratchpadOpen
                ? `Open slide overview; notes for slide ${index + 1}`
                : actionItemsOpen
                  ? "Action items slide"
                  : exerciseOnly
                    ? `Open exercise slide overview; exercise ${Math.max(0, presentationPosition + 1)} of ${presentationPages.length}`
                    : "Open slide overview"
            }
          >
            {`${exerciseOnly ? "EX " : ""}${
              actionItemsOpen
                ? "END"
                : presentationPosition >= 0
                  ? presentationPosition + 1
                  : activeSlideIndexes.length === 0
                    ? "0"
                    : " - "
            } / ${presentationPages.length}`}
          </button>
          <button
            aria-label="Next slide"
            {...shortcutProps(controlShortcuts.next)}
            onClick={() => stepSlide(1)}
            disabled={actionItemsOpen || !hasNextSlide}
          >
            <ControlIcon name="chevron-right" />
          </button>
          {liveGraph && (
            <button
              aria-label="Open slide map"
              {...shortcutProps(controlShortcuts.map)}
              disabled={scratchpadOpen || actionItemsOpen}
              onClick={() => setMapOpen(true)}
            >
              <svg
                className="control-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="m7 7 5 8m-4-9 8 2m1 3-4 5" />
                <circle cx="5" cy="5" r="3" />
                <circle cx="19" cy="9" r="3" />
                <circle cx="12" cy="18" r="3" />
              </svg>
            </button>
          )}
          {allExerciseSlideCount > 0 && (
            <button
              aria-label="Skip exercise slides"
              {...shortcutProps(controlShortcuts.skipExercises)}
              onClick={skipExercises}
              disabled={skipExerciseTarget === null}
            >
              <ControlIcon name="chevrons-right" />
            </button>
          )}
          <span className="control-divider" />
          <button
            aria-label={
              exerciseOnly ? "Go to first exercise" : "Go to title slide"
            }
            {...shortcutProps(
              controlShortcuts.first,
              exerciseOnly ? "First exercise" : "Title slide",
            )}
            onClick={() => go(activeSlideIndexes[0])}
            disabled={activeSlideIndexes.length === 0}
          >
            <ControlIcon name="house" />
          </button>
          <button
            className={actionItemsOpen ? "active" : ""}
            aria-label={
              actionItemsOpen ? "Return from action items" : "Show action items"
            }
            {...shortcutProps(
              controlShortcuts.actionItems,
              actionItemsOpen ? "Return to lecture" : "Show action items",
            )}
            onClick={toggleActionItems}
          >
            <ControlIcon name="flag" />
          </button>
          {allExerciseSlideCount > 0 && (
            <>
              <button
                className={exerciseOnly ? "active" : ""}
                aria-label="Exercise slides only"
                aria-pressed={exerciseOnly}
                {...shortcutProps(
                  controlShortcuts.exercises,
                  exerciseOnly
                    ? "Show all slides"
                    : exerciseSlidesHidden
                      ? "Show exercise slides before entering exercise-only mode"
                      : exerciseSlideIndexes.length > 0
                        ? `Show only exercise slides (${exerciseSlideIndexes.length})`
                        : "No visible exercise slides",
                )}
                disabled={
                  actionItemsOpen ||
                  scratchpadOpen ||
                  exerciseSlidesHidden ||
                  (!exerciseOnly && exerciseSlideIndexes.length === 0)
                }
                onClick={toggleExerciseOnly}
              >
                <ControlIcon name="list-checks" />
              </button>
              <button
                className={exerciseSlidesHidden ? "active" : ""}
                aria-label={
                  exerciseSlidesHidden
                    ? "Show exercise slides in presentation"
                    : "Hide exercise slides from presentation"
                }
                aria-pressed={exerciseSlidesHidden}
                {...shortcutProps(
                  controlShortcuts.hideExercises,
                  exerciseSlidesHidden
                    ? `Show exercise slides (${allExerciseSlideCount})`
                    : `Hide exercise slides (${exerciseSlideIndexes.length})`,
                )}
                disabled={
                  actionItemsOpen ||
                  scratchpadOpen ||
                  (!exerciseSlidesHidden &&
                    exerciseSlideIndexes.length === 0) ||
                  (!exerciseSlidesHidden &&
                    includedSlideIndexes.length === exerciseSlideIndexes.length)
                }
                onClick={toggleExerciseSlidesHidden}
              >
                <ControlIcon
                  name={
                    exerciseSlidesHidden ? "clipboard-plus" : "clipboard-minus"
                  }
                />
              </button>
            </>
          )}
          <button
            className={notesOpen ? "active" : ""}
            aria-pressed={notesOpen}
            aria-label="Toggle speaker notes"
            {...shortcutProps(controlShortcuts.notes)}
            onClick={() => setNotesOpen((v) => !v)}
            disabled={actionItemsOpen || scratchpadOpen}
          >
            <ControlIcon name="notebook-tabs" />
          </button>
          <button
            aria-label="Add a new notes page"
            {...shortcutProps(controlShortcuts.addNotes)}
            onClick={addNotesPage}
          >
            <ControlIcon name="clipboard-plus" />
          </button>
          <button
            ref={editToolsButtonRef}
            className={`editing-tools-trigger ${editToolsOpen || editMode || annotationTool !== "none" ? "active" : ""}`}
            aria-expanded={editToolsOpen}
            aria-controls="editing-tools-panel"
            aria-label="Editing tools"
            {...shortcutProps(controlShortcuts.editTools)}
            onClick={() => {
              setThemeOpen(false);
              setTransitionOpen(false);
              setPdfPanelOpen(false);
              setEditToolsOpen((open) => !open);
            }}
          >
            <ControlIcon name="pen-tool" />
            <svg
              viewBox="0 0 10 6"
              className="editing-tools-chevron"
              aria-hidden="true"
            >
              <path d="M1 1l4 4 4-4" />
            </svg>
          </button>
          <button
            className={themeOpen ? "active" : ""}
            aria-expanded={themeOpen}
            aria-label="Theme and appearance options"
            {...shortcutProps(controlShortcuts.appearance)}
            onClick={() => {
              setPdfPanelOpen(false);
              setTransitionOpen(false);
              setThemeOpen((v) => !v);
            }}
          >
            <ControlIcon name="palette" />
          </button>
          <button
            className={transitionOpen ? "active" : ""}
            aria-expanded={transitionOpen}
            aria-label="Slide transition options"
            {...shortcutProps(controlShortcuts.transitions)}
            onClick={() => {
              setPdfPanelOpen(false);
              setThemeOpen(false);
              setTransitionOpen((value) => !value);
            }}
          >
            <ControlIcon name="sparkles" />
          </button>
          <button
            className={timerOpen || timerRunning ? "active" : ""}
            aria-pressed={timerRunning}
            aria-label="Start presentation timer"
            {...shortcutProps(
              controlShortcuts.timer,
              `Start ${timerDurationSeconds / 60}-minute timer`,
            )}
            onClick={openAndStartTimer}
          >
            <ControlIcon name="timer" />
          </button>
          <button
            className={timeMachineActive ? "active time-machine-active" : ""}
            aria-pressed={timeMachineActive}
            aria-label={
              timeMachineActive
                ? "Stop the time machine and export the slide log"
                : "Start the time machine slide log"
            }
            {...shortcutProps(
              controlShortcuts.timeMachine,
              timeMachineActive
                ? `Stop and export (${timeMachineEventCount} slide change${timeMachineEventCount === 1 ? "" : "s"} logged)`
                : "Start the time machine slide log",
            )}
            onClick={timeMachineActive ? stopTimeMachine : startTimeMachine}
          >
            <ControlIcon name="history" />
          </button>
          <button
            className={hiddenSlideSet.has(index) ? "active" : ""}
            aria-pressed={hiddenSlideSet.has(index)}
            aria-label={
              hiddenSlideSet.has(index)
                ? "Unhide this slide"
                : "Hide this slide"
            }
            {...shortcutProps(
              controlShortcuts.hideSlide,
              hiddenSlideSet.has(index)
                ? "Unhide this slide"
                : "Hide this slide",
            )}
            onClick={toggleCurrentSlideHidden}
            disabled={actionItemsOpen || scratchpadOpen}
          >
            <ControlIcon name={hiddenSlideSet.has(index) ? "eye" : "eye-off"} />
          </button>
          <button
            className={includeHiddenSlides ? "active" : ""}
            aria-pressed={includeHiddenSlides}
            aria-label={
              includeHiddenSlides
                ? "Exclude hidden slides from presentation"
                : "Include hidden slides in presentation"
            }
            {...shortcutProps(
              controlShortcuts.hiddenSlides,
              includeHiddenSlides
                ? "Skip hidden slides"
                : `Include ${hiddenSlideIndexes.length} hidden slides`,
            )}
            onClick={toggleIncludeHiddenSlides}
          >
            <ControlIcon name="gallery-horizontal-end" />
          </button>
          <button
            className={slideFullscreen ? "active" : ""}
            aria-pressed={slideFullscreen}
            aria-label={
              slideFullscreen
                ? "Restore framed slide"
                : "Fill the window with the slide"
            }
            {...shortcutProps(
              controlShortcuts.fillWindow,
              slideFullscreen
                ? "Restore framed slide"
                : "Fill window with slide",
            )}
            onClick={toggleSlideFullscreen}
          >
            <ControlIcon name={slideFullscreen ? "minimize-2" : "maximize-2"} />
          </button>
          <button
            aria-label="Toggle fullscreen"
            {...shortcutProps(controlShortcuts.fullscreen)}
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen?.()
                : document.documentElement.requestFullscreen?.()
            }
          >
            <ControlIcon name="maximize" />
          </button>
          {tabletControl}
          <button
            className={pdfPanelOpen ? "active" : ""}
            aria-expanded={pdfPanelOpen}
            aria-label="PDF export options"
            {...shortcutProps(controlShortcuts.pdf)}
            onClick={() => {
              setThemeOpen(false);
              setTransitionOpen(false);
              setPdfPanelOpen((value) => !value);
            }}
          >
            <ControlIcon name="file-down" />
          </button>
          <button
            aria-label="Erase saved notes, pen writing, and edits"
            title="Erase saved notes, pen writing, and edits (all lectures)"
            onClick={clearSavedDeckContent}
          >
            <ControlIcon name="trash-2" />
          </button>
          <button
            aria-label="Keyboard help"
            {...shortcutProps(controlShortcuts.help)}
            onClick={() => setHelpOpen(true)}
          >
            <ControlIcon name="circle-question-mark" />
          </button>
        </nav>
        <div
          className="answer-reveal-slot"
          data-visible={showAnswer}
          aria-hidden={!showAnswer}
          inert={!showAnswer}
        >
          <button
            className={`answer-reveal-control${reveal ? " active" : ""}`}
            aria-pressed={reveal}
            {...shortcutProps(extraShortcuts.reveal, revealLabel)}
            onClick={() => setReveal((value) => !value)}
            disabled={!showAnswer}
          >
            <ControlIcon name={reveal ? "eye-off" : "eye"} />
            <span>{revealLabel}</span>
          </button>
        </div>
      </div>
    </>
  );
}
