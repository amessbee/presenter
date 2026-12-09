"use client";
import { useCallback, useRef, type ReactNode } from "react";
import { MathText } from "./MathText";
import { useSlideAnimation } from "./useSlideAnimation";
import type { AnimationDefinition } from "./AnimationPrintContext";
import { ramp } from "./animationGeometry.mjs";
import "../layouts/animated-figure.css";
export type MathAnimation = AnimationDefinition & {
  kind: string;
  durationMs: number;
  alt: string;
  captions: { at: number; text: string }[];
  labels?: string[];
  viewBox?: string;
};
export const set = (
  root: Element,
  selector: string,
  key: string,
  value: string | number,
) => root.querySelector(selector)?.setAttribute(key, String(value));
export const move = (root: Element, selector: string, x: number, y: number) =>
  set(root, selector, "transform", `translate(${x} ${y})`);
export const text = (root: Element, selector: string, value: string | number) => {
  const el = root.querySelector(selector);
  if (el) el.textContent = String(value);
};
export default function AnimatedFigure({
  animation,
  draw,
  children,
  className = "",
}: {
  animation: MathAnimation;
  draw: (root: HTMLElement, time: number) => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const paint = useCallback(
    (elapsed: number, still = false) => {
      const root = ref.current;
      if (!root) return;
      const duration = animation.durationMs / 1000;
      const t = still ? duration - 1.5 : (elapsed % animation.durationMs) / 1000;
      root.dataset.time = t.toFixed(3);
      root.dataset.still = String(still);
      draw(root, t);
      const selected = Math.max(
        0,
        animation.captions.findLastIndex((c) => t >= c.at),
      );
      root.querySelectorAll<HTMLElement>("[data-math-caption]").forEach((el, i) => {
        el.style.opacity =
          i === selected
            ? String(
                still
                  ? 1
                  : ramp(t, animation.captions[i].at, animation.captions[i].at + 0.3),
              )
            : "0";
      });
    },
    [animation, draw],
  );
  const animate = useCallback((ms: number) => paint(ms), [paint]);
  const still = useCallback(() => paint(0, true), [paint]);
  useSlideAnimation(ref, animate, still, animation);
  return (
    <div
      ref={ref}
      className={`math-figure math-${animation.kind} ${className}`}
      data-still="true"
      data-animation-id={animation.id}
    >
      <svg
        viewBox={animation.viewBox ?? "0 0 720 440"}
        role="img"
        aria-label={animation.alt}
      >
        {children}
      </svg>
      <div className="math-figure-captions">
        {animation.captions.map((c, i) => (
          <div
            key={i}
            data-math-caption={i}
            data-animation-caption=""
            style={{ opacity: i === animation.captions.length - 1 ? 1 : 0 }}
          >
            <MathText>{c.text}</MathText>
          </div>
        ))}
      </div>
    </div>
  );
}
