import { textAlignment } from "../core/textAlignment";
import { ExerciseKicker } from "../core/ExerciseNumbering";
import { MathText } from "../core/MathText";
import type { CSSProperties, ReactNode } from "react";
import type { SlideMeta } from "../core/types";
import { renderStructuredSlide, type StructuredSlide } from "./StructuredSlides";
import OverviewSlide, { type OverviewBeat } from "./OverviewSlide";
import IllustratedContent, { type StoryIllustration } from "./IllustratedContent";
import "./quantifier-slides.css";

export type QuantifierSlideContent = SlideMeta & {
  layout: string;
  beats?: OverviewBeat[];
  kicker?: string;
  body?: string;
  prompt?: string;
  instruction?: string;
  statement?: string;
  legend?: string[];
  formula?: string;
  formulaLines?: string[];
  symbol?: string;
  image?: string;
  imageAlt?: string;
  illustration?: StoryIllustration;
  imageTransitionKey?: string;
  caption?: string;
  bullets?: string[];
  items?: string[][];
  questions?: string[][];
  answerLines?: string[];
  headers?: string[];
  rows?: string[][];
  steps?: string[][];
  operator?: string;
  left?: string[];
  right?: string[];
  leftLabel?: string;
  rightLabel?: string;
  edges?: number[][];
  rowLabels?: string[];
  columnLabels?: string[];
  values?: boolean[][];
  scan?: string;
  focusRows?: number[];
  focusColumns?: number[];
  tokens?: string[];
  tokenStates?: string[];
  revealColumns?: number[];
  revealRowsFrom?: number;
};

function Reveal({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <div className={`l5-answer ${show ? "is-visible" : ""}`} aria-hidden={!show}>
      {children}
    </div>
  );
}

function Frame({
  slide,
  children,
  lead,
  footer,
}: {
  slide: QuantifierSlideContent;
  children: ReactNode;
  lead?: ReactNode;
  footer: ReactNode;
}) {
  return (
    <article
      className={`slide l5-slide l5-layout-${slide.layout} ${slide.kind === "exercise" ? "l5-exercise" : ""} ${slide.illustration ? `l5-illustrated l5-illustrated-${slide.illustration.layout}` : ""}`}
    >
      <header className="slide-header l5-header">
        <ExerciseKicker
          className="kicker"
          data-reveal-content
          style={textAlignment(slide, "kicker")}
        >
          {slide.kicker}
        </ExerciseKicker>
        <h1 style={textAlignment(slide, "title")}>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      <div className="l5-body" data-reveal-content>
        {slide.illustration ? (
          <IllustratedContent illustration={slide.illustration} lead={lead}>
            {children}
          </IllustratedContent>
        ) : (
          children
        )}
      </div>
      {slide.caption && (
        <p
          className="l5-caption"
          data-reveal-content
          data-reveal-solution
          style={textAlignment(slide, "caption")}
        >
          <MathText>{slide.caption}</MathText>
        </p>
      )}
      {footer}
    </article>
  );
}

function Formula({ children, style }: { children?: string; style?: CSSProperties }) {
  return children ? (
    <p className="l5-formula" data-editable="true" style={style}>
      <MathText>{children}</MathText>
    </p>
  ) : null;
}

