import { access, readFile } from "node:fs/promises";

export async function readLectureContent(lectureRoot) {
  const composed = new URL("content.mjs", lectureRoot);
  try {
    await access(composed);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return JSON.parse(await readFile(new URL("content.json", lectureRoot), "utf8"));
  }
  return (await import(composed.href)).default;
}
