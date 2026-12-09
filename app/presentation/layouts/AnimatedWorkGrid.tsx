"use client";
import { useCallback } from "react";
import AnimatedFigure, { set, text, type MathAnimation } from "../core/AnimatedFigure";
import { ramp } from "../core/animationGeometry.mjs";
export type WorkGridAnimation = MathAnimation & {
  rows: number[];
  counterLabel: string;
  bound?: number;
};
export default function AnimatedWorkGrid({
  animation,
}: {
  animation: WorkGridAnimation;
}) {
  const { rows, bound } = animation;
  const total = rows.reduce((a, b) => a + b, 0);
  const step = 12 / rows.length;
  const draw = useCallback(
    (root: HTMLElement, t: number) => {
      let count = 0;
      rows.forEach((length, r) => {
        for (let c = 0; c < length; c++) {
          const start = 1 + r * step + (c / length) * (step - 0.5),
            p = ramp(t, start, start + 0.25);
          set(root, `[data-work-cell="${r}-${c}"]`, "opacity", 0.1 + 0.9 * p);
          if (p === 1) count++;
        }
      });
      text(root, "[data-work-count]", count);
    },
    [rows, step],
  );
  const width = Math.min(50, 450 / Math.max(...rows)),
    x = 175;
  return (
    <AnimatedFigure animation={animation} draw={draw}>
      {rows.map((length, r) => (
        <g key={r}>
          <text x="150" y={100 + r * 53} textAnchor="end" className="mf-small">
            {animation.labels![r]}
          </text>
          {Array.from({ length }, (_, c) => (
            <rect
              key={c}
              data-work-cell={`${r}-${c}`}
              x={x + c * width}
              y={76 + r * 53}
              width={width - 5}
              height="34"
              rx="5"
              className={bound && c >= bound ? "mf-coral-fill" : "mf-blue-fill"}
            />
          ))}
        </g>
      ))}
      {bound && (
        <g>
          <path d={`M${x + bound * width - 2} 53 V330`} className="mf-dashed" />
          <text x={x + bound * width - 4} y="35" textAnchor="end" className="mf-small">
            n = {bound}
          </text>
        </g>
      )}
      <text x="340" y="408" textAnchor="end" className="mf-label">
        {animation.counterLabel}
      </text>
      <text x="370" y="408" data-work-count className="mf-number">
        {total}
      </text>
    </AnimatedFigure>
  );
}
