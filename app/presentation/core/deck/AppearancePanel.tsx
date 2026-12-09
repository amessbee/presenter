import { shortcutProps, extraShortcuts, keyShortcut } from "../keyboardShortcuts";
import { themes } from "../theme";
import { animationLabels, animationDescriptions } from "./deckShared";
import { ControlIcon } from "./ControlIcon";
import type { DeckController } from "./useDeckController";
import { saveToStorage } from "./safeStorage";

type Props = Pick<
  DeckController,
  | "themeOpen"
  | "setThemeOpen"
  | "theme"
  | "selectTheme"
  | "fontTheme"
  | "selectFontTheme"
  | "changeColorVariety"
  | "colorVarietyIndex"
  | "colorVarieties"
  | "animationLevel"
  | "setAnimationPreference"
  | "setAnimationVersion"
  | "frameShadow"
  | "setFrameShadowPreference"
  | "roundedFrame"
  | "setRoundedFramePreference"
  | "colorsInverted"
  | "invertColors"
  | "doodlesEnabled"
  | "setDoodlePreference"
  | "doodleLightness"
  | "setDoodleLightness"
  | "doodleSize"
  | "setDoodleSize"
>;

export function AppearancePanel({
  themeOpen,
  setThemeOpen,
  theme,
  selectTheme,
  fontTheme,
  selectFontTheme,
  changeColorVariety,
  colorVarietyIndex,
  colorVarieties,
  animationLevel,
  setAnimationPreference,
  setAnimationVersion,
  frameShadow,
  setFrameShadowPreference,
  roundedFrame,
  setRoundedFramePreference,
  colorsInverted,
  invertColors,
  doodlesEnabled,
  setDoodlePreference,
  doodleLightness,
  setDoodleLightness,
  doodleSize,
  setDoodleSize,
}: Props) {
  return (
    <>
      {themeOpen && (
        <aside className="theme-panel" aria-label="Theme and appearance options">
          <div className="theme-panel-title">
            <button
              aria-label="Close appearance options"
              {...shortcutProps(extraShortcuts.close, "Close appearance options")}
              onClick={() => setThemeOpen(false)}
            >
              ×
            </button>
            <div>
              <b>APPEARANCE</b>
              <span>Saved on this device</span>
            </div>
          </div>
          <div className="theme-grid">
            {themes.map((item, themeIndex) => (
              <button
                key={item.id}
                className={theme === item.id ? "selected" : ""}
                {...keyShortcut(String(themeIndex + 1), `Use ${item.label} theme`)}
                onClick={() => selectTheme(item.id)}
                aria-pressed={theme === item.id}
              >
                <i
                  style={{
                    background: `linear-gradient(135deg, ${item.colors[0]} 50%, ${item.colors[1]} 50%)`,
                  }}
                />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
          <div className="font-theme-row">
            <span>FONT FAMILY</span>
            <div>
              <button
                className={fontTheme === "lecture-sans" ? "selected" : ""}
                aria-pressed={fontTheme === "lecture-sans"}
                {...keyShortcut("Shift+1", "Use Lecture Sans font")}
                onClick={() => selectFontTheme("lecture-sans")}
              >
                <i className="sans-preview">Aa</i>Lecture Sans
              </button>
              <button
                className={fontTheme === "math-ink" ? "selected" : ""}
                aria-pressed={fontTheme === "math-ink"}
                {...keyShortcut("Shift+2", "Use Math Ink font")}
                onClick={() => selectFontTheme("math-ink")}
              >
                <i className="ink-preview">Aa</i>Math Ink
              </button>
            </div>
          </div>
          <div className="color-variety-row">
            <span>COLOR VARIETY</span>
            <div>
              <button
                aria-label="Use fewer colors"
                {...keyShortcut("[", "Use fewer colors")}
                onClick={() => changeColorVariety(-1)}
                disabled={colorVarietyIndex === 0}
              >
                −
              </button>
              <span className="color-variety-choice">
                <b>{colorVarieties[colorVarietyIndex].label}</b>
                <i
                  className="color-variety-preview"
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(90deg, ${colorVarieties[
                      colorVarietyIndex
                    ].palette.join(", ")})`,
                  }}
                />
              </span>
              <button
                aria-label="Use more colors"
                {...keyShortcut("]", "Use more colors")}
                onClick={() => changeColorVariety(1)}
                disabled={colorVarietyIndex === colorVarieties.length - 1}
              >
                +
              </button>
            </div>
            <small>Semantic colors keep graph edges and logical states distinct.</small>
          </div>
          <div className="range-row animation-row">
            <span>
              Animation energy <b>{animationLabels[animationLevel]}</b>
            </span>
            <div className="animation-slider">
              <button
                type="button"
                aria-label="Decrease animation energy"
                {...keyShortcut(",", "Decrease animation energy")}
                disabled={animationLevel === 0}
                onClick={() => setAnimationPreference(animationLevel - 1)}
              >
                −
              </button>
              <input
                aria-label="Animation energy"
                {...keyShortcut("M", "Animation energy")}
                type="range"
                min="0"
                max="3"
                step="1"
                value={animationLevel}
                onChange={(event) => setAnimationPreference(Number(event.target.value))}
              />
              <button
                type="button"
                aria-label="Increase animation energy"
                {...keyShortcut(".", "Increase animation energy")}
                disabled={animationLevel === 3}
                onClick={() => setAnimationPreference(animationLevel + 1)}
              >
                +
              </button>
            </div>
            <small>{animationDescriptions[animationLevel]}</small>
          </div>
          <button
            {...keyShortcut("J", "Replay this slide's animation")}
            className="replay-animation"
            type="button"
            onClick={() => setAnimationVersion((value) => value + 1)}
          >
            <ControlIcon name="sparkles" />
            Replay this slide
          </button>
          <div className="appearance-row">
            <span>Frame shadow</span>
            <button
              className={`switch ${frameShadow ? "on" : ""}`}
              aria-pressed={frameShadow}
              aria-label="Toggle frame shadow"
              {...keyShortcut("Shift+F", "Toggle frame shadow")}
              onClick={() => setFrameShadowPreference(!frameShadow)}
            >
              <i />
            </button>
          </div>
          <div className="appearance-row">
            <span>Rounded frame corners</span>
            <button
              className={`switch ${roundedFrame ? "on" : ""}`}
              aria-pressed={roundedFrame}
              aria-label="Toggle rounded corners"
              {...keyShortcut("Shift+G", "Toggle rounded corners")}
              onClick={() => setRoundedFramePreference(!roundedFrame)}
            >
              <i />
            </button>
          </div>
          <div className="appearance-row">
            <span>Invert colors</span>
            <button
              className={`switch ${colorsInverted ? "on" : ""}`}
              aria-pressed={colorsInverted}
              aria-label="Invert colors"
              {...keyShortcut("I", "Invert colors")}
              onClick={invertColors}
            >
              <i />
            </button>
          </div>
          <div className="appearance-row">
            <span>Doodles</span>
            <button
              className={`switch ${doodlesEnabled ? "on" : ""}`}
              aria-pressed={doodlesEnabled}
              aria-label="Toggle doodles"
              {...keyShortcut("L", "Toggle doodles")}
              onClick={() => setDoodlePreference(!doodlesEnabled)}
            >
              <i />
            </button>
          </div>
          <label className="range-row">
            <span>
              Doodle lightness <b>{doodleLightness}%</b>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={doodleLightness}
              aria-label="Focus doodle lightness"
              {...keyShortcut(
                "Shift+L",
                "Focus doodle lightness; use arrow keys to adjust",
              )}
              onChange={(event) => {
                const value = Number(event.target.value);
                setDoodleLightness(value);
                saveToStorage("lecture-deck-doodle-lightness", String(value));
              }}
            />
          </label>
          <label className="range-row">
            <span>
              Doodle size <b>{doodleSize}%</b>
            </span>
            <input
              type="range"
              min="20"
              max="200"
              step="5"
              value={doodleSize}
              aria-label="Focus doodle size"
              {...keyShortcut("Shift+D", "Focus doodle size; use arrow keys to adjust")}
              onChange={(event) => {
                const value = Number(event.target.value);
                setDoodleSize(value);
                saveToStorage("lecture-deck-doodle-size", String(value));
              }}
            />
          </label>
        </aside>
      )}
    </>
  );
}
