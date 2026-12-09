import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join as coursePath } from "node:path";
const courseScriptUrl = pathToFileURL(
  coursePath(process.cwd(), "scripts", "export-pdf.mjs"),
);
import catalogData from "../app/presentation/mathematicians/catalog.mjs";
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { readLectureContent } from "./lib/lecture-content.mjs";
import { resolvePrintOptions } from "../app/presentation/core/printOptions.mjs";

const argumentsList = process.argv.slice(2);
const valueFlags = [
  "--output",
  "--from",
  "--to",
  "--range",
  "--mathematician",
  "--exclude-option",
  "--include-option",
];

function flagValue(flag) {
  const index = argumentsList.indexOf(flag);
  if (index < 0) return undefined;
  const value = argumentsList[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${flag} requires a value.`);
  }
  return value;
}

if (argumentsList.includes("--help")) {
  console.log(`Usage:
  npm run export:pdf -- 01
  npm run export:pdf -- 01 --to 25
  npm run export:pdf -- 01 --from 10 --to 25
  npm run export:pdf -- 01 --range 10-25
  npm run export:pdf -- 01 --exclude-team
  npm run export:exercises -- 01
  npm run export:no-exercises -- 01
  npm run ep -- 01
  npm run ee -- 01
  npm run ees -- 01
  npm run en -- 01

Options:
  --from N       First deck slide to export (inclusive)
  --to N         Last deck slide to export (inclusive)
  --range A-B    Inclusive slide range; cannot be combined with --from/--to
  --exclude-team Omit teaching-team face quiz and detail slides
                 (Lecture 01 compatibility alias)
  --exclude-option ID  Enable a lecture-local exclusion; repeat or comma-separate IDs
  --include-option ID  Disable a lecture-local exclusion, including its default
  --mathematician ID  Use a different prepared mathematician spotlight
  --exclude-mathematician  Omit the mathematician spotlight
  --exercises    Export only slides marked as exercises
  --solved       Reveal exercise solutions; requires --exercises
  --exclude-exercises  Export every slide except exercises; cannot be combined
                 with --exercises
  --output PATH  Override the output PDF path
  --skip-build   Reuse the current production build`);
  process.exit(0);
}

const consumedValueIndexes = new Set(
  argumentsList.flatMap((argument, index) =>
    valueFlags.includes(argument) ? [index, index + 1] : [],
  ),
);
const positionalArguments = argumentsList.filter(
  (argument, index) => !argument.startsWith("--") && !consumedValueIndexes.has(index),
);
if (positionalArguments.length > 1) {
  throw new Error(`Unexpected argument: ${positionalArguments[1]}.`);
}
const rawLecture = positionalArguments[0] ?? "01";
const lectureId = rawLecture.replace(/^lecture-/, "").padStart(2, "0");
const lectures = JSON.parse(
  await readFile(new URL("../data/lectures.json", courseScriptUrl), "utf8"),
);
const lecture = lectures.find((item) => item.id === lectureId);
if (!lecture) throw new Error(`Lecture ${lectureId} is not registered.`);
const mathematicianCatalog = catalogData.spotlights;

function slideNumber(value, flag) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    throw new Error(`${flag} must be a positive integer.`);
  }
  return number;
}

const rangeValue = flagValue("--range");
const fromValue = flagValue("--from");
const toValue = flagValue("--to");
if (rangeValue && (fromValue || toValue)) {
  throw new Error("Use either --range or --from/--to, not both.");
}
let fromSlide = fromValue ? slideNumber(fromValue, "--from") : 1;
let toSlide = toValue ? slideNumber(toValue, "--to") : lecture.slideCount;
if (rangeValue) {
  const match = rangeValue.match(/^(\d+)-(\d+)$/);
  if (!match) throw new Error("--range must use the form A-B, for example 10-25.");
  fromSlide = slideNumber(match[1], "--range start");
  toSlide = slideNumber(match[2], "--range end");
}
if (fromSlide > toSlide) {
  throw new Error(`Slide range starts at ${fromSlide} but ends at ${toSlide}.`);
}
if (toSlide > lecture.slideCount) {
  throw new Error(
    `Lecture ${lectureId} has ${lecture.slideCount} slides; received ${toSlide}.`,
  );
}

const partialExport = fromSlide !== 1 || toSlide !== lecture.slideCount;
const excludeTeam = argumentsList.includes("--exclude-team");
const exercisesOnly = argumentsList.includes("--exercises");
const solvedExercises = argumentsList.includes("--solved");
const excludeExercises = argumentsList.includes("--exclude-exercises");
const mathematicianId = flagValue("--mathematician");
const excludeMathematician = argumentsList.includes("--exclude-mathematician");
const lectureContent =
  lecture.deckSource === "outline"
    ? JSON.parse(
        await readFile(
          new URL(
            "../app/presentation/lectures/scheduled-content.json",
            courseScriptUrl,
          ),
          "utf8",
        ),
      )[lectureId]
    : await readLectureContent(
        new URL(`../app/presentation/lectures/${lecture.slug}/`, courseScriptUrl),
      );
const team = JSON.parse(
  await readFile(
    new URL("../app/presentation/shared/team.json", courseScriptUrl),
    "utf8",
  ),
);
const baseSlideCount =
  (lecture.deckSource === "outline" ? 12 : lectureContent.slides.length) +
  (lecture.includesTeachingTeam
    ? team.members.length * (lecture.teachingTeamSlidesPerMember ?? 1)
    : 0);
const localPrintOptions = resolvePrintOptions(
  lectureContent.printOptions,
  baseSlideCount,
);
function localOptionIds(flag) {
  const ids = argumentsList.flatMap((argument, index) => {
    if (argument !== flag) return [];
    const value = argumentsList[index + 1];
    if (!value || value.startsWith("--"))
      throw new Error(`${flag} requires an option ID.`);
    return value.split(",").map((id) => id.trim());
  });
  for (const id of ids) {
    if (!localPrintOptions.some((option) => option.id === id)) {
      throw new Error(
        `Lecture ${lectureId} has no print option "${id}". Available: ${localPrintOptions.map((option) => option.id).join(", ") || "none"}.`,
      );
    }
  }
  return [...new Set(ids)].sort();
}
const excludedOptions = localOptionIds("--exclude-option");
const includedOptions = localOptionIds("--include-option");
if (
  excludeTeam &&
  !localPrintOptions.some((option) => option.legacyQueryParam === "excludeTeam")
) {
  throw new Error(`Lecture ${lectureId} does not have a teaching-team print option.`);
}
const localOptionSuffix = `${excludedOptions.length ? `-exclude-${excludedOptions.join("-")}` : ""}${includedOptions.length ? `-include-${includedOptions.join("-")}` : ""}`;
if (
  mathematicianId &&
  !mathematicianCatalog.some((person) => person.id === mathematicianId)
) {
  throw new Error(`Unknown mathematician spotlight: ${mathematicianId}.`);
}
if (solvedExercises && !exercisesOnly) {
  throw new Error("--solved requires --exercises.");
}
if (excludeExercises && exercisesOnly) {
  throw new Error("--exclude-exercises cannot be combined with --exercises.");
}
const outputValue = flagValue("--output");
const outputPath = resolve(
  outputValue ??
    `public/handouts/${lecture.slug}${
      exercisesOnly
        ? `-exercises${solvedExercises ? "-solved" : ""}${
            partialExport ? `-${fromSlide}-${toSlide}` : ""
          }`
        : excludeExercises
          ? `-no-exercises${partialExport ? `-${fromSlide}-${toSlide}` : ""}`
          : partialExport
            ? `-slides-${fromSlide}-${toSlide}`
            : ""
    }${excludeTeam ? "-no-team" : ""}${localOptionSuffix}${excludeMathematician ? "-no-spotlight" : mathematicianId ? `-${mathematicianId}` : ""}.pdf`,
);
const skipBuild = argumentsList.includes("--skip-build");
const cliPath = resolve("node_modules/vinext/dist/cli.js");

function run(command, args) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, args, {
      cwd: process.cwd(),
      env: {
        ...process.env,
        WRANGLER_LOG_PATH: ".wrangler/wrangler.log",
      },
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolveRun();
      else reject(new Error(`${command} exited with code ${code}.`));
    });
  });
}

function availablePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 4173;
      server.close(() => resolvePort(port));
    });
  });
}

async function waitForServer(url, child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Presentation server exited with code ${child.exitCode}.`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The production server is still starting.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 200));
  }
  throw new Error("Presentation server did not become ready within 30 seconds.");
}

