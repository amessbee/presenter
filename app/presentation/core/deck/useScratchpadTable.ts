import { defaultScratchpadTable } from "./deckShared";
import type { useDeckState } from "./useDeckState";
import { saveToStorage } from "./safeStorage";

export function useScratchpadTable({
  index,
  activeNotesKey,
  scratchpadTables,
  setScratchpadTables,
  scratchpadTablesKey,
}: Pick<
  ReturnType<typeof useDeckState>,
  | "index"
  | "activeNotesKey"
  | "scratchpadTables"
  | "setScratchpadTables"
  | "scratchpadTablesKey"
>) {
  const scratchpadTableKey = activeNotesKey ?? String(index + 1);
  const scratchpadTable = {
    ...defaultScratchpadTable,
    ...(scratchpadTables[scratchpadTableKey] ?? {}),
  };

  const setScratchpadTableDimension = (
    dimension: "rows" | "columns",
    value: number,
  ) => {
    const bounds = dimension === "rows" ? [1, 12] : [2, 8];
    const nextValue = Math.max(bounds[0], Math.min(bounds[1], Math.round(value)));
    setScratchpadTables((current) => {
      const next = {
        ...current,
        [scratchpadTableKey]: {
          ...defaultScratchpadTable,
          ...(current[scratchpadTableKey] ?? {}),
          [dimension]: nextValue,
        },
      };
      saveToStorage(scratchpadTablesKey, JSON.stringify(next));
      return next;
    });
  };

  const toggleScratchpadTable = () => {
    setScratchpadTables((current) => {
      const currentTable = {
        ...defaultScratchpadTable,
        ...(current[scratchpadTableKey] ?? {}),
      };
      const next = {
        ...current,
        [scratchpadTableKey]: {
          ...currentTable,
          visible: !currentTable.visible,
        },
      };
      saveToStorage(scratchpadTablesKey, JSON.stringify(next));
      return next;
    });
  };
  return {
    scratchpadTableKey,
    scratchpadTable,
    setScratchpadTableDimension,
    toggleScratchpadTable,
  };
}
