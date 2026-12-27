import { useLayoutEffect, useRef, useState } from "react";
import type { DeckController } from "./useDeckController";
import { ExerciseNumberContext } from "../ExerciseNumbering";
import { AnnotationStrokes } from "../AnnotationStrokes";
import "../styles/nearby-slides.css";

type PreviewSource = Pick<
  DeckController,
  "renderSlide" | "exerciseNumbers" | "annotations" | "colorsInverted"
>;
type Graph = NonNullable<DeckController["liveGraph"]>;
type Target = { to: number; kind: string };
const caption = 30;
const ratio = 9 / 16;
const heightOf = (width: number) => width * ratio + caption;

// Keep the two sides of a small neighborhood close to the current slide.
// For busy indexes use the full width for two rows of equally sized previews.
function arrange(width: number, height: number, count: number) {
  const across = count > 6;
  const n = Math.max(1, Math.ceil(count / 2));
  const gap = 16;
  // A narrow side panel cannot fit three columns. Use a vertical rail
  // between two columns of targets, with the active slide above them.
  if (width < 760 || (across && width < n * 165)) {
    const cardWidth = Math.min(300, Math.floor((width - 84) / 2));
    const currentWidth = Math.min(width - 32, cardWidth * 1.25);
    const center = {
      x: width / 2,
      y: gap + heightOf(currentWidth) / 2,
      width: currentWidth,
    };
    const bottom = gap + heightOf(currentWidth);
    const cards = Array.from({ length: count }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const y =
        bottom +
        gap +
        heightOf(cardWidth) / 2 +
        Math.floor(i / 2) * (heightOf(cardWidth) + gap);
      return {
        x: width / 2 + side * (cardWidth / 2 + 30),
        y,
        width: cardWidth,
        path: "M" + width / 2 + " " + y + " h" + side * 25,
      };
    });
    const last = cards.at(-1);
    return {
      center,
      cards,
      minHeight: last ? last.y + heightOf(cardWidth) / 2 + gap : bottom + gap,
      rail: last ? "M" + width / 2 + " " + bottom + " V" + last.y : undefined,
    };
  }
  const available = across
    ? (width - gap * (n + 1)) / n
    : ((height - gap * (n + 1)) / n - caption) / ratio;
  const size = Math.floor(
    Math.min(available, across ? (height - 205) / 1.69 : width * 0.27),
  );
  const centerWidth = Math.floor(
    Math.min(
      across
        ? (height - 2 * heightOf(size) - caption - 112) / ratio
        : width * 0.34,
      (height * 0.64 - caption) / ratio,
      460,
    ),
  );
  const center = { x: width / 2, y: height / 2, width: centerWidth };
  const cards = Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const slots = i % 2 ? Math.floor(count / 2) : n;
    const offset = Math.floor(i / 2) - (slots - 1) / 2;
    const x = across
      ? width / 2 + offset * (size + gap)
      : width / 2 + side * (width * 0.42 - size * 0.23);
    const y = across
      ? height / 2 + side * ((height - heightOf(size)) / 2 - gap)
      : height / 2 + offset * (heightOf(size) + gap);
    const start = across
      ? [
          width / 2 + offset * 20,
          height / 2 + side * (heightOf(centerWidth) / 2 + 3),
        ]
      : [width / 2 + side * (centerWidth / 2 + 3), height / 2 + offset * 32];
    const end = across
      ? [x, y - side * (heightOf(size) / 2 + 6)]
      : [x - side * (size / 2 + 6), y];
    const midX = (start[0] + end[0]) / 2,
      midY = (start[1] + end[1]) / 2;
    const control = across
      ? [start[0], midY, end[0], midY]
      : [midX, start[1], midX, end[1]];
    return {
      x,
      y,
      width: size,
      path:
        "M" + start.join(" ") + " C" + control.join(" ") + " " + end.join(" "),
    };
  });
  return { center, cards, minHeight: across ? 480 : 440, rail: undefined };
}

