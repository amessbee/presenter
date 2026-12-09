import { textAlignment, type TextAlignmentContent } from "../core/textAlignment";
import { ExerciseKicker } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { ReactNode } from "react";
import "./overview-slide.css";

export type OverviewBeat = {
  label: string;
  formula: string;
  detail: string;
  verb?: string;
};
export type OverviewContent = TextAlignmentContent & {
  title: string;
  kicker?: string;
  body?: string;
  beats?: OverviewBeat[];
  caption?: string;
  image?: string;
  imageAlt?: string;
};

export default function OverviewSlide({
  slide,
  mode,
  footer,
}: {
  slide: OverviewContent;
  mode: "recap" | "agenda";
  footer: ReactNode;
}) {
  return (
    <article
      className={`slide overview-slide overview-${mode}`}
      data-beat-count={slide.beats?.length}
    >
      <header className="overview-heading">
        <ExerciseKicker className="kicker" style={textAlignment(slide, "kicker")}>
          {slide.kicker}
        </ExerciseKicker>
        <h1 style={textAlignment(slide, "title")}>
          <MathText>{slide.title}</MathText>
        </h1>
        {slide.body && (
          <p className="overview-intro" style={textAlignment(slide, "body")}>
            <MathText>{slide.body}</MathText>
          </p>
        )}
      </header>
      {mode === "agenda" && slide.image && (
        <figure className="overview-art" data-zoom-decoration="true">
          <img src={slide.image} alt={slide.imageAlt ?? ""} />
        </figure>
      )}
      <div className="overview-beats">
        {slide.beats?.map((beat, index) => (
          <section className="overview-beat" key={beat.label}>
            {mode === "agenda" && (
              <span className="overview-stop" data-zoom-fixed="true">
                {String(index + 1).padStart(2, "0")}
              </span>
            )}
            <p className="overview-formula" data-editable="true">
              <MathText>{beat.formula}</MathText>
            </p>
            <div className="overview-beat-copy">
              {beat.verb && <span className="overview-beat-verb">{beat.verb}</span>}
              <h2>{beat.label}</h2>
              <p>
                <MathText>{beat.detail}</MathText>
              </p>
            </div>
          </section>
        ))}
      </div>
      {slide.caption && (
        <p className="overview-caption" style={textAlignment(slide, "caption")}>
          <MathText>{slide.caption}</MathText>
        </p>
      )}
      {footer}
    </article>
  );
}
