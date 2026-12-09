import { shortcutProps, extraShortcuts, keyShortcut } from "../keyboardShortcuts";
import { slideTransitions } from "./deckShared";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  "transitionOpen" | "setTransitionOpen" | "slideTransition" | "selectSlideTransition"
>;

export function TransitionPanel({
  transitionOpen,
  setTransitionOpen,
  slideTransition,
  selectSlideTransition,
}: Props) {
  return (
    <>
      {transitionOpen && (
        <aside
          className="theme-panel transition-panel"
          aria-label="Slide transition options"
        >
          <div className="theme-panel-title">
            <button
              aria-label="Close slide transition options"
              {...shortcutProps(extraShortcuts.close, "Close slide transition options")}
              onClick={() => setTransitionOpen(false)}
            >
              ×
            </button>
            <div>
              <b>SLIDE TRANSITIONS</b>
              <span>Saved on this device</span>
            </div>
          </div>
          <div className="transition-grid">
            {slideTransitions.map((item, transitionIndex) => (
              <button
                type="button"
                key={item.id}
                className={slideTransition === item.id ? "selected" : ""}
                aria-pressed={slideTransition === item.id}
                {...keyShortcut(
                  transitionIndex < 9
                    ? String(transitionIndex + 1)
                    : transitionIndex === 9
                      ? "0"
                      : `Shift+${transitionIndex - 9}`,
                  `${item.label}: ${item.description}`,
                )}
                onClick={() => selectSlideTransition(item.id)}
              >
                <i className={`transition-swatch swatch-${item.id}`} />
                <span>
                  <b>{item.label}</b>
                  <small>{item.description}</small>
                </span>
              </button>
            ))}
          </div>
          <p className="transition-note">
            Used unless a slide pair has its own transition. Animation Off disables all
            motion. Teaching-team answers keep their focus reveal.
          </p>
        </aside>
      )}
    </>
  );
}
