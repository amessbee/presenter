import { readFile, readdir, realpath } from "node:fs/promises";
import { relative, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { readLectureContent } from "../lib/lecture-content.mjs";

export const digest = (text) => createHash("sha256").update(text).digest("hex");
export async function readEditorLecture(root, id) {
  const catalog = JSON.parse(await readFile(join(root, "data/lectures.json"), "utf8"));
  const lecture = catalog.find((x) => x.id === id);
  if (!lecture || lecture.deckSource === "outline")
    throw Error("This lecture has no dedicated source deck.");
  const directory = join(root, "app/presentation/lectures", lecture.slug);
  const documents = [];
  async function visit(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) await visit(join(dir, entry.name));
      else if (entry.isFile() && entry.name.endsWith(".json")) {
        const filename = join(dir, entry.name),
          text = await readFile(filename, "utf8");
        documents.push({
          file: relative(directory, filename),
          revision: digest(text),
          data: JSON.parse(text),
        });
      }
    }
  }
  await visit(directory);
  const candidates = [];
  function collect(value, path, file) {
    if (!value || typeof value !== "object") return;
    if (
      !Array.isArray(value) &&
      typeof value.title === "string" &&
      (value.layout || (value.note !== undefined && value.timing !== undefined))
    )
      candidates.push({ file, path, data: value });
    for (const [key, child] of Object.entries(value))
      collect(child, [...path, Array.isArray(value) ? Number(key) : key], file);
  }
  documents.forEach((d) => collect(d.data, [], d.file));
  const content = await readLectureContent(pathToFileURL(directory + "/"));
  const used = new Set();
  const slides = content.slides.map((slide, index) => {
    const matches = candidates.filter(
      (c) =>
        c.data.title === slide.title && !used.has(JSON.stringify([c.file, c.path])),
    );
    matches.sort(
      (a, b) =>
        Object.keys(b.data).filter(
          (k) => JSON.stringify(b.data[k]) === JSON.stringify(slide[k]),
        ).length -
        Object.keys(a.data).filter(
          (k) => JSON.stringify(a.data[k]) === JSON.stringify(slide[k]),
        ).length,
    );
    const match = matches[0];
    if (match) used.add(JSON.stringify([match.file, match.path]));
    return {
      index,
      title: slide.title,
      ...(match ? { file: match.file, path: match.path } : {}),
      data: match?.data ?? slide,
    };
  });
  // Some early decks route by numeric index or filter/interleave source arrays.
  // Only contiguous, data-driven decks can safely change their source sequence.
  const groups = [];
  for (const slide of slides) {
    const arrayPath = slide.path?.slice(0, -1),
      key = JSON.stringify([slide.file, arrayPath]);
    if (groups.at(-1)?.key !== key)
      groups.push({ key, file: slide.file, path: arrayPath, indices: [] });
    groups.at(-1).indices.push(slide.path?.at(-1));
  }
  const byFile = Object.fromEntries(documents.map((d) => [d.file, d.data]));
  const resolvePath = (v, p) => p.reduce((a, k) => a?.[k], v);
  const contiguous = groups.every(
    (g) =>
      g.file &&
      g.path &&
      g.indices.every((v, i) => v === i) &&
      resolvePath(byFile[g.file], g.path)?.length === g.indices.length,
  );
  const dependent = catalog.some((l) =>
    (l.slideIncludes ?? []).some((s) => s.lectureId === id || s.lecture === id),
  );
  let fixedSequence = [];
  try {
    const config = JSON.parse(await readFile(join(root, "data/course.json"), "utf8"));
    fixedSequence = config.fixedSequence ?? [];
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const canRestructure =
    !fixedSequence.includes(id) &&
    contiguous &&
    !dependent &&
    !content.printOptions &&
    !lecture.slideIncludes;
  let assets = [];
  try {
    assets = (await readdir(join(root, "public/lectures", lecture.slug)))
      .filter((n) => /\.(png|jpe?g|webp|gif|svg)$/i.test(n))
      .map((n) => `/lectures/${lecture.slug}/${n}`);
  } catch {
    // A lecture may have no local image assets.
  }
  return {
    lecture,
    documents,
    slides,
    groups,
    canRestructure,
    assets,
    structureReason: canRestructure
      ? ""
      : "This deck has a code-defined sequence or shared slide references. Content is editable; its source sequence stays fixed.",
  };
}
if (
  process.argv[1] &&
  (await realpath(process.argv[1]).catch(() => null)) ===
    (await realpath(fileURLToPath(import.meta.url)))
) {
  try {
    console.log(
      JSON.stringify(await readEditorLecture(process.argv[2], process.argv[3])),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
