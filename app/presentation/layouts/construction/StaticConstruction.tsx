import type { CSSProperties } from "react";
import { MathText } from "../../core/MathText";
import { color, type SceneElement } from "./AnimatedConstruction";
import { sceneEdge } from "./sceneTimeline.mjs";
import "../animated-figure.css";
import "./construction.css";

/** Static figures may also rotate an element about a pivot, e.g. a fanned hand. */
export type StaticSceneElement = Omit<SceneElement, "kind"> & {
  /** "image" places a public asset, e.g. a card from /cards/ (see its README). */
  kind: SceneElement["kind"] | "image";
  href?: string;
  rotate?: number;
  pivotX?: number;
  pivotY?: number;
};
export type StaticConstructionFigure = {
  id: string;
  alt: string;
  caption?: string;
  viewBox?: string;
  elements: StaticSceneElement[];
};

/**
 * A construction figure drawn once, in the same visual language as
 * AnimatedConstruction, with no timeline, playback controls, or print frames.
 */
export default function StaticConstruction({
  figure,
}: {
  figure: StaticConstructionFigure;
}) {
  const values = Object.fromEntries(
    figure.elements.map((e) => [e.id, { opacity: 1, progress: 1, ...e }]),
  );
  return (
    <div
      className="math-figure math-construction construction-figure"
      data-static-figure={figure.id}
    >
      <svg viewBox={figure.viewBox ?? "0 0 720 440"} role="img" aria-label={figure.alt}>
        {figure.elements.map((e) => {
          const common = {
            opacity: e.opacity ?? 1,
            style: {
              "--scene-color": color(e.tone),
              "--scene-fill": color(e.fill ?? "paper"),
            } as CSSProperties,
          };
          if (e.kind === "edge")
            return (
              <path
                key={e.id}
                {...common}
                d={sceneEdge(e as SceneElement, values)}
                className="scene-edge"
              />
            );
          const turn = e.rotate
            ? `rotate(${e.rotate} ${e.pivotX ?? e.x ?? 0} ${e.pivotY ?? e.y ?? 0}) `
            : "";
          const transform = `${turn}translate(${e.x ?? 0} ${e.y ?? 0})`;
          if (e.kind === "image")
            return (
              <image
                key={e.id}
                {...common}
                transform={transform}
                href={e.href}
                width={e.width}
                height={e.height}
              />
            );
          if (e.kind === "rect")
            return (
              <rect
                key={e.id}
                {...common}
                transform={transform}
                width={e.width}
                height={e.height}
                rx="7"
                className="scene-shape"
              />
            );
          if (e.kind === "circle")
            return (
              <circle
                key={e.id}
                {...common}
                transform={transform}
                r={e.radius ?? 10}
                className="scene-shape"
              />
            );
          if (e.kind === "line")
            return (
              <path
                key={e.id}
                {...common}
                transform={transform}
                d={`M0 0l${e.width ?? 0} ${e.height ?? 0}`}
                className="scene-edge"
              />
            );
          const w = e.width ?? 160,
            h = e.height ?? 56;
          return (
            <g key={e.id} {...common} transform={transform} className="scene-label">
              {e.kind === "node" && (
                <circle r={e.radius ?? 23} className="scene-shape" />
              )}
              <foreignObject x={-w / 2} y={-h / 2} width={w} height={h}>
                <div className="scene-text" style={{ fontSize: e.fontSize ?? 24 }}>
                  <MathText inSvg>{e.text ?? ""}</MathText>
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
      {figure.caption && (
        <div className="math-figure-captions">
          <div>
            <MathText>{figure.caption}</MathText>
          </div>
        </div>
      )}
    </div>
  );
}
