import PresentationTimer from "../PresentationTimer";
import type { DeckController } from "./useDeckController";

type Props = Pick<
  DeckController,
  | "timerDurationSeconds"
  | "timerOpen"
  | "timerSeconds"
  | "timerRunning"
  | "addFiveMinutes"
  | "setTimerOpen"
  | "setTimerDuration"
  | "pauseTimer"
  | "resetTimer"
  | "startTimer"
>;

export function DeckTimer({
  timerDurationSeconds,
  timerOpen,
  timerSeconds,
  timerRunning,
  addFiveMinutes,
  setTimerOpen,
  setTimerDuration,
  pauseTimer,
  resetTimer,
  startTimer,
}: Props) {
  return (
    <>
      <PresentationTimer
        durationSeconds={timerDurationSeconds}
        open={timerOpen}
        remainingSeconds={timerSeconds}
        running={timerRunning}
        onAddFiveMinutes={addFiveMinutes}
        onClose={() => setTimerOpen(false)}
        onDurationChange={setTimerDuration}
        onPause={pauseTimer}
        onReset={resetTimer}
        onStart={startTimer}
      />
    </>
  );
}
