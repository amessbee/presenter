import { memo } from "react";
import AnnotationShape from "./AnnotationShape";
import type { AnnotationStroke } from "./deck/deckShared";

export function AnnotationStrokes({
  strokes,
  selectedShapeId = null,
  colorsInverted = false,
}: {
  strokes: AnnotationStroke[];
  selectedShapeId?: number | null;
  colorsInverted?: boolean;
}) {
  return strokes.map((stroke) => (
    <Stroke
      key={stroke.id}
      stroke={stroke}
      selected={stroke.id === selectedShapeId}
      colorsInverted={colorsInverted}
    />
  ));
}

const Stroke = memo(function Stroke({
  stroke,
  selected,
  colorsInverted,
}: {
  stroke: AnnotationStroke;
  selected: boolean;
  colorsInverted: boolean;
}) {
  return stroke.tool === "shape" ? (
    <AnnotationShape
      id={stroke.id}
      kind={stroke.shape ?? "rectangle"}
      points={stroke.points}
      color={stroke.color}
      width={stroke.width}
      rotation={stroke.rotation}
      angle={stroke.angle}
      fill={stroke.fill}
      selected={selected}
    />
  ) : (
    <polyline
      points={stroke.points.map((point) => point.join(",")).join(" ")}
      fill="none"
      stroke={stroke.tool === "blackout" && colorsInverted ? "#ffffff" : stroke.color}
      strokeWidth={stroke.width}
      strokeLinecap={stroke.tool === "highlighter" ? "square" : "round"}
      strokeLinejoin={stroke.tool === "highlighter" ? "bevel" : "round"}
      opacity={
        stroke.tool === "highlighter" ? 0.36 : stroke.tool === "blackout" ? 1 : 0.96
      }
      className={stroke.tool}
    />
  );
});
