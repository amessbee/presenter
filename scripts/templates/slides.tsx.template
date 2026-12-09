import content from "./content.json";
import course from "../../../../data/course.json";
import {
  SlideFooter,
  bookRefAt,
  bookRefHrefAt,
  renderStructuredSlide,
  type StructuredSlide,
  type SlideRendererProps,
} from "../../authoring";

export const slides = content.slides as StructuredSlide[];
export function renderSlide({ index, number = index + 1 }: SlideRendererProps) {
  return renderStructuredSlide(
    slides[index],
    number,
    <SlideFooter
      label={course.title}
      instructor={course.instructor}
      number={number}
      bookRef={bookRefAt(slides, index)}
      bookRefHref={bookRefHrefAt(slides, index)}
    />,
  );
}
