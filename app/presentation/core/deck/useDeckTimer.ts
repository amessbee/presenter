import { useEffect } from "react";
import type { useDeckState } from "./useDeckState";

export function useDeckTimer({
  timerRunning,
  timerDeadlineRef,
  setTimerSeconds,
  setTimerRunning,
  timerSeconds,
  timerDurationSeconds,
  setTimerDurationSeconds,
  setTimerOpen,
}: Pick<
  ReturnType<typeof useDeckState>,
  | "timerRunning"
  | "timerDeadlineRef"
  | "setTimerSeconds"
  | "setTimerRunning"
  | "timerSeconds"
  | "timerDurationSeconds"
  | "setTimerDurationSeconds"
  | "setTimerOpen"
>) {
  useEffect(() => {
    if (!timerRunning || timerDeadlineRef.current === null) return;
    const updateTimer = () => {
      const deadline = timerDeadlineRef.current;
      if (deadline === null) return;
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimerSeconds(remaining);
      if (remaining === 0) {
        timerDeadlineRef.current = null;
        setTimerRunning(false);
      }
    };
    updateTimer();
    const timer = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(timer);
  }, [setTimerRunning, setTimerSeconds, timerDeadlineRef, timerRunning]);

  const startTimer = () => {
    const seconds = timerSeconds > 0 ? timerSeconds : timerDurationSeconds;
    setTimerSeconds(seconds);
    timerDeadlineRef.current = Date.now() + seconds * 1000;
    setTimerRunning(true);
  };

  const pauseTimer = () => {
    if (timerDeadlineRef.current !== null) {
      setTimerSeconds(
        Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000)),
      );
    }
    timerDeadlineRef.current = null;
    setTimerRunning(false);
  };

  const resetTimer = () => {
    timerDeadlineRef.current = null;
    setTimerRunning(false);
    setTimerSeconds(timerDurationSeconds);
  };

  const setTimerDuration = (minutes: number) => {
    const safeMinutes = Math.max(1, Math.min(180, Math.round(minutes) || 1));
    const seconds = safeMinutes * 60;
    timerDeadlineRef.current = null;
    setTimerRunning(false);
    setTimerDurationSeconds(seconds);
    setTimerSeconds(seconds);
  };

  const addFiveMinutes = () => {
    setTimerSeconds((value) => value + 5 * 60);
    if (timerDeadlineRef.current !== null) timerDeadlineRef.current += 5 * 60 * 1000;
  };

  const openAndStartTimer = () => {
    setTimerOpen(true);
    if (!timerRunning) startTimer();
  };
  return {
    startTimer,
    pauseTimer,
    resetTimer,
    setTimerDuration,
    addFiveMinutes,
    openAndStartTimer,
  };
}
