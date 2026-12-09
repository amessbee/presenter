import { useCallback, useEffect, useState } from "react";
import { saveToStorage } from "./safeStorage";

export const validNotesKey = /^[1-9]\d*(?:\.[a-zA-Z0-9-]+)?$/;
type NotesState = { pages: Record<string, boolean>; order: string[] };

/** First-page keys preserve existing ink; additional pages get independent IDs. */
export function useNotesPages(deckId: string) {
  const storageKey = `${deckId}-notes-pages-v1`;
  const [state, setState] = useState<NotesState>({ pages: {}, order: [] });

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}");
        const pages = Object.fromEntries(
          Object.entries(saved?.pages ?? saved ?? {}).filter(
            ([key, value]) => validNotesKey.test(key) && typeof value === "boolean",
          ),
        ) as Record<string, boolean>;
        const order: string[] = Array.isArray(saved?.order)
          ? saved.order.filter(
              (key: unknown) => typeof key === "string" && key in pages,
            )
          : [];
        setState({ pages, order: [...new Set([...order, ...Object.keys(pages)])] });
      } catch {
        setState({ pages: {}, order: [] });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [storageKey]);

  const updateNotesPages = useCallback(
    (keys: readonly string[], selected?: boolean, afterKey?: string | null) => {
      setState((current) => {
        const pages = { ...current.pages };
        const order = [...current.order];
        // Older saved drawings may have a page without explicit page metadata.
        if (afterKey && !order.includes(afterKey)) {
          pages[afterKey] = current.pages[afterKey] ?? true;
          order.push(afterKey);
        }
        for (const key of keys) {
          pages[key] = selected ?? current.pages[key] ?? true;
          if (!order.includes(key)) {
            const after = afterKey ? order.indexOf(afterKey) : -1;
            if (after >= 0) order.splice(after + 1, 0, key);
            else if (afterKey === null) order.unshift(key);
            else order.push(key);
          }
        }
        const next = { pages, order };
        saveToStorage(storageKey, JSON.stringify(next));
        return next;
      });
    },
    [storageKey],
  );
  return { notesPages: state.pages, notesPageOrder: state.order, updateNotesPages };
}
