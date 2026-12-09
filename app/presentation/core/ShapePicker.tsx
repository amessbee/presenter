import {
  shapeChoices,
  shapePath,
  type ShapeKind,
  type ShapePoint,
} from "./annotationShapes";
import { keyShortcut } from "./keyboardShortcuts";

export default function ShapePicker({
  kind,
  onChoose,
}: {
  kind: ShapeKind;
  onChoose: (kind: ShapeKind) => void;
}) {
  return (
    <div className="shape-picker" role="group" aria-label="Choose a shape">
      {shapeChoices.map((choice, index) => {
        const points: ShapePoint[] =
          choice.kind === "ellipse" || choice.kind === "rectangle"
            ? [
                [3, 7],
                [25, 21],
              ]
            : /brace|bracket|parenthesis/.test(choice.kind)
              ? [
                  [9, 3],
                  [19, 25],
                ]
              : [
                  [4, 4],
                  [24, 24],
                ];
        return (
          <button
            key={choice.kind}
            type="button"
            aria-label={choice.label}
            aria-pressed={choice.kind === kind}
            {...keyShortcut(
              `Shift+${["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "U", "O"][index]}`,
              `Draw ${choice.label.toLowerCase()}`,
            )}
            onClick={() => onChoose(choice.kind)}
          >
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d={shapePath(choice.kind, points, 0, 1.7)} />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
