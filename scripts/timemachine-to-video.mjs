import { existsSync } from "node:fs";
// Turns a time-machine CSV (exported from the "history" control in the live
// presentation) into an MP4 that shows the slides changing at the recorded
// timestamps -- a substitute for a full screen recording.
//
// Usage:
//   node scripts/timemachine-to-video.mjs path/to/timemachine-07-2026-...csv
//   npm run timemachine:video -- path/to/log.csv --output lecture-07.mp4
//
// How it scales to a 2-3 hour lecture: we only ever render one screenshot per
// UNIQUE (slide, revealed, appearance) combination that was visited (a slide
// revisited later reuses the same PNG), then hand ffmpeg a concat list where
// each entry says how many seconds to hold that image. ffmpeg expands that
// into real frames during encoding, so the expensive part (Playwright
// rendering) is proportional to the number of distinct slides shown, not to
// the length of the talk.
//
// Each frame is rendered from the live, on-screen presentation (not the
// print/PDF pipeline), with the recorded theme, doodles, frame shadow,
// rounded corners, inverted colors and fullscreen state reproduced first --
// so the video looks like what was actually on screen, not a plain export.
import { spawn } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { basename, dirname, extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const valueFlags = [
  "--output",
  "--fps",
  "--width",
  "--fallback-duration",
  "--min-duration",
  "--base-url",
  "--crf",
  "--preset",
  "--frames-dir",
  "--animation-seconds",
  "--animation-fps",
];

function flagValue(flag) {
  const index = args.indexOf(flag);
  if (index < 0) return undefined;
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value.`);
  return value;
}

if (args.includes("--help")) {
  console.log(`Usage:
  node scripts/timemachine-to-video.mjs [timemachine.csv] [options]
  npm run tm -- [timemachine.csv] [options]

With no CSV path given, the most recently modified *.csv file in the
current directory is used.

Options:
  --output PATH         Output .mp4 path (default: alongside the CSV)
  --fps N               Output frame rate (default: 30)
  --width N             Output width in pixels; height follows 16:9 (default: 1920)
  --fallback-duration S Duration for a trailing slide with no closing timestamp (default: 5)
  --min-duration S      Floor applied to any segment shorter than this (default: 0.2)
  --base-url URL        Render against an already-running server instead of
                         building and starting a fresh production one
  --skip-build          Reuse the current production build (implies a local start)
  --crf N               x264 quality, lower is better (default: 20)
  --preset NAME         x264 preset (default: medium)
  --frames-dir PATH     Where to save the rendered slide PNGs (default: a temp dir)
  --keep-frames         Do not delete the rendered PNGs afterward
  --animate             Replay ambient CSS motion (doodle drift, background
                         pans, ...) instead of a frozen still, wherever the
                         CSV recorded one playing (active_animations column)
  --animation-seconds S How much of each ambient loop to sample and then
                         repeat to fill the slide's held duration (default: 6)
  --animation-fps N     Sample rate while capturing an ambient loop (default: 10)`);
  process.exit(0);
}

const consumedIndexes = new Set(
  valueFlags.flatMap((flag) => {
    const index = args.indexOf(flag);
    return index < 0 ? [] : [index, index + 1];
  }),
);
const positional = args.filter(
  (arg, index) => !arg.startsWith("--") && !consumedIndexes.has(index),
);
if (positional.length > 1) {
  throw new Error("Expected at most one CSV path argument. Pass --help for usage.");
}

async function latestCsvInCwd() {
  const entries = await readdir(process.cwd());
  const csvNames = entries.filter((name) => extname(name).toLowerCase() === ".csv");
  const withMtimes = await Promise.all(
    csvNames.map(async (name) => {
      const fullPath = join(process.cwd(), name);
      return { path: fullPath, mtimeMs: (await stat(fullPath)).mtimeMs };
    }),
  );
  withMtimes.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return withMtimes[0]?.path;
}

const csvPath = resolve(
  positional[0] ??
    (await latestCsvInCwd()) ??
    (() => {
      throw new Error(
        `No CSV path given and no *.csv file found in ${process.cwd()}. Pass a path, or run this from a directory containing a time-machine export.`,
      );
    })(),
);
if (!positional[0]) console.log(`No CSV given; using the latest one: ${csvPath}`);

const fps = Number(flagValue("--fps") ?? 30);
const width = Number(flagValue("--width") ?? 1920);
const height = Math.round((width * 9) / 16 / 2) * 2;
const fallbackDuration = Number(flagValue("--fallback-duration") ?? 5);
const minDuration = Number(flagValue("--min-duration") ?? 0.2);
const crf = flagValue("--crf") ?? "20";
const preset = flagValue("--preset") ?? "medium";
const baseUrlFlag = flagValue("--base-url");
const skipBuild = args.includes("--skip-build");
const keepFrames = args.includes("--keep-frames");
const animate = args.includes("--animate");
const animationSeconds = Number(flagValue("--animation-seconds") ?? 6);
const animationFps = Number(flagValue("--animation-fps") ?? 10);
const outputPath = resolve(
  flagValue("--output") ??
    join(dirname(csvPath), `${basename(csvPath, extname(csvPath))}.mp4`),
);

// --- CSV parsing (RFC 4180: quoted fields may contain commas/quotes/newlines) ---
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== "");
  return body.map((cells) =>
    Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""])),
  );
}

const csvText = await readFile(csvPath, "utf8");
const rows = parseCsv(csvText);
if (rows.length < 1) throw new Error("The CSV has no data rows.");

const deckId = rows[0].deck_id;
const lectureNumber = (
  rows[0].lecture_number ||
  deckId?.match(/lecture-(\d+)/)?.[1] ||
  ""
)
  .trim()
  .padStart(2, "0");
if (!lectureNumber) {
  throw new Error(
    "Could not read a lecture number from the CSV (expected a lecture_number or deck_id column).",
  );
}

// --- Appearance: columns added after reveal-tracking; older CSVs fall back
// to this app's own defaults (see useDeckState.ts) so old logs still work. ---
const appearanceDefaults = {
  theme: "atelier",
  fontTheme: "lecture-sans",
  colorVariety: "native",
  doodlesEnabled: true,
  doodleLightness: 72,
  doodleSize: 100,
  colorsInverted: false,
  frameShadow: true,
  roundedFrame: true,
  animationLevel: 2,
  slideFullscreen: false,
};

function readAppearance(row) {
  const str = (key, fallback) => (row[key] ? row[key] : fallback);
  const bool = (key, fallback) =>
    row[key] === undefined ? fallback : row[key] === "true";
  const num = (key, fallback) =>
    row[key] === undefined || row[key] === "" ? fallback : Number(row[key]);
  return {
    theme: str("theme", appearanceDefaults.theme),
    fontTheme: str("font_theme", appearanceDefaults.fontTheme),
    colorVariety: str("color_variety", appearanceDefaults.colorVariety),
    doodlesEnabled: bool("doodles_enabled", appearanceDefaults.doodlesEnabled),
    doodleLightness: num("doodle_lightness", appearanceDefaults.doodleLightness),
    doodleSize: num("doodle_size", appearanceDefaults.doodleSize),
    colorsInverted: bool("colors_inverted", appearanceDefaults.colorsInverted),
    frameShadow: bool("frame_shadow", appearanceDefaults.frameShadow),
    roundedFrame: bool("rounded_frame", appearanceDefaults.roundedFrame),
    animationLevel: num("animation_level", appearanceDefaults.animationLevel),
    slideFullscreen: bool("slide_fullscreen", appearanceDefaults.slideFullscreen),
  };
}

// --- Build the (slideNumber, duration) timeline ("stop" closes the last entry) ---
const shown = rows.filter((row) => row.event !== "stop");
if (shown.length === 0) throw new Error("The CSV has no slide-change rows to render.");

const segments = [];
for (let i = 0; i < rows.length; i++) {
  const row = rows[i];
  if (row.event === "stop") continue;
  const next = rows[i + 1];
  const startElapsed = Number(row.elapsed_seconds);
  let duration = next ? Number(next.elapsed_seconds) - startElapsed : fallbackDuration;
  if (!next) {
    console.warn(
      `Row ${row.seq}: no closing timestamp after the last slide; using ${fallbackDuration}s.`,
    );
  }
  if (!Number.isFinite(duration) || duration < minDuration) {
    console.warn(
      `Row ${row.seq}: segment duration ${Number.isFinite(duration) ? duration.toFixed(2) : duration}s is below the minimum; using ${minDuration}s.`,
    );
    duration = minDuration;
  }
  // Older CSVs (recorded before reveal toggles were tracked) have no column;
  // treat those as revealed, matching this pipeline's previous behavior.
  const revealed = row.revealed === undefined ? true : row.revealed === "true";
  segments.push({
    slideNumber: Number(row.slide_number),
    revealed,
    appearance: readAppearance(row),
    // Comma-joined ambient CSS animation-names, e.g. "doodleDrift"; empty
    // when nothing was looping. Only consulted when --animate is passed.
    activeAnimations: row.active_animations ?? "",
    duration,
    title: row.slide_title,
  });
}

function needsAnimation(segment) {
  return animate && segment.activeAnimations !== "";
}

function frameKey(segment) {
  return `${segment.slideNumber}:${segment.revealed ? 1 : 0}:${JSON.stringify(segment.appearance)}`;
}

const uniqueFrames = [...new Map(segments.map((s) => [frameKey(s), s])).values()].sort(
  (a, b) => a.slideNumber - b.slideNumber || Number(a.revealed) - Number(b.revealed),
);
console.log(
  `${segments.length} segment(s) across ${uniqueFrames.length} unique slide/reveal/appearance state(s); total runtime ${segments
    .reduce((sum, segment) => sum + segment.duration, 0)
    .toFixed(1)}s.`,
);

// --- Process plumbing shared with export-pdf.mjs ---
function run(command, commandArgs) {
  return new Promise((resolveRun, reject) => {
    const child = spawn(command, commandArgs, {
      cwd: process.cwd(),
      env: { ...process.env, WRANGLER_LOG_PATH: ".wrangler/wrangler.log" },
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
    if (child && child.exitCode !== null) {
      throw new Error(`Presentation server exited with code ${child.exitCode}.`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Still starting.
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

function escapeForConcat(file) {
  return file.replace(/'/g, "'\\''");
}

/**
 * Samples the currently-displayed slide for `animationSeconds` at
 * `animationFps` and encodes those frames into a short clip that -stream_loop
 * can repeat to fill however long the slide was actually held. This is a
 * hard loop (no crossfade at the seam), so it reads best for slow, gentle
 * ambient motion -- which is what the doodle/background drifts are.
 */
async function captureAmbientLoop(page, framesDir, index) {
  const clipFramesDir = join(framesDir, `clip-${String(index).padStart(5, "0")}`);
  await mkdir(clipFramesDir, { recursive: true });
  const sampleCount = Math.max(2, Math.round(animationSeconds * animationFps));
  const intervalMs = 1000 / animationFps;
  for (let frame = 0; frame < sampleCount; frame++) {
    await page.screenshot({
      path: join(clipFramesDir, `f${String(frame).padStart(4, "0")}.png`),
    });
    await page.waitForTimeout(intervalMs);
  }
  const clipPath = join(framesDir, `clip-${String(index).padStart(5, "0")}.mp4`);
  await run("ffmpeg", [
    "-y",
    "-framerate",
    String(animationFps),
    "-i",
    join(clipFramesDir, "f%04d.png"),
    "-pix_fmt",
    "yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    preset,
    "-crf",
    crf,
    clipPath,
  ]);
  if (!keepFrames) await rm(clipFramesDir, { recursive: true, force: true });
  return clipPath;
}

function ffmpegAvailable() {
  return new Promise((resolveCheck) => {
    const child = spawn("ffmpeg", ["-version"]);
    child.once("error", () => resolveCheck(false));
    child.once("exit", (code) => resolveCheck(code === 0));
  });
}

if (!(await ffmpegAvailable())) {
  throw new Error(
    "ffmpeg was not found on PATH. Install it (e.g. `brew install ffmpeg`) and retry.",
  );
}

const framesDir = flagValue("--frames-dir")
  ? resolve(flagValue("--frames-dir"))
  : await mkdtemp(join(tmpdir(), "timemachine-frames-"));
await mkdir(framesDir, { recursive: true });

let server;
let browser;
try {
  let url = baseUrlFlag;
  if (!url) {
    const cliPath = resolve("node_modules/vinext/dist/cli.js");
    if (existsSync("scripts/sync-team.mjs"))
      await run(process.execPath, ["scripts/sync-team.mjs"]);
    await run(process.execPath, ["scripts/sync-lectures.mjs"]);
    if (!skipBuild) await run(process.execPath, [cliPath, "build"]);
    const port = await availablePort();
    url = `http://127.0.0.1:${port}`;
    server = spawn(process.execPath, [cliPath, "start", "-p", String(port)], {
      cwd: process.cwd(),
      env: { ...process.env, WRANGLER_LOG_PATH: ".wrangler/wrangler.log" },
      stdio: "inherit",
    });
    await waitForServer(url, server);
  }

  browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width, height } });

  // The app reads its theme/doodle/frame preferences from localStorage only
  // once, on mount -- so each unique appearance needs a real page load (a
  // same-document hash change would not re-trigger that read). A throwaway
  // first visit establishes the origin so localStorage can be written at all.
  await page.goto(`${url}/lectures/${lectureNumber}`, { waitUntil: "networkidle" });

  function localStorageEntries(appearance) {
    return {
      "lecture-deck-theme": appearance.theme,
      "lecture-deck-font-theme": appearance.fontTheme,
      "lecture-deck-color-variety": appearance.colorVariety,
      "lecture-deck-doodles": String(appearance.doodlesEnabled),
      "lecture-deck-doodle-lightness": String(appearance.doodleLightness),
      "lecture-deck-doodle-size": String(appearance.doodleSize),
      "lecture-deck-inverted": String(appearance.colorsInverted),
      "lecture-deck-frame-shadow": String(appearance.frameShadow),
      "lecture-deck-rounded-frame": String(appearance.roundedFrame),
      "lecture-deck-animation-level": String(appearance.animationLevel),
    };
  }

  const frameFiles = new Map();
  const clipFiles = new Map();
  let seededAppearance;
  for (const [i, frame] of uniqueFrames.entries()) {
    const file = join(
      framesDir,
      `slide-${String(frame.slideNumber).padStart(5, "0")}-${frame.revealed ? "revealed" : "plain"}-${i}.png`,
    );
    const appearanceSignature = JSON.stringify(frame.appearance);
    if (appearanceSignature !== seededAppearance) {
      await page.evaluate((entries) => {
        for (const [key, value] of Object.entries(entries)) {
          window.localStorage.setItem(key, value);
        }
      }, localStorageEntries(frame.appearance));
      seededAppearance = appearanceSignature;
    }
    // A changing query string (rather than just the hash) forces a real
    // navigation, so the app's mount effects run again for this slide.
    await page.goto(
      `${url}/lectures/${lectureNumber}?_t=${i}#slide-${frame.slideNumber}`,
      { waitUntil: "networkidle" },
    );
    await page.waitForSelector(".stage .slide", { timeout: 30_000 });
    await page.evaluate(() => document.fonts?.ready);
    await page
      .evaluate(() =>
        Promise.all(
          Array.from(document.images).map((image) =>
            image.decode().catch(() => undefined),
          ),
        ),
      )
      .catch(() => undefined);
    // Let the slide-entrance animation and any appearance transition settle.
    await page.waitForTimeout(700);
    if (frame.appearance.slideFullscreen) {
      await page.keyboard.press("g");
      await page.waitForTimeout(350);
    }
    if (frame.revealed) {
      await page.keyboard.press("r");
      await page.waitForTimeout(450);
    }
    // Hide the presenter control bar so the export shows only the slide.
    await page.keyboard.press("u");
    await page.waitForTimeout(350);
    await page.screenshot({ path: file });
    frameFiles.set(frameKey(frame), file);

    if (needsAnimation(frame)) {
      const clip = await captureAmbientLoop(page, framesDir, i);
      clipFiles.set(frameKey(frame), clip);
    }
    process.stdout.write(`Rendered slide ${i + 1}/${uniqueFrames.length}\r`);
  }
  console.log(`\nRendered ${frameFiles.size} unique slide image(s) to ${framesDir}`);
  if (clipFiles.size > 0) {
    console.log(`Captured ${clipFiles.size} ambient animation loop(s).`);
  }

  await mkdir(dirname(outputPath), { recursive: true });
  const commonEncodeArgs = [
    "-r",
    String(fps),
    "-pix_fmt",
    "yuv420p",
    "-vf",
    `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1`,
    "-c:v",
    "libx264",
    "-preset",
    preset,
    "-crf",
    crf,
  ];

  if (clipFiles.size === 0) {
    // Fast path: one still image per unique frame, held for a duration --
    // ffmpeg expands that into real frames during a single encode pass.
    // ffmpeg's concat demuxer ignores the last entry's duration, so the
    // final image is repeated once more without one to make it hold too.
    const concatLines = [];
    for (const segment of segments) {
      const file = frameFiles.get(frameKey(segment));
      concatLines.push(`file '${escapeForConcat(file)}'`);
      concatLines.push(`duration ${segment.duration.toFixed(3)}`);
    }
    concatLines.push(
      `file '${escapeForConcat(frameFiles.get(frameKey(segments.at(-1))))}'`,
    );
    const concatPath = join(framesDir, "concat.txt");
    await writeFile(concatPath, concatLines.join("\n") + "\n", "utf8");
    await run("ffmpeg", [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatPath,
      "-vsync",
      "cfr",
      ...commonEncodeArgs,
      "-movflags",
      "+faststart",
      outputPath,
    ]);
  } else {
    // At least one segment needs to loop a captured animation clip rather
    // than sit frozen, so every segment is first rendered to its own
    // exact-duration .mp4 (freeze-framed from the still, or looped from the
    // clip), then those are stitched together with a stream copy (all share
    // the same encode settings, so no quality is lost in that second pass).
    console.log("Encoding per-segment clips...");
    const segmentFiles = [];
    for (const [i, segment] of segments.entries()) {
      const segmentPath = join(framesDir, `seg-${String(i).padStart(5, "0")}.mp4`);
      const clip = clipFiles.get(frameKey(segment));
      if (clip) {
        await run("ffmpeg", [
          "-y",
          "-stream_loop",
          "-1",
          "-i",
          clip,
          "-t",
          segment.duration.toFixed(3),
          ...commonEncodeArgs,
          segmentPath,
        ]);
      } else {
        await run("ffmpeg", [
          "-y",
          "-loop",
          "1",
          "-i",
          frameFiles.get(frameKey(segment)),
          "-t",
          segment.duration.toFixed(3),
          ...commonEncodeArgs,
          segmentPath,
        ]);
      }
      segmentFiles.push(segmentPath);
      process.stdout.write(`Encoded segment ${i + 1}/${segments.length}\r`);
    }
    console.log(`\nStitching ${segmentFiles.length} segment(s)...`);
    const concatPath = join(framesDir, "concat.txt");
    await writeFile(
      concatPath,
      segmentFiles.map((file) => `file '${escapeForConcat(file)}'`).join("\n") + "\n",
      "utf8",
    );
    await run("ffmpeg", [
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      concatPath,
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      outputPath,
    ]);
  }
  console.log(`Exported ${outputPath}`);
} finally {
  await browser?.close();
  if (server && server.exitCode === null) server.kill("SIGTERM");
  if (!keepFrames && !flagValue("--frames-dir"))
    await rm(framesDir, { recursive: true, force: true });
}
