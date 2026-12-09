"use client";
import { useCallback, useId, type CSSProperties } from "react";
import AnimatedFigure, { type MathAnimation } from "../../core/AnimatedFigure";
import { MathText } from "../../core/MathText";
import { sceneAt, sceneEdge } from "./sceneTimeline.mjs";
import "./construction.css";
export type SceneElement = {
  id: string;
  kind: "node" | "edge" | "circle" | "rect" | "line" | "text";
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  text?: string;
  fontSize?: number;
  from?: string;
  to?: string;
  directed?: boolean;
  bend?: number;
  tone?: string;
  fill?: string;
  opacity?: number;
  progress?: number;
  labelOpacity?: number;
  /** Hidden until the slide's live reveal reaches this Next press (1, 2, ...). */
  revealStep?: number;
};
export type ConstructionAnimation = MathAnimation & {
  elements: SceneElement[];
  steps: {
    at: number;
    travel?: number;
    targets: Record<string, Partial<SceneElement>>;
  }[];
};
export const color = (tone?: string) =>
  ({
    blue: "var(--blue)",
    coral: "var(--coral)",
    teal: "#248d87",
    ink: "var(--ink)",
    paper: "var(--paper)",
    muted: "var(--muted)",
    soft: "var(--pale-blue)",
  })[tone ?? "blue"] ?? tone!;
export default function AnimatedConstruction({
  animation,
  labelScale = 1,
  revealStep,
}: {
  animation: ConstructionAnimation;
  labelScale?: number;
  /** Parts revealed by Next so far; undefined shows every part, as in print. */
  revealStep?: number;
}) {
  const marker = useId().replaceAll(":", "");
  const draw = useCallback(
    (root: HTMLElement, time: number) => {
      const values = sceneAt(animation, time);
      for (const base of animation.elements) {
        const e = values[base.id],
          el = root.querySelector<SVGElement>(`[data-scene-id="${base.id}"]`);
        if (!el) continue;
        el.setAttribute("opacity", String(e.opacity));
        const label = el.querySelector("foreignObject");
        if (label) label.setAttribute("opacity", String(e.labelOpacity ?? 1));
        el.style.setProperty("--scene-color", color(e.tone));
        el.style.setProperty("--scene-fill", color(e.fill ?? "paper"));
        if (e.kind === "edge") {
          el.setAttribute("d", sceneEdge(e, values));
          el.setAttribute("stroke-dashoffset", String(1 - e.progress));
        } else {
          el.setAttribute("transform", `translate(${e.x ?? 0} ${e.y ?? 0})`);
          if (e.kind === "rect") {
            el.setAttribute("width", String(e.width));
            el.setAttribute("height", String(e.height));
          }
        }
      }
    },
    [animation],
  );
  return (
    <AnimatedFigure animation={animation} draw={draw} className="construction-figure">
      <defs>
        <marker
          id={marker}
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="9"
          markerHeight="9"
          orient="auto"
        >
          <path
            d="M2 2L10 6L2 10"
            fill="none"
            stroke="context-stroke"
            strokeWidth="2"
          />
        </marker>
      </defs>
      {animation.elements.map((e) => {
        const common = {
          "data-scene-id": e.id,
          "data-reveal-step": e.revealStep,
          "data-step-hidden":
            e.revealStep !== undefined &&
            revealStep !== undefined &&
            revealStep < e.revealStep
              ? true
              : undefined,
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
              className="scene-edge"
              pathLength="1"
              strokeDasharray="1"
              markerEnd={e.directed ? `url(#${marker})` : undefined}
            />
          );
        if (e.kind === "rect")
          return (
            <rect
              key={e.id}
              {...common}
              width={e.width}
              height={e.height}
              rx="7"
              className="scene-shape"
            />
          );
        if (e.kind === "circle")
          return (
            <circle key={e.id} {...common} r={e.radius ?? 10} className="scene-shape" />
          );
        if (e.kind === "line")
          return (
            <path
              key={e.id}
              {...common}
              d={`M0 0l${e.width ?? 0} ${e.height ?? 0}`}
              className="scene-edge"
            />
          );
        const w = (e.width ?? 160) * labelScale,
          h = (e.height ?? 56) * labelScale;
        return (
          <g key={e.id} {...common} className="scene-label">
            {e.kind === "node" && <circle r={e.radius ?? 23} className="scene-shape" />}
            <foreignObject x={-w / 2} y={-h / 2} width={w} height={h}>
              <div
                className="scene-text"
                style={{ fontSize: (e.fontSize ?? 24) * labelScale }}
              >
                <MathText inSvg>{e.text ?? ""}</MathText>
              </div>
            </foreignObject>
          </g>
        );
      })}
    </AnimatedFigure>
  );
}