async function launchBrowser() {
  const attempts = [
    { channel: "chrome", headless: true },
    { channel: "chromium", headless: true },
    { headless: true },
  ];
  const errors = [];
  for (const options of attempts) {
    try {
      return await chromium.launch(options);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  throw new Error(
    [
      "No compatible Chromium browser was found.",
      "Run `npx playwright install chromium` once, then retry.",
      ...errors,
    ].join("\n\n"),
  );
}

let server;
let browser;
try {
  if (lecture.includesTeachingTeam && existsSync("scripts/sync-team.mjs"))
    await run(process.execPath, ["scripts/sync-team.mjs"]);
  await run(process.execPath, ["scripts/sync-lectures.mjs"]);
  if (!skipBuild) await run(process.execPath, [cliPath, "build"]);
  const port = await availablePort();
  const url = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [cliPath, "start", "-p", String(port)], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      WRANGLER_LOG_PATH: ".wrangler/wrangler.log",
    },
    stdio: "inherit",
  });
  await waitForServer(url, server);
  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const query = new URLSearchParams({ pdf: "1" });
  if (partialExport) {
    query.set("from", String(fromSlide));
    query.set("to", String(toSlide));
  }
  if (excludeTeam) query.set("excludeTeam", "1");
  for (const id of excludedOptions) query.append("exclude", id);
  for (const id of includedOptions) query.append("include", id);
  if (exercisesOnly) query.set("exercises", "1");
  if (solvedExercises) query.set("solved", "1");
  if (excludeExercises) query.set("excludeExercises", "1");
  if (mathematicianId) query.set("mathematician", mathematicianId);
  if (excludeMathematician) query.set("spotlight", "0");
  await page.goto(`${url}/lectures/${lecture.id}?${query}`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector('[data-pdf-ready="true"], [data-pdf-error]', {
    timeout: 60_000,
  });
  const pdfError = await page
    .locator(".presentation-shell")
    .getAttribute("data-pdf-error");
  if (pdfError) throw new Error(pdfError);
  const printableSlideCount = await page.locator(".print-slide").count();
  if (printableSlideCount === 0) {
    throw new Error(
      exercisesOnly
        ? `Lecture ${lectureId} has no exercise slides in the selected range.`
        : excludeExercises
          ? `Lecture ${lectureId} has no non-exercise slides in the selected range.`
          : `Lecture ${lectureId} has no printable slides in the selected range.`,
    );
  }
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.fonts.ready);
  await mkdir(dirname(outputPath), { recursive: true });
  await page.pdf({
    path: outputPath,
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: true,
  });
  console.log(
    `Exported ${exercisesOnly ? `${solvedExercises ? "solved " : ""}exercise slides` : excludeExercises ? `slides ${fromSlide}-${toSlide} without exercises` : `slides ${fromSlide}-${toSlide}`}${excludeTeam ? " without teaching-team slides" : ""} to ${outputPath}`,
  );
} finally {
  await browser?.close();
  if (server && server.exitCode === null) server.kill("SIGTERM");
}