function Grid({ slide }: { slide: QuantifierSlideContent }) {
  return (
    <table
      className={`l5-grid scan-${slide.scan ?? "none"}`}
      aria-label={slide.body ?? slide.title}
    >
      <thead>
        <tr>
          <th aria-hidden="true" />
          {slide.columnLabels?.map((label, col) => (
            <th
              key={label}
              scope="col"
              className={slide.focusColumns?.includes(col) ? "is-focus" : ""}
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {slide.rowLabels?.map((label, row) => (
          <tr key={label} style={{ "--row": row } as CSSProperties}>
            <th
              scope="row"
              className={slide.focusRows?.includes(row) ? "is-focus" : ""}
            >
              {label}
            </th>
            {slide.columnLabels?.map((column, col) => {
              const yes = Boolean(slide.values?.[row]?.[col]);
              const focus =
                slide.focusRows && slide.focusColumns
                  ? slide.focusRows.includes(row) && slide.focusColumns.includes(col)
                  : slide.focusRows?.includes(row) || slide.focusColumns?.includes(col);
              return (
                <td
                  key={column}
                  className={`${yes ? "is-true" : "is-false"} ${focus ? "is-focus" : ""}`}
                  style={
                    {
                      "--column": col,
                      "--cell": row * (slide.columnLabels?.length ?? 1) + col,
                    } as CSSProperties
                  }
                  aria-label={`${label}, ${column}: ${yes ? "true" : "false"}`}
                >
                  <span aria-hidden="true">{yes ? "●" : "·"}</span>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Mapping({ slide }: { slide: QuantifierSlideContent }) {
  const left = slide.left ?? [];
  const right = slide.right ?? [];
  const y = (i: number, count: number) => 58 + (i * 270) / Math.max(1, count - 1);
  return (
    <svg className="l5-map" viewBox="0 0 800 380" role="img" aria-label={slide.caption}>
      <defs>
        <marker
          id={`l5-arrow-${slide.title.replace(/\W/g, "")}`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--blue)" />
        </marker>
      </defs>
      <text x="110" y="20" textAnchor="middle" className="l5-map-label">
        {slide.leftLabel}
      </text>
      <text x="690" y="20" textAnchor="middle" className="l5-map-label">
        {slide.rightLabel}
      </text>
      {slide.edges?.map(([a, b], i) => (
        <path
          key={`${a}-${b}`}
          className="l5-edge"
          d={`M 190 ${y(a, left.length)} C 365 ${y(a, left.length)}, 435 ${y(b, right.length)}, 608 ${y(b, right.length)}`}
          fill="none"
          pathLength="1"
          markerEnd={`url(#l5-arrow-${slide.title.replace(/\W/g, "")})`}
          style={{ "--edge": i } as CSSProperties}
        />
      ))}
      {[left, right].map((labels, side) =>
        labels.map((label, i) => (
          <g
            key={`${side}-${label}`}
            className={side === 0 ? "l5-left-node" : "l5-right-node"}
          >
            <rect
              x={side === 0 ? 30 : 610}
              y={y(i, labels.length) - 22}
              width="160"
              height="44"
              rx="22"
            />
            <text
              x={side === 0 ? 110 : 690}
              y={y(i, labels.length) + 7}
              textAnchor="middle"
            >
              {label}
            </text>
          </g>
        )),
      )}
    </svg>
  );
}

function Questions({
  slide,
  reveal,
}: {
  slide: QuantifierSlideContent;
  reveal: boolean;
}) {
  return (
    <div className="l5-questions">
      {slide.questions?.map(([question, answer], i) => (
        <div className="l5-question" key={question}>
          <span className="l5-question-number">{String(i + 1).padStart(2, "0")}</span>
          <div>
            <p data-editable="true">
              <MathText>{question}</MathText>
            </p>
            <Reveal show={reveal}>
              <p data-editable="true">
                <MathText>{answer}</MathText>
              </p>
            </Reveal>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A translation exercise's prompt has up to three distinct parts: the
 * instruction ("Translate into symbols"), the sentence being translated,
 * and the predicate legend it depends on. When a slide supplies any of
 * `instruction`/`statement`/`legend` they render as separate, distinctly
 * styled elements; otherwise this falls back to the plain `prompt` string
 * so untouched slides keep their current look.
 */
function ExercisePrompt({ slide }: { slide: QuantifierSlideContent }) {
  if (slide.instruction || slide.statement || slide.legend) {
    return (
      <div className="l5-exercise-prompt">
        {slide.instruction && (
          <p
            className="l5-exercise-instruction"
            data-editable="true"
            style={textAlignment(slide, "prompt")}
          >
            <MathText>{slide.instruction}</MathText>
          </p>
        )}
        {slide.statement && (
          <p
            className="l5-exercise-statement"
            data-editable="true"
            style={textAlignment(slide, "prompt")}
          >
            <MathText>{slide.statement}</MathText>
          </p>
        )}
        {slide.legend && (
          <div className="l5-exercise-legend">
            {slide.legend.map((line) => (
              <p key={line} data-editable="true">
                <MathText>{line}</MathText>
              </p>
            ))}
          </div>
        )}
      </div>
    );
  }
  return slide.prompt ? (
    <p className="l5-prompt" style={textAlignment(slide, "prompt")}>
      <MathText>{slide.prompt}</MathText>
    </p>
  ) : null;
}

export function QuantifierSlide({
  slide,
  reveal,
  number,
  footer,
}: {
  slide: QuantifierSlideContent;
  reveal: boolean;
  number: number;
  footer: ReactNode;
}) {
  if (slide.layout === "recap" || slide.layout === "agenda") {
    return <OverviewSlide slide={slide} mode={slide.layout} footer={footer} />;
  }
  if (slide.layout === "statement") {
    return (
      <div className="l5-shared">
        {renderStructuredSlide(slide as StructuredSlide, number)}
      </div>
    );
  }
  if (slide.layout === "hero" || slide.layout === "divider") {
    return (
      <article className={`slide l5-art l5-${slide.layout}`}>
        <img src={slide.image} alt={slide.imageAlt} />
        <div className="l5-art-copy">
          <ExerciseKicker className="kicker" style={textAlignment(slide, "kicker")}>
            {slide.kicker}
          </ExerciseKicker>
          <h1 style={textAlignment(slide, "title")}>
            <MathText>{slide.title}</MathText>
          </h1>
          <p style={textAlignment(slide, "body")}>
            <MathText>{slide.body}</MathText>
          </p>
        </div>
        {slide.symbol && (
          <p className="l5-symbol" data-editable="true">
            <MathText>{slide.symbol}</MathText>
          </p>
        )}
        {footer}
      </article>
    );
  }
  if (slide.layout === "scene") {
    return (
      <Frame slide={slide} footer={footer}>
        <img className="l5-scene-image" src={slide.image} alt={slide.imageAlt} />
        <p className="l5-scene-question" style={textAlignment(slide, "body")}>
          <MathText>{slide.body}</MathText>
        </p>
      </Frame>
    );
  }
  if (slide.layout === "image-example") {
    return (
      <Frame slide={slide} footer={footer}>
        <div
          className={`l5-image-example ${slide.image ? "" : "l5-example-text-only"}`}
        >
          <div>
            {slide.bullets?.map((premise) => (
              <p key={premise} data-editable="true">
                <MathText>{premise}</MathText>
              </p>
            ))}
            {slide.items && (
              <div className="l5-scope-lines">
                {slide.items.map(([formula, detail], i) => (
                  <section key={formula} style={{ "--item": i } as CSSProperties}>
                    <Formula style={textAlignment(slide, "formula")}>{formula}</Formula>
                    <p>
                      <MathText>{detail}</MathText>
                    </p>
                  </section>
                ))}
              </div>
            )}
            {slide.prompt && (
              <p
                className="l5-example-prompt"
                data-editable="true"
                style={textAlignment(slide, "prompt")}
              >
                <MathText>{slide.prompt}</MathText>
              </p>
            )}
          </div>
          {slide.image && (
            <img
              src={slide.image}
              alt={slide.imageAlt}
              data-transition-key={slide.imageTransitionKey}
            />
          )}
        </div>
      </Frame>
    );
  }
  let children: ReactNode;
  switch (slide.layout) {
    case "compare":
      children = (
        <div className="l5-comparison">
          {slide.items?.map(([label, formula, detail]) => (
            <section key={label}>
              <h2>{label}</h2>
              <div data-reveal-solution>
                <Formula style={textAlignment(slide, "formula")}>{formula}</Formula>
                <p>
                  <MathText>{detail}</MathText>
                </p>
              </div>
            </section>
          ))}
        </div>
      );
      break;
    case "scope":
      children = (
        <div className="l5-scope-lines">
          {slide.items?.map(([formula, detail], i) => (
            <section key={formula} style={{ "--item": i } as CSSProperties}>
              <div data-reveal-solution>
                <Formula style={textAlignment(slide, "formula")}>{formula}</Formula>
                <p>
                  <MathText>{detail}</MathText>
                </p>
              </div>
            </section>
          ))}
        </div>
      );
      break;
    case "matrix":
    case "matrix-exercise":
      children = (
        <>
          <div data-reveal-solution>
            <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
          </div>
          {slide.body && (
            <p className="l5-context" style={textAlignment(slide, "body")}>
              <MathText>{slide.body}</MathText>
            </p>
          )}
          <div className="l5-matrix-content">
            <Grid slide={slide} />
            {slide.questions && <Questions slide={slide} reveal={reveal} />}
          </div>
        </>
      );
      break;
    case "mapping":
      children = (
        <>
          <div data-reveal-solution>
            <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
          </div>
          {slide.body && (
            <p className="l5-context" style={textAlignment(slide, "body")}>
              <MathText>{slide.body}</MathText>
            </p>
          )}
          <div className="l5-mapping-solution" data-reveal-solution>
            <Mapping slide={slide} />
          </div>
        </>
      );
      break;
    case "sequence":
      children = (
        <>
          {slide.illustration?.layout !== "panorama" && (
            <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
          )}
          <div
            data-reveal-solution
            className={`l5-steps ${(slide.steps?.length ?? 0) > 3 ? "many-steps" : ""}`}
          >
            {slide.steps?.map(([label, value], i) => (
              <div
                className="l5-step"
                key={label}
                style={{ "--item": i } as CSSProperties}
              >
                <span>
                  <MathText>{label}</MathText>
                </span>
                <strong data-editable="true">
                  <MathText>{value}</MathText>
                </strong>
                {i < (slide.steps?.length ?? 0) - 1 && (
                  <i aria-hidden="true">{slide.operator}</i>
                )}
              </div>
            ))}
          </div>
        </>
      );
      break;
    case "table":
      children = (
        <table
          className={`l5-reference-table ${(slide.rows?.length ?? 0) > 5 ? "l5-table-compact" : ""}`}
        >
          <thead>
            <tr>
              {slide.headers?.map((h, i) => (
                <th key={i} scope="col">
                  <MathText>{h}</MathText>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slide.rows?.map((row, i) => (
              <tr
                key={i}
                data-reveal-solution={
                  slide.revealRowsFrom !== undefined && i >= slide.revealRowsFrom
                    ? true
                    : undefined
                }
              >
                {row.map((v, j) => (
                  <td
                    key={j}
                    data-editable="true"
                    data-reveal-solution={
                      slide.revealColumns?.includes(j) ? true : undefined
                    }
                  >
                    <MathText>{v}</MathText>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
      break;
    case "counting":
      children = (
        <>
          <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
          {slide.prompt && (
            <p className="l5-context" style={textAlignment(slide, "prompt")}>
              <MathText>{slide.prompt}</MathText>
            </p>
          )}
          <div className="l5-tokens" data-reveal-solution>
            {slide.tokens?.map((token, i) => (
              <div
                key={token}
                className={`l5-token token-${slide.tokenStates?.[i]}`}
                style={{ "--item": i } as CSSProperties}
              >
                <strong>{token}</strong>
                <span aria-hidden="true">
                  {slide.tokenStates?.[i] === "yes"
                    ? "✓"
                    : slide.tokenStates?.[i] === "no"
                      ? "×"
                      : "?"}
                </span>
              </div>
            ))}
          </div>
        </>
      );
      break;
    case "formula":
      children = (
        <div className="l5-formula-stack">
          <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
          {slide.formulaLines?.map((line, i) => (
            <p key={i} data-editable="true">
              <MathText>{line}</MathText>
            </p>
          ))}
        </div>
      );
      break;
    case "image-exercise":
      children = (
        <div className="l5-image-exercise">
          <div>
            <ExercisePrompt slide={slide} />
            <Questions slide={slide} reveal={reveal} />
          </div>
          <img src={slide.image} alt={slide.imageAlt} />
        </div>
      );
      break;
    default:
      children = (
        <>
          <ExercisePrompt slide={slide} />
          <Questions slide={slide} reveal={reveal} />
          {slide.answerLines && (
            <Reveal show={reveal}>
              <div className="l5-long-answer">
                {slide.answerLines.map((line) => (
                  <p key={line} data-editable="true">
                    <MathText>{line}</MathText>
                  </p>
                ))}
              </div>
            </Reveal>
          )}
        </>
      );
  }
  return (
    <Frame
      slide={slide}
      footer={footer}
      lead={
        slide.illustration?.layout === "panorama" ? (
          <Formula style={textAlignment(slide, "formula")}>{slide.formula}</Formula>
        ) : undefined
      }
    >
      {children}
    </Frame>
  );
}
