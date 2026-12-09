import { useId, type ReactNode } from "react";
import { ExerciseKicker, useIsExercise } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import BreathingDiagram from "../core/BreathingDiagram";
import type { BreathingMotion } from "../core/useBreathingAnimation";
import { ProofQuestions, type IllustratedProofContent } from "./IllustratedProofSlide";
import "./relation-diagram-slide.css";

type Pair = [string, string];
type Node = { id: string; label: string; x: number; y: number };
type RelationDiagram = {
  mode: "arrows" | "graph" | "hasse" | "matrix" | "coordinate";
  alt: string;
  viewBox?: [number, number, number, number];
  nodes?: [string, string, number, number][];
  pairs: Pair[];
  solutionPairs?: Pair[];
  rows?: string[];
  columns?: string[];
  labels?: { x: number; y: number; text: string }[];
  reveal?: boolean;
};
export type RelationDiagramContent = IllustratedProofContent & {
  relation?: RelationDiagram;
};

function Edge({
  from,
  to,
  reverse,
  marker,
  solution,
  directed = true,
}: {
  from: Node;
  to: Node;
  reverse: boolean;
  marker: string;
  solution?: boolean;
  directed?: boolean;
}) {
  let d: string;
  if (from.id === to.id) {
    d = `M ${from.x - 19},${from.y - 18} C ${from.x - 80},${from.y - 95} ${from.x + 80},${from.y - 95} ${from.x + 19},${from.y - 18}`;
  } else {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const length = Math.hypot(dx, dy),
      ux = dx / length,
      uy = dy / length;
    const bend = reverse ? 30 : 0;
    const sx = from.x + ux * 29 - uy * (reverse ? 9 : 0);
    const sy = from.y + uy * 29 + ux * (reverse ? 9 : 0);
    const tx = to.x - ux * 35 - uy * (reverse ? 9 : 0);
    const ty = to.y - uy * 35 + ux * (reverse ? 9 : 0);
    d = `M ${sx},${sy} Q ${(sx + tx) / 2 - uy * bend},${(sy + ty) / 2 + ux * bend} ${tx},${ty}`;
  }
  return (
    <path
      d={d}
      transform={
        from.id === to.id
          ? `rotate(${(Math.atan2(from.y - 210, from.x - 300) * 180) / Math.PI + 90} ${from.x} ${from.y})`
          : undefined
      }
      className={`relation-edge${solution ? " relation-edge-solution" : ""}`}
      markerEnd={directed ? `url(#${marker}${solution ? "-solution" : ""})` : undefined}
    />
  );
}

