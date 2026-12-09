import { useCallback, useRef, useState } from "react";
import { courseFeedbackMinutes } from "../../layouts/CourseFeedbackSlide";

/**
 * The course feedback slide covers the deck without changing the current slide.
 * Opening it starts the countdown unless one is still running, so closing and
 * reopening the slide shows the same clock. Clicking the clock restarts it.
 */
export function useCourseFeedback() {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackDeadline, setFeedbackDeadline] = useState<number | null>(null);
  const feedbackOpenRef = useRef(false);

  const closeFeedback = useCallback(() => {
    feedbackOpenRef.current = false;
    setFeedbackOpen(false);
  }, []);

  const toggleFeedback = useCallback(() => {
    if (feedbackOpenRef.current) {
      closeFeedback();
      return;
    }
    const now = Date.now();
    setFeedbackDeadline((deadline) =>
      deadline !== null && deadline > now
        ? deadline
        : now + courseFeedbackMinutes * 60_000,
    );
    feedbackOpenRef.current = true;
    setFeedbackOpen(true);
  }, [closeFeedback]);

  const restartFeedbackClock = useCallback(() => {
    setFeedbackDeadline(Date.now() + courseFeedbackMinutes * 60_000);
  }, []);

  return {
    feedbackOpen,
    feedbackDeadline,
    toggleFeedback,
    closeFeedback,
    restartFeedbackClock,
  };
}
