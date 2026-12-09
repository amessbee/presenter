import { pathToFileURL } from "node:url";
import { join as coursePath } from "node:path";
const courseScriptUrl = pathToFileURL(
  coursePath(process.cwd(), "scripts", "sync-lectures.mjs"),
);
import { access, readFile, writeFile } from "node:fs/promises";
import { readLectureContent } from "./lib/lecture-content.mjs";
import { resolvePrintOptions } from "../app/presentation/core/printOptions.mjs";
import {
  includedSlideCount,
  resolveSlideIncludes,
} from "../app/presentation/core/slideIncludes.mjs";
import catalogData from "../app/presentation/mathematicians/catalog.mjs";
import { format } from "prettier";

const lecturesPath = new URL("../data/lectures.json", courseScriptUrl);
const lecturesRoot = new URL("../app/presentation/lectures/", courseScriptUrl);
const scheduledPath = new URL(
  "../app/presentation/lectures/scheduled-content.json",
  courseScriptUrl,
);
const detailsPath = new URL(
  "../app/presentation/lectures/scheduled-details.json",
  courseScriptUrl,
);
const registryPath = new URL(
  "../app/presentation/lectures/registry.generated.ts",
  courseScriptUrl,
);
const teamPath = new URL("../app/presentation/shared/team.json", courseScriptUrl);

const lectures = JSON.parse(await readFile(lecturesPath, "utf8"));
const hasScheduled = lectures.some((l) => l.deckSource === "outline");
const scheduledContent =
  hasScheduled && JSON.parse(await readFile(scheduledPath, "utf8"));
const scheduledDetails =
  hasScheduled && JSON.parse(await readFile(detailsPath, "utf8"));
const team = JSON.parse(await readFile(teamPath, "utf8"));
const course = JSON.parse(
  await readFile(new URL("../data/course.json", courseScriptUrl)),
);
const ids = new Set();
const deckIds = new Set();
const contentByLecture = new Map();
const baseSlideCounts = new Map();
const printOptionsByLecture = new Map();
const slideIncludesByLecture = new Map();
for (const lecture of lectures) {
  if (!/^\d{2}$/.test(lecture.id)) {
    throw new Error(`Lecture id must use two digits: ${lecture.id}.`);
  }
  if (ids.has(lecture.id)) throw new Error(`Duplicate lecture id: ${lecture.id}.`);
  ids.add(lecture.id);
  const deckId =
    lecture.deckId ??
    `${course.id}-${lecture.slug}-${lecture.deckSource === "outline" ? "outline-v2" : "v1"}`;
  if (deckIds.has(deckId)) throw new Error(`Duplicate deck id: ${deckId}.`);
  deckIds.add(deckId);
  if (lecture.deckSource === "outline") {
    if (!scheduledContent[lecture.id]) {
      throw new Error(`Lecture ${lecture.id} has no scheduled outline content.`);
    }
    if (!scheduledDetails[lecture.id]) {
      throw new Error(`Lecture ${lecture.id} has no scheduled detail content.`);
    }
  } else {
    await access(new URL(`${lecture.slug}/slides.tsx`, lecturesRoot));
    await access(new URL(`${lecture.slug}/content.json`, lecturesRoot));
  }
  const content =
    lecture.deckSource === "outline"
      ? scheduledContent[lecture.id]
      : await readLectureContent(new URL(`${lecture.slug}/`, lecturesRoot));
  const contentSlideCount =
    lecture.deckSource === "outline" ? 12 : content.slides?.length;
  if (!Number.isInteger(contentSlideCount) || contentSlideCount < 1) {
    throw new Error(`Lecture ${lecture.id} has no authored slides.`);
  }
  const teachingTeamSlideCount = lecture.includesTeachingTeam
    ? team.members.length * (lecture.teachingTeamSlidesPerMember ?? 1)
    : 0;
  contentByLecture.set(lecture.id, content);
  baseSlideCounts.set(lecture.id, contentSlideCount + teachingTeamSlideCount);
}