function Diagram({ diagram, reveal }: { diagram: RelationDiagram; reveal: boolean }) {
  const marker = `relation-${useId().replaceAll(":", "")}`;
  if (diagram.mode === "matrix")
    return (
      <table className="relation-matrix" aria-label={diagram.alt}>
        <thead>
          <tr>
            <th />
            {diagram.columns?.map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {diagram.rows?.map((row) => (
            <tr key={row}>
              <th scope="row">{row}</th>
              {diagram.columns?.map((column) => {
                const selected = diagram.pairs.some(
                  ([a, b]) => a === row && b === column,
                );
                return (
                  <td key={column} className={selected ? "relation-one" : ""}>
                    {selected ? 1 : 0}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    );
  if (diagram.mode === "coordinate") {
    const rows = diagram.rows ?? [],
      columns = diagram.columns ?? [];
    return (
      <svg viewBox="0 0 600 420" role="img" aria-label={diagram.alt}>
        <path d="M 65,35 V 365 H 540" className="relation-axis" />
        {rows.map((label, i) => (
          <g key={label}>
            <path d={`M ${140 + i * 110},55 V 365`} className="relation-grid" />
            <text x={140 + i * 110} y="399" className="relation-node-label">
              {label}
            </text>
          </g>
        ))}
        {columns.map((label, i) => (
          <g key={label}>
            <path d={`M 65,${320 - i * 80} H 510`} className="relation-grid" />
            <text x="37" y={329 - i * 80} className="relation-node-label">
              {label}
            </text>
          </g>
        ))}
        {diagram.pairs.map(([a, b]) => (
          <circle
            key={`${a}-${b}`}
            cx={140 + rows.indexOf(a) * 110}
            cy={320 - columns.indexOf(b) * 80}
            r="11"
            className="relation-point"
          />
        ))}
        {diagram.labels?.map((label, i) => (
          <text key={i} x={label.x} y={label.y} className="relation-group-label">
            {label.text}
          </text>
        ))}
      </svg>
    );
  }
  const nodes: Node[] = (diagram.nodes ?? []).map(([id, label, x, y]) => ({
    id,
    label,
    x,
    y,
  }));
  const drawPair = ([a, b]: Pair, i: number, solution = false) => {
    const from = nodes.find((node) => node.id === a),
      to = nodes.find((node) => node.id === b);
    if (!from || !to) return null;
    const reverse = diagram.pairs.some(([x, y]) => x === b && y === a);
    return (
      <Edge
        key={`${a}-${b}-${i}`}
        from={from}
        to={to}
        reverse={reverse}
        marker={marker}
        solution={solution}
        directed={diagram.mode !== "hasse"}
      />
    );
  };
  return (
    <svg
      viewBox={diagram.viewBox?.join(" ") ?? "0 0 600 420"}
      role="img"
      aria-label={diagram.alt}
    >
      <defs>
        {[false, true].map((solution) => (
          <marker
            key={String(solution)}
            id={`${marker}${solution ? "-solution" : ""}`}
            viewBox="0 0 12 12"
            refX="10"
            refY="6"
            markerWidth="4"
            markerHeight="4"
            orient="auto"
          >
            <path
              d="M 0,0 L 12,6 L 0,12 Z"
              className={solution ? "relation-arrow-solution" : "relation-arrow"}
            />
          </marker>
        ))}
      </defs>
      {diagram.pairs.map((pair, i) => drawPair(pair, i))}
      {diagram.solutionPairs && (
        <g
          className={`relation-reveal${reveal ? " is-revealed" : ""}`}
          aria-hidden={!reveal}
          data-reveal-solution
        >
          {diagram.solutionPairs.map((pair, i) => drawPair(pair, i, true))}
        </g>
      )}
      {nodes.map((node) => (
        <g key={node.id}>
          <circle cx={node.x} cy={node.y} r="27" className="relation-node" />
          <text x={node.x} y={node.y + 9} className="relation-node-label">
            {node.label}
          </text>
        </g>
      ))}
      {diagram.labels?.map((label, i) => (
        <text key={i} x={label.x} y={label.y} className="relation-group-label">
          {label.text}
        </text>
      ))}
    </svg>
  );
}

/**
 * Pair data drives arrows, matrices, plots, and revealable missing edges. A lecture
 * may pass its own `figure` to reuse the copy, reveal, and caption composition.
 */
export default function RelationDiagramSlide({
  slide,
  reveal,
  footer,
  figure,
  motion,
}: {
  slide: RelationDiagramContent;
  reveal: boolean;
  footer: ReactNode;
  figure?: ReactNode;
  motion?: BreathingMotion;
}) {
  const isExercise = useIsExercise(slide.kind);
  return (
    <article
      className={`slide proof-slide relation-diagram-slide${slide.figureSize === "large" ? " proof-large-figure" : ""}${isExercise ? " proof-exercise" : ""}`}
    >
      <header className="slide-header proof-heading">
        <ExerciseKicker className="kicker">{slide.kicker}</ExerciseKicker>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      <div className="relation-copy" data-reveal-content>
        {slide.body && (
          <p className="proof-intro">
            <MathText>{slide.body}</MathText>
          </p>
        )}
        {slide.formula && (
          <p className="proof-formula">
            <MathText>{slide.formula}</MathText>
          </p>
        )}
        <ProofQuestions slide={slide} reveal={reveal} />
        {slide.answer && (
          <div
            className={`proof-answer${reveal ? " is-revealed" : ""}`}
            aria-hidden={!reveal}
            data-reveal-solution
          >
            {slide.answer.map((line) => (
              <p key={line}>
                <MathText>{line}</MathText>
              </p>
            ))}
          </div>
        )}
      </div>
      <figure
        className={`relation-figure${slide.relation?.reveal ? ` relation-reveal${reveal ? " is-revealed" : ""}` : ""}`}
        aria-hidden={slide.relation?.reveal && !reveal}
        data-reveal-solution={slide.relation?.reveal || undefined}
      >
        {figure ??
          (slide.relation &&
            (motion ? (
              <BreathingDiagram motion={motion}>
                <Diagram diagram={slide.relation} reveal={reveal} />
              </BreathingDiagram>
            ) : (
              <Diagram diagram={slide.relation} reveal={reveal} />
            )))}
      </figure>
      {slide.caption && (
        <p className="proof-caption">
          <MathText>{slide.caption}</MathText>
        </p>
      )}
      {footer}
    </article>
  );
}
