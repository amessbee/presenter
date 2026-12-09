import course from "../../../data/course.json";
import type { ReactNode } from "react";
import { textAlignment } from "../core/textAlignment";
import { ExerciseKicker } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { SlideMeta } from "../core/types";

export type StructuredSlide = SlideMeta & {
  layout:
    | "title"
    | "prompt"
    | "statement"
    | "definition"
    | "worked-example"
    | "activity"
    | "closing";
  kicker?: string;
  body?: string;
  prompt?: string;
  formula?: string;
  bullets?: string[];
};

function StructuredFooter({ number }: { number: number }) {
  return (
    <footer className="slide-footer">
      <span>{course.title.toUpperCase()}</span>
      <span className="footer-name">{course.instructor}</span>
      <span>{number}</span>
    </footer>
  );
}

export function renderStructuredSlide(
  slide: StructuredSlide,
  slideNumber: number,
  footer: ReactNode = <StructuredFooter number={slideNumber} />,
) {
  if (slide.layout === "title") {
    return (
      <article className="slide structured-title-slide">
        <ExerciseKicker className="kicker" style={textAlignment(slide, "kicker")}>
          {slide.kicker ?? course.title.toUpperCase()}
        </ExerciseKicker>
        <h1 style={textAlignment(slide, "title")}>
          <MathText>{slide.title}</MathText>
        </h1>
        {slide.body && (
          <p style={textAlignment(slide, "body")}>
            <MathText>{slide.body}</MathText>
          </p>
        )}
        {footer}
      </article>
    );
  }
  if (slide.layout === "closing") {
    return (
      <article className="slide dark-slide structured-closing-slide">
        <ExerciseKicker
          className="kicker yellow"
          style={textAlignment(slide, "kicker")}
        >
          {slide.kicker ?? "BEFORE YOU GO"}
        </ExerciseKicker>
        <h1 style={textAlignment(slide, "title")}>
          <MathText>{slide.title}</MathText>
        </h1>
        {slide.body && (
          <p style={textAlignment(slide, "body")}>
            <MathText>{slide.body}</MathText>
          </p>
        )}
        {footer}
      </article>
    );
  }
  return (
    <article className={`slide structured-slide layout-${slide.layout}`}>
      <header className="slide-header">
        <ExerciseKicker className="kicker" style={textAlignment(slide, "kicker")}>
          {slide.kicker ?? slide.layout}
        </ExerciseKicker>
        <h1 style={textAlignment(slide, "title")}>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      <div className="structured-slide-body">
        {slide.body && (
          <p style={textAlignment(slide, "body")}>
            <MathText>{slide.body}</MathText>
          </p>
        )}
        {slide.prompt && (
          <blockquote style={textAlignment(slide, "prompt")}>
            <MathText>{slide.prompt}</MathText>
          </blockquote>
        )}
        {slide.formula && (
          <div className="structured-formula" style={textAlignment(slide, "formula")}>
            <MathText>{slide.formula}</MathText>
          </div>
        )}
        {slide.bullets && (
          <ul>
            {slide.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        )}
      </div>
      {footer}
    </article>
  );
}
