import type { CSSProperties, ReactNode } from "react";
import { ExerciseKicker, useIsExercise } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { SlideMeta } from "../core/types";
import "./illustrated-proof-slide.css";

type ProofBeat = { label: string; formula?: string; detail?: string };
export type IllustratedProofContent = SlideMeta & {
  layout: string;
  kicker?: string;
  body?: string;
  prompt?: string;
  formula?: string;
  symbol?: string;
  caption?: string;
  image?: string;
  imageAlt?: string;
  imageFit?: "cover" | "contain";
  imagePosition?: string;
  imageBackground?: string;
  imageRounded?: boolean;
  /** Expand a diagram into spare space without changing the copy column. */
  figureSize?: "large";
  /** Wide diagrams above the copy, such as a row of related Hasse diagrams. */
  imageLayout?: "banner";
  beats?: ProofBeat[];
  questions?: string[][];
  headers?: string[];
  rows?: string[][];
  highlightRows?: number[];
  answer?: string[];
  /** Put the answer in a column beside a long table instead of below it. */
  answerPlacement?: "beside";
  compact?: boolean;
  /** Lay short exercise questions out side by side instead of stacking them. */
  questionColumns?: number;
};
function Formula({ children }: { children?: string }) {
  return children ? (
    <p className="proof-formula" data-editable="true">
      <MathText>{children}</MathText>
    </p>
  ) : null;
}
/** Numbered exercise questions; each answer appears with the solution. */
export function ProofQuestions({
  slide,
  reveal,
}: {
  slide: IllustratedProofContent;
  reveal: boolean;
}) {
  if (!slide.questions) return null;
  return (
    <div
      className="proof-questions"
      style={
        slide.questionColumns
          ? {
              gridTemplateColumns: `repeat(${slide.questionColumns}, minmax(0, 1fr))`,
              columnGap: "2.4cqw",
            }
          : undefined
      }
    >
      {slide.questions.map(([question, answer], index) => (
        <div
          className="proof-question"
          key={question}
          style={{ "--order": index } as CSSProperties}
        >
          <span className="proof-question-number">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div>
            <p data-editable="true">
              <MathText>{question}</MathText>
            </p>
            <div
              className={`proof-question-answer${reveal ? " is-revealed" : ""}`}
              aria-hidden={!reveal}
              data-reveal-solution
            >
              <p data-editable="true">
                <MathText>{answer}</MathText>
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
/** Image-led proof steps, finite case tables, and attempt-before-answer exercises. */
export default function IllustratedProofSlide({
  slide,
  reveal,
  footer,
  figure,
  className = "",
}: {
  slide: IllustratedProofContent;
  reveal: boolean;
  footer: ReactNode;
  figure?: ReactNode;
  className?: string;
}) {
  const isExercise = useIsExercise(slide.kind);
  const artwork = (
    <img
      src={slide.image}
      alt={slide.imageAlt ?? ""}
      style={{
        objectFit: slide.imageFit ?? "cover",
        objectPosition: slide.imagePosition ?? "65% center",
        backgroundColor: slide.imageBackground,
      }}
    />
  );
  if (["hero", "divider", "closing"].includes(slide.layout))
    return (
      <article
        className={`slide proof-art proof-art-${slide.layout}${slide.imageRounded ? " proof-art-rounded" : ""}${figure ? " proof-art-custom-figure" : ""}`}
      >
        {artwork}
        {figure && <figure className="proof-art-figure">{figure}</figure>}
        <div className="proof-art-copy">
          <ExerciseKicker className="kicker">{slide.kicker}</ExerciseKicker>
          <h1>
            <MathText>{slide.title}</MathText>
          </h1>
          {slide.body && (
            <p>
              <MathText>{slide.body}</MathText>
            </p>
          )}
          <Formula>{slide.formula}</Formula>
        </div>
        {slide.symbol && (
          <p className="proof-symbol">
            <MathText>{slide.symbol}</MathText>
          </p>
        )}
        {footer}
      </article>
    );
  return (
    <article
      className={`slide proof-slide proof-layout-${slide.layout}${slide.image || figure ? " proof-illustrated" : ""}${figure ? " proof-custom-figure" : ""}${slide.figureSize === "large" ? " proof-large-figure" : ""}${slide.imageLayout === "banner" ? " proof-image-banner" : ""}${slide.compact ? " proof-compact" : ""}${slide.answerPlacement === "beside" ? " proof-answer-beside" : ""}${isExercise ? " proof-exercise" : ""} ${className}`}
    >
      <header className="slide-header proof-heading">
        <ExerciseKicker className="kicker">{slide.kicker}</ExerciseKicker>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      {(slide.image || figure) && (
        <figure
          className={`proof-figure${slide.imageFit === "contain" ? " proof-figure-contained" : ""}${slide.imageRounded ? " proof-figure-rounded" : ""}`}
          data-zoom-decoration="true"
        >
          {figure ?? artwork}
        </figure>
      )}
      <div className="proof-body" data-reveal-content>
        {(slide.body || slide.prompt) && (
          <p className="proof-intro">
            <MathText>{slide.body ?? slide.prompt}</MathText>
          </p>
        )}
        <Formula>{slide.formula}</Formula>
        <ProofQuestions slide={slide} reveal={reveal} />
        {slide.beats && (
          <div className="proof-beats">
            {slide.beats.map((beat, index) => (
              <section key={beat.label} style={{ "--order": index } as CSSProperties}>
                <h2>
                  <MathText>{beat.label}</MathText>
                </h2>
                <Formula>{beat.formula}</Formula>
                {beat.detail && (
                  <p>
                    <MathText>{beat.detail}</MathText>
                  </p>
                )}
              </section>
            ))}
          </div>
        )}
        {slide.rows && (
          <table className="proof-table">
            <thead>
              <tr>
                {slide.headers?.map((header, i) => (
                  <th key={i} scope="col">
                    <MathText>{header}</MathText>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slide.rows.map((row, index) => (
                <tr
                  key={index}
                  className={
                    slide.highlightRows?.includes(index)
                      ? "proof-row-highlight"
                      : undefined
                  }
                >
                  {row.map((cell, column) => (
                    <td key={column} data-editable="true">
                      <MathText>{cell}</MathText>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {slide.answer && (
          <div
            className={`proof-answer${reveal ? " is-revealed" : ""}`}
            aria-hidden={!reveal}
            data-reveal-solution
          >
            {slide.answer.map((line) => (
              <p key={line} data-editable="true">
                <MathText>{line}</MathText>
              </p>
            ))}
          </div>
        )}
      </div>
      {slide.caption && (
        <p className="proof-caption">
          <MathText>{slide.caption}</MathText>
        </p>
      )}
      {footer}
    </article>
  );
}
