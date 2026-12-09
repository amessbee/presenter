import { scratchpadAnnotationPrefix } from "./deckShared";
import type { ScratchpadTables, SlideAnnotations } from "./deckShared";
import { validNotesKey } from "./useNotesPages";

export type NotesPage = {
  key: string;
  sourceIndex: number;
  number: number;
  selected: boolean;
  used: boolean;
};
export type PresentationPage = { index: number; notesKey: string | null };

export function collectNotesPages(
  pages: Record<string, boolean>,
  order: readonly string[],
  annotations: SlideAnnotations,
  tables: ScratchpadTables,
  slideCount: number,
): NotesPage[] {
  const prefix = `${scratchpadAnnotationPrefix}-`;
  const keys = new Set([
    ...order,
    ...Object.keys(pages),
    ...Object.keys(annotations)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length)),
    ...Object.keys(tables).filter((key) => tables[key]?.visible),
  ]);
  const counts = new Map<number, number>();
  return [...keys]
    .filter((key) => validNotesKey.test(key))
    .map((key) => {
      const sourceIndex = Number(key.split(".")[0]) - 1;
      return {
        key,
        sourceIndex,
        selected: pages[key] !== false,
        used: Boolean(
          annotations[`${prefix}${key}`]?.some((stroke) => stroke.points.length > 0) ||
            tables[key]?.visible,
        ),
      };
    })
    .filter((page) => page.sourceIndex < slideCount && (page.key in pages || page.used))
    .map((page) => {
      const number = (counts.get(page.sourceIndex) ?? 0) + 1;
      counts.set(page.sourceIndex, number);
      return { ...page, number };
    });
}

/** One ordered sequence drives forward and backward movement, including notes. */
export function presentationPageOrder(
  indexes: readonly number[],
  notes: readonly NotesPage[],
) {
  return indexes.flatMap((index): PresentationPage[] => [
    { index, notesKey: null },
    ...notes
      .filter((page) => page.sourceIndex === index)
      .map((page) => ({ index, notesKey: page.key })),
  ]);
}
