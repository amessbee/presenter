import { useContext } from "react";
import { AnimationPrintContext } from "./AnimationPrintContext";
import type { SlideMeta } from "./types";

/** The textbook reference in force at a slide: its own, or the nearest earlier one. */
export function bookRefAt(slides: readonly SlideMeta[], index: number) {
  for (let i = index; i >= 0; i--) {
    const bookRef = slides[i]?.bookRef;
    if (bookRef !== undefined) return bookRef || undefined;
  }
}

/** Inherit the URL only from the slide that supplied the current reference. */
export function bookRefHrefAt(slides: readonly SlideMeta[], index: number) {
  for (let i = index; i >= 0; i--) {
    const slide = slides[i];
    if (slide?.bookRef !== undefined) {
      return slide.bookRef ? slide.bookRefHref : undefined;
    }
  }
}

/** Lecture label with the current textbook reference, instructor, and number. */
export function SlideFooter({
  label,
  instructor,
  number,
  bookRef,
  bookRefHref,
  readingRefs,
}: {
  label: string;
  instructor: string;
  number: number;
  bookRef?: string;
  bookRefHref?: string;
  readingRefs?: SlideMeta["readingRefs"];
}) {
  return (
    <footer className="slide-footer">
      <span>
        {label}
        {bookRef && (
          <>
            {" · "}
            {bookRefHref ? (
              <a href={bookRefHref} target="_blank" rel="noopener noreferrer">
                {bookRef}
              </a>
            ) : (
              bookRef
            )}
          </>
        )}
        {readingRefs?.map((reference) => (
          <span className="slide-footer-reference" key={reference.href}>
            <a href={reference.href} target="_blank" rel="noopener noreferrer">
              {reference.label}
            </a>
          </span>
        ))}
      </span>
      <span className="footer-name">{instructor}</span>
      <span>
        <SlideNumber number={number} />
      </span>
    </footer>
  );
}

/** Keep source slide numbers stable while distinguishing PDF snapshots. */
export function SlideNumber({ number }: { number: number }) {
  const page = useContext(AnimationPrintContext);
  return (
    <>
      {number}
      {page && page.count > 1 ? ` · ${page.index + 1}/${page.count}` : ""}
    </>
  );
}
