import { useEffect, useState } from "react";
import feedback from "../shared/course-feedback.json";
import { QrCode } from "../core/QrCode";

export const courseFeedbackMinutes = feedback.minutes;

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  return `${minutes}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

/**
 * Counts down to a deadline owned by the deck, so it survives closing the slide.
 * Clicking it restarts the full countdown.
 */
function FeedbackClock({
  deadline,
  onRestart,
}: {
  deadline: number;
  onRestart: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);
  // Capped so a restart between ticks never shows more than the full length.
  const remaining = Math.min(
    feedback.minutes * 60,
    Math.max(0, Math.ceil((deadline - now) / 1000)),
  );
  const finished = remaining === 0;
  return (
    <button
      type="button"
      className="course-feedback-clock"
      data-finished={finished}
      title={feedback.restartLabel}
      aria-label={`${finished ? feedback.finishedLabel : feedback.clockLabel} ${formatClock(remaining)}. ${feedback.restartLabel}`}
      onClick={onRestart}
    >
      <span>{finished ? feedback.finishedLabel : feedback.clockLabel}</span>
      <output aria-live="off">{formatClock(remaining)}</output>
    </button>
  );
}

/** A course-wide slide reached only by its hotkey; it never joins a deck's slides. */
export default function CourseFeedbackSlide({
  deadline,
  onRestartClock,
}: {
  deadline: number;
  onRestartClock: () => void;
}) {
  return (
    <article className="slide course-feedback-slide">
      <div className="course-feedback-copy">
        <p className="kicker">{feedback.kicker}</p>
        <h1>{feedback.title}</h1>
        <p className="course-feedback-body">{feedback.body}</p>
        <ol className="course-feedback-steps">
          {feedback.steps.map((step, index) => (
            <li key={step}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
        <a
          className="course-feedback-link"
          href={feedback.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {feedback.urlLabel}
        </a>
      </div>
      <div className="course-feedback-side">
        <figure className="course-feedback-qr">
          <QrCode value={feedback.url} label={`QR code for ${feedback.urlLabel}`} />
          <figcaption>{feedback.qrCaption}</figcaption>
        </figure>
        <FeedbackClock deadline={deadline} onRestart={onRestartClock} />
      </div>
      <footer className="slide-footer">
        {feedback.footer.map((item, index) => (
          <span key={item} className={index === 1 ? "footer-name" : undefined}>
            {item}
          </span>
        ))}
      </footer>
    </article>
  );
}
