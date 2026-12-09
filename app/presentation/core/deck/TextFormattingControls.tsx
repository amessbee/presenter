import { textFonts, type TextFormatCommand } from "./textFormatting";
import type { DeckController } from "./useDeckController";

const toggles = [
  { command: "bold", label: "Bold", key: "B", mark: <b>B</b> },
  { command: "italic", label: "Italic", key: "I", mark: <i>I</i> },
  { command: "underline", label: "Underline", key: "U", mark: <u>U</u> },
  {
    command: "strikeThrough",
    label: "Strikethrough",
    key: "Shift+X",
    mark: <s>S</s>,
  },
] as const;

function formatShortcut(key: string, label: string) {
  return {
    title: `${label} (Ctrl / ⌘ + ${key})`,
    "aria-keyshortcuts": `Control+${key} Meta+${key}`,
  };
}

export function TextFormattingControls({
  textFormat,
  formatText,
}: Pick<DeckController, "textFormat" | "formatText">) {
  const sizes = [
    ...new Set([50, 75, 90, 100, 110, 125, 150, 175, 200, 250, 300, textFormat.size]),
  ].sort((a, b) => a - b);
  const change = (command: TextFormatCommand, value: string) =>
    formatText(command, value);
  return (
    <>
      <div className="text-format-group" role="group" aria-label="Text emphasis">
        {toggles.map(({ command, label, key, mark }) => (
          <button
            key={command}
            aria-label={label}
            aria-pressed={textFormat.enabled && textFormat[command]}
            {...formatShortcut(key, label)}
            disabled={!textFormat.enabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => formatText(command)}
          >
            {mark}
          </button>
        ))}
      </div>
      <label className="text-format-field">
        <span>Font</span>
        <select
          aria-label="Text font family"
          data-text-format="font"
          {...formatShortcut("Shift+F", "Text font family")}
          disabled={!textFormat.enabled}
          value={textFormat.font}
          onChange={(event) => {
            const font = textFonts.find((font) => font.id === event.target.value);
            if (font) change("fontName", font.family);
          }}
        >
          {textFonts.map((font) => (
            <option key={font.id} value={font.id}>
              {font.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-format-field text-format-size">
        <span>Size</span>
        <select
          aria-label="Text size"
          data-text-format="size"
          {...formatShortcut("Shift+P", "Text size relative to this block")}
          disabled={!textFormat.enabled}
          value={textFormat.size}
          onChange={(event) => change("fontSize", event.target.value)}
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}%
            </option>
          ))}
        </select>
      </label>
      <label className="text-format-field text-format-color">
        <span>Color</span>
        <input
          type="color"
          aria-label="Text color"
          data-text-format="color"
          {...formatShortcut("Shift+C", "Text color")}
          disabled={!textFormat.enabled}
          value={textFormat.color}
          onChange={(event) => change("foreColor", event.target.value)}
        />
      </label>
      <button
        className="text-format-clear"
        aria-label="Clear text formatting"
        {...formatShortcut("\\", "Clear text formatting")}
        disabled={!textFormat.enabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => formatText("removeFormat")}
      >
        T<sub>×</sub>
      </button>
    </>
  );
}
