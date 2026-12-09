/**
 * KaTeX HTML for math placed inside an SVG <foreignObject>.
 *
 * KaTeX lays out stacked rows (subscripts, superscripts, fractions, binomials)
 * and a few inline pieces with `position: relative` plus a `top` offset. WebKit
 * (Safari) paints positioned boxes inside <foreignObject> without the SVG's
 * scaling and transforms, so such math lands far from its label and at the wrong
 * size, while Chromium and Firefox are unaffected. This rewrites every offset
 * into static layout that renders identically in all engines:
 *
 * - A `.vlist` row is a zero-height block, so a top margin equal to the change
 *   from the previous row's offset places it exactly where `top` did.
 * - Other inline offsets (centred delimiters, operator symbols, accent bodies)
 *   become an equivalent `vertical-align`.
 *
 * The matching stylesheet (math-in-svg.css) makes the remaining positioned
 * KaTeX wrappers static, including the SVGs that draw radical signs, stretchy
 * accents, and tall delimiters. Stretchy braces, half arrows, and commutative-
 * diagram labels cannot be made static; `hasAbsoluteParts` reports them so
 * figure labels can avoid them.
 */

const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;
const STYLE = /\sstyle="([^"]*)"/;
const TOP = /(^|;)\s*top:\s*(-?[\d.]+)em\s*(;|$)/;
const VOID = new Set(["img", "br", "hr", "input", "meta", "link", "col", "area"]);

const em = (value) => `${Number(value.toFixed(4))}em`;

function withoutTop(style) {
  return style.replace(TOP, (_, before, __, after) => (before && after ? ";" : ""));
}

function setStyle(attrs, style) {
  const clean = style.replace(/;{2,}/g, ";").replace(/^;+|;+$/g, "");
  return STYLE.test(attrs)
    ? attrs.replace(STYLE, ` style="${clean};"`)
    : `${attrs} style="${clean};"`;
}

/** Rewrite KaTeX HTML so that no element relies on a relative `top` offset. */
export function flattenKatexOffsets(html) {
  const stack = [];
  return html.replace(TAG, (tag, closing, name, attrs, selfClosing) => {
    if (closing) {
      stack.pop();
      return tag;
    }
    const parent = stack.at(-1);
    const style = STYLE.exec(attrs)?.[1] ?? "";
    const top = TOP.exec(style);
    let next = attrs;
    if (parent?.vlist && name === "span") {
      const offset = top ? Number(top[2]) : 0;
      const margin = offset - parent.previous;
      parent.previous = offset;
      next = setStyle(
        attrs,
        `${withoutTop(style)};position:static;margin-top:${em(margin)}`,
      );
    } else if (top && !/(^|;)\s*vertical-align:/.test(style)) {
      const offset = Number(top[2]);
      next = setStyle(
        attrs,
        `${withoutTop(style)};position:static${offset ? `;vertical-align:${em(-offset)}` : ""}`,
      );
    }
    if (!selfClosing && !VOID.has(name.toLowerCase())) {
      stack.push({ vlist: /\sclass="vlist"/.test(attrs), previous: 0 });
    }
    return `<${name}${next}${selfClosing}>`;
  });
}

/**
 * True when KaTeX positioned part of the math absolutely in a way the static
 * stylesheet cannot reproduce: stretchy braces, half arrows, and commutative-
 * diagram labels.
 */
export function hasAbsoluteParts(html) {
  return /class="[^"]*\b(brace-(left|center|right)|halfarrow-(left|right)|cd-label-(left|right))\b/.test(
    html,
  );
}
