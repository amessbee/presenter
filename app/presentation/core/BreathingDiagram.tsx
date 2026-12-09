import { useRef, type ReactNode } from "react";
import { useBreathingAnimation, type BreathingMotion } from "./useBreathingAnimation";

export default function BreathingDiagram({
  children,
  motion,
}: {
  children: ReactNode;
  motion: BreathingMotion;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useBreathingAnimation(ref, motion);
  return (
    <div ref={ref} className="breathing-diagram">
      <div data-breathing-group>{children}</div>
    </div>
  );
}
