import type { ReactNode } from "react";
import IllustratedProofSlide, {
  type IllustratedProofContent,
} from "./IllustratedProofSlide";
import "./code-analysis-slide.css";

export type CodeAnalysisContent = IllustratedProofContent & {
  code: { label: string; lines: string[] };
};

/** Keep executable-looking examples and their analysis in editable content. */
export default function CodeAnalysisSlide({
  slide,
  reveal,
  footer,
}: {
  slide: CodeAnalysisContent;
  reveal: boolean;
  footer: ReactNode;
}) {
  return (
    <IllustratedProofSlide
      slide={slide}
      reveal={reveal}
      footer={footer}
      className="code-analysis-slide"
      figure={
        <div className="code-analysis-panel">
          <p className="code-analysis-label" data-editable="true">
            {slide.code.label}
          </p>
          <pre aria-label={slide.code.label}>
            <code>
              {slide.code.lines.map((line, index) => (
                <span className="code-analysis-line" key={index}>
                  <span className="code-line-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span data-editable="true">{line || " "}</span>
                  {"\n"}
                </span>
              ))}
            </code>
          </pre>
        </div>
      }
    />
  );
}
