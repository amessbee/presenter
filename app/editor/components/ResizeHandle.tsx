// WAI-ARIA window splitters are focusable separators with pointer/keyboard input.
/* eslint-disable jsx-a11y/no-noninteractive-element-interactions */
/* eslint-disable jsx-a11y/no-noninteractive-tabindex */
import { useRef } from "react";
import { panelLimits, type PanelSize, type StudioLayout } from "../useStudioLayout";
export function ResizeHandle({
  panel,
  layout,
}: {
  panel: PanelSize;
  layout: StudioLayout;
}) {
  const start = useRef<{ coordinate: number; size: number } | null>(null);
  const horizontal = panel === "notes";
  const sign = panel === "slides" ? 1 : -1;
  const label = {
    slides: "Resize slide navigator",
    inspector: "Resize properties panel",
    notes: "Resize speaker notes",
  }[panel];
  return (
    <div
      className={`studio-resize studio-resize-${panel}`}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={horizontal ? "horizontal" : "vertical"}
      aria-valuemin={panelLimits[panel].min}
      aria-valuemax={panelLimits[panel].max}
      aria-valuenow={layout.settings[panel]}
      title={`${label}. Drag or use arrow keys; double-click to reset.`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        start.current = {
          coordinate: horizontal ? event.clientY : event.clientX,
          size: layout.settings[panel],
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        layout.setResizing(true);
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        const position = horizontal ? event.clientY : event.clientX;
        layout.resize(
          panel,
          start.current.size + sign * (position - start.current.coordinate),
        );
      }}
      onPointerUp={(event) => {
        start.current = null;
        layout.setResizing(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onLostPointerCapture={() => {
        start.current = null;
        layout.setResizing(false);
      }}
      onDoubleClick={() => layout.resize(panel, panelLimits[panel].initial)}
      onKeyDown={(event) => {
        if (event.key === "Home") {
          event.preventDefault();
          layout.resize(panel, panelLimits[panel].initial);
        }
        const previous = horizontal ? "ArrowUp" : "ArrowLeft";
        const next = horizontal ? "ArrowDown" : "ArrowRight";
        if (![previous, next].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        layout.resize(
          panel,
          layout.settings[panel] + sign * (event.key === next ? 16 : -16),
        );
      }}
    >
      <span />
    </div>
  );
}
