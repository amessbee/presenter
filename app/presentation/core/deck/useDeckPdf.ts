import { useEffect, useState } from "react";
import { editableTextNodes, type PdfRange } from "./deckShared";
import { loadPrintFonts } from "./loadPrintFonts";
import type { useDeckState } from "./useDeckState";
import type { getDeckSlides } from "./getDeckSlides";

export function useDeckPdf({
  printMode,
  setPdfReady,
  printDeckRef,
  editsRef,
  automatedPdfRef,
  setPrintMode,
  editsVersion,
  pdfExclusions,
  printOptions,
  exercisesOnlyForPdf,
  excludeExercisesFromPdf,
  includeBlankNotesInPdf,
  includeUncheckedSlidesInPdf,
  annotations,
  scratchpadTables,
  pdfRange,
  revealAnswersForPdf,
  slides,
  setPdfRange,
  printableSlideIndexes,
  printableNotesPages,
  setPdfPanelOpen,
}: Pick<
  ReturnType<typeof useDeckState> & ReturnType<typeof getDeckSlides>,
  | "printMode"
  | "setPdfReady"
  | "printDeckRef"
  | "editsRef"
  | "automatedPdfRef"
  | "setPrintMode"
  | "editsVersion"
  | "pdfExclusions"
  | "printOptions"
  | "exercisesOnlyForPdf"
  | "excludeExercisesFromPdf"
  | "includeBlankNotesInPdf"
  | "includeUncheckedSlidesInPdf"
  | "annotations"
  | "scratchpadTables"
  | "pdfRange"
  | "revealAnswersForPdf"
  | "slides"
  | "setPdfRange"
  | "printableSlideIndexes"
  | "printableNotesPages"
  | "setPdfPanelOpen"
>) {
  const printableSelection = `${printableSlideIndexes.join(",")};${printableNotesPages.map((page) => page.key).join(",")}`;
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (!printMode) return;
    let cancelled = false;
    let afterPrint: (() => void) | undefined;

    const prepare = async () => {
      setPdfReady(false);
      setPdfError(null);
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => resolve()),
        );
      });
      const root = printDeckRef.current;
      if (!root || cancelled) return;
      root
        .querySelectorAll<HTMLElement>(".print-slide:not(.print-notes-page)")
        .forEach((slide, slideIndex) => {
          const sourceIndex = Number(slide.dataset.sourceIndex ?? slideIndex);
          const saved = editsRef.current[String(sourceIndex + 1)] ?? {};
          editableTextNodes(slide).forEach((node, position) => {
            if (saved[String(position)] !== undefined) {
              node.innerHTML = saved[String(position)];
            }
          });
        });
      await loadPrintFonts(root);
      await Promise.all(
        Array.from(root.querySelectorAll("img")).map((image) =>
          image.decode().catch(() => undefined),
        ),
      );
      // Give the browser a rendering turn after font decoding and image layout.
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => resolve()),
        );
      });
      if (cancelled) return;
      setPdfReady(true);
      if (automatedPdfRef.current) return;
      afterPrint = () => setPrintMode(false);
      window.addEventListener("afterprint", afterPrint, { once: true });
      window.print();
    };

    void prepare().catch((error: unknown) => {
      if (cancelled) return;
      console.error("PDF preparation failed", error);
      setPdfError(
        "PDF export stopped because some fonts could not be loaded. Reload the page and try again.",
      );
    });
    return () => {
      cancelled = true;
      if (afterPrint) window.removeEventListener("afterprint", afterPrint);
    };
  }, [
    automatedPdfRef,
    editsRef,
    editsVersion,
    pdfExclusions,
    printOptions,
    exercisesOnlyForPdf,
    excludeExercisesFromPdf,
    includeBlankNotesInPdf,
    includeUncheckedSlidesInPdf,
    annotations,
    scratchpadTables,
    pdfRange.from,
    pdfRange.to,
    printDeckRef,
    printMode,
    printableSelection,
    revealAnswersForPdf,
    setPdfReady,
    setPrintMode,
  ]);

  const clampPdfSlide = (value: number) =>
    Math.max(1, Math.min(slides.length, Math.round(value) || 1));

  const updatePdfRange = (edge: keyof PdfRange, value: number) => {
    const slideNumber = clampPdfSlide(value);
    setPdfRange((current) =>
      edge === "from"
        ? { from: slideNumber, to: Math.max(slideNumber, current.to) }
        : { from: Math.min(current.from, slideNumber), to: slideNumber },
    );
  };

  const beginPdfExport = () => {
    if (printableSlideIndexes.length === 0) return;
    automatedPdfRef.current = false;
    setPdfPanelOpen(false);
    setPrintMode(true);
  };
  return { clampPdfSlide, updatePdfRange, beginPdfExport, pdfError };
}