for (const lecture of lectures) {
  const content = contentByLecture.get(lecture.id);
  const baseSlideCount = baseSlideCounts.get(lecture.id);
  const spotlight = catalogData.spotlights.find(
    (person) => person.id === lecture.mathematicianId,
  );
  const slideIncludes = resolveSlideIncludes(lecture.slideIncludes, {
    targetId: lecture.id,
    targetSlideCount: baseSlideCount,
    sourceSlideCounts: baseSlideCounts,
  });
  const expectedSlideCount =
    baseSlideCount +
    includedSlideCount(slideIncludes) +
    (spotlight?.slides.length ?? 0);
  if (
    lecture.slideIncludes !== undefined &&
    expectedSlideCount !== lecture.slideCount
  ) {
    throw new Error(
      `Lecture ${lecture.id}: registry expects ${lecture.slideCount} slides; composition produces ${expectedSlideCount}.`,
    );
  }
  if (
    lecture.spotlightAfterSlide !== undefined &&
    (!Number.isInteger(lecture.spotlightAfterSlide) ||
      lecture.spotlightAfterSlide < 1 ||
      lecture.spotlightAfterSlide > baseSlideCount + includedSlideCount(slideIncludes))
  ) {
    throw new Error(
      `Lecture ${lecture.id}: spotlightAfterSlide must name a composed slide before the spotlight.`,
    );
  }
  slideIncludesByLecture.set(lecture.id, slideIncludes);
  try {
    printOptionsByLecture.set(
      lecture.id,
      resolvePrintOptions(content.printOptions, baseSlideCount),
    );
  } catch (error) {
    throw new Error(`Lecture ${lecture.id}: ${error.message}`);
  }
}

const customImports = lectures
  .filter((lecture) => lecture.deckSource !== "outline")
  .map((lecture) => `import * as lecture${lecture.id} from "./${lecture.slug}/slides";`)
  .join("\n");
const hasOutlines = lectures.some((lecture) => lecture.deckSource === "outline");
const imports = [
  'import { composeLectureDeck } from "../core/composeLectureDeck";',
  hasOutlines ? 'import { createScheduledDeck } from "./ScheduledLecture";' : "",
  customImports,
]
  .filter(Boolean)
  .join("\n");
const baseEntries = lectures
  .map((lecture) =>
    lecture.deckSource === "outline"
      ? `  "${lecture.id}": createScheduledDeck("${lecture.id}"),`
      : `  "${lecture.id}": {
    slides: lecture${lecture.id}.slides,
    renderSlide: lecture${lecture.id}.renderSlide,
  },`,
  )
  .join("\n");
const entries = lectures
  .map((lecture) => {
    const includes = slideIncludesByLecture
      .get(lecture.id)
      .map(
        (include) => `{
      source: baseLectureDecks[${JSON.stringify(include.lectureId)}],
      sourceId: ${JSON.stringify(include.lectureId)},
      sourceIndexes: ${JSON.stringify(include.sourceIndexes)},
      insertBeforeIndex: ${include.insertBeforeIndex},
      ${include.exampleLabel ? `exampleLabel: ${JSON.stringify(include.exampleLabel)},` : ""}
    }`,
      )
      .join(",\n");
    const deckVersion = lecture.deckSource === "outline" ? "outline-v2" : "v1";
    const defaultDeckId = `${course.id}-${lecture.slug}-${deckVersion}`;
    return `  "${lecture.id}": {
    deckId: ${JSON.stringify(lecture.deckId ?? defaultDeckId)},
    ...composeLectureDeck({
      primary: baseLectureDecks[${JSON.stringify(lecture.id)}],
      includes: [${includes}],
      printOptions: ${JSON.stringify(printOptionsByLecture.get(lecture.id))},
    }),${lecture.spotlightAfterSlide !== undefined ? `\n    spotlightInsertionIndex: ${lecture.spotlightAfterSlide},` : ""}
    mathematicianId: ${JSON.stringify(lecture.mathematicianId ?? null)},
  },`;
  })
  .join("\n");
const source = `// Generated by scripts/sync-lectures.mjs. Do not edit by hand.
${imports}

const baseLectureDecks = {
${baseEntries}
} as const;

export const lectureDecks = {
${entries}
} as const;

export type LectureDeckId = keyof typeof lectureDecks;
`;

await writeFile(
  registryPath,
  await format(source, { parser: "typescript", printWidth: 88 }),
);
console.log(`Prepared registry for ${lectures.length} lecture deck(s).`);
