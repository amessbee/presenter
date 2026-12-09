import { copyFile, mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readLectureContent } from "./lib/lecture-content.mjs";

const root = process.cwd();
const deckRoots = ["lectures", "special"].map((name) =>
  join(root, "app/presentation", name),
);
const files = new Set();

// Include standalone decks as well as the numbered lecture sequence.
for (const decks of deckRoots) {
  for (const entry of await readdir(decks, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  })) {
    if (!entry.isDirectory()) continue;
    let content;
    try {
      content = await readLectureContent(pathToFileURL(join(decks, entry.name) + "/"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      // Scheduled decks can have lecture-specific cover art before conversion.
      const cover = JSON.parse(
        await readFile(join(decks, entry.name, "cover.json"), "utf8"),
      );
      content = { slides: [cover] };
    }
    for (const slide of content.slides ?? []) {
      if (!slide.bookRefHref) continue;
      const match = /^\/books\/([^/#]+\.pdf)#page=[1-9]\d*$/.exec(slide.bookRefHref);
      if (!match) throw new Error(`Invalid textbook URL: ${slide.bookRefHref}`);
      files.add(match[1]);
    }
  }
}

await mkdir(join(root, "public/books"), { recursive: true });
for (const file of files) {
  await copyFile(join(root, "books", file), join(root, "public/books", file));
}
console.log(`Synced ${files.size} linked textbook PDF(s).`);
