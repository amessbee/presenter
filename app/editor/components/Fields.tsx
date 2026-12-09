import { MathText } from "../../presentation/core/MathText";
import type { Json, Path } from "../model";
import { StudioIcon } from "./StudioIcon";
const label = (value: string) =>
  value.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
function emptyLike(v: Json): Json {
  if (Array.isArray(v)) return v.map(emptyLike);
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, emptyLike(x)]));
  return typeof v === "number" ? 0 : typeof v === "boolean" ? false : "";
}
export function Field({
  name,
  value,
  path = [],
  onChange,
  options,
}: {
  name: string;
  value: Json;
  path?: Path;
  onChange: (path: Path, value: Json) => void;
  options?: string[];
}) {
  const id = `field-${path.join("-")}-${name}`;
  if (typeof value === "string")
    return (
      <div className="studio-field">
        <label htmlFor={id}>{label(name)}</label>
        {options ? (
          <select
            id={id}
            value={value}
            onChange={(e) => onChange(path, e.target.value)}
          >
            {[...new Set([value, ...options])].map((v) => (
              <option key={v} value={v}>
                {v || "Default"}
              </option>
            ))}
          </select>
        ) : (
          <textarea
            id={id}
            rows={
              value.length > 150 ? 5 : value.length > 60 || value.includes("\n") ? 3 : 1
            }
            value={value}
            spellCheck={!/formula|href|key|source|image/i.test(name)}
            onChange={(e) => onChange(path, e.target.value)}
          />
        )}{" "}
        {value.includes("$") && !/href|image/i.test(name) && (
          <div className="studio-math-preview">
            <MathText>{value}</MathText>
          </div>
        )}
      </div>
    );
  if (typeof value === "boolean")
    return (
      <label className="studio-check">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(path, e.target.checked)}
        />
        {label(name)}
      </label>
    );
  if (typeof value === "number")
    return (
      <div className="studio-field">
        <label htmlFor={id}>{label(name)}</label>
        <input
          id={id}
          type="number"
          value={value}
          onChange={(e) => {
            if (e.target.value !== "" && Number.isFinite(e.target.valueAsNumber))
              onChange(path, e.target.valueAsNumber);
          }}
        />
      </div>
    );
  if (value === null) return null;
  if (Array.isArray(value))
    return (
      <details
        className="studio-group"
        open={["questions", "beats", "agenda", "rows", "headers"].includes(name)}
      >
        <summary>
          {label(name)} <span>{value.length}</span>
        </summary>
        <div className="studio-array">
          {value.map((item, i) => (
            <div className="studio-array-item" key={i}>
              <div className="studio-array-tools">
                <span>{name === "questions" ? `Question ${i + 1}` : `${i + 1}`}</span>
                <button
                  title="Move item up"
                  aria-label="Move item up"
                  disabled={!i}
                  onClick={() => {
                    const n = [...value];
                    [n[i - 1], n[i]] = [n[i], n[i - 1]];
                    onChange(path, n);
                  }}
                >
                  <StudioIcon name="up" />
                </button>
                <button
                  title="Remove item"
                  aria-label="Remove item"
                  className="studio-danger-quiet"
                  onClick={() =>
                    onChange(
                      path,
                      value.filter((_, j) => i !== j),
                    )
                  }
                >
                  <StudioIcon name="close" />
                </button>
              </div>
              {Array.isArray(item) && name === "questions" ? (
                item.map((v, j) => (
                  <Field
                    key={j}
                    name={j === 0 ? "Prompt" : "Answer"}
                    value={v}
                    path={[...path, i, j]}
                    onChange={onChange}
                  />
                ))
              ) : (
                <Field
                  name={typeof item === "object" ? "Fields" : "Text"}
                  value={item}
                  path={[...path, i]}
                  onChange={onChange}
                />
              )}
            </div>
          ))}
          <button
            className="studio-text-button"
            onClick={() =>
              onChange(path, [
                ...value,
                value[0] !== undefined ? emptyLike(value[0]) : "",
              ])
            }
          >
            <StudioIcon name="plus" /> Add {name === "questions" ? "question" : "item"}
          </button>
        </div>
      </details>
    );
  return (
    <div className="studio-object">
      {Object.entries(value).map(([key, item]) => (
        <Field
          key={key}
          name={key}
          value={item}
          path={[...path, key]}
          onChange={onChange}
        />
      ))}
    </div>
  );
}
