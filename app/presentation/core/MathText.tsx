import { Fragment } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { flattenKatexOffsets } from "./mathInSvg.mjs";
import "./math-in-svg.css";

type Segment = { math: boolean; value: string };

// Matches "$...$" with no dollar sign inside, so plain prose can use "$" for
// other purposes without an unterminated math span leaking to the end of the
// string. Escape a literal dollar sign as "\$".
const MATH_SEGMENT = /\\\$|\$([^$\n]+)\$/g;

export function splitMath(source: string): Segment[] {
  if (!source.includes("$")) return [{ math: false, value: source }];
  const segments: Segment[] = [];
  let last = 0;
  for (const match of source.matchAll(MATH_SEGMENT)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ math: false, value: source.slice(last, index) });
    segments.push(
      match[1] === undefined
        ? { math: false, value: "$" } // an escaped "\$"
        : { math: true, value: match[1] },
    );
    last = index + match[0].length;
  }
  if (last < source.length) segments.push({ math: false, value: source.slice(last) });
  return segments;
}

export function renderMath(tex: string, { inSvg = false } = {}): string {
  try {
    // throwOnError: false renders a highlighted error span in place of a
    // crash, so a typo in one slide's LaTeX never takes down the deck.
    if (!inSvg)
      return katex.renderToString(tex, {
        throwOnError: false,
        output: "htmlAndMathml",
      });
    // Inside SVG the figure's aria-label describes the math, and KaTeX's hidden
    // MathML copy is itself absolutely positioned, so render HTML only.
    return flattenKatexOffsets(
      katex.renderToString(tex, { throwOnError: false, output: "html" }),
    );
  } catch {
    return `$${tex}$`;
  }
}

/**
 * Renders a string that mixes plain text (including hand-typed Unicode
 * symbols such as ∧ or ∀) with inline LaTeX delimited by single dollar
 * signs, e.g. `"Assume $A \\land B$ and $B \\to C$."`. A string with no `$`
 * renders exactly as a bare `{children}` would, so every existing slide
 * string is unaffected.
 *
 * Drop this in wherever a slide currently interpolates authored text, e.g.
 * `<p className="l5-formula">{slide.formula}</p>` becomes
 * `<p className="l5-formula"><MathText>{slide.formula}</MathText></p>`.
 * See docs/MAINTAINING.md, "Math and LaTeX".
 */
export function MathText({
  children,
  inSvg = false,
}: {
  children?: string | null;
  /**
   * Set for text inside an SVG `<foreignObject>`. Safari otherwise paints the
   * math away from its label and at the wrong size; see mathInSvg.mjs.
   */
  inSvg?: boolean;
}) {
  if (!children) return null;
  return (
    <>
      {splitMath(children).map((segment, i) =>
        segment.math ? (
          <span
            key={i}
            className={inSvg ? "math-inline math-in-svg" : "math-inline"}
            data-math-source={segment.value}
            dangerouslySetInnerHTML={{ __html: renderMath(segment.value, { inSvg }) }}
          />
        ) : (
          <Fragment key={i}>{segment.value}</Fragment>
        ),
      )}
    </>
  );
}
