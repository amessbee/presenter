import { useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { useLocalPreference } from "./useLocalPreference";

type Position = { x: number; y: number };
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function readPosition(raw: string | null): Position | null {
  try {
    const value = JSON.parse(raw ?? "null");
    if (value && Number.isFinite(value.x) && Number.isFinite(value.y)) {
      return { x: clamp(value.x), y: clamp(value.y) };
    }
  } catch {
    // An invalid preference must not disable dragging.
  }
  return null;
}

/** Positions an overlay within its containing block, including after resizing. */
export function useFloatingPosition(storageKey: string) {
  const panelRef = useRef<HTMLElement>(null);
  const { value, setValue, persist } = useLocalPreference(storageKey);
  const position = readPosition(value);
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  function update(next: Position | null) {
    setValue(next === null ? null : JSON.stringify(next), false);
  }

  function geometry() {
    const panel = panelRef.current;
    const parent = panel?.offsetParent;
    if (!panel || !(parent instanceof HTMLElement)) return null;
    const bounds = parent.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    return {
      bounds,
      box,
      width: Math.max(0, bounds.width - box.width),
      height: Math.max(0, bounds.height - box.height),
    };
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const area = geometry();
    if (!area) return;
    event.stopPropagation();
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX - area.box.left,
      y: event.clientY - area.box.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const start = dragRef.current;
    if (!start || start.id !== event.pointerId) return;
    event.stopPropagation();
    const area = geometry();
    if (!area) return;
    update({
      x: area.width
        ? clamp((event.clientX - start.x - area.bounds.left) / area.width)
        : 0,
      y: area.height
        ? clamp((event.clientY - start.y - area.bounds.top) / area.height)
        : 0,
    });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.id !== event.pointerId) return;
    event.stopPropagation();
    dragRef.current = null;
    setDragging(false);
    persist();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function reset() {
    update(null);
    persist();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Home") return reset();
    const area = geometry();
    if (!area) return;
    const step = event.shiftKey ? 40 : 10;
    const dx =
      event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    update({
      x: area.width ? clamp((area.box.left - area.bounds.left + dx) / area.width) : 0,
      y: area.height ? clamp((area.box.top - area.bounds.top + dy) / area.height) : 0,
    });
    persist();
  }

  const style: CSSProperties | undefined = position
    ? {
        left: `${position.x * 100}%`,
        top: `${position.y * 100}%`,
        right: "auto",
        bottom: "auto",
        transform: `translate(${-position.x * 100}%, ${-position.y * 100}%)`,
      }
    : undefined;

  return {
    panelRef,
    style,
    dragging,
    handleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
      onKeyDown,
      onDoubleClick: reset,
    },
  };
}
