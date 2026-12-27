import type { PresentationDeckProps } from "../types";
import { useDeckState } from "./useDeckState";
import { getDeckSlides } from "./getDeckSlides";
import { useDeckNavigation } from "./useDeckNavigation";
import { useDeckPreferences } from "./useDeckPreferences";
import { useDeckEditing } from "./useDeckEditing";
import { useDeckTimer } from "./useDeckTimer";
import { useDeckTimeMachine } from "./useDeckTimeMachine";
import { useDeckPdf } from "./useDeckPdf";
import { useDeckSwipe } from "./useDeckSwipe";
import { useDeckAnnotations } from "./useDeckAnnotations";
import { useScratchpadTable } from "./useScratchpadTable";
import { useSlideEditorBridge } from "./useSlideEditorBridge";
import { useDeckKeyboard } from "./useDeckKeyboard";
import { useCourseFeedback } from "./useCourseFeedback";

export function useDeckController(props: PresentationDeckProps) {
  const state = useDeckState(props);
  const slideSelection = getDeckSlides(state);
  const navigation = useDeckNavigation({ ...state, ...slideSelection });
  const preferences = useDeckPreferences({ ...state, ...navigation });
  const editing = useDeckEditing(state);
  const timer = useDeckTimer(state);
  const timeMachine = useDeckTimeMachine(state);
  const pdf = useDeckPdf({ ...state, ...slideSelection });
  const swipe = useDeckSwipe({ ...state, ...slideSelection, ...navigation });
  const annotations = useDeckAnnotations({ ...state, ...editing, ...swipe });
  const scratchpad = useScratchpadTable(state);
  const feedback = useCourseFeedback();
  const keyboard = useDeckKeyboard({
    ...state,
    ...slideSelection,
    ...navigation,
    ...feedback,
  });

  useSlideEditorBridge({ ...state, ...navigation });

  return {
    ...state,
    ...slideSelection,
    ...navigation,
    ...preferences,
    ...editing,
    ...timer,
    ...timeMachine,
    ...pdf,
    ...swipe,
    ...annotations,
    ...scratchpad,
    ...feedback,
    ...keyboard,
  };
}

export type DeckController = ReturnType<typeof useDeckController>;
