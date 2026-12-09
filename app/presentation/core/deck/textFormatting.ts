// These are the font stacks already used by the slide themes and layouts.
export const textFonts = [
  { id: "default", label: "Slide default", family: "var(--slide-font)" },
  {
    id: "lecture-sans",
    label: "Lecture Sans",
    family:
      '"Avenir Next", "Segoe UI", "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
  },
  { id: "math-ink", label: "Math Ink", family: '"Courier New", Courier, monospace' },
  {
    id: "serif",
    label: "Book Serif",
    family: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  },
  {
    id: "symbols",
    label: "DejaVu Sans",
    family: '"DejaVu Sans", "Segoe UI", sans-serif',
  },
] as const;

export type TextFormatCommand =
  | "bold"
  | "italic"
  | "underline"
  | "strikeThrough"
  | "fontName"
  | "fontSize"
  | "foreColor"
  | "removeFormat";

export const emptyTextFormat = {
  enabled: false,
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  font: "default",
  size: 100,
  color: "#111111",
};

export function textFormatState(target: HTMLElement, range: Range) {
  let node = range.startContainer;
  if (node instanceof Element) node = node.childNodes[range.startOffset] ?? node;
  while (node.firstChild) node = node.firstChild;
  const element = node instanceof Element ? node : node.parentElement!;
  const style = getComputedStyle(element);
  const rgb = style.color.match(/\d+/g);
  const firstFont = style.fontFamily.split(",")[0].replaceAll('"', "").trim();
  return {
    enabled: true,
    bold: document.queryCommandState("bold"),
    italic: document.queryCommandState("italic"),
    underline: document.queryCommandState("underline"),
    strikeThrough: document.queryCommandState("strikeThrough"),
    font:
      textFonts.find((font) => font.family.replaceAll('"', "").startsWith(firstFont))
        ?.id ?? "default",
    size: Math.round(
      (parseFloat(style.fontSize) / parseFloat(getComputedStyle(target).fontSize)) *
        100,
    ),
    color: rgb
      ? `#${rgb
          .slice(0, 3)
          .map((n) => Number(n).toString(16).padStart(2, "0"))
          .join("")}`
      : "#111111",
  };
}

// Native editing transactions preserve the browser's undo/redo history. There is
// no equivalent replacement for execCommand for contenteditable transactions yet.
export function applyTextFormat(
  target: HTMLElement,
  range: Range,
  command: TextFormatCommand,
  value?: string,
) {
  document.execCommand("styleWithCSS", false, "true");
  if (command !== "fontSize") {
    document.execCommand(command, false, value);
    return;
  }
  const percent = Number(value);
  const slide = target.closest<HTMLElement>(".slide");
  if (!slide || !Number.isFinite(percent) || percent < 25 || percent > 300) return;
  const size =
    (parseFloat(getComputedStyle(target).fontSize) * percent) / slide.clientWidth;
  const wrapper = document.createElement("span");
  const ancestor = range.commonAncestorContainer;
  const element = ancestor instanceof HTMLElement ? ancestor : ancestor.parentElement!;
  const style = getComputedStyle(element);
  // The browser may replace a fully selected ancestor during insertHTML. Carry
  // its typography with the fragment so a size change preserves other formats.
  for (const property of [
    "font-family",
    "font-weight",
    "font-style",
    "color",
    "text-decoration-line",
  ]) {
    let parent: HTMLElement | null = element;
    while (parent && parent !== target) {
      if (parent.style.getPropertyValue(property)) {
        wrapper.style.setProperty(property, style.getPropertyValue(property));
        break;
      }
      parent = parent.parentElement;
    }
  }
  wrapper.style.fontSize = `${size.toFixed(4)}cqw`;
  wrapper.append(range.cloneContents());
  // Replace an earlier size, without changing the internal geometry of KaTeX.
  wrapper.querySelectorAll<HTMLElement>("[style]").forEach((node) => {
    if (!node.closest(".katex")) node.style.removeProperty("font-size");
  });

  const prefix = document.createRange();
  prefix.selectNodeContents(target);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  const end = start + range.toString().length;
  document.execCommand("insertHTML", false, wrapper.outerHTML);

  // insertHTML collapses the selection. Restore it for successive toolbar edits.
  const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
  const restored = document.createRange();
  let offset = 0;
  let foundStart = false;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    const next = offset + text.length;
    if (!foundStart && start <= next) {
      restored.setStart(text, start - offset);
      foundStart = true;
    }
    if (foundStart && end <= next) {
      restored.setEnd(text, end - offset);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(restored);
      break;
    }
    offset = next;
  }
}
