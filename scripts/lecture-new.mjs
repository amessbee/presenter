import { pathToFileURL } from "node:url";
import { join as coursePath } from "node:path";
const courseScriptUrl = pathToFileURL(
  coursePath(process.cwd(), "scripts", "lecture-new.mjs"),
);
import { access, mkdir, readFile, writeFile } from "node:fs/promises";

const rawNumber = process.argv[2]?.trim();
const title = process.argv.slice(3).join(" ").trim();
if (!rawNumber || !title) {
  throw new Error('Usage: npm run lecture:new -- 02 "Sets and functions"');
}
const id = rawNumber.replace(/^lecture-/, "").padStart(2, "0");
if (!/^\d{2}$/.test(id)) throw new Error("Lecture number must be 1-99.");
const slug = `lecture-${id}`;
const lectureRoot = new URL(`../app/presentation/lectures/${slug}/`, courseScriptUrl);
const lecturesPath = new URL("../data/lectures.json", courseScriptUrl);
const lectures = JSON.parse(await readFile(lecturesPath, "utf8"));
const existingLecture = lectures.find((lecture) => lecture.id === id);
if (existingLecture && existingLecture.deckSource !== "outline") {
  throw new Error(`Lecture ${id} already has a custom deck.`);
}

// A scheduled deck may already have a cover.json and artwork. Preserve those
// while allowing its first full conversion; never overwrite existing content.
for (const file of ["slides.tsx", "content.json", "content.mjs"]) {
  try {
    await access(new URL(file, lectureRoot));
    throw new Error(`${slug} already exists.`);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

const starterSlides = [
  {
    layout: "title",
    title,
    kicker: `LECTURE ${id}`,
    body: "TODO: Write the tension or question that makes this lecture matter.",
    timing: "0:00-0:03",
    note: "TODO: Opening and audience outcome.",
  },
  {
    layout: "prompt",
    title: "Start with what you remember",
    prompt: "TODO: Add one short retrieval question from the previous lecture.",
    timing: "0:03-0:06",
    note: "Give students silent thinking time before taking answers.",
  },
  {
    layout: "activity",
    title: "A question worth resolving",
    prompt: "TODO: Add the motivating puzzle, example, or contradiction.",
    timing: "0:06-0:12",
    note: "Let students commit to an answer before explaining.",
  },
  {
    layout: "definition",
    title: "Name the central idea",
    body: "TODO: State the idea in direct language before formal notation.",
    timing: "0:12-0:22",
    note: "Connect the definition to the opening question.",
  },
  {
    layout: "worked-example",
    title: "Work one example all the way through",
    body: "TODO: Add the example and its decisive reasoning step.",
    timing: "0:22-0:35",
    note: "Narrate why each step is justified.",
  },
  {
    layout: "activity",
    title: "Now you try the next case",
    prompt: "TODO: Add a parallel student problem with a revealable answer.",
    timing: "0:35-0:45",
    note: "Circulate and collect two different approaches.",
  },
  {
    layout: "closing",
    title: "What should survive until next time?",
    body: "TODO: Close the loop with the opening and preview the next lecture.",
    timing: "last 3 minutes",
    note: "Use this as the exit question and next-lecture bridge.",
  },
];
const slidesSource = `import content from "./content.json";
import type { SlideRendererProps } from "../../core/types";
import {
  renderStructuredSlide,
  type StructuredSlide,
} from "../../layouts/StructuredSlides";

export const slides = content.slides as StructuredSlide[];

export function renderSlide({ index }: SlideRendererProps) {
  return renderStructuredSlide(slides[index], index + 1);
}
`;

await mkdir(lectureRoot, { recursive: true });
await mkdir(new URL(`../public/lectures/${slug}/`, courseScriptUrl), {
  recursive: true,
});
await writeFile(
  new URL("content.json", lectureRoot),
  `${JSON.stringify({ slides: starterSlides }, null, 2)}\n`,
);
await writeFile(new URL("slides.tsx", lectureRoot), slidesSource);

if (existingLecture) {
  Object.assign(existingLecture, {
    title,
    status: "draft",
    deckSource: "custom",
    slideCount: starterSlides.length,
  });
} else {
  lectures.push({
    id,
    slug,
    title,
    subtitle: "TODO: Add a one-sentence description.",
    status: "draft",
    deckSource: "custom",
    slideCount: starterSlides.length,
    includesTeachingTeam: false,
    legacySources: [],
    pdf: `/handouts/${slug}.pdf`,
  });
}
lectures.sort((left, right) => left.id.localeCompare(right.id));
await writeFile(lecturesPath, `${JSON.stringify(lectures, null, 2)}\n`);
await import(new URL(`./sync-lectures.mjs?created=${Date.now()}`, courseScriptUrl));
console.log(
  `${existingLecture ? "Upgraded" : "Created"} ${slug}. ` +
    "Replace TODOs, then run lecture:check.",
);
