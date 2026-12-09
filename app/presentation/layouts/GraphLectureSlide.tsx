import { MathText } from "../core/MathText";
import IllustratedProofSlide, {
  type IllustratedProofContent,
} from "./IllustratedProofSlide";
import AnimatedConstruction, {
  type ConstructionAnimation,
} from "./construction/AnimatedConstruction";
import "./graph-lecture-slide.css";
import "./graph-legibility.css";
import type { ReactNode } from "react";
import MathLectureSlide, { type MathLectureContent } from "./MathLectureSlide";
import RoadmapSlide, { type RoadmapContent } from "./RoadmapSlide";

export type GraphSlide = IllustratedProofContent &
  MathLectureContent &
  RoadmapContent & {
    composition?: string;
    agenda?: string[];
    options?: string[];
    quizRole?: "question" | "answer";
    constructionAnimation?: ConstructionAnimation;
    graphLayout?: "wide-figure";
  };
function GraphSlideContents({
  slide,
  reveal,
  revealStep,
  footer,
  motion,
}: {
  slide: GraphSlide;
  reveal: boolean;
  revealStep?: number;
  footer: ReactNode;
  motion: { durationMs: number; expansion: number };
}) {
  if (slide.layout === "roadmap") return <RoadmapSlide slide={slide} footer={footer} />;
  const figure = slide.constructionAnimation ? (
    <AnimatedConstruction
      animation={slide.constructionAnimation}
      labelScale={slide.graphLayout === "wide-figure" ? 1.8 : 1.5}
      revealStep={revealStep}
    />
  ) : undefined;
  if (!slide.composition)
    return figure ? (
      <IllustratedProofSlide
        slide={{ ...slide, imageLayout: undefined }}
        reveal={reveal}
        footer={footer}
        figure={figure}
      />
    ) : (
      <MathLectureSlide
        slide={slide}
        reveal={reveal}
        footer={footer}
        motion={motion}
        diagramLabelScale={1.5}
      />
    );
  const isCover = slide.layout === "hero" || slide.layout === "closing";
  return (
    <div className={`graph-deck-theme graph-deck-theme-${slide.composition}`}>
      {isCover ? (
        <article
          className={`slide graph-cover${slide.layout === "closing" ? " graph-closing" : ""}`}
        >
          {slide.image && (
            <div className="graph-cover-art" data-zoom-decoration="true">
              <img src={slide.image} alt={slide.imageAlt} />
            </div>
          )}
          {figure && <figure className="graph-closing-figure">{figure}</figure>}
          <div className="graph-cover-copy">
            <p className="kicker">{slide.kicker}</p>
            <h1>
              <MathText>{slide.title}</MathText>
            </h1>
            <p className="graph-cover-question">
              <MathText>{slide.body ?? ""}</MathText>
            </p>
            <p className="graph-cover-formula">
              <MathText>{slide.formula ?? ""}</MathText>
            </p>
            <ol className="graph-agenda">
              {slide.agenda?.map((item) => (
                <li key={item}>
                  <MathText>{item}</MathText>
                </li>
              ))}
            </ol>
          </div>
          {slide.caption && (
            <p className="graph-closing-next">
              <MathText>{slide.caption}</MathText>
            </p>
          )}
          {footer}
        </article>
      ) : (
        <IllustratedProofSlide
          slide={{ ...slide, imageLayout: undefined }}
          reveal={reveal}
          footer={footer}
          figure={figure}
        />
      )}
      {slide.options && (
        <div className="graph-poll-options">
          {slide.options.map((option, i) => (
            <div key={option}>
              <b>{String.fromCharCode(65 + i)}</b>
              <MathText>{option}</MathText>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Presentation-sized typography stays local to the graph unit. */
export default function GraphLectureSlide(
  props: Parameters<typeof GraphSlideContents>[0],
) {
  return (
    <div
      className={`graph-unit${props.slide.graphLayout ? ` graph-unit-${props.slide.graphLayout}` : ""}${props.slide.quizRole ? ` graph-quiz-${props.slide.quizRole}` : ""}`}
    >
      <GraphSlideContents {...props} />
    </div>
  );
}
