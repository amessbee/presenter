import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const courseScriptUrl = pathToFileURL(resolve("scripts/lecture-check.mjs"));
import { animationPrintPages } from "../app/presentation/core/animationPrint.mjs";
import { readSourceTree } from "./lib/read-source-tree.mjs";
import { readLectureContent } from "./lib/lecture-content.mjs";
import catalogData from "../app/presentation/mathematicians/catalog.mjs";
import { access, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolvePrintOptions } from "../app/presentation/core/printOptions.mjs";
import {
  includedSlideCount,
  resolveSlideIncludes,
} from "../app/presentation/core/slideIncludes.mjs";

const rawNumber = process.argv[2]?.trim() ?? "01";
const id = rawNumber.replace(/^lecture-/, "").padStart(2, "0");
const lectures = JSON.parse(
  await readFile(new URL("../data/lectures.json", courseScriptUrl), "utf8"),
);
const lecture = lectures.find((item) => item.id === id);
if (!lecture) throw new Error(`Lecture ${id} is not registered.`);
const team = JSON.parse(
  await readFile(
    new URL("../app/presentation/shared/team.json", courseScriptUrl),
    "utf8",
  ),
);
const baseSlideCounts = new Map(
  await Promise.all(
    lectures.map(async (item) => {
      const authoredSlideCount =
        item.deckSource === "outline"
          ? 12
          : (
              await readLectureContent(
                new URL(`../app/presentation/lectures/${item.slug}/`, courseScriptUrl),
              )
            ).slides.length;
      const teachingTeamSlideCount = item.includesTeachingTeam
        ? team.members.length * (item.teachingTeamSlidesPerMember ?? 1)
        : 0;
      return [item.id, authoredSlideCount + teachingTeamSlideCount];
    }),
  ),
);
const mathematicianCatalog = catalogData.spotlights;
const mathematician = lecture.mathematicianId
  ? mathematicianCatalog.find((item) => item.id === lecture.mathematicianId)
  : null;
