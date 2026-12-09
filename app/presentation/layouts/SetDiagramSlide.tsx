import { useId, type ReactNode } from "react";
import { ExerciseKicker } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { IllustratedProofContent } from "./IllustratedProofSlide";
import "./set-diagram-slide.css";

export type SetDiagramContent = IllustratedProofContent & {
  diagram?: {
    labels: string[];
    universe: string;
    highlight: string[];
    alt: string;
    mode?: "subset" | "disjoint";
    values?: string[];
  };
};

/** Region masks preserve exact intersections in every theme and printed copy. */
function VennDiagram({
  diagram,
}: {
  diagram: NonNullable<SetDiagramContent["diagram"]>;
}) {
  const id = useId().replaceAll(":", "");
  const triple = diagram.labels.length === 3;
  const single = diagram.labels.length === 1;
  const circles = triple
    ? [
        [235, 175, 135],
        [405, 175, 135],
        [320, 315, 135],
      ]
    : single
      ? [[320, 245, 165]]
      : diagram.mode === "subset"
        ? [
            [270, 250, 85],
            [330, 245, 185],
          ]
        : diagram.mode === "disjoint"
          ? [
              [175, 245, 120],
              [465, 245, 120],
            ]
          : [
              [235, 245, 155],
              [405, 245, 155],
            ];
  const labels = triple
    ? [
        [165, 95],
        [475, 95],
        [320, 425],
      ]
    : single
      ? [[320, 245]]
      : diagram.mode === "disjoint"
        ? [
            [175, 185],
            [465, 185],
          ]
        : diagram.mode === "subset"
          ? [
              [270, 245],
              [440, 165],
            ]
          : [
              [175, 140],
              [465, 140],
            ];
  const values = triple
    ? [
        [170, 195],
        [470, 195],
        [320, 375],
        [320, 145],
        [240, 290],
        [400, 290],
        [320, 245],
      ]
    : [
        [170, 255],
        [320, 255],
        [470, 255],
      ];
  return (
    <svg viewBox="0 0 640 490" role="img" aria-label={diagram.alt}>
      <defs>
        {circles.map(([cx, cy, r], i) => (
          <clipPath id={`${id}-circle-${i}`} key={i}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        ))}
        {diagram.highlight.map((region) => (
          <mask id={`${id}-${region}`} key={region}>
            <rect width="640" height="490" fill="white" />
            {circles.map(([cx, cy, r], i) =>
              region[i] === "0" ? (
                <circle key={i} cx={cx} cy={cy} r={r} fill="black" />
              ) : null,
            )}
          </mask>
        ))}
      </defs>
      <rect x="8" y="8" width="624" height="474" rx="20" className="set-universe" />
      {diagram.highlight.map((region) => {
        let fill: ReactNode = (
          <rect x="8" y="8" width="624" height="474" rx="20" className="set-region" />
        );
        circles.forEach((_, i) => {
          if (region[i] === "1")
            fill = <g clipPath={`url(#${id}-circle-${i})`}>{fill}</g>;
        });
        return (
          <g mask={`url(#${id}-${region})`} key={region}>
            {fill}
          </g>
        );
      })}
      {circles.map(([cx, cy, r], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          className={`set-boundary set-boundary-${i}`}
        />
      ))}
      <text x="35" y="47" className="set-label">
        {diagram.universe}
      </text>
      {diagram.labels.map((label, i) => (
        <text
          key={i}
          x={labels[i][0]}
          y={labels[i][1]}
          textAnchor="middle"
          className="set-label"
        >
          {label}
        </text>
      ))}
      {diagram.values?.map((value, i) => (
        <text
          key={i}
          x={values[i][0]}
          y={values[i][1]}
          textAnchor="middle"
          className="set-value"
        >
          {value}
        </text>
      ))}
    </svg>
  );
}

export default function SetDiagramSlide({
  slide,
  footer,
}: {
  slide: SetDiagramContent;
  footer: ReactNode;
}) {
  return (
    <article className="slide proof-slide set-diagram-slide">
      <header className="slide-header proof-heading">
        <ExerciseKicker className="kicker">{slide.kicker}</ExerciseKicker>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      <div className="set-diagram-copy">
        <p className="proof-intro">
          <MathText>{slide.body}</MathText>
        </p>
        <p className="proof-formula">
          <MathText>{slide.formula}</MathText>
        </p>
      </div>
      <figure className="set-diagram-figure">
        {slide.diagram && <VennDiagram diagram={slide.diagram} />}
      </figure>
      <p className="proof-caption">
        <MathText>{slide.caption}</MathText>
      </p>
      {footer}
    </article>
  );
}
