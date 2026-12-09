/* Browser storage and remote snapshots are external state, reconciled after mount. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { AnnotationStroke } from "../deck/deckShared";
import type { RemoteView, TabletMessage } from "./types";

export function useTabletInk(
  view: RemoteView | null,
  enabled: boolean,
  send: (message: TabletMessage) => boolean,
) {
  const [tool, setTool] = useState<"pen" | "highlighter">("pen");
  const [color, setColor] = useState("#ff3b30");
  const [width, setWidth] = useState(4);
  const [optimistic, setOptimistic] = useState<AnnotationStroke[]>([]);
  const active = useRef<{
    stroke: AnnotationStroke;
    pointer: number;
    viewId: string;
  } | null>(null);
  const pending = useRef<[number, number][]>([]);
  const frame = useRef<number | null>(null);
  const sender = useRef(send);
  useEffect(() => {
    sender.current = send;
  }, [send]);
  useEffect(() => {
    active.current = null;
    pending.current = [];
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setOptimistic([]);
  }, [view?.viewId, enabled]);
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );
  useEffect(() => {
    if (!view) return;
    setOptimistic((strokes) =>
      strokes.filter(
        (stroke) =>
          active.current?.stroke.id === stroke.id ||
          !view.strokes.some(
            (s) => s.id === stroke.id && s.points.length >= stroke.points.length,
          ),
      ),
    );
  }, [view]);
  const flush = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const drawing = active.current;
    if (!drawing) {
      pending.current = [];
      return;
    }
    while (pending.current.length) {
      const points = pending.current.splice(0, 512);
      sender.current({
        type: "ink-points",
        viewId: drawing.viewId,
        id: drawing.stroke.id,
        points,
      });
    }
  };
  const point = (
    event: { clientX: number; clientY: number },
    svg: SVGSVGElement,
  ): [number, number] => {
    const bounds = svg.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(1000, ((event.clientX - bounds.left) / bounds.width) * 1000),
      ),
      Math.max(
        0,
        Math.min(562.5, ((event.clientY - bounds.top) / bounds.height) * 562.5),
      ),
    ];
  };
  const begin = (event: PointerEvent<SVGSVGElement>) => {
    // Fingers/palms never draw or navigate. Mouse permits desktop testing.
    if (
      !view ||
      !enabled ||
      event.pointerType === "touch" ||
      event.button !== 0 ||
      active.current
    )
      return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event, event.currentTarget);
    const stroke: AnnotationStroke = {
      id: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      tool,
      color: tool === "highlighter" ? "#ffc62e" : color,
      width: tool === "highlighter" ? 24 : width,
      points: [p, p],
    };
    if (!sender.current({ type: "ink-start", viewId: view.viewId, ...stroke, tool }))
      return;
    active.current = { stroke, pointer: event.pointerId, viewId: view.viewId };
    setOptimistic((strokes) => [...strokes, stroke]);
  };
  const move = (event: PointerEvent<SVGSVGElement>) => {
    const drawing = active.current;
    if (
      !drawing ||
      event.pointerId !== drawing.pointer ||
      event.pointerType === "touch"
    )
      return;
    event.preventDefault();
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const points = (coalesced.length ? coalesced : [event.nativeEvent]).map((e) =>
      point(e, event.currentTarget),
    );
    drawing.stroke = {
      ...drawing.stroke,
      points: [...drawing.stroke.points, ...points],
    };
    pending.current.push(...points);
    setOptimistic((strokes) =>
      strokes.map((s) => (s.id === drawing.stroke.id ? drawing.stroke : s)),
    );
    if (frame.current === null) frame.current = requestAnimationFrame(flush);
  };
  const end = (event?: PointerEvent<SVGSVGElement>) => {
    const drawing = active.current;
    if (!drawing || (event && event.pointerId !== drawing.pointer)) return;
    if (event?.type === "pointerup") move(event);
    flush();
    sender.current({ type: "ink-end", viewId: drawing.viewId, id: drawing.stroke.id });
    active.current = null;
  };
  const strokes = new Map((view?.strokes ?? []).map((stroke) => [stroke.id, stroke]));
  for (const stroke of optimistic) strokes.set(stroke.id, stroke);
  return {
    tool,
    setTool,
    color,
    setColor,
    width,
    setWidth,
    strokes: [...strokes.values()],
    begin,
    move,
    end,
    clearOptimistic: () => setOptimistic([]),
  };
}
