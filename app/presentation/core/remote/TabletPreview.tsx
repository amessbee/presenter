import { useEffect, useRef, useState } from "react";
import type { Mirror } from "./types";
import { mirrorOverrides } from "./mirror";

export function TabletPreview({ mirror }: { mirror: Mirror }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const resize = () => setScale(element.clientWidth / mirror.width);
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, [mirror.width]);
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    let head = doc.getElementById("mirror-styles");
    if (!head) {
      doc.head.innerHTML = '<meta name="referrer" content="no-referrer">';
      head = doc.createElement("div");
      head.id = "mirror-styles";
      doc.head.append(head);
      const base = doc.createElement("base");
      base.href = new URL(mirror.basePath, location.origin).href;
      doc.head.prepend(base);
    }
    if (head.dataset.styles !== mirror.styles) {
      head.innerHTML = mirror.styles;
      head.dataset.styles = mirror.styles;
      const override = doc.createElement("style");
      override.textContent = mirrorOverrides;
      head.append(override);
    }
    let root = doc.getElementById("mirror-root");
    if (!root) {
      root = doc.createElement("main");
      root.id = "mirror-root";
      doc.body.append(root);
    }
    for (const attribute of [...root.attributes])
      if (attribute.name !== "id") root.removeAttribute(attribute.name);
    for (const [name, value] of Object.entries(mirror.attributes))
      root.setAttribute(name, value);
    root.innerHTML = mirror.html;
    const stage = root.querySelector<HTMLElement>(".stage");
    if (stage) {
      stage.style.setProperty("width", `${mirror.width}px`, "important");
      stage.style.setProperty("height", `${mirror.height}px`, "important");
    }
  }, [mirror]);
  return (
    <div className="tablet-preview" ref={container} aria-hidden="true">
      <iframe
        ref={frame}
        title="Current projected slide"
        sandbox="allow-same-origin"
        tabIndex={-1}
        style={{
          width: mirror.viewportWidth,
          height: mirror.viewportHeight,
          transform: `scale(${scale})`,
        }}
      />
    </div>
  );
}
