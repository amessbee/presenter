import type { ReactNode } from "react";
import { MathText } from "../core/MathText";
import type { BreathingMotion } from "../core/useBreathingAnimation";
import IllustratedProofSlide, {
  type IllustratedProofContent,
} from "./IllustratedProofSlide";
import RelationPanels, { type RelationPanelsContent } from "./RelationPanels";
import MathPlot, { type PlotContent } from "./MathPlot";
import CountingDiagram, { type CountingDiagramContent } from "./CountingDiagram";
import "./math-lecture-slide.css";

export type MathLectureContent = IllustratedProofContent & {
  relationPanels?: RelationPanelsContent;
  plot?: PlotContent;
  countingDiagram?: CountingDiagramContent;
};
export default function MathLectureSlide({
  slide,
  reveal,
  footer,
  motion,
  diagramLabelScale = 1,
}: {
  slide: MathLectureContent;
  reveal: boolean;
  footer: ReactNode;
  motion: BreathingMotion;
  diagramLabelScale?: number;
}) {
  if (slide.layout === "title" || slide.layout === "closing")
    return (
      <article className="slide math-lecture-cover">
        <div className="math-lecture-cover-copy">
          <p className="kicker">{slide.kicker}</p>
          <h1>
            <MathText>{slide.title}</MathText>
          </h1>
          <p className="math-lecture-cover-body">
            <MathText>{slide.body ?? ""}</MathText>
          </p>
          {slide.formula && (
            <div className="math-lecture-cover-formula">
              <MathText>{slide.formula}</MathText>
            </div>
          )}
        </div>
        {footer}
      </article>
    );
  const figure = slide.countingDiagram ? (
    <CountingDiagram content={slide.countingDiagram} motion={motion} reveal={reveal} />
  ) : slide.relationPanels ? (
    <RelationPanels
      content={slide.relationPanels}
      motion={motion}
      reveal={reveal}
      labelScale={diagramLabelScale}
    />
  ) : slide.plot ? (
    <MathPlot content={slide.plot} motion={motion} reveal={reveal} />
  ) : undefined;
  return (
    <IllustratedProofSlide
      slide={slide}
      reveal={reveal}
      footer={footer}
      figure={figure}
    />
  );
}
