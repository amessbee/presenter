/** Shared menu definitions and defaults for every presentation. */
export const globalPdfOptions = {
  exercisesOnlyForPdf: {
    label: "Exercises only",
    description: "Exports just the slides marked as exercises.",
    defaultChecked: false,
    shortcut: "7",
  },
  revealAnswersForPdf: {
    label: "Reveal exercise answers",
    description: "Shows solutions on exercise slides instead of hiding them.",
    defaultChecked: true,
    shortcut: "8",
  },
  excludeExercisesFromPdf: {
    label: "Exclude exercises",
    description: "Omits every exercise slide from the export.",
    defaultChecked: false,
    shortcut: "9",
  },
  includeBlankNotesInPdf: {
    label: "Include handwritten notes",
    description: "Adds each used blank notes canvas right after its slide.",
    defaultChecked: true,
    shortcut: "0",
  },
  includeUncheckedSlidesInPdf: {
    label: "Include unchecked slides",
    description:
      "Includes slides unchecked in the overview, within the other export filters.",
    defaultChecked: false,
    shortcut: "Shift+0",
  },
};

/** @type {readonly import("./types").ResolvedPrintExclusion[]} */
export const emptyPrintOptions = [];

/**
 * Validate authored JSON at build time; never silently trim an invalid range.
 * @param {import("./types").LecturePrintOptions | undefined} config
 * @param {number} slideCount Number of slides before optional spotlights.
 * @returns {import("./types").ResolvedPrintExclusion[]}
 */
export function resolvePrintOptions(config, slideCount) {
  if (config === undefined) return [];
  const fail = (message) => {
    throw new Error(`Invalid printOptions: ${message}`);
  };
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    fail("expected an object with an exclusions array.");
  }
  if (Object.keys(config).some((key) => key !== "exclusions")) {
    fail("unknown field; use exclusions.");
  }
  const options = config.exclusions === undefined ? [] : config.exclusions;
  if (!Array.isArray(options)) fail("exclusions must be an array.");
  const ids = new Set();
  const aliases = new Set();
  return options.map((option) => {
    if (!option || typeof option !== "object" || Array.isArray(option)) {
      fail("each exclusion must be an object.");
    }
    const allowed = [
      "id",
      "label",
      "description",
      "slides",
      "defaultExcluded",
      "legacyQueryParam",
    ];
    if (Object.keys(option).some((key) => !allowed.includes(key))) {
      fail(`unknown field in exclusion ${option.id ?? "(missing id)"}.`);
    }
    if (typeof option.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(option.id)) {
      fail("exclusion ids must use lowercase letters, digits, and hyphens.");
    }
    if (ids.has(option.id)) fail(`duplicate id ${option.id}.`);
    ids.add(option.id);
    if (typeof option.label !== "string" || !option.label.trim()) {
      fail(`${option.id} needs a label.`);
    }
    if (option.description !== undefined && typeof option.description !== "string") {
      fail(`${option.id}: description must be text.`);
    }
    if (
      option.defaultExcluded !== undefined &&
      typeof option.defaultExcluded !== "boolean"
    ) {
      fail(`${option.id}: defaultExcluded must be a boolean.`);
    }
    if (option.legacyQueryParam !== undefined) {
      const reserved = [
        "pdf",
        "from",
        "to",
        "exclude",
        "include",
        "exercises",
        "solved",
        "excludeExercises",
        "includeBlankNotes",
        "includeUncheckedSlides",
        "mathematician",
        "spotlight",
      ];
      if (
        typeof option.legacyQueryParam !== "string" ||
        !/^[a-z][a-zA-Z0-9]*$/.test(option.legacyQueryParam) ||
        reserved.includes(option.legacyQueryParam) ||
        aliases.has(option.legacyQueryParam)
      ) {
        fail(
          `${option.id}: legacyQueryParam must be unique and must not override a shared option.`,
        );
      }
      aliases.add(option.legacyQueryParam);
    }
    if (!Array.isArray(option.slides) || option.slides.length === 0) {
      fail(`${option.id} needs at least one slide number or range.`);
    }
    const indexes = new Set();
    for (const selection of option.slides) {
      const from = typeof selection === "number" ? selection : selection?.from;
      const to = typeof selection === "number" ? selection : selection?.to;
      if (
        typeof selection === "object" &&
        selection &&
        Object.keys(selection).some((key) => !["from", "to"].includes(key))
      ) {
        fail(`${option.id}: ranges accept only from and to.`);
      }
      if (
        !Number.isInteger(from) ||
        !Number.isInteger(to) ||
        from < 1 ||
        to < from ||
        to > slideCount
      ) {
        fail(
          `${option.id}: slide selections must be integers within 1-${slideCount}, with from <= to.`,
        );
      }
      for (let number = from; number <= to; number++) indexes.add(number - 1);
    }
    return {
      id: option.id,
      label: option.label,
      description: option.description ?? "",
      slideIndexes: [...indexes].sort((a, b) => a - b),
      defaultExcluded: option.defaultExcluded ?? false,
      ...(option.legacyQueryParam ? { legacyQueryParam: option.legacyQueryParam } : {}),
    };
  });
}

/**
 * Keep lecture-local targets attached to their slides after a supplement is inserted.
 * @param {readonly import("./types").ResolvedPrintExclusion[]} options
 * @param {(index: number) => number} mapIndex
 * @returns {import("./types").ResolvedPrintExclusion[]}
 */
export function remapPrintOptions(options, mapIndex) {
  return options.map((option) => ({
    ...option,
    slideIndexes: option.slideIndexes.map(mapIndex),
  }));
}

/**
 * Explicit include wins over exclude; unknown ids cannot target arbitrary slides.
 * @param {readonly import("./types").ResolvedPrintExclusion[]} options
 * @param {URLSearchParams} search
 * @returns {Record<string, boolean>}
 */
export function readPrintExclusions(options, search) {
  const ids = (key) =>
    new Set(
      search.getAll(key).flatMap((value) => value.split(",").map((id) => id.trim())),
    );
  const excluded = ids("exclude");
  const included = ids("include");
  return Object.fromEntries(
    options.map((option) => {
      const legacy = option.legacyQueryParam
        ? search.get(option.legacyQueryParam)
        : null;
      return [
        option.id,
        included.has(option.id)
          ? false
          : excluded.has(option.id)
            ? true
            : legacy === "1"
              ? true
              : legacy === "0"
                ? false
                : option.defaultExcluded,
      ];
    }),
  );
}

/**
 * Multiple enabled exclusions combine as a union, including overlapping ranges.
 * @param {readonly import("./types").ResolvedPrintExclusion[]} options
 * @param {Record<string, boolean>} overrides
 * @returns {Set<number>}
 */
export function getPrintExcludedIndexes(options, overrides) {
  return new Set(
    options.flatMap((option) =>
      isPrintOptionExcluded(option, overrides) ? option.slideIndexes : [],
    ),
  );
}

/**
 * A valid id such as "constructor" must not inherit a value from Object.prototype.
 * @param {import("./types").ResolvedPrintExclusion} option
 * @param {Record<string, boolean>} overrides
 */
export function isPrintOptionExcluded(option, overrides) {
  return Object.hasOwn(overrides, option.id)
    ? overrides[option.id]
    : option.defaultExcluded;
}
