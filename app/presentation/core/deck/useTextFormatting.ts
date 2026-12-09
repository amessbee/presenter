import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  applyTextFormat,
  emptyTextFormat,
  textFormatState,
  type TextFormatCommand,
} from "./textFormatting";

export function useTextFormatting({
  stageRef,
  editMode,
  editorKey,
  saveEdit,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  editMode: boolean;
  editorKey: string;
  saveEdit: (target: HTMLElement) => void;
}) {
  const selectionRef = useRef<{ target: HTMLElement; range: Range } | null>(null);
  const [state, setState] = useState({ key: editorKey, ...emptyTextFormat });
  const syncTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (!selection?.rangeCount) {
      if (document.activeElement?.closest(".edit-toolbar")) return;
      selectionRef.current = null;
      setState({ key: editorKey, ...emptyTextFormat });
      return;
    }
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    const element = node instanceof Element ? node : node.parentElement;
    const target = element?.closest<HTMLElement>("[data-edit-index]");
    if (
      !editMode ||
      !target?.isContentEditable ||
      !stageRef.current?.contains(target) ||
      !target.contains(range.endContainer)
    ) {
      // Inputs and selects temporarily own focus while their saved range remains
      // the formatting destination. Selections elsewhere must never be formatted.
      if (document.activeElement?.closest(".edit-toolbar")) return;
      selectionRef.current = null;
      setState({ key: editorKey, ...emptyTextFormat });
      return;
    }
    selectionRef.current = { target, range: range.cloneRange() };
    const next = { key: editorKey, ...textFormatState(target, range) };
    setState((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  }, [editMode, editorKey, stageRef]);

  const formatText = useCallback(
    (command: TextFormatCommand, value?: string) => {
      const saved = selectionRef.current;
      if (!editMode || !saved || !stageRef.current?.contains(saved.target)) return;
      const { target } = saved;
      target.dispatchEvent(new Event("slide-text-before-edit", { bubbles: true }));
      const range = saved.range.cloneRange();
      if (!target.contains(range.commonAncestorContainer)) return;
      // With a caret, formatting applies to this text block; a selection limits it
      // to just those words. Toolbar focus must not erase either destination.
      if (range.collapsed) range.selectNodeContents(target);
      target.focus({ preventScroll: true });
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      applyTextFormat(target, range, command, value);
      saveEdit(target);
      syncTextSelection();
      target.dispatchEvent(new Event("slide-text-format", { bubbles: true }));
    },
    [editMode, saveEdit, stageRef, syncTextSelection],
  );

  useEffect(() => {
    selectionRef.current = null;
    if (!editMode) return;
    const frame = requestAnimationFrame(syncTextSelection);
    document.addEventListener("selectionchange", syncTextSelection);
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey))
        return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest(".edit-toolbar") && !stageRef.current?.contains(target))
        return;
      if (target?.closest("input, select, textarea")) return;
      const command: TextFormatCommand | undefined = event.shiftKey
        ? event.key.toLowerCase() === "x"
          ? "strikeThrough"
          : undefined
        : ({ b: "bold", i: "italic", u: "underline", "\\": "removeFormat" } as const)[
            event.key.toLowerCase() as "b" | "i" | "u" | "\\"
          ];
      if (command) {
        event.preventDefault();
        formatText(command);
      } else if (event.shiftKey) {
        const field = { f: "font", p: "size", c: "color" }[
          event.key.toLowerCase() as "f" | "p" | "c"
        ];
        const input = stageRef.current
          ?.closest(".presentation-shell")
          ?.querySelector<HTMLElement>(`[data-text-format="${field}"]`);
        if (input) {
          event.preventDefault();
          input.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", syncTextSelection);
      document.removeEventListener("keydown", onKey);
    };
  }, [editMode, editorKey, formatText, stageRef, syncTextSelection]);

  return {
    formatText,
    syncTextSelection,
    textFormat: editMode && state.key === editorKey ? state : emptyTextFormat,
  };
}
