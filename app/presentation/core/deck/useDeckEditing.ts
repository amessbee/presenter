import { useCallback, useEffect } from "react";
import { pickActionItems } from "../../layouts/ActionItemsSlide";
import { finishMathEditing } from "./mathEditing";
import { editableTextNodes } from "./deckShared";
import type { useDeckState } from "./useDeckState";
import { useTextFormatting } from "./useTextFormatting";
import { saveToStorage } from "./safeStorage";

export function useDeckEditing({
  stageRef,
  editMode,
  scratchpadOpen,
  actionItemsOpen,
  editsRef,
  index,
  actionItems,
  animationVersion,
  editsVersion,
  reveal,
  editToolsOpen,
  editToolsRef,
  editToolsButtonRef,
  setEditToolsOpen,
  editsKey,
  setActionItems,
  setEditsVersion,
}: Pick<
  ReturnType<typeof useDeckState>,
  | "stageRef"
  | "editMode"
  | "scratchpadOpen"
  | "actionItemsOpen"
  | "editsRef"
  | "index"
  | "actionItems"
  | "animationVersion"
  | "editsVersion"
  | "reveal"
  | "editToolsOpen"
  | "editToolsRef"
  | "editToolsButtonRef"
  | "setEditToolsOpen"
  | "editsKey"
  | "setActionItems"
  | "setEditsVersion"
>) {
  useEffect(() => {
    const root = stageRef.current;
    if (!root || scratchpadOpen) return;
    const nodes = editableTextNodes(root);
    const saved = actionItemsOpen ? {} : (editsRef.current[String(index + 1)] ?? {});
    nodes.forEach((node, position) => {
      node.dataset.editIndex = String(position);
      node.contentEditable = "false";
      if (saved[String(position)] !== undefined)
        node.innerHTML = saved[String(position)];
    });
  }, [
    actionItems,
    actionItemsOpen,
    animationVersion,
    editsRef,
    editsVersion,
    index,
    reveal,
    scratchpadOpen,
    stageRef,
  ]);

  useEffect(() => {
    if (!editToolsOpen) return;
    editToolsRef.current
      ?.querySelector<HTMLButtonElement>(".editing-tools-options button:not(:disabled)")
      ?.focus();
    const dismiss = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (
        editToolsRef.current?.contains(event.target) ||
        editToolsButtonRef.current?.contains(event.target)
      )
        return;
      setEditToolsOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [editToolsButtonRef, editToolsOpen, editToolsRef, setEditToolsOpen]);

  useEffect(() => {
    if (editMode) return;
    stageRef.current
      ?.querySelectorAll<HTMLElement>("[contenteditable='true']")
      .forEach((node) => {
        finishMathEditing(node);
        node.contentEditable = "false";
      });
  }, [editMode, stageRef]);

  const saveEdit = useCallback(
    (element: HTMLElement) => {
      if (actionItemsOpen) return;
      const target = element.closest<HTMLElement>("[data-edit-index]");
      if (!target || !stageRef.current?.contains(target)) return;
      const position = target.dataset.editIndex;
      if (position === undefined) return;
      // Smart zoom's measured pixel styles are temporary, not part of the edit.
      target.dispatchEvent(new Event("slide-text-before-edit", { bubbles: true }));
      const rendered = target.cloneNode(true) as HTMLElement;
      finishMathEditing(rendered);
      const slideKey = String(index + 1);
      editsRef.current[slideKey] = {
        ...(editsRef.current[slideKey] ?? {}),
        [position]: rendered.innerHTML,
      };
      if (new URLSearchParams(location.search).get("studio") !== "1")
        saveToStorage(editsKey, JSON.stringify(editsRef.current));
    },
    [actionItemsOpen, editsKey, editsRef, index, stageRef],
  );

  const formatting = useTextFormatting({
    stageRef,
    editMode,
    editorKey: `${index}-${animationVersion}-${editsVersion}-${actionItemsOpen}-${scratchpadOpen}`,
    saveEdit,
  });

  const resetSlide = () => {
    if (actionItemsOpen) {
      setActionItems(pickActionItems());
      return;
    }
    if (!window.confirm("Restore this slide's original text and formatting?")) return;
    delete editsRef.current[String(index + 1)];
    if (new URLSearchParams(location.search).get("studio") !== "1")
      saveToStorage(editsKey, JSON.stringify(editsRef.current));
    setEditsVersion((value) => value + 1);
  };

  const closeEditingTools = () => {
    setEditToolsOpen(false);
    if (editToolsOpen) editToolsButtonRef.current?.focus();
  };
  return { saveEdit, resetSlide, closeEditingTools, ...formatting };
}
