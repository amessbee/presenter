"use client";

import { useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";
import { fitSlideText } from "./smartZoom";
import { controlShortcuts, shortcutProps } from "./keyboardShortcuts";

export default function SmartTextZoom({
  stageRef,
  slideKey,
  revision,
  disabled,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  slideKey: string;
  revision: string;
  disabled: boolean;
}) {
  const [preferences, setPreferences] = useState<Record<string, number>>({});
  const [fitted, setFitted] = useState({
    percent: 100,
    requested: 100,
    slideKey,
    revision,
    disabled,
  });
  const requested = disabled ? 100 : (preferences[slideKey] ?? 100);
  const applied = fitted.slideKey === slideKey ? fitted.percent : 100;
  const fitIsCurrent =
    fitted.requested === requested &&
    fitted.slideKey === slideKey &&
    fitted.revision === revision &&
    fitted.disabled === disabled;
  const change = useCallback(
    (direction: -1 | 0 | 1) => {
      if (disabled) return;
      setPreferences((current) => ({
        ...current,
        [slideKey]:
          direction === 0
            ? 100
            : Math.max(80, (direction < 0 ? applied : requested) + direction * 10),
      }));
    },
    [applied, disabled, requested, slideKey],
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let restore = () => {};
    let frame = 0;
    let disposed = false;
    function fit() {
      restore();
      const slide = stage!.querySelector<HTMLElement>(".slide");
      if (!slide) return;
      const result = fitSlideText(slide, requested);
      restore = result.restore;
      stage!.dataset.textZoom = String(result.percent);
      stage!.dataset.textZoomExpanded = String(result.percent > 100);
      setFitted({ percent: result.percent, requested, slideKey, revision, disabled });
      mutations.takeRecords();
    }
    function schedule() {
      if (disposed) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    }
    function beforeEdit() {
      restore();
      restore = () => {};
      schedule();
    }
    schedule();
    const resize = new ResizeObserver(schedule);
    resize.observe(stage);
    const mutations = new MutationObserver(schedule);
    const content = stage.querySelector(".slide");
    if (content) {
      mutations.observe(content, {
        childList: true,
        characterData: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "hidden", "aria-hidden", "open"],
      });
    }
    stage.addEventListener("load", schedule, true);
    stage.addEventListener("slide-text-format", schedule);
    stage.addEventListener("slide-text-before-edit", beforeEdit);
    document.fonts.addEventListener("loadingdone", schedule);
    void document.fonts.ready.then(schedule);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      stage.removeEventListener("load", schedule, true);
      stage.removeEventListener("slide-text-format", schedule);
      stage.removeEventListener("slide-text-before-edit", beforeEdit);
      document.fonts.removeEventListener("loadingdone", schedule);
      restore();
      delete stage.dataset.textZoom;
      delete stage.dataset.textZoomExpanded;
    };
  }, [disabled, requested, revision, slideKey, stageRef]);

  // A pending increase is not a fit limit. Publish the measured percentage and
  // its limit status together so the label and A+ never flash between states.
  const limited = fitIsCurrent && requested > applied;
  return (
    <div className="text-zoom-controls" role="group" aria-label="Smart text zoom">
      <button
        type="button"
        aria-label="Decrease slide text size"
        {...shortcutProps(controlShortcuts.smallerText)}
        disabled={disabled || requested <= 80}
        onClick={() => change(-1)}
      >
        A−
      </button>
      <button
        type="button"
        className="text-zoom-reset"
        aria-label={`Reset slide text size; current ${applied}%${limited ? "; fit limit reached" : ""}`}
        {...shortcutProps(
          controlShortcuts.resetText,
          `${limited ? "All text blocks have reached their fit limits. " : ""}Text zoom up to ${applied}%. Each block grows independently. Reset text size`,
        )}
        disabled={disabled}
        onClick={() => change(0)}
      >
        <output aria-live="polite">
          {applied}%{limited ? " · fit" : ""}
        </output>
      </button>
      <button
        type="button"
        aria-label="Increase slide text size"
        {...shortcutProps(
          controlShortcuts.largerText,
          "Larger text; shrink illustrations only when needed",
        )}
        disabled={disabled || limited}
        onClick={() => change(1)}
      >
        A+
      </button>
    </div>
  );
}
