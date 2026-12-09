import { renderMath, splitMath } from "../MathText";

/** Replace generated KaTeX markup with its editable, dollar-delimited source. */
export function beginMathEditing(target: HTMLElement) {
  if (target.dataset.mathEditing) return;
  const nested = Array.from(target.querySelectorAll<HTMLElement>(".math-inline"));
  const formulas = nested.length
    ? nested
    : target.matches(".math-inline")
      ? [target]
      : [];
  if (!formulas.length) return;
  target.dataset.mathEditing = "true";
  for (const formula of formulas) {
    // The annotation also supports locally saved edits from before source metadata.
    const source =
      formula.dataset.mathSource ??
      formula.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    if (source == null) continue;
    if (formula === target) {
      formula.textContent = `$${source}$`;
    } else {
      formula.replaceWith(document.createTextNode(`$${source}$`));
    }
  }
}

/**
 * Render source without disturbing surrounding text formatting. Also works on clones.
 */
export function finishMathEditing(target: HTMLElement) {
  if (!target.dataset.mathEditing) return;
  delete target.dataset.mathEditing;
  const standalone = target.matches(".math-inline");
  if (standalone) {
    target.classList.remove("math-inline");
    delete target.dataset.mathSource;
  }
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const text of texts) {
    if (text.parentElement?.closest(".katex")) continue;
    const segments = splitMath(text.data);
    if (!segments.some((segment) => segment.math)) continue;
    const fragment = document.createDocumentFragment();
    for (const segment of segments) {
      if (!segment.math) {
        fragment.append(document.createTextNode(segment.value));
        continue;
      }
      const formula = document.createElement("span");
      formula.className = "math-inline";
      formula.dataset.mathSource = segment.value;
      formula.innerHTML = renderMath(segment.value);
      fragment.append(formula);
    }
    text.replaceWith(fragment);
  }
}