if (lecture.mathematicianId && !mathematician) {
  throw new Error(
    `Lecture ${id} names unknown mathematician ${lecture.mathematicianId}.`,
  );
}
let contentText;
let slidesSource;
let contentSlideCount;
let printOptions;
if (lecture.deckSource === "outline") {
  contentText = await readFile(
    new URL("../app/presentation/lectures/scheduled-content.json", courseScriptUrl),
    "utf8",
  );
  const scheduled = JSON.parse(contentText)[id];
  if (!scheduled) throw new Error(`Lecture ${id} has no scheduled content.`);
  printOptions = scheduled.printOptions;
  for (const field of [
    "focus",
    "hook",
    "definition",
    "formula",
    "example",
    "activity",
    "takeaway",
  ]) {
    if (!scheduled[field]?.trim()) {
      throw new Error(`Lecture ${id} outline is missing ${field}.`);
    }
  }
  if (!Array.isArray(scheduled.keyIdeas) || scheduled.keyIdeas.length < 2) {
    throw new Error(`Lecture ${id} outline needs at least two key ideas.`);
  }
  const detailText = await readFile(
    new URL("../app/presentation/lectures/scheduled-details.json", courseScriptUrl),
    "utf8",
  );
  const details = JSON.parse(detailText)[id];
  if (!details) throw new Error(`Lecture ${id} has no scheduled details.`);
  for (const field of [
    "outcomes",
    "vocabulary",
    "method",
    "workedSteps",
    "activitySteps",
  ]) {
    if (!Array.isArray(details[field]) || details[field].length < 3) {
      throw new Error(`Lecture ${id} needs at least three ${field}.`);
    }
  }
  for (const field of ["pitfall", "correction", "check", "checkAnswer", "bridge"]) {
    if (!details[field]?.trim()) {
      throw new Error(`Lecture ${id} details are missing ${field}.`);
    }
  }
  contentText = `${contentText}\n${detailText}`;
  slidesSource = await readFile(
    new URL("../app/presentation/lectures/ScheduledLecture.tsx", courseScriptUrl),
    "utf8",
  );
  contentSlideCount = 12;
} else {
  const lectureRoot = new URL(
    `../app/presentation/lectures/${lecture.slug}/`,
    courseScriptUrl,
  );
  const content = await readLectureContent(lectureRoot);
  printOptions = content.printOptions;
  contentText = JSON.stringify(content);
  slidesSource = await readSourceTree(new URL("slides.tsx", lectureRoot));
  if (!Array.isArray(content.slides) || content.slides.length === 0) {
    throw new Error("content.json must contain a non-empty slides array.");
  }
  const exerciseIds = new Set();
  const slideImages = new Map();
  for (const [index, slide] of content.slides.entries()) {
    animationPrintPages(slide.animations);
    for (const field of ["title", "timing", "note"]) {
      if (!slide[field]?.trim()) {
        throw new Error(`Slide ${index + 1} is missing ${field}.`);
      }
    }
    const sectionNeedsImage =
      content.uniqueSectionImages &&
      ["hero", "divider", "mathematician"].includes(slide.layout);
    if (sectionNeedsImage || (content.uniqueSlideImages && slide.image)) {
      if (!slide.image?.startsWith("/lectures/")) {
        throw new Error(`Slide ${index + 1} needs its own local artwork.`);
      }
      const bytes = await readFile(new URL(`../public${slide.image}`, courseScriptUrl));
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (slideImages.has(hash)) {
        throw new Error(
          `Slides ${slideImages.get(hash)} and ${index + 1} reuse artwork.`,
        );
      }
      slideImages.set(hash, index + 1);
    }
    if (slide.kind === "exercise" || slide.kind === "activity") {
      if (!slide.exerciseId?.trim()) {
        throw new Error(
          `${slide.kind === "exercise" ? "Exercise" : "Activity"} slide ${index + 1} is missing exerciseId.`,
        );
      }
      if (exerciseIds.has(slide.exerciseId)) {
        throw new Error(`Duplicate exerciseId: ${slide.exerciseId}.`);
      }
      exerciseIds.add(slide.exerciseId);
    } else if (slide.exerciseId) {
      throw new Error(
        `Slide ${index + 1} has exerciseId but is not marked as an exercise or activity.`,
      );
    }
  }
  contentSlideCount = content.slides.length;
}
const baseSlideCount =
  contentSlideCount +
  (lecture.includesTeachingTeam
    ? team.members.length * (lecture.teachingTeamSlidesPerMember ?? 1)
    : 0);
const slideIncludes = resolveSlideIncludes(lecture.slideIncludes, {
  targetId: lecture.id,
  targetSlideCount: baseSlideCount,
  sourceSlideCounts: baseSlideCounts,
});
const expectedCount =
  baseSlideCount +
  includedSlideCount(slideIncludes) +
  (mathematician ? mathematician.slides.length : 0);
if (expectedCount !== lecture.slideCount) {
  throw new Error(
    `Registry expects ${lecture.slideCount} slides; content produces ${expectedCount}.`,
  );
}
resolvePrintOptions(printOptions, baseSlideCount);
const unresolved = `${contentText}\n${slidesSource}`.match(/\bTODO\b/g)?.length ?? 0;
if (lecture.status === "published" && unresolved > 0) {
  throw new Error(`Published lecture contains ${unresolved} unresolved TODO(s).`);
}
const assetPattern = /["'`](\/[^"'`\s]+\.(?:gif|jpe?g|png|svg|webp))["'`]/gi;
for (const match of `${contentText}\n${slidesSource}`.matchAll(assetPattern)) {
  await access(new URL(`../public${match[1]}`, courseScriptUrl));
}
if (mathematician) {
  if (mathematician.slides.length < 3 || mathematician.slides.length > 5) {
    throw new Error(`${mathematician.name} needs three to five spotlight slides.`);
  }
  const artworkPaths = [
    mathematician.artwork.image,
    mathematician.artwork.portrait,
    mathematician.artwork.scene,
  ].filter(Boolean);
  for (const artworkPath of artworkPaths) {
    await access(new URL(`../public${artworkPath}`, courseScriptUrl));
  }
}
for (const source of lecture.legacySources) {
  await access(new URL(`../../${source}`, courseScriptUrl));
}
console.log(
  `Lecture ${id}: ${expectedCount} slides, ${unresolved} TODO(s), ${lecture.status}.`,
);
