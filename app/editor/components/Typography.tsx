import type { Json } from "../model";
import type {
  AuthoredSlideStyles,
  AuthoredTextStyle,
} from "../../presentation/core/AuthoredSlideStyle";
export function Typography({
  value,
  onChange,
}: {
  value: Json | undefined;
  onChange: (value: Json) => void;
}) {
  const styles = (value ?? {}) as AuthoredSlideStyles;
  const patch = (part: "title" | "body", next: Partial<AuthoredTextStyle>) =>
    onChange({ ...styles, [part]: { ...styles[part], ...next } } as Json);
  return (
    <details className="studio-group">
      <summary>Typography</summary>
      <div className="studio-type-controls">
        {(["title", "body"] as const).map((part) => (
          <section key={part}>
            <h4>{part === "title" ? "Title" : "Main text"}</h4>
            <div className="studio-type-row">
              <label>
                Size (% of slide width)
                <input
                  type="number"
                  min="0.6"
                  max="10"
                  step="0.1"
                  placeholder="Theme"
                  value={styles[part]?.size ?? ""}
                  onChange={(e) => {
                    if (e.target.value) patch(part, { size: e.target.valueAsNumber });
                  }}
                />
              </label>
              <label>
                Color
                <input
                  type="color"
                  value={styles[part]?.color ?? "#253047"}
                  onChange={(e) => patch(part, { color: e.target.value })}
                />
              </label>
            </div>
            <div className="studio-actions">
              <button
                aria-pressed={styles[part]?.weight === "bold"}
                onClick={() =>
                  patch(part, {
                    weight: styles[part]?.weight === "bold" ? "normal" : "bold",
                  })
                }
              >
                <b>B</b>
              </button>
              <button
                aria-pressed={styles[part]?.italic ?? false}
                onClick={() => patch(part, { italic: !styles[part]?.italic })}
              >
                <i>I</i>
              </button>
              <select
                aria-label={`${part} alignment`}
                value={styles[part]?.align ?? "left"}
                onChange={(e) =>
                  patch(part, { align: e.target.value as AuthoredTextStyle["align"] })
                }
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
          </section>
        ))}
        <button onClick={() => onChange({})}>Reset typography to theme</button>
      </div>
    </details>
  );
}
