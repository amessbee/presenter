import { useCallback, useRef, useState } from "react";
import {
  graphLinks,
  indexGraph,
  type SlideRendererProps,
} from "../../authoring";
import { useSlideAnimation } from "../../core/useSlideAnimation";

const graph = indexGraph(
  ["Start", "Middle", "End", "Extra"].map((title, i) => ({
    anchor: title,
    title,
    short: title,
    note: "Test",
    timing: "0:01",
    revealSteps: i === 0 ? 2 : 0,
    titleFirst: i === 1,
  })),
  [
    ["Start", "Middle"],
    ["Middle", "End"],
    ["Start", "Extra"],
  ],
);
export const slides = graph.slides;
const { RelatedLinks, ReturnLink } = graphLinks(graph);

function Demo() {
  const [votes, setVotes] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const tick = useCallback((ms: number) => {
    if (ref.current) ref.current.dataset.tick = String(ms);
  }, []);
  const still = useCallback(() => tick(-1), [tick]);
  useSlideAnimation(ref, tick, still);
  return (
    <div data-slide-interactive>
      <button onClick={() => setVotes((v) => v + 1)}>Votes {votes}</button>
      <input aria-label="Response" />
      <div ref={ref} id="clock">
        Elapsed
      </div>
      <div id="scroller" style={{ overflow: "auto", height: 48 }}>
        <div style={{ height: 400 }}>Notes</div>
      </div>
    </div>
  );
}

export function renderSlide({ index, reveal, revealStep }: SlideRendererProps) {
  return (
    <article className="slide" style={{ padding: 48, fontSize: 20 }}>
      <ReturnLink />
      <h1>{slides[index].title}</h1>
      <span id="step">
        {String(reveal)} / {revealStep}
      </span>
      {index === 0 && <Demo />}
      <nav>
        <RelatedLinks from={index} />
      </nav>
    </article>
  );
}
