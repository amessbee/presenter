"use client";

import { useContext, useState } from "react";
import { AnimationPrintContext } from "./AnimationPrintContext";

export type YouTubeContent = {
  id: string;
  title: string;
  invertLabel: string;
  restoreLabel: string;
  slidesLabel: string;
  openLabel: string;
  help: string;
};

/** Native iframe controls own video keys; the deck owns keys outside this region. */
export default function YouTubePlayer({ video }: { video: YouTubeContent }) {
  const printFrame = useContext(AnimationPrintContext);
  const [inverted, setInverted] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${video.id}`;
  const link = (
    <a href={watchUrl} target="_blank" rel="noopener noreferrer">
      {video.openLabel}
    </a>
  );
  if (printFrame)
    return (
      <div className="youtube-print-summary">
        <p>{video.title}</p>
        {link}
        <p>{watchUrl}</p>
      </div>
    );
  return (
    <div className="youtube-player" data-slide-interactive>
      <iframe
        className={inverted ? "youtube-inverted" : undefined}
        src={`https://www.youtube.com/embed/${video.id}?controls=1&disablekb=0&playsinline=1&rel=0`}
        title={video.title}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <div className="youtube-controls">
        <button
          type="button"
          aria-pressed={inverted}
          onClick={() => setInverted((value) => !value)}
        >
          {inverted ? video.restoreLabel : video.invertLabel}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget
              .closest(".presentation-shell")
              ?.querySelector<HTMLButtonElement>(
                '.controls button[aria-label="Next slide"]',
              )
              ?.focus();
          }}
        >
          {video.slidesLabel}
        </button>
        {link}
      </div>
      <p className="youtube-help">{video.help}</p>
    </div>
  );
}
