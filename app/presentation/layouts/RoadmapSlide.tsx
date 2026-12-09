import type { ReactNode } from "react";
import { MathText } from "../core/MathText";
import type { IllustratedProofContent } from "./IllustratedProofSlide";
import "./roadmap-slide.css";

type MapItem = {
  label: string;
  number?: string;
  title: string;
  question: string;
  topics?: string[];
  takeaway: string;
  tone: string;
};
export type RoadmapContent = IllustratedProofContent & {
  mapVariant?: "journey" | "questions";
  mapItems?: MapItem[];
};

/** A content-driven overview: ordered chapters or a grid of question cards. */
export default function RoadmapSlide({
  slide,
  footer,
}: {
  slide: RoadmapContent;
  footer: ReactNode;
}) {
  return (
    <article className={`slide roadmap-slide roadmap-${slide.mapVariant}`}>
      <header className="roadmap-heading">
        <p className="kicker">{slide.kicker}</p>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
        <p>
          <MathText>{slide.body ?? ""}</MathText>
        </p>
      </header>
      <ol className="roadmap-cards">
        {slide.mapItems?.map((item) => (
          <li className={`roadmap-card roadmap-tone-${item.tone}`} key={item.label}>
            <div className="roadmap-marker" aria-hidden="true">
              <span>{item.number}</span>
              <i />
            </div>
            <p className="roadmap-label">{item.label}</p>
            <h2>
              <MathText>{item.title}</MathText>
            </h2>
            <p className="roadmap-question">
              <MathText>{item.question}</MathText>
            </p>
            {item.topics && (
              <ul>
                {item.topics.map((topic) => (
                  <li key={topic}>
                    <MathText>{topic}</MathText>
                  </li>
                ))}
              </ul>
            )}
            <p className="roadmap-takeaway">
              <MathText>{item.takeaway}</MathText>
            </p>
          </li>
        ))}
      </ol>
      <p className="roadmap-caption">
        <MathText>{slide.caption ?? ""}</MathText>
      </p>
      {footer}
    </article>
  );
}
