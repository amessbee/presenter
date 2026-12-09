import { useId } from "react";
import BreathingDiagram from "../core/BreathingDiagram";
import { MathText } from "../core/MathText";
import type { BreathingMotion } from "../core/useBreathingAnimation";
import "./relation-panels.css";

type Node = [id: string, label: string, x: number, y: number, radius?: number];
type Edge = [from: string, to: string, style?: "implied" | "accent"];
export type RelationPanel = {
  title: string;
  alt: string;
  nodes: Node[];
  edges: Edge[];
  directed?: boolean;
  height?: number;
  /** Tight bounds for small graphs; retain padding for labels and motion. */
  viewBox?: [number, number, number, number];
  fontSize?: number;
  loops?: boolean;
  caption?: string;
  highlights?: string[];
  annotations?: [text: string, x: number, y: number][];
};
export type RelationPanelsContent = {
  panels: RelationPanel[];
  reveal?: boolean;
  columns?: number;
  /** Render the graph directly, without registering an animation. */
  static?: boolean;
};

function PanelGraph({
  panel,
  labelScale = 1,
}: {
  panel: RelationPanel;
  labelScale?: number;
}) {
  const marker = `panel-${useId().replaceAll(":", "")}`;
  const edges: Edge[] = [
    ...panel.edges,
    ...(panel.loops ? panel.nodes.map(([id]): Edge => [id, id]) : []),
  ];
  return (
    <svg
      viewBox={panel.viewBox?.join(" ") ?? `0 0 600 ${panel.height ?? 400}`}
      role="img"
      aria-label={panel.alt}
    >
      <defs>
        <marker
          id={marker}
          viewBox="0 0 12 12"
          refX="10"
          refY="6"
          markerWidth="10"
          markerHeight="10"
          markerUnits="userSpaceOnUse"
          orient="auto"
        >
          <path
            d="M 2 2 L 10 6 L 2 10"
            fill="none"
            stroke="context-stroke"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </marker>
      </defs>
      {edges.map(([a, b, style], i) => {
        const from = panel.nodes.find(([id]) => id === a)!;
        const to = panel.nodes.find(([id]) => id === b)!;
        const [, , x, y, r = 28] = from;
        const [, , tx, ty, tr = 28] = to;
        let d;
        if (a === b) {
          d = `M ${x - r * 0.7} ${y - r * 0.7} C ${x - r - 32} ${y - r - 50} ${x + r + 32} ${y - r - 50} ${x + r * 0.7} ${y - r * 0.7}`;
        } else {
          const dx = tx - x,
            dy = ty - y,
            length = Math.hypot(dx, dy),
            ux = dx / length,
            uy = dy / length;
          const reverse = edges.some(([aa, bb]) => aa === b && bb === a);
          const bend = reverse ? 45 : style === "implied" ? 90 : 0;
          // Bend shortcut and reciprocal arcs away from intervening vertices.
          const cx = (x + tx) / 2 - uy * bend,
            cy = (y + ty) / 2 + ux * bend;
          const start = Math.hypot(cx - x, cy - y),
            end = Math.hypot(cx - tx, cy - ty);
          d = `M ${x + ((cx - x) * (r + 2)) / start} ${y + ((cy - y) * (r + 2)) / start} Q ${cx} ${cy} ${tx + ((cx - tx) * (tr + 5)) / end} ${ty + ((cy - ty) * (tr + 5)) / end}`;
        }
        return (
          <path
            key={i}
            d={d}
            className={`relation-panel-edge ${style ?? ""}`}
            markerEnd={panel.directed ? `url(#${marker})` : undefined}
          />
        );
      })}
      {panel.nodes.map(([id, label, x, y, radius = 28]) => (
        <g
          key={id}
          className={`relation-panel-node${panel.highlights?.includes(id) ? " highlighted" : ""}`}
        >
          <circle cx={x} cy={y} r={radius} />
          <foreignObject
            x={x - 90 * labelScale}
            y={y - 20 * labelScale}
            width={180 * labelScale}
            height={40 * labelScale}
          >
            <div
              className="relation-panel-node-label"
              style={{ fontSize: (panel.fontSize ?? 24) * labelScale }}
            >
              <MathText inSvg>{label}</MathText>
            </div>
          </foreignObject>
        </g>
      ))}
      {panel.annotations?.map(([label, x, y], i) => (
        <foreignObject
          key={i}
          x={x - 140 * labelScale}
          y={y - 22 * labelScale}
          width={280 * labelScale}
          height={44 * labelScale}
        >
          <div
            className="relation-panel-annotation"
            style={{ fontSize: 21 * labelScale }}
          >
            <MathText inSvg>{label}</MathText>
          </div>
        </foreignObject>
      ))}
    </svg>
  );
}

export default function RelationPanels({
  content,
  motion,
  reveal,
  labelScale = 1,
}: {
  content: RelationPanelsContent;
  motion: BreathingMotion;
  reveal: boolean;
  labelScale?: number;
}) {
  const hidden = content.reveal && !reveal;
  return (
    <div
      className={`relation-panels${hidden ? " is-hidden" : ""}`}
      style={{ gridTemplateColumns: `repeat(${content.columns ?? 1}, minmax(0,1fr))` }}
      aria-hidden={hidden || undefined}
      data-reveal-solution={content.reveal || undefined}
    >
      {content.panels.map((panel, i) => (
        <section className="relation-panel" key={i}>
          <h2>
            <MathText>{panel.title}</MathText>
          </h2>
          <div
            className={`relation-panel-graph${content.static ? " relation-panel-graph-static" : ""}`}
          >
            {content.static ? (
              <PanelGraph panel={panel} labelScale={labelScale} />
            ) : (
              <BreathingDiagram motion={motion}>
                <PanelGraph panel={panel} labelScale={labelScale} />
              </BreathingDiagram>
            )}
          </div>
          {panel.caption && (
            <p>
              <MathText>{panel.caption}</MathText>
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
