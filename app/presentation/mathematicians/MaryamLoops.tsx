import { useCallback, useMemo, useRef, type CSSProperties } from "react";
import { useSlideAnimation } from "../core/useSlideAnimation";
import {
  makeSurfaceLoop,
  surfaceTiles,
  traceSurfaceLoop,
  type SurfaceLoop,
} from "./maryamLoopGeometry";
import "./maryam-loops.css";

import type { AnimationDefinition } from "../core/AnimationPrintContext";

export type MaryamLoopsContent = AnimationDefinition & {
  kind: "surface-loops";
  title: string;
  description: string;
  limit: number;
  limitLabel: string;
  lengthLabel: string;
  readyLabel: string;
  drawingLabel: string;
  closedLabel: string;
  exceededLabel: string;
  summary: string;
  caption: string;
  loops: SurfaceLoop[];
};

export default function MaryamLoops({ content }: { content: MaryamLoopsContent }) {
  const durationMs = content.durationMs ?? 22_000;
  const root = useRef<HTMLElement>(null);
  const strokes = useRef<(SVGGElement | null)[]>([]);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const tip = useRef<SVGCircleElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const previousDistances = useRef<number[]>([]);
  const loops = useMemo(() => content.loops.map(makeSurfaceLoop), [content.loops]);

  const draw = useCallback(
    (elapsedMs: number | null) => {
      const time = elapsedMs === null ? Infinity : (elapsedMs % durationMs) / 1000;
      let activeIndex = -1;
      let currentLength = 0;
      let currentStatus = content.readyLabel;
      loops.forEach((loop, index) => {
        const progress = Math.max(0, Math.min(1, (time - 0.7 - index * 4.2) / 3.2));
        const limited = loop.length > content.limit;
        const distance = progress * Math.min(loop.length, content.limit);
        const state =
          progress === 0
            ? "waiting"
            : progress < 1
              ? "drawing"
              : limited
                ? "limited"
                : "complete";
        const row = rows.current[index];
        if (row) row.dataset.state = state;
        if (progress > 0) {
          activeIndex = index;
          currentLength = distance;
          currentStatus =
            progress < 1
              ? content.drawingLabel
              : limited
                ? content.exceededLabel
                : content.closedLabel;
        }
        if (previousDistances.current[index] !== distance) {
          const trace = traceSurfaceLoop(loop, distance);
          const group = strokes.current[index];
          group?.querySelector(".maryam-loop-front")?.setAttribute("d", trace.front);
          group?.querySelector(".maryam-loop-back")?.setAttribute("d", trace.back);
          previousDistances.current[index] = distance;
          if (progress > 0 && progress < 1 && tip.current) {
            tip.current.setAttribute("cx", String(trace.tip.x));
            tip.current.setAttribute("cy", String(trace.tip.y));
            tip.current.setAttribute("fill", loop.color);
          }
        }
      });
      const active = activeIndex >= 0 ? loops[activeIndex] : undefined;
      const drawing =
        activeIndex >= 0 && rows.current[activeIndex]?.dataset.state === "drawing";
      if (tip.current) tip.current.style.opacity = drawing ? "1" : "0";
      if (meter.current) {
        meter.current.style.transform = `scaleX(${currentLength / content.limit})`;
        meter.current.style.backgroundColor = active?.color ?? loops[0].color;
      }
      if (readout.current) readout.current.textContent = currentLength.toFixed(1);
      if (status.current) {
        status.current.textContent =
          elapsedMs === null ? content.summary : currentStatus;
      }
    },
    [content, durationMs, loops],
  );
  const drawFrame = useCallback((elapsedMs: number) => draw(elapsedMs), [draw]);
  const drawStill = useCallback(() => draw(null), [draw]);
  useSlideAnimation(root, drawFrame, drawStill, { ...content, durationMs });

  return (
    <figure className="maryam-loops" ref={root} aria-label={content.description}>
      <div className="maryam-loop-heading">
        <span>{content.title}</span>
        <strong>{content.limitLabel}</strong>
      </div>
      <svg viewBox="0 0 640 385" aria-hidden="true" className="maryam-loop-surface">
        <ellipse cx="320" cy="307" rx="240" ry="26" fill="#020a18" opacity="0.3" />
        <g stroke="#85cbd7" strokeOpacity="0.19" strokeWidth="0.55">
          {surfaceTiles.map((tile, index) => (
            <polygon key={index} points={tile.outline} fill={tile.fill} />
          ))}
        </g>
        {loops.map((loop, index) => {
          const trace = traceSurfaceLoop(loop, Math.min(loop.length, content.limit));
          return (
            <g
              key={loop.label}
              ref={(element) => {
                strokes.current[index] = element;
              }}
              fill="none"
              stroke={loop.color}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path className="maryam-loop-back" d={trace.back} />
              <path className="maryam-loop-front" d={trace.front} />
            </g>
          );
        })}
        <circle ref={tip} r="5.5" stroke="#fff" strokeWidth="2" opacity="0" />
      </svg>
      <div className="maryam-loop-budget">
        <div className="maryam-loop-length">
          <span>{content.lengthLabel}</span>
          <span>
            <output ref={readout} aria-live="off">
              {content.limit.toFixed(1)}
            </output>{" "}
            / {content.limit}
          </span>
        </div>
        <div className="maryam-loop-meter">
          <div ref={meter} />
        </div>
        <p ref={status} className="maryam-loop-status">
          {content.summary}
        </p>
      </div>
      <ol className="maryam-loop-legend">
        {loops.map((loop, index) => (
          <li
            key={loop.label}
            ref={(element) => {
              rows.current[index] = element;
            }}
            data-state={loop.length > content.limit ? "limited" : "complete"}
            style={{ "--loop-color": loop.color } as CSSProperties}
          >
            <span className="maryam-loop-swatch" aria-hidden="true" />
            <span>{loop.label}</span>
            <strong>
              {loop.length.toFixed(1)} {loop.length > content.limit ? ">" : "≤"} L
            </strong>
          </li>
        ))}
      </ol>
      <figcaption>{content.caption}</figcaption>
    </figure>
  );
}
