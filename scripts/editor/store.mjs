import { readFile, writeFile, mkdir, rename, realpath, unlink } from "node:fs/promises";
import { join, resolve, dirname, sep } from "node:path";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { format } from "prettier";
import { validateEditorData } from "./validate.mjs";
import { digest } from "./read-lecture.mjs";
const exec = promisify(execFile);
export class EditorError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export async function loadLecture(root, id) {
  if (!/^\d{2}$/.test(id)) throw new EditorError("Invalid lecture.");
  const { stdout } = await exec(
    process.execPath,
    [join(root, "scripts/editor/read-lecture.mjs"), root, id],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}
export async function saveDocuments(root, id, changes, { synchronize = true } = {}) {
  if (!Array.isArray(changes) || !changes.length || changes.length > 100)
    throw new EditorError("No valid changes supplied.");
  const deck = await loadLecture(root, id),
    allowed = new Map(deck.documents.map((d) => [d.file, d]));
  const directory = await realpath(
    join(root, "app/presentation/lectures", deck.lecture.slug),
  );
  const seen = new Set(),
    pending = [];
  for (const change of changes) {
    if (!allowed.has(change.file) || seen.has(change.file))
      throw new EditorError("Unknown or duplicate source file.");
    seen.add(change.file);
    const filename = await realpath(resolve(directory, change.file));
    if (!filename.startsWith(directory + sep))
      throw new EditorError("File is outside this lecture.", 403);
    const before = await readFile(filename, "utf8");
    if (digest(before) !== change.revision)
      throw new EditorError(
        "The source changed outside the editor. Reload the latest version before saving.",
        409,
      );
    if (!change.data || typeof change.data !== "object")
      throw new EditorError("Source must be a JSON object or array.");
    validateEditorData(change.data);
    const after = await format(JSON.stringify(change.data), {
      parser: "json",
      printWidth: 88,
    });
    pending.push({
      filename,
      before,
      after,
      file: change.file,
      revision: digest(after),
    });
  }
  const history = join(
    root,
    ".slide-editor/history",
    id,
    `${Date.now()}-${randomUUID().slice(0, 8)}`,
  );
  await mkdir(history, { recursive: true });
  // Prepare writes before replacing source; backups also cover process failure.
  for (const item of pending) {
    const backup = join(history, item.file);
    await mkdir(dirname(backup), { recursive: true });
    await writeFile(backup, item.before);
    item.temp = `${item.filename}.${randomUUID()}.tmp`;
    await writeFile(item.temp, item.after);
  }
  const metadataFile = join(root, "data/lectures.json"),
    metadataBefore = await readFile(metadataFile, "utf8");
  try {
    for (const item of pending) await rename(item.temp, item.filename);
    const updated = await loadLecture(root, id);
    if (updated.slides.some((s) => typeof s.title !== "string" || !s.title.trim()))
      throw new EditorError("Every slide needs a title.");
    const delta = updated.slides.length - deck.slides.length;
    if (delta && !deck.canRestructure) throw new EditorError(deck.structureReason);
    if (delta) {
      const catalog = JSON.parse(metadataBefore);
      catalog.find((l) => l.id === id).slideCount += delta;
      await writeFile(
        metadataFile,
        await format(JSON.stringify(catalog), { parser: "json", printWidth: 88 }),
      );
    }
    if (synchronize && delta) {
      await exec(process.execPath, ["scripts/sync-lectures.mjs"], {
        cwd: root,
        maxBuffer: 4 * 1024 * 1024,
      });
    }
    const bookLinks = (text) =>
      [...text.matchAll(/"bookRefHref"\s*:\s*"([^"]*)"/g)]
        .map((m) => m[1])
        .sort()
        .join("|");
    if (
      synchronize &&
      pending.some((p) => bookLinks(p.before) !== bookLinks(p.after))
    ) {
      await exec(process.execPath, ["scripts/sync-books.mjs"], { cwd: root });
    }
    return {
      revisions: Object.fromEntries(pending.map((p) => [p.file, p.revision])),
      savedAt: new Date().toISOString(),
    };
  } catch (error) {
    for (const item of pending) await writeFile(item.filename, item.before);
    await writeFile(metadataFile, metadataBefore);
    if (synchronize)
      await exec(process.execPath, ["scripts/sync-lectures.mjs"], { cwd: root }).catch(
        () => {},
      );
    throw error;
  } finally {
    for (const item of pending) await unlink(item.temp).catch(() => {});
  }
}
