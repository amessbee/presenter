"use client";

import { AuthoredSlideStyle } from "./AuthoredSlideStyle";
import type { PresentationDeckProps } from "./types";
import { useDeckController } from "./deck/useDeckController";
import { DeckStage } from "./deck/DeckStage";
import { EditingToolbar } from "./deck/EditingToolbar";
import { AnnotationToolbar } from "./deck/AnnotationToolbar";
import { EditingTools } from "./deck/EditingTools";
import { DeckControls } from "./deck/DeckControls";
import { DeckTimer } from "./deck/DeckTimer";
import { AppearancePanel } from "./deck/AppearancePanel";
import { TransitionPanel } from "./deck/TransitionPanel";
import { PdfPanel } from "./deck/PdfPanel";
import { DeckOverlays } from "./deck/DeckOverlays";
import { StorageFullBanner } from "./deck/StorageFullBanner";
import { TabletConnection } from "./remote/TabletConnection";
import { PrintDeck } from "./deck/PrintDeck";

import { isInteractiveControl } from "./deck/deckShared";
import { ControlIcon } from "./deck/ControlIcon";
import { DeckNavigationContext } from "./DeckNavigationContext";
import { SlideMap } from "./deck/SlideMap";
import { LiveGraphContext } from "./SlideGraph";

export default function PresentationDeck(props: PresentationDeckProps) {
  const deck = useDeckController({
    ...props,
    renderSlide: (slideProps) => (
      <AuthoredSlideStyle styles={props.slides[slideProps.index]?.editorStyles}>
        {props.renderSlide(slideProps)}
      </AuthoredSlideStyle>
    ),
  });
  const {
    theme,
    fontTheme,
    colorVariety,
    animationLevel,
    frameShadow,
    roundedFrame,
    exerciseOnly,
    exerciseSlidesHidden,
    actionItemsOpen,
    scratchpadOpen,
    slideFullscreen,
    controlsHidden,
    contextToolbarPinned,
    pdfReady,
    pdfError,
    printMode,
    notesOpen,
    editMode,
    annotationTool,
    colorsInverted,
    beginSwipe,
    previewSwipe,
    finishSwipe,
    resetSwipe,
    cancelPendingEdgeNavigation,
    openShapeEditorAt,
    progress,
    swipeHint,
  } = deck;
  return (
    <main
      data-deck-id={props.deckId}
      data-theme={theme}
      data-font={fontTheme}
      data-color-variety={colorVariety}
      data-animation-level={animationLevel}
      data-frame-shadow={frameShadow}
      data-frame-rounded={roundedFrame}
      data-exercise-mode={exerciseOnly}
      data-exercise-slides-hidden={exerciseSlidesHidden}
      data-action-items-open={actionItemsOpen}
      data-scratchpad-open={scratchpadOpen}
      data-slide-fullscreen={slideFullscreen}
      data-controls-hidden={controlsHidden}
      data-context-toolbar-pinned={contextToolbarPinned}
      data-pdf-ready={pdfReady}
      data-pdf-error={pdfError ?? undefined}
      data-print-mode={printMode}
      className={`presentation-shell ${notesOpen ? "with-notes" : ""} ${editMode ? "edit-mode" : ""} ${annotationTool !== "none" ? "annotating" : ""} ${colorsInverted ? "colors-inverted" : ""}`}
      onPointerDown={beginSwipe}
      onPointerMove={previewSwipe}
      onPointerUp={finishSwipe}
      onPointerCancel={resetSwipe}
      onDoubleClick={(event) => {
        cancelPendingEdgeNavigation();
        // Swipe capture can retarget the double-click from the slide to this main.
        if (!isInteractiveControl(event.target)) {
          openShapeEditorAt(event.clientX, event.clientY);
        }
      }}
    >
      <div className="progress" style={{ width: `${progress}%` }} />
      {swipeHint && (
        <div className={`swipe-hint ${swipeHint}`} aria-hidden="true">
          <ControlIcon
            name={swipeHint === "next" ? "chevron-right" : "chevron-left"}
          />
          <span>{swipeHint === "next" ? "Next slide" : "Previous slide"}</span>
        </div>
      )}
      <DeckNavigationContext.Provider
        value={deck.liveGraph ? deck.jumpTo : deck.go}
      >
        <LiveGraphContext.Provider value={deck.liveGraph}>
          <DeckStage {...deck} />
        </LiveGraphContext.Provider>
      </DeckNavigationContext.Provider>

      <EditingToolbar {...deck} />
      <AnnotationToolbar {...deck} />
      <EditingTools {...deck} />

      <DeckControls
        {...deck}
        tabletControl={
          !printMode ? <TabletConnection key={deck.deckId} deck={deck} /> : null
        }
      />

      <DeckTimer {...deck} />

      <AppearancePanel {...deck} />

      <TransitionPanel {...deck} />

      <PdfPanel {...deck} />

      <DeckOverlays {...deck} />
      {deck.liveGraph && deck.mapOpen && !printMode && (
        <SlideMap
          source={deck}
          graph={deck.liveGraph}
          active={deck.activeSlideIndexes}
          jump={deck.jumpTo}
          close={() => deck.setMapOpen(false)}
        />
      )}
      {!printMode && <StorageFullBanner />}
      <PrintDeck {...deck} />
    </main>
  );
}
