import { ease } from "./animationGeometry.mjs";

type Label = HTMLElement | SVGElement;
type TextFade = {
  from: string;
  to: string;
  start: number;
  opacity: string;
  shown?: string;
};
type CaptionFade = {
  from: number;
  value: number;
  target: number;
  start: number;
};
const fadeMs = 360;

/** Use the figure's clock so text transitions pause and print with its geometry. */
export function createAnimationTextTransitions(root: Element) {
  const texts = new Map<Label, TextFade>();
  const captions = new Map<Label, CaptionFade>();
  // Only capture text written by drawFrame, not unrelated React/KaTeX updates.
  const observer = new MutationObserver(() => {});
  observer.observe(root, {
    childList: true,
    characterData: true,
    subtree: true,
    characterDataOldValue: true,
  });

  const reset = () => {
    for (const [node, fade] of texts) {
      node.textContent = fade.to;
      node.style.opacity = fade.opacity;
    }
    for (const [node, fade] of captions) {
      node.style.opacity = String(fade.target);
      if (node.dataset.animationCaption === "hidden") {
        node.toggleAttribute("hidden", fade.target === 0);
      }
    }
    texts.clear();
    captions.clear();
    observer.takeRecords();
  };

  return {
    before: () => observer.takeRecords(),
    after(time: number, immediate = false) {
      const changes = new Map<Label, string>();
      for (const record of observer.takeRecords()) {
        const node =
          record.type === "characterData" ? record.target.parentElement : record.target;
        if (
          !(node instanceof HTMLElement || node instanceof SVGElement) ||
          node.children.length ||
          changes.has(node)
        )
          continue;
        if (record.type === "characterData") {
          changes.set(node, record.oldValue ?? "");
        } else if (
          [...record.removedNodes, ...record.addedNodes].every(
            (child) => child.nodeType === Node.TEXT_NODE,
          )
        ) {
          changes.set(
            node,
            [...record.removedNodes].map((n) => n.textContent).join(""),
          );
        }
      }
      for (const [node, previous] of changes) {
        const next = node.textContent ?? "";
        const fade = texts.get(node);
        if (fade) {
          // Fast counters coalesce to the latest value without restarting the fade.
          fade.to = next;
        } else if (next !== previous && !immediate) {
          texts.set(node, {
            from: previous,
            to: next,
            start: time,
            opacity: node.style.opacity,
          });
        }
      }
      for (const [node, fade] of texts) {
        let progress = (time - fade.start) / fadeMs;
        if (
          !immediate &&
          progress >= 1 &&
          fade.shown !== undefined &&
          fade.shown !== fade.to
        ) {
          // Hold a readable value during the incoming half, even for fast counters.
          fade.from = fade.shown;
          fade.shown = undefined;
          fade.start = time;
          progress = 0;
        }
        if (immediate || progress >= 1) {
          node.textContent = fade.to;
          node.style.opacity = fade.opacity;
          texts.delete(node);
          continue;
        }
        const outgoing = progress < 0.5;
        if (!outgoing) fade.shown ??= fade.to;
        node.textContent = outgoing ? fade.from : fade.shown!;
        node.style.opacity = String(
          Number(fade.opacity || 1) *
            (outgoing ? 1 - ease(progress * 2) : ease(progress * 2 - 1)),
        );
      }
      root.querySelectorAll<Label>("[data-animation-caption]").forEach((node) => {
        const hiddenCaption = node.dataset.animationCaption === "hidden";
        const target = hiddenCaption
          ? Number(!node.hasAttribute("hidden"))
          : Number(node.style.opacity || 1);
        let fade = captions.get(node);
        if (!fade || immediate) {
          fade = { from: target, value: target, target, start: time - fadeMs };
          captions.set(node, fade);
        } else if (target > 0 !== fade.target > 0) {
          fade.from = fade.value;
          fade.start = time;
        }
        fade.target = target;
        // The outgoing caption dims before its replacement becomes fully legible.
        const progress = (time - fade.start) / fadeMs;
        const blend = ease(target > 0 ? (progress - 0.35) / 0.65 : progress / 0.65);
        fade.value = fade.from + (target - fade.from) * blend;
        node.style.opacity = String(fade.value);
        if (hiddenCaption) node.toggleAttribute("hidden", fade.value === 0);
      });
      // Discard our own text writes before the next authored frame.
      observer.takeRecords();
    },
    reset,
    dispose() {
      reset();
      observer.disconnect();
    },
  };
}
