/** Load and verify fonts before either PDF export path can start printing. */
export async function loadPrintFonts(root: HTMLElement) {
  if (!document.fonts) throw new Error("This browser cannot verify PDF fonts.");

  // A hidden print deck cannot request fonts through layout. Load every KaTeX
  // face, including large delimiters and bold/script variants used by future
  // formulas or print-only styles, directly from the registered stylesheet.
  const mathFonts = Array.from(document.fonts).filter((font) =>
    font.family.replace(/["']/g, "").startsWith("KaTeX_"),
  );
  if (root.querySelector(".katex") && mathFonts.length === 0) {
    throw new Error("The mathematical font stylesheet has not loaded.");
  }

  const samples = new Map<string, Set<string>>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent ?? "";
    const element = walker.currentNode.parentElement;
    if (!element || !text.trim()) continue;
    const style = window.getComputedStyle(element);
    const font = `${style.fontStyle} ${style.fontWeight} 16px ${style.fontFamily}`;
    const characters = samples.get(font) ?? new Set<string>();
    for (const character of text) characters.add(character);
    samples.set(font, characters);
  }

  // Do not swallow failed requests: fallback glyphs can change or omit maths.
  await Promise.all([
    ...(root.querySelector(".katex") ? mathFonts.map((font) => font.load()) : []),
    ...Array.from(samples, ([font, characters]) =>
      document.fonts.load(font, Array.from(characters).join("")),
    ),
  ]);
  await document.fonts.ready;
  for (const [font, characters] of samples) {
    if (!document.fonts.check(font, Array.from(characters).join(""))) {
      throw new Error(`A required PDF font is unavailable: ${font}`);
    }
  }
}
