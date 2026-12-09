import {
  shapeBounds,
  shapeCenter,
  shapePath,
  isClosedShape,
  type ShapeKind,
  type ShapePoint,
} from "./annotationShapes";

export default function AnnotationShape({
  id,
  kind,
  points,
  color,
  width,
  rotation = 0,
  angle = 0,
  fill = "none",
  selected,
}: {
  id: number;
  kind: ShapeKind;
  points: ShapePoint[];
  color: string;
  width: number;
  rotation?: number;
  angle?: number;
  fill?: string;
  selected: boolean;
}) {
  const d = shapePath(kind, points, rotation, width);
  const bounds = shapeBounds(points);
  const closed = isClosedShape(kind);
  const center = shapeCenter(points);
  return (
    <g
      className="annotation-shape"
      data-shape-id={id}
      data-shape-kind={kind}
      transform={`rotate(${angle} ${center.join(" ")})`}
    >
      <path
        d={d}
        fill={closed ? fill : "none"}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="annotation-shape-outline"
      />
      <path
        d={d}
        fill={closed ? "transparent" : "none"}
        stroke="transparent"
        strokeWidth={Math.max(18, width + 12)}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shape-hit-target"
      />
      {selected && (
        <g className="shape-selection">
          <rect {...bounds} fill="none" className="shape-selection-box" />
          <path d={`M${center[0]},${bounds.y}v-28`} className="shape-rotation-stem" />
          <circle
            cx={center[0]}
            cy={bounds.y - 28}
            r="7"
            className="shape-rotate-handle"
            data-shape-rotate="true"
          >
            <title>Drag to rotate; hold Shift to snap to 15°</title>
          </circle>
          {points.slice(0, 2).map(([x, y], index) => (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="6"
              className="shape-resize-handle"
              data-shape-handle={index}
            />
          ))}
        </g>
      )}
    </g>
  );
}