export function NearbySlides({
  graph,
  outgoing,
  source,
  select,
  focus,
  highlight,
  arrow,
}: {
  graph: Graph;
  outgoing: Target[];
  source: PreviewSource;
  select: (id: number) => void;
  focus: number;
  highlight: (id: number | null) => void;
  arrow: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const root = ref.current!;
    const resize = () =>
      setBounds({ width: root.clientWidth, height: root.clientHeight });
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();
    return () => observer.disconnect();
  }, []);
  const { index, slides, number } = graph;
  const { center, cards, minHeight, rail } = arrange(
    bounds.width,
    bounds.height,
    outgoing.length,
  );
  const targets = [{ to: index, kind: "Current" }, ...outgoing];
  const description = (id: number) => number(id) + " · " + slides[id].title;
  return (
    <div
      ref={ref}
      className="nearby-slides"
      role="group"
      aria-label="Linked slide previews"
      style={{
        minHeight,
      }}
    >
      {bounds.width > 0 && (
        <>
          <svg
            className="nearby-routes"
            width="100%"
            height="100%"
            aria-hidden="true"
          >
            <defs>
              <marker
                id={arrow}
                markerWidth="10"
                markerHeight="10"
                refX="9"
                refY="5"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path d="M0 0 10 5 0 10 2.5 5Z" fill="#60f5d8" />
              </marker>
            </defs>
            {rail && <path d={rail} className="map-route" strokeWidth="2.6" />}
            {outgoing.map(({ to }, i) => (
              <g
                key={to}
                className="map-edge"
                data-to={to + 1}
                data-hover={focus === to}
                onMouseEnter={() => highlight(to)}
                onMouseLeave={() => highlight(null)}
                onClick={() => select(to)}
              >
                <title>{description(to)}</title>
                <path
                  d={cards[i].path}
                  className="map-route"
                  strokeWidth="2.6"
                  markerEnd={"url(#" + arrow + ")"}
                />
                <path d={cards[i].path} stroke="transparent" strokeWidth="18" />
              </g>
            ))}
          </svg>
          {targets.map(({ to, kind }, i) => {
            const current = to === index;
            const box = current ? center : cards[i - 1];
            const { reveal, revealStep } = graph.previewProgress(to);
            const strokes = source.annotations[String(to + 1)];
            return (
              <div
                key={to}
                className="nearby-card"
                data-current={current}
                data-focus={to === focus}
                style={{
                  left: box.x,
                  top: box.y,
                  width: box.width,
                  height: heightOf(box.width),
                }}
              >
                <div
                  className="nearby-window"
                  style={{ height: box.width * ratio }}
                  inert
                  aria-hidden="true"
                >
                  <div
                    className="nearby-page"
                    data-slide-kind={slides[to].kind}
                    style={{ transform: "scale(" + box.width / 1280 + ")" }}
                  >
                    <div
                      className="slide-motion"
                      data-title-first={slides[to].titleFirst}
                      data-content-revealed={reveal}
                      data-reveal-mode={slides[to].revealMode}
                    >
                      <ExerciseNumberContext.Provider
                        value={source.exerciseNumbers.get(to)}
                      >
                        {source.renderSlide({
                          index: to,
                          number: number(to),
                          reveal,
                          revealStep,
                        })}
                      </ExerciseNumberContext.Provider>
                    </div>
                    {strokes?.length > 0 && (
                      <svg
                        className="annotation-layer"
                        viewBox="0 0 1000 562.5"
                      >
                        <AnnotationStrokes
                          strokes={strokes}
                          colorsInverted={source.colorsInverted}
                        />
                      </svg>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={description(to)}
                  aria-current={current ? "page" : undefined}
                  data-node={to + 1}
                  title={kind + " · " + description(to)}
                  onMouseEnter={() => highlight(to)}
                  onMouseLeave={() => highlight(null)}
                  onFocus={() => highlight(to)}
                  onBlur={() => highlight(null)}
                  onClick={() => select(to)}
                >
                  <span className="nearby-caption" style={{ height: caption }}>
                    <strong>{number(to)}</strong>
                    <span>{slides[to].short || slides[to].title}</span>
                    {kind !== "Linked" && <small>{kind}</small>}
                  </span>
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
