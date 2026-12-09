/** @typedef {import("./AnimationPrintContext").AnimationDefinition} Animation */
/** One static final image is enough for decorative or legacy motion.
 * @type {Animation["pdf"]} */
export const finalAnimationPdf = {
  count: 1,
  frames: [{ id: "final", final: true }],
};

/** Validate authored plans; never silently export an incomplete animation.
 * @param {readonly Animation[]} animations */
export function animationPrintPages(animations = []) {
  const ids = new Set();
  for (const animation of animations) {
    if (!animation.id || ids.has(animation.id)) {
      throw new Error("Print animations need unique, nonempty IDs within a slide.");
    }
    ids.add(animation.id);
    if (animation.loop !== undefined && typeof animation.loop !== "boolean") {
      throw new Error(`Animation ${animation.id}: loop must be a boolean.`);
    }
    if (
      animation.loop === false &&
      (!Number.isFinite(animation.durationMs) || animation.durationMs <= 0)
    ) {
      throw new Error(
        `Animation ${animation.id}: non-looping playback needs a duration.`,
      );
    }
    const { count, frames } = animation.pdf ?? {};
    if (!Number.isInteger(count) || count < 1 || frames?.length !== count) {
      throw new Error(`Animation ${animation.id}: PDF count must match its frames.`);
    }
    const frameIds = new Set();
    for (const frame of frames) {
      const timed = Number.isFinite(frame.atMs) && frame.atMs >= 0;
      const final = frame.final === true;
      const state =
        frame.state !== null &&
        typeof frame.state === "object" &&
        !Array.isArray(frame.state) &&
        Object.keys(frame.state).length > 0 &&
        Object.values(frame.state).every(Number.isFinite);
      if (
        !frame.id ||
        frameIds.has(frame.id) ||
        Number(timed) + Number(final) + Number(state) !== 1 ||
        (frame.atMs !== undefined && !timed) ||
        (frame.state !== undefined && !state)
      ) {
        throw new Error(`Animation ${animation.id}: invalid PDF frame ${frame.id}.`);
      }
      if (
        timed &&
        Number.isFinite(animation.durationMs) &&
        frame.atMs >= animation.durationMs
      ) {
        throw new Error(`Animation ${animation.id}: PDF frame exceeds its cycle.`);
      }
      frameIds.add(frame.id);
    }
  }
  // Multiple objects advance together. Shorter plans hold their last snapshot.
  const count = Math.max(1, ...animations.map((animation) => animation.pdf.count));
  return Array.from({ length: count }, (_, index) => ({
    index,
    count,
    frames: Object.fromEntries(
      animations.map((animation) => [
        animation.id,
        animation.pdf.frames[Math.min(index, animation.pdf.count - 1)],
      ]),
    ),
  }));
}
