import type { CSSProperties, ReactNode } from "react";
import { ExerciseKicker } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { SlideMeta } from "../core/types";
import "./rule-slide.css";

export type RuleSlideContent = SlideMeta & {
  layout: string;
  kicker?: string;
  nameMeaning?: string;
  premises?: string[];
  conclusion?: string;
  example?: string[][];
  caption?: string;
};

/** An inference or quantifier rule card: premises and conclusion beside an example. */
export default function RuleSlide({
  slide,
  footer,
}: {
  slide: RuleSlideContent;
  footer: ReactNode;
}) {
  return (
    <article className="slide rule-slide">
      <header className="slide-header rule-heading">
        <ExerciseKicker className="kicker">{slide.kicker}</ExerciseKicker>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
        {slide.nameMeaning && <p className="rule-name-meaning">{slide.nameMeaning}</p>}
      </header>
      <div className="rule-body">
        <div className="rule-composition">
          <div className="rule-inference">
            {slide.premises?.map((premise, i) => (
              <p key={i} style={{ "--order": i } as CSSProperties}>
                <MathText>{premise}</MathText>
              </p>
            ))}
            <strong>
              <MathText>{slide.conclusion}</MathText>
            </strong>
          </div>
          <div className="rule-example">
            {slide.example?.map(([label, text], i) => (
              <section key={label} style={{ "--order": i } as CSSProperties}>
                <h2>{label}</h2>
                <p>{text}</p>
              </section>
            ))}
          </div>
        </div>
      </div>
      {slide.caption && (
        <p className="rule-caption">
          <MathText>{slide.caption}</MathText>
        </p>
      )}
      {footer}
    </article>
  );
}
