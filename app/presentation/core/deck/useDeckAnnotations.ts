import { useEffect, type PointerEvent as ReactPointerEvent } from "react";
import {
  isClosedShape,
  type ShapeKind,
  normalizeAngle,
  stretchShape,
  type ShapePoint,
  moveShape,
  shapeCenter,
  resizeShape,
  shapeEndpoint,
  shapeBounds,
} from "../annotationShapes";
import { flushSync } from "react-dom";
import {
  type AnnotationTool,
  scratchpadAnnotationPrefix,
  actionItemsAnnotationKey,
  type SlideAnnotations,
  type AnnotationStroke,
} from "./deckShared";
import type { useDeckState } from "./useDeckState";
import type { useDeckEditing } from "./useDeckEditing";
import type { useDeckSwipe } from "./useDeckSwipe";
import { saveAnnotations } from "./safeStorage";

export function useDeckAnnotations({
  strokeFrameRef,
  pendingEdgeNavigationRef,
  closeEditingTools,
  setSelectedShapeId,
  setEditMode,
  setAnnotationTool,
  scratchpadOpen,
  activeNotesKey,
  index,
  actionItemsOpen,
  annotationTool,
  annotations,
  selectedShapeId,
  highlighterColor,
  penColor,
  highlighterWidth,
  blackoutWidth,
  penWidth,
  shapeKind,
  shapeFill,
  setHighlighterColor,
  setPenColor,
  setHighlighterWidth,
  setBlackoutWidth,
  setPenWidth,
  stageRef,
  setAnnotations,
  annotationsKey,
  setShapeKind,
  setShapeFill,
  setShapeFillColor,
  pendingStrokeRef,
  activeStrokeIdRef,
  shapeGestureRef,
  inkTapRef,
  recentInkTapsRef,
  printMode,
  resetSwipe,
  setEditToolsOpen,
  setThemeOpen,
  setTransitionOpen,
  setPdfPanelOpen,
  annotationToolbarRef,
}: Pick<
  ReturnType<typeof useDeckState> &
    ReturnType<typeof useDeckEditing> &
    ReturnType<typeof useDeckSwipe>,
  | "strokeFrameRef"
  | "pendingEdgeNavigationRef"
  | "closeEditingTools"
  | "setSelectedShapeId"
  | "setEditMode"
  | "setAnnotationTool"
  | "scratchpadOpen"
  | "activeNotesKey"
  | "index"
  | "actionItemsOpen"
  | "annotationTool"
  | "annotations"
  | "selectedShapeId"
  | "highlighterColor"
  | "penColor"
  | "highlighterWidth"
  | "blackoutWidth"
  | "penWidth"
  | "shapeKind"
  | "shapeFill"
  | "setHighlighterColor"
  | "setPenColor"
  | "setHighlighterWidth"
  | "setBlackoutWidth"
  | "setPenWidth"
  | "stageRef"
  | "setAnnotations"
  | "annotationsKey"
  | "setShapeKind"
  | "setShapeFill"
  | "setShapeFillColor"
  | "pendingStrokeRef"
  | "activeStrokeIdRef"
  | "shapeGestureRef"
  | "inkTapRef"
  | "recentInkTapsRef"
  | "printMode"
  | "resetSwipe"
  | "setEditToolsOpen"
  | "setThemeOpen"
  | "setTransitionOpen"
  | "setPdfPanelOpen"
  | "annotationToolbarRef"
>) {
  useEffect(
    () => () => {
      if (strokeFrameRef.current !== null)
        window.cancelAnimationFrame(strokeFrameRef.current);
      if (pendingEdgeNavigationRef.current !== null)
        window.clearTimeout(pendingEdgeNavigationRef.current);
    },
    [pendingEdgeNavigationRef, strokeFrameRef],
  );

  const setTool = (next: AnnotationTool) => {
    endStroke();
    closeEditingTools();
    setSelectedShapeId(null);
    setEditMode(false);
    setAnnotationTool((current) => (current === next ? "none" : next));
  };

  const activeAnnotationKey = scratchpadOpen
    ? `${scratchpadAnnotationPrefix}-${activeNotesKey ?? index + 1}`
    : actionItemsOpen
      ? actionItemsAnnotationKey
      : String(index + 1);
  const selectedShape =
    annotationTool === "shape"
      ? annotations[activeAnnotationKey]?.find(
          (stroke) => stroke.tool === "shape" && stroke.id === selectedShapeId,
        )
      : undefined;
  const annotationColor =
    selectedShape?.color ??
    (annotationTool === "highlighter" ? highlighterColor : penColor);
  const annotationWidth =
    selectedShape?.width ??
    (annotationTool === "highlighter"
      ? highlighterWidth
      : annotationTool === "blackout"
        ? blackoutWidth
        : penWidth);
  const canFillShape = isClosedShape(selectedShape?.shape ?? shapeKind);
  const activeShapeFill = selectedShape?.fill ?? (selectedShape ? "none" : shapeFill);

  const setActiveAnnotationColor = (color: string) => {
    if (annotationTool === "highlighter") setHighlighterColor(color);
    else if (annotationTool === "pen" || annotationTool === "shape") setPenColor(color);
    if (selectedShape) updateSelectedShape({ color });
  };

  const setActiveAnnotationWidth = (width: number) => {
    if (annotationTool === "highlighter") setHighlighterWidth(width);
    else if (annotationTool === "blackout") setBlackoutWidth(width);
    else if (annotationTool === "pen" || annotationTool === "shape") setPenWidth(width);
    if (selectedShape) updateSelectedShape({ width });
  };

  const pointFromPointer = (clientX: number, clientY: number): [number, number] => {
    const bounds = stageRef.current?.getBoundingClientRect();
    if (!bounds) return [0, 0];
    return [
      Math.max(0, Math.min(1000, ((clientX - bounds.left) / bounds.width) * 1000)),
      Math.max(0, Math.min(562.5, ((clientY - bounds.top) / bounds.height) * 562.5)),
    ];
  };

  const updateAnnotations = (
    updater: (current: SlideAnnotations) => SlideAnnotations,
    persist = true,
  ) => {
    setAnnotations((current) => {
      const next = updater(current);
      if (persist) saveAnnotations(annotationsKey, next);
      return next;
    });
  };

  const persistAnnotations = () => {
    setAnnotations((current) => {
      saveAnnotations(annotationsKey, current);
      return current;
    });
  };

  const updateSelectedShape = (changes: Partial<AnnotationStroke>) => {
    if (!selectedShape) return;
    updateAnnotations((current) => ({
      ...current,
      [activeAnnotationKey]: (current[activeAnnotationKey] ?? []).map((stroke) =>
        stroke.id === selectedShape.id ? { ...stroke, ...changes } : stroke,
      ),
    }));
  };

  const chooseShape = (kind: ShapeKind) => {
    endStroke();
    setShapeKind(kind);
    setSelectedShapeId(null);
  };

  const setActiveShapeFill = (fill: string) => {
    setShapeFill(fill);
    if (fill !== "none") setShapeFillColor(fill);
    updateSelectedShape({ fill });
  };

  const rotateShape = (degrees: number) => {
    if (!selectedShape) return;
    updateSelectedShape({
      angle: normalizeAngle((selectedShape.angle ?? 0) + degrees),
    });
  };

  const stretchSelectedShape = (axis: 0 | 1, factor: number) => {
    if (!selectedShape) return;
    updateSelectedShape({ points: stretchShape(selectedShape.points, axis, factor) });
  };

  const deleteSelectedShape = () => {
    if (!selectedShape) return;
    updateAnnotations((current) => ({
      ...current,
      [activeAnnotationKey]: (current[activeAnnotationKey] ?? []).filter(
        (stroke) => stroke.id !== selectedShape.id,
      ),
    }));
    setSelectedShapeId(null);
  };

  const flushPendingStroke = () => {
    const pending = pendingStrokeRef.current;
    pendingStrokeRef.current = null;
    if (!pending?.points.length) return;
    updateAnnotations(
      (current) => ({
        ...current,
        [pending.slideKey]: (current[pending.slideKey] ?? []).map((stroke) =>
          stroke.id === pending.id
            ? {
                ...stroke,
                points: pending.replacePoints
                  ? pending.points
                  : [...stroke.points, ...pending.points],
                ...(pending.angle === undefined ? {} : { angle: pending.angle }),
              }
            : stroke,
        ),
      }),
      false,
    );
  };

  const beginStroke = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (annotationTool === "none") return;
    if (event.button !== 0 || activeStrokeIdRef.current !== null) return;
    // On a tablet, keep the stylus for ink and let a finger reach the deck's
    // edge-tap and swipe navigation. Blank notes remain a full touch canvas.
    if (event.pointerType === "touch" && !scratchpadOpen) {
      if (annotationTool !== "shape") return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromPointer(event.clientX, event.clientY);
    if (annotationTool === "shape") {
      const target = event.target instanceof Element ? event.target : null;
      const hit = target?.closest<SVGElement>("[data-shape-id]");
      const existing = annotations[activeAnnotationKey]?.find(
        (stroke) =>
          stroke.tool === "shape" && stroke.id === Number(hit?.dataset.shapeId),
      );
      if (existing) {
        const handle = target?.closest<SVGElement>("[data-shape-handle]");
        setSelectedShapeId(existing.id);
        setShapeKind(existing.shape ?? "rectangle");
        activeStrokeIdRef.current = existing.id;
        shapeGestureRef.current = {
          id: existing.id,
          slideKey: activeAnnotationKey,
          kind: existing.shape ?? "rectangle",
          mode: target?.closest("[data-shape-rotate]")
            ? "rotate"
            : handle
              ? "resize"
              : "move",
          handle: Number(handle?.dataset.shapeHandle ?? 1),
          start: point,
          original: existing.points,
          latest: existing.points,
          originalAngle: existing.angle ?? 0,
          latestAngle: existing.angle ?? 0,
        };
        return;
      }
    }
    const id = Date.now() * 100 + event.pointerId;
    activeStrokeIdRef.current = id;
    const points: [number, number][] = [point, [point[0] + 0.01, point[1] + 0.01]];
    const stroke: AnnotationStroke = {
      id,
      tool: annotationTool,
      color: annotationTool === "blackout" ? "#000000" : annotationColor,
      width: annotationWidth,
      points,
      ...(annotationTool === "shape"
        ? { shape: shapeKind, angle: 0, fill: canFillShape ? activeShapeFill : "none" }
        : {}),
    };
    const slideKey = activeAnnotationKey;
    inkTapRef.current = annotationTool === "shape" ? null : { id, slideKey, point };
    if (annotationTool === "shape") {
      setSelectedShapeId(id);
      shapeGestureRef.current = {
        id,
        slideKey,
        kind: shapeKind,
        mode: "draw",
        handle: 1,
        start: point,
        original: points,
        latest: points,
        originalAngle: 0,
        latestAngle: 0,
      };
    }
    updateAnnotations(
      (current) => ({
        ...current,
        [slideKey]: [...(current[slideKey] ?? []), stroke],
      }),
      false,
    );
  };

  const extendStroke = (event: ReactPointerEvent<SVGSVGElement>) => {
    const id = activeStrokeIdRef.current;
    if (id === null || annotationTool === "none") return;
    event.preventDefault();
    const gesture = shapeGestureRef.current;
    if (gesture) {
      const point = pointFromPointer(event.clientX, event.clientY);
      let points: ShapePoint[];
      if (gesture.mode === "move") {
        points = moveShape(
          gesture.original,
          [point[0] - gesture.start[0], point[1] - gesture.start[1]],
          gesture.originalAngle,
        );
      } else if (gesture.mode === "rotate") {
        points = gesture.original;
        const center = shapeCenter(points);
        const bearing = (p: ShapePoint) =>
          Math.atan2(p[1] - center[1], p[0] - center[0]);
        const angle =
          gesture.originalAngle +
          ((bearing(point) - bearing(gesture.start)) * 180) / Math.PI;
        gesture.latestAngle = normalizeAngle(
          event.shiftKey ? Math.round(angle / 15) * 15 : angle,
        );
      } else if (gesture.mode === "resize") {
        points = resizeShape(
          gesture.original,
          gesture.handle,
          point,
          gesture.originalAngle,
        );
      } else {
        points = [...gesture.original];
        points[gesture.handle] = shapeEndpoint(gesture.kind, gesture.start, point);
      }
      gesture.latest = points;
      pendingStrokeRef.current = {
        id,
        slideKey: gesture.slideKey,
        points,
        replacePoints: true,
        angle: gesture.latestAngle,
      };
      if (strokeFrameRef.current === null) {
        strokeFrameRef.current = window.requestAnimationFrame(() => {
          strokeFrameRef.current = null;
          flushPendingStroke();
        });
      }
      return;
    }
    const slideKey = activeAnnotationKey;
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const samples = coalesced.length ? coalesced : [event.nativeEvent];
    const points = samples.map((sample) =>
      pointFromPointer(sample.clientX, sample.clientY),
    );
    const tap = inkTapRef.current;
    if (
      tap &&
      points.some(([x, y]) => Math.hypot(x - tap.point[0], y - tap.point[1]) > 3)
    ) {
      inkTapRef.current = null;
    }
    const pending = pendingStrokeRef.current;
    pendingStrokeRef.current =
      pending && pending.id === id && pending.slideKey === slideKey
        ? { ...pending, points: [...pending.points, ...points] }
        : { id, slideKey, points };
    if (strokeFrameRef.current === null) {
      strokeFrameRef.current = window.requestAnimationFrame(() => {
        strokeFrameRef.current = null;
        flushPendingStroke();
      });
    }
  };

  const endStroke = (event?: ReactPointerEvent<SVGSVGElement>) => {
    if (activeStrokeIdRef.current === null && pendingStrokeRef.current === null) return;
    if (event?.type === "pointerup" && shapeGestureRef.current) extendStroke(event);
    if (strokeFrameRef.current !== null) {
      window.cancelAnimationFrame(strokeFrameRef.current);
      strokeFrameRef.current = null;
    }
    flushPendingStroke();
    const gesture = shapeGestureRef.current;
    if (gesture?.mode === "draw") {
      const { width, height } = shapeBounds(gesture.latest);
      const tooSmall =
        gesture.kind === "line" || gesture.kind === "arrow"
          ? Math.hypot(width, height) < 3
          : width < 3 || height < 3;
      if (tooSmall) {
        updateAnnotations(
          (current) => ({
            ...current,
            [gesture.slideKey]: (current[gesture.slideKey] ?? []).filter(
              (stroke) => stroke.id !== gesture.id,
            ),
          }),
          false,
        );
        setSelectedShapeId(null);
      }
    }
    if (inkTapRef.current) {
      recentInkTapsRef.current = [
        ...recentInkTapsRef.current,
        {
          ...inkTapRef.current,
          endedAt: Date.now(),
        },
      ].slice(-2);
      inkTapRef.current = null;
    }
    shapeGestureRef.current = null;
    activeStrokeIdRef.current = null;
    persistAnnotations();
  };

  const cancelStroke = () => {
    const gesture = shapeGestureRef.current;
    if (!gesture) {
      inkTapRef.current = null;
      endStroke();
      return;
    }
    if (strokeFrameRef.current !== null)
      window.cancelAnimationFrame(strokeFrameRef.current);
    strokeFrameRef.current = null;
    pendingStrokeRef.current = null;
    activeStrokeIdRef.current = null;
    shapeGestureRef.current = null;
    updateAnnotations((current) => ({
      ...current,
      [gesture.slideKey]: (current[gesture.slideKey] ?? []).flatMap((stroke) =>
        stroke.id !== gesture.id
          ? [stroke]
          : gesture.mode === "draw"
            ? []
            : [{ ...stroke, points: gesture.original, angle: gesture.originalAngle }],
      ),
    }));
    setSelectedShapeId(null);
  };

  const undoAnnotation = () => {
    const slideKey = activeAnnotationKey;
    updateAnnotations((current) => ({
      ...current,
      [slideKey]: (current[slideKey] ?? []).slice(0, -1),
    }));
  };

  const clearAnnotations = () => {
    const slideKey = activeAnnotationKey;
    if (
      !annotations[slideKey]?.length ||
      !window.confirm("Clear all annotations and blackout masks on this slide?")
    )
      return;
    updateAnnotations((current) => ({ ...current, [slideKey]: [] }));
  };

  const openShapeEditorAt = (clientX: number, clientY: number) => {
    if (printMode) return;
    const bounds = stageRef.current?.getBoundingClientRect();
    if (
      !bounds ||
      clientX < bounds.left ||
      clientX > bounds.right ||
      clientY < bounds.top ||
      clientY > bounds.bottom
    )
      return;
    // Geometric hit testing also works while annotations let clicks through to
    // the slide, and after pointer capture has retargeted a click to the SVG.
    const paths = Array.from(
      stageRef.current?.querySelectorAll<SVGGeometryElement>(".shape-hit-target") ?? [],
    ).reverse();
    const hit = paths.find((path) => {
      const matrix = path.getScreenCTM();
      if (!matrix) return false;
      const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
      return (
        path.isPointInStroke(point) ||
        (path.getAttribute("fill") !== "none" && path.isPointInFill(point))
      );
    });
    const id = Number(hit?.closest<SVGElement>("[data-shape-id]")?.dataset.shapeId);
    const shape = annotations[activeAnnotationKey]?.find(
      (stroke) => stroke.tool === "shape" && stroke.id === id,
    );
    if (!shape) return;
    endStroke();
    window.getSelection()?.removeAllRanges();
    // A double-click while another drawing tool is active is an edit gesture,
    // so discard only the two click-sized ink marks produced by that gesture.
    const point = pointFromPointer(clientX, clientY);
    const tapIds = new Set(
      recentInkTapsRef.current
        .filter(
          (tap) =>
            annotationTool !== "none" &&
            annotationTool !== "shape" &&
            tap.slideKey === activeAnnotationKey &&
            Date.now() - tap.endedAt < 1000 &&
            Math.hypot(tap.point[0] - point[0], tap.point[1] - point[1]) < 3,
        )
        .map((tap) => tap.id),
    );
    if (tapIds.size) {
      updateAnnotations((current) => ({
        ...current,
        [activeAnnotationKey]: (current[activeAnnotationKey] ?? []).filter(
          (stroke) => !tapIds.has(stroke.id),
        ),
      }));
    }
    recentInkTapsRef.current = [];
    resetSwipe();
    flushSync(() => {
      setEditMode(false);
      setEditToolsOpen(false);
      setThemeOpen(false);
      setTransitionOpen(false);
      setPdfPanelOpen(false);
      setAnnotationTool("shape");
      setShapeKind(shape.shape ?? "rectangle");
      setSelectedShapeId(shape.id);
    });
    // Focus also reveals the auto-hidden toolbar when presenting full screen.
    annotationToolbarRef.current?.focus({ preventScroll: true });
  };

  const removeLastBlackout = () => {
    const slideKey = activeAnnotationKey;
    updateAnnotations((current) => {
      const strokes = current[slideKey] ?? [];
      let blackoutIndex = -1;
      for (let strokeIndex = strokes.length - 1; strokeIndex >= 0; strokeIndex -= 1) {
        if (strokes[strokeIndex].tool === "blackout") {
          blackoutIndex = strokeIndex;
          break;
        }
      }
      if (blackoutIndex < 0) return current;
      return {
        ...current,
        [slideKey]: strokes.filter((_, strokeIndex) => strokeIndex !== blackoutIndex),
      };
    });
  };

  const clearBlackouts = () => {
    const slideKey = activeAnnotationKey;
    if (
      !annotations[slideKey]?.some((stroke) => stroke.tool === "blackout") ||
      !window.confirm("Remove every blackout mask from this slide?")
    )
      return;
    updateAnnotations((current) => ({
      ...current,
      [slideKey]: (current[slideKey] ?? []).filter(
        (stroke) => stroke.tool !== "blackout",
      ),
    }));
  };

  const slideAnnotations = annotations[activeAnnotationKey] ?? [];
  const hasBlackouts = slideAnnotations.some((stroke) => stroke.tool === "blackout");
  return {
    setTool,
    activeAnnotationKey,
    selectedShape,
    annotationColor,
    annotationWidth,
    canFillShape,
    activeShapeFill,
    setActiveAnnotationColor,
    setActiveAnnotationWidth,
    pointFromPointer,
    updateAnnotations,
    persistAnnotations,
    updateSelectedShape,
    chooseShape,
    setActiveShapeFill,
    rotateShape,
    stretchSelectedShape,
    deleteSelectedShape,
    flushPendingStroke,
    beginStroke,
    extendStroke,
    endStroke,
    cancelStroke,
    undoAnnotation,
    clearAnnotations,
    openShapeEditorAt,
    removeLastBlackout,
    clearBlackouts,
    slideAnnotations,
    hasBlackouts,
  };
}
