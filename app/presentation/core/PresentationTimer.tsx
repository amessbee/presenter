"use client";

import { keyShortcut } from "./keyboardShortcuts";

const timerPresets = [5, 10, 15, 20];

function formatTime(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

type PresentationTimerProps = {
  durationSeconds: number;
  open: boolean;
  remainingSeconds: number;
  running: boolean;
  onAddFiveMinutes: () => void;
  onClose: () => void;
  onDurationChange: (minutes: number) => void;
  onPause: () => void;
  onReset: () => void;
  onStart: () => void;
};

export default function PresentationTimer({
  durationSeconds,
  open,
  remainingSeconds,
  running,
  onAddFiveMinutes,
  onClose,
  onDurationChange,
  onPause,
  onReset,
  onStart,
}: PresentationTimerProps) {
  if (!open) return null;

  const isFinished = remainingSeconds === 0;
  const durationMinutes = durationSeconds / 60;

  return (
    <aside
      className={`presentation-timer ${isFinished ? "finished" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Presentation timer"
    >
      <div className="timer-bubbles" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      <button
        className="presentation-timer-close"
        onClick={onClose}
        aria-label="Close timer"
        {...keyShortcut("Escape C", "Close timer; countdown continues")}
      >
        ×
      </button>

      <div className="presentation-timer-content">
        <p className="presentation-timer-kicker">CLASS TIMER</p>
        <h2 aria-live="polite">
          {isFinished ? "Time's up!" : running ? "Time remaining" : "Timer paused"}
        </h2>

        <output className="presentation-timer-clock" aria-live="off">
          {formatTime(remainingSeconds)}
        </output>

        <div className="presentation-timer-presets" aria-label="Timer duration">
          {timerPresets.map((minutes, index) => (
            <button
              key={minutes}
              {...keyShortcut(String(index + 1), `Set timer to ${minutes} minutes`)}
              className={durationMinutes === minutes ? "selected" : ""}
              onClick={() => onDurationChange(minutes)}
              disabled={running}
            >
              {minutes} min
            </button>
          ))}
          <label>
            <span>Minutes</span>
            <input
              aria-label="Timer minutes"
              {...keyShortcut("M", "Focus timer minutes")}
              type="number"
              min="1"
              max="180"
              step="1"
              value={durationMinutes}
              disabled={running}
              onChange={(event) => onDurationChange(Number(event.target.value))}
            />
          </label>
        </div>

        <div className="presentation-timer-actions">
          <button
            className="primary"
            {...keyShortcut("Space", running ? "Pause timer" : "Resume timer")}
            onClick={running ? onPause : onStart}
          >
            {running ? "Pause" : isFinished ? "Start again" : "Resume"}
          </button>
          <button
            {...keyShortcut("+ =", "Add five minutes")}
            onClick={onAddFiveMinutes}
          >
            + 5 minutes
          </button>
          <button {...keyShortcut("0", "Reset timer")} onClick={onReset}>
            Reset
          </button>
        </div>
        <p className="presentation-timer-hint">
          Close this view at any time - the countdown keeps running.
        </p>
      </div>
    </aside>
  );
}
