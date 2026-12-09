/**
 * Turn the human-facing, one-based selections in data/lectures.json into the
 * zero-based indexes used by the generated registry.
 *
 * @param {unknown} config
 * @param {{
 *   targetId: string;
 *   targetSlideCount: number;
 *   sourceSlideCounts: ReadonlyMap<string, number>;
 * }} context
 */
export function resolveSlideIncludes(
  config,
  { targetId, targetSlideCount, sourceSlideCounts },
) {
  if (config === undefined) return [];
  const fail = (message) => {
    throw new Error(`Lecture ${targetId}: invalid slideIncludes: ${message}`);
  };
  if (!Array.isArray(config)) fail("expected an array.");

  const includedSlides = new Set();
  return config.map((include, includeIndex) => {
    const label = `entry ${includeIndex + 1}`;
    if (!include || typeof include !== "object" || Array.isArray(include)) {
      fail(`${label} must be an object.`);
    }
    const allowed = ["lectureId", "slides", "insertBefore", "exampleLabel"];
    if (Object.keys(include).some((key) => !allowed.includes(key))) {
      fail(`${label} has an unknown field.`);
    }
    if (
      include.exampleLabel !== undefined &&
      (typeof include.exampleLabel !== "string" || !include.exampleLabel.trim())
    ) {
      fail(`${label} exampleLabel must be a non-empty string.`);
    }
    if (typeof include.lectureId !== "string" || !/^\d{2}$/.test(include.lectureId)) {
      fail(`${label} needs a two-digit lectureId.`);
    }
    if (include.lectureId === targetId) {
      fail(`${label} cannot include slides from its own lecture.`);
    }
    const sourceSlideCount = sourceSlideCounts.get(include.lectureId);
    if (sourceSlideCount === undefined) {
      fail(`${label} references unknown Lecture ${include.lectureId}.`);
    }
    if (
      !Number.isInteger(include.insertBefore) ||
      include.insertBefore < 1 ||
      include.insertBefore > targetSlideCount + 1
    ) {
      fail(
        `${label} insertBefore must be an integer within 1-${targetSlideCount + 1}.`,
      );
    }
    if (!Array.isArray(include.slides) || include.slides.length === 0) {
      fail(`${label} needs at least one slide number or range.`);
    }

    const sourceIndexes = [];
    const entrySlides = new Set();
    for (const selection of include.slides) {
      const isRange =
        selection !== null &&
        typeof selection === "object" &&
        !Array.isArray(selection);
      if (
        isRange &&
        Object.keys(selection).some((key) => !["from", "to"].includes(key))
      ) {
        fail(`${label} ranges accept only from and to.`);
      }
      const from = typeof selection === "number" ? selection : selection?.from;
      const to = typeof selection === "number" ? selection : selection?.to;
      if (
        !Number.isInteger(from) ||
        !Number.isInteger(to) ||
        from < 1 ||
        to < from ||
        to > sourceSlideCount
      ) {
        fail(
          `${label} selections must be integers within Lecture ${include.lectureId}'s slides 1-${sourceSlideCount}, with from <= to.`,
        );
      }
      for (let number = from; number <= to; number++) {
        const sourceIndex = number - 1;
        if (entrySlides.has(sourceIndex)) {
          fail(`${label} selects Lecture ${include.lectureId} slide ${number} twice.`);
        }
        const identity = `${include.lectureId}:${sourceIndex}`;
        if (includedSlides.has(identity)) {
          fail(
            `${label} repeats Lecture ${include.lectureId} slide ${number} from another entry.`,
          );
        }
        entrySlides.add(sourceIndex);
        includedSlides.add(identity);
        sourceIndexes.push(sourceIndex);
      }
    }

    return {
      lectureId: include.lectureId,
      sourceIndexes,
      insertBeforeIndex: include.insertBefore - 1,
      ...(include.exampleLabel !== undefined
        ? { exampleLabel: include.exampleLabel.trim() }
        : {}),
    };
  });
}

/** @param {readonly { sourceIndexes: readonly number[] }[]} includes */
export function includedSlideCount(includes) {
  return includes.reduce((total, include) => total + include.sourceIndexes.length, 0);
}
