import type { SlideMeta, SlideTransition } from "./types";

const effects = new Set<SlideTransition>([
  "morph",
  "crossfade",
  "dissolve",
  "slide-left",
  "slide-right",
  "push-up",
  "push-down",
  "zoom-in",
  "zoom-out",
  "flip",
  "cube",
  "iris",
  "blur",
  "cut",
]);

export type ResolvedSlideTransition = {
  effect: SlideTransition;
  direction: "forward" | "backward";
  durationMs?: number;
  sharedElements: string[];
};

export function resolveSlideTransition(
  slides: SlideMeta[],
  from: number,
  to: number,
  globalEffect: SlideTransition,
): ResolvedSlideTransition {
  // A jump over hidden/exercise slides must not borrow an unrelated boundary.
  const custom =
    Math.abs(to - from) === 1
      ? slides[Math.min(from, to)]?.transitionToNext
      : undefined;
  const effect =
    custom?.effect && effects.has(custom.effect)
      ? custom.effect
      : slides[to]?.transition === "details-reveal"
        ? "cut"
        : globalEffect;
  const duration = custom?.durationMs;
  return {
    effect,
    direction: to < from ? "backward" : "forward",
    durationMs:
      typeof duration === "number" && Number.isFinite(duration) && duration > 0
        ? Math.min(duration, 10_000)
        : undefined,
    sharedElements: Array.isArray(custom?.sharedElements)
      ? [
          ...new Set(
            custom.sharedElements.filter((key) => typeof key === "string" && key),
          ),
        ]
      : [],
  };
}

export type ActiveSlideTransition = { cancel: () => void };

function keyedElements(root: HTMLElement) {
  const matches = new Map<string, HTMLElement[]>();
  root.querySelectorAll<HTMLElement>("[data-transition-key]").forEach((element) => {
    const key = element.dataset.transitionKey!;
    matches.set(key, [...(matches.get(key) ?? []), element]);
  });
  // Ignore duplicate keys so they cannot fail the entire browser transition.
  return new Map(
    [...matches]
      .filter(([, nodes]) => nodes.length === 1)
      .map(([key, nodes]) => [key, nodes[0]]),
  );
}

export function startSlideTransition({
  root,
  boundary,
  update,
}: {
  root: HTMLElement;
  boundary: ResolvedSlideTransition;
  update: () => void;
}): ActiveSlideTransition {
  const doc = root.ownerDocument;
  const html = doc.documentElement;
  let cancelled = false;
  let cleaned = false;
  let committed = false;
  const restorers: (() => void)[] = [];
  const style = doc.createElement("style");
  style.dataset.deckTransitionStyle = "";
  const outgoing = keyedElements(root);
  const keys = boundary.sharedElements.filter((key) => outgoing.has(key));
  const baseRules =
    boundary.durationMs === undefined
      ? ""
      : `
    ::view-transition-group(deck-stage),
    ::view-transition-old(deck-stage),
    ::view-transition-new(deck-stage) {
      animation-duration: ${boundary.durationMs}ms !important;
    }
  `;
  style.textContent = baseRules;
  doc.head.append(style);

  function nameElement(element: HTMLElement, name: string) {
    const value = element.style.getPropertyValue("view-transition-name");
    const priority = element.style.getPropertyPriority("view-transition-name");
    const marker = element.getAttribute("data-deck-shared");
    element.style.setProperty("view-transition-name", name, "important");
    element.setAttribute("data-deck-shared", "");
    restorers.push(() => {
      if (value) element.style.setProperty("view-transition-name", value, priority);
      else element.style.removeProperty("view-transition-name");
      if (marker === null) element.removeAttribute("data-deck-shared");
      else element.setAttribute("data-deck-shared", marker);
    });
  }

  function cleanup() {
    if (cleaned) return;
    cleaned = true;
    restorers.reverse().forEach((restore) => restore());
    style.remove();
    html.classList.remove("deck-transition-capture");
    delete html.dataset.slideTransition;
    delete html.dataset.slideDirection;
  }

  html.dataset.slideTransition = boundary.effect;
  html.dataset.slideDirection = boundary.direction;
  html.classList.add("deck-transition-capture");
  keys.forEach((key, i) => nameElement(outgoing.get(key)!, `deck-shared-${i}`));
  const commit = () => {
    // skipTransition still runs its update callback. A newer navigation owns the DOM.
    if (cancelled) return;
    committed = true;
    update();
    const incoming = keyedElements(root);
    const rules = keys.flatMap((key, i) => {
      const element = incoming.get(key);
      if (!element) return [];
      const name = `deck-shared-${i}`;
      nameElement(element, name);
      return [
        `
        ::view-transition-group(${name}) {
          z-index: 1;
          animation-duration: ${boundary.durationMs ?? 1000}ms;
          animation-timing-function: cubic-bezier(0.22, 0.72, 0.22, 1);
        }
        ::view-transition-old(${name}) { animation: none; opacity: 0; }
        ::view-transition-new(${name}) {
          animation: none; opacity: 1; mix-blend-mode: normal;
          width: 100%; height: 100%;
        }
      `,
      ];
    });
    style.textContent = baseRules + rules.join("\n");
  };

  try {
    const transition = doc.startViewTransition(commit);
    void transition.ready.then(
      () => {
        if (!cleaned) html.classList.remove("deck-transition-capture");
      },
      () => {
        /* A skipped/unsupported capture still commits the navigation. */
      },
    );
    void transition.finished.then(cleanup, cleanup);
    return {
      cancel() {
        cancelled = true;
        transition.skipTransition();
        cleanup();
      },
    };
  } catch {
    cleanup();
    if (!committed) update();
    return { cancel() {} };
  }
}
