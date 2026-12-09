import { cp, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const source = dirname(fileURLToPath(import.meta.url));
const [directory, title, instructor = ""] = process.argv.slice(2);
if (!directory || !title)
  throw Error('Usage: node create-course.mjs DIRECTORY "Course title" "Instructor"');
const destination = resolve(directory);
const id = basename(destination).toLowerCase();
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
  throw Error("Use a lowercase course directory name such as graph-ml.");
await mkdir(destination); // Refuse to overwrite an existing course.
const options = { recursive: true, verbatimSymlinks: true };
await cp(join(source, "starter"), destination, options);
await mkdir(join(destination, "app/presentation/lectures/lecture-01"), {
  recursive: true,
});
await cp(
  join(source, "scripts/templates/slides.tsx.template"),
  join(destination, "app/presentation/lectures/lecture-01/slides.tsx"),
);
await rename(join(destination, "ignore.txt"), join(destination, ".gitignore"));
const json = async (path, value) => {
  const file = join(destination, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + "\n");
};
const vendor = join(destination, "vendor");
await mkdir(vendor);
const archive = execFileSync(
  "npm",
  ["pack", "--silent", "--pack-destination", vendor],
  { cwd: source, encoding: "utf8" },
).trim();
const pkg = JSON.parse(await readFile(join(destination, "package.json")));
pkg.name = id;
pkg.dependencies["@amessbee/presenter"] = "file:vendor/" + archive;
await json("package.json", pkg);
await json("data/course.json", {
  id,
  title,
  instructor,
  instructorActionLabel: "For the instructor",
  editorStoragePrefix: id + "-",
  fixedSequence: [],
});
await json("data/lectures.json", [
  {
    id: "01",
    slug: "lecture-01",
    title,
    subtitle: "Opening lecture",
    status: "draft",
    deckSource: "custom",
    slideCount: 1,
    includesTeachingTeam: false,
    legacySources: [],
    pdf: "/handouts/lecture-01.pdf",
  },
]);
await json("app/presentation/lectures/lecture-01/content.json", {
  slides: [
    {
      layout: "title",
      title,
      kicker: "LECTURE 01",
      timing: "0:00–0:02",
      note: "Introduce the course.",
    },
  ],
});
await cp(
  join(source, "resources/mathematicians"),
  join(destination, "public/mathematicians"),
  options,
);
execFileSync(
  "npm",
  ["install", "--package-lock-only", "--ignore-scripts", "--no-audit", "--no-fund"],
  { cwd: destination, stdio: "inherit" },
);
execFileSync("git", ["init", "-q"], { cwd: destination });
console.log(`Created ${destination}. Run npm ci, then npm run dev in the new course.`);
