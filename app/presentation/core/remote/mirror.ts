import type { Mirror } from "./types";

/** A script-free copy of the rendered stage preserves local edits and text fitting. */
export function captureMirror(stage: HTMLElement): Mirror {
  const root = stage.closest<HTMLElement>(".presentation-shell")!;
  const copy = stage.cloneNode(true) as HTMLElement;
  copy
    .querySelectorAll(".annotation-layer, script, iframe, object, embed, style, link")
    .forEach((node) => node.remove());
  // Canvas content is not included in cloneNode; capture a still when possible.
  const canvases = stage.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, index) => {
    try {
      const img = document.createElement("img");
      img.src = canvases[index].toDataURL();
      img.style.cssText = canvas.style.cssText;
      img.className = canvas.className;
      img.width = canvas.width;
      img.height = canvas.height;
      canvas.replaceWith(img);
    } catch {
      canvas.remove();
    }
  });
  copy.querySelectorAll("video, audio").forEach((media) => {
    media.removeAttribute("autoplay");
    media.removeAttribute("controls");
    media.setAttribute("preload", "none");
  });
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    for (const attribute of [...node.attributes]) {
      if (/^on/i.test(attribute.name) || attribute.name === "contenteditable")
        node.removeAttribute(attribute.name);
    }
    node.removeAttribute("autofocus");
  }
  const styles = [...document.querySelectorAll('style, link[rel="stylesheet"]')]
    .map((node) => node.outerHTML.replaceAll(location.origin, ""))
    .join("\n");
  const attributes = Object.fromEntries(
    [...root.attributes]
      .filter(
        (a) => a.name.startsWith("data-") || a.name === "class" || a.name === "style",
      )
      .map((a) => [a.name, a.value]),
  );
  const bounds = stage.getBoundingClientRect();
  return {
    basePath: location.pathname,
    html: copy.outerHTML,
    styles,
    attributes,
    width: bounds.width,
    height: bounds.height,
    viewportWidth: innerWidth,
    viewportHeight: innerHeight,
  };
}

export const mirrorOverrides = `
html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; }
.presentation-shell { margin: 0 !important; padding: 0 !important; display: block !important;
  width: 100vw !important; height: 100vh !important; min-height: 0 !important; }
.stage { position: absolute !important; top: 0 !important; left: 0 !important;
  margin: 0 !important; transform: none !important; max-width: none !important;
  max-height: none !important; box-shadow: none !important; }
*, *::before, *::after { animation: none !important; transition: none !important;
  caret-color: transparent !important; }
`;
