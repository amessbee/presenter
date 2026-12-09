import { useCallback, type RefObject } from "react";
import { finalAnimationPdf } from "./animationPrint.mjs";
import { useSlideAnimation } from "./useSlideAnimation";
import "./styles/breathing-diagram.css";

export type BreathingMotion = { durationMs: number; expansion: number };

/** Keep connected artwork together while honoring the deck's motion/print settings. */
export function useBreathingAnimation<T extends HTMLElement | SVGElement>(
  ref: RefObject<T | null>,
  motion: BreathingMotion,
) {
  const drawFrame = useCallback(
    (elapsedMs: number) => {
      const breath = (1 - Math.cos((elapsedMs / motion.durationMs) * Math.PI * 2)) / 2;
      const scale = 1 + motion.expansion * breath;
      ref.current
        ?.querySelectorAll<HTMLElement | SVGElement>("[data-breathing-group]")
        .forEach((group) => {
          const center = group.dataset.breathingCenter;
          if (center) {
            const [x, y] = center.split(" ").map(Number);
            group.setAttribute(
              "transform",
              `translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})`,
            );
          } else group.style.transform = `scale(${scale})`;
        });
    },
    [ref, motion.durationMs, motion.expansion],
  );
  const drawStill = useCallback(() => {
    ref.current
      ?.querySelectorAll<HTMLElement | SVGElement>("[data-breathing-group]")
      .forEach((group) => {
        group.removeAttribute("transform");
        group.style.removeProperty("transform");
      });
  }, [ref]);
  useSlideAnimation(ref, drawFrame, drawStill, {
    id: "decorative-breathing",
    pdf: finalAnimationPdf,
  });
}
