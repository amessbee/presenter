import BreathingDiagram from "../core/BreathingDiagram";
import { MathText } from "../core/MathText";
import type { BreathingMotion } from "../core/useBreathingAnimation";
import "./counting-diagram.css";

type Shape = {
  kind: "circle" | "rect" | "line";
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  tone?: "blue" | "coral" | "ink";
  filled?: boolean;
  dashed?: boolean;
};
export type CountingDiagramContent = {
  title: string;
  alt: string;
  height: number;
  shapes: Shape[];
  labels: [text: string, x: number, y: number, width?: number][];
  caption?: string;
  reveal?: boolean;
};

export default function CountingDiagram({
  content,
  motion,
  reveal,
}: {
  content: CountingDiagramContent;
  motion: BreathingMotion;
  reveal: boolean;
}) {
  const hidden = content.reveal && !reveal;
  return (
    <div
      className={`counting-diagram${hidden ? " is-hidden" : ""}`}
      aria-hidden={hidden || undefined}
      data-reveal-solution={content.reveal || undefined}
    >
      <h2>
        <MathText>{content.title}</MathText>
      </h2>
      <BreathingDiagram motion={motion}>
        <svg viewBox={`0 0 600 ${content.height}`} role="img" aria-label={content.alt}>
          {content.shapes.map((shape, i) => {
            const style = {
              stroke: `var(--${shape.tone ?? "blue"})`,
              fill: shape.filled ? `var(--${shape.tone ?? "blue"})` : "none",
              fillOpacity: 0.16,
              strokeWidth: 3,
              strokeDasharray: shape.dashed ? "8 7" : undefined,
            };
            return shape.kind === "circle" ? (
              <circle
                key={i}
                cx={shape.x}
                cy={shape.y}
                r={shape.radius}
                style={style}
              />
            ) : shape.kind === "rect" ? (
              <rect
                key={i}
                x={shape.x}
                y={shape.y}
                width={shape.width}
                height={shape.height}
                rx="12"
                style={style}
              />
            ) : (
              <line
                key={i}
                x1={shape.x}
                y1={shape.y}
                x2={shape.x + (shape.width ?? 0)}
                y2={shape.y + (shape.height ?? 0)}
                style={style}
              />
            );
          })}
          {content.labels.map(([label, x, y, width = 140], i) => (
            <foreignObject
              key={i}
              x={x - width / 2}
              y={y - 24}
              width={width}
              height="48"
            >
              <div className="counting-diagram-label">
                <span>
                  <MathText inSvg>{label}</MathText>
                </span>
              </div>
            </foreignObject>
          ))}
        </svg>
      </BreathingDiagram>
      {content.caption && (
        <p>
          <MathText>{content.caption}</MathText>
        </p>
      )}
    </div>
  );
}
