import type { ReactNode } from "react";
import type { SlideMeta } from "../core/types";
import { MathText } from "../core/MathText";
import YouTubePlayer, { type YouTubeContent } from "../core/YouTubePlayer";
import "./youtube-slide.css";

export type YouTubeSlideContent = SlideMeta & {
  kicker?: string;
  video: YouTubeContent;
};

export default function YouTubeSlide({
  slide,
  footer,
}: {
  slide: YouTubeSlideContent;
  footer: ReactNode;
}) {
  return (
    <article className="slide youtube-slide">
      <header className="slide-header">
        <p className="kicker">{slide.kicker}</p>
        <h1>
          <MathText>{slide.title}</MathText>
        </h1>
      </header>
      <div className="youtube-slide-body">
        <YouTubePlayer video={slide.video} />
      </div>
      {footer}
    </article>
  );
}
