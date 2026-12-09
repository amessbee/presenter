import BreathingDiagram from "../core/BreathingDiagram";
import { MathText } from "../core/MathText";
import type { BreathingMotion } from "../core/useBreathingAnimation";
import "./math-plot.css";

export type PlotContent = {
  title: string;
  alt: string;
  xRange: [number, number];
  yRange: [number, number];
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  caption?: string;
  reveal?: boolean;
  series: {
    label?: string;
    points: [number, number][];
    line?: boolean;
    dots?: boolean;
    stems?: boolean;
    accent?: boolean;
    open?: number[];
  }[];
};

/** Numeric coordinates remain in content; SVG is a transparent, accessible plot. */
export default function MathPlot({
  content,
  motion,
  reveal,
}: {
  content: PlotContent;
  motion: BreathingMotion;
  reveal: boolean;
}) {
  const x = (n: number) =>
    65 + (465 * (n - content.xRange[0])) / (content.xRange[1] - content.xRange[0]);
  const y = (n: number) =>
    350 - (285 * (n - content.yRange[0])) / (content.yRange[1] - content.yRange[0]);
  const baseline = y(Math.max(content.yRange[0], Math.min(0, content.yRange[1])));
  const hidden = content.reveal && !reveal;
  return (
    <section
      className={`math-plot${hidden ? " is-hidden" : ""}`}
      aria-hidden={hidden || undefined}
      data-reveal-solution={content.reveal || undefined}
    >
      <h2>
        <MathText>{content.title}</MathText>
      </h2>
      <div className="math-plot-canvas">
        <BreathingDiagram motion={motion}>
          <svg viewBox="0 0 600 420" role="img" aria-label={content.alt}>
            {content.yTicks.map((n) => (
              <g key={n}>
                <path d={`M 65 ${y(n)} H 530`} className="math-plot-grid" />
                <text x="52" y={y(n) + 7} textAnchor="end">
                  {n}
                </text>
              </g>
            ))}
            <path d="M 65 60 V 350 H 535" className="math-plot-axis" />
            {content.xTicks.map((n) => (
              <g key={n}>
                <path d={`M ${x(n)} 350 v 6`} className="math-plot-axis" />
                <text x={x(n)} y="379" textAnchor="middle">
                  {n}
                </text>
              </g>
            ))}
            <text x="530" y="410" textAnchor="end">
              {content.xLabel}
            </text>
            <text x="65" y="35">
              {content.yLabel}
            </text>
            {content.series.map((series, i) => (
              <g
                key={i}
                className={`math-plot-series${series.accent ? " accent" : ""}`}
              >
                {series.line && (
                  <polyline
                    points={series.points.map(([a, b]) => `${x(a)},${y(b)}`).join(" ")}
                  />
                )}
                {series.stems &&
                  series.points.map(([a, b], j) => (
                    <path
                      key={j}
                      d={`M ${x(a)} ${baseline} V ${y(b)}`}
                      className="math-plot-stem"
                    />
                  ))}
                {series.dots !== false &&
                  series.points.map(([a, b], j) => (
                    <circle
                      key={j}
                      cx={x(a)}
                      cy={y(b)}
                      r="6"
                      className={series.open?.includes(j) ? "open" : undefined}
                    />
                  ))}
              </g>
            ))}
          </svg>
        </BreathingDiagram>
      </div>
      {content.series.some((s) => s.label) && (
        <div className="math-plot-legend">
          {content.series
            .filter((s) => s.label)
            .map((s, i) => (
              <span key={i} className={s.accent ? "accent" : ""}>
                <MathText>{s.label!}</MathText>
              </span>
            ))}
        </div>
      )}
      {content.caption && (
        <p>
          <MathText>{content.caption}</MathText>
        </p>
      )}
    </section>
  );
}
