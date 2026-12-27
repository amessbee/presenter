"use client";

import {
  createContext,
  useContext,
  type MouseEvent,
  type ReactNode,
} from "react";
import { useDeckNavigation } from "./DeckNavigationContext";
import type { SlideMeta } from "./types";
import "./styles/slide-graph.css";

type Vertex = { anchor: string; title: string; short?: string };

/** An edge is authored once. The deck can be reordered without changing its links. */
export function indexGraph<T extends Vertex>(
  slides: readonly T[],
  pairs: readonly (readonly string[])[] = [],
  links?: (slide: T, index: number) => readonly (string | undefined | null)[],
) {
  const ids = new Map<string, number>();
  const neighbors = slides.map(() => [] as string[]);
  slides.forEach(({ anchor }, i) => {
    if (!anchor?.trim() || ids.has(anchor))
      throw new Error("Missing or duplicate slide anchor at " + (i + 1));
    ids.set(anchor, i);
  });
  function resolve(id: string) {
    const index = ids.get(id);
    if (index === undefined) throw new Error("Unknown slide target " + id);
    return index;
  }
  for (const pair of pairs) {
    const [a, b] = pair;
    const u = resolve(a);
    const v = resolve(b);
    if (pair.length !== 2 || u === v || neighbors[u].includes(b))
      throw new Error("Invalid slide connection " + pair);
    neighbors[u].push(b);
    neighbors[v].push(a);
  }
  const vertices = slides.map((slide, i) => {
    const targets = new Set(neighbors[i]);
    for (const anchor of links?.(slide, i) ?? []) {
      if (anchor && resolve(anchor) !== i) targets.add(anchor);
    }
    return { ...slide, graphTargets: [...targets] };
  });
  return { resolve, neighbors, slides: vertices };
}

type LiveGraph = {
  slides: readonly SlideMeta[];
  index: number;
  origin?: number;
  positions: ReadonlyMap<string, number>;
  number: (index: number) => number;
};

export const LiveGraphContext = createContext<LiveGraph | null>(null);

function Jump({
  index,
  title,
  children,
  className,
}: {
  index: number;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  const go = useDeckNavigation();
  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      !go ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    go(index);
  };
  return (
    <a
      className={className || "slide-graph-link"}
      data-slide-interactive
      data-graph-link
      href={"#slide-" + (index + 1)}
      title={title}
      onClick={onClick}
    >
      {children}
    </a>
  );
}

/** Only shown on the live stage. History belongs to the deck, not individual links. */
export function ReturnLink({ className }: { className?: string }) {
  const live = useContext(LiveGraphContext);
  if (!live || live.origin === undefined) return null;
  const { origin, slides, number } = live;
  const previous = slides[origin];
  const n = number(origin);
  return (
    <span className={className || "slide-graph-return"}>
      <Jump
        index={origin}
        title={"Return to " + previous.title + " (Backspace)"}
      >
        ← Return to {previous.short || previous.title}
        {n > 0 && " · " + n}
      </Jump>
    </span>
  );
}

/** Create once per lecture, alongside its slide definitions. */
export function graphLinks(graph: ReturnType<typeof indexGraph>) {
  function Link({
    from,
    target,
    children,
    className,
  }: {
    from: number;
    target?: string | null;
    children?: ReactNode;
    className?: string;
  }) {
    const live = useContext(LiveGraphContext);
    if (!target) return children;
    const local = graph.resolve(target);
    const destination = graph.slides[local];
    // A spotlight or included lecture can shift every index after it. An excerpt
    // may omit this destination entirely. Never send the user to an unrelated slide.
    const index = live ? live.positions.get(target) : local;
    const content = children ?? destination.short ?? destination.title;
    if (index === undefined || index === (live?.index ?? from)) return content;
    const n = live ? live.number(index) : index + 1;
    return (
      <Jump
        index={index}
        className={className}
        title={destination.title + (n > 0 ? " (" + n + ")" : "")}
      >
        {content}
      </Jump>
    );
  }

  function RelatedLinks({
    from,
    label = "Related",
  }: {
    from: number;
    label?: ReactNode;
  }) {
    const live = useContext(LiveGraphContext);
    const ids = graph.neighbors[from].filter(
      (id) => !live || live.positions.has(id),
    );
    if (!ids.length) return null;
    return (
      <>
        {label && <span className="slide-graph-label">{label}</span>}
        {ids.map((id) => (
          <Link key={id} from={from} target={id} />
        ))}
      </>
    );
  }

  return { Link, ReturnLink, RelatedLinks };
}
