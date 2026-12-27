// Existing courses need the player and its installer, without the course
// generator's collection of optional assets. Pin the source commit in the archive.
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const destination = resolve(process.argv[2] || ".");
const staging = await mkdtemp(join(tmpdir(), "presenter-runtime-"));
const git = (...args) =>
  execFileSync("git", args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
try {
  const sha = git("rev-parse", "HEAD").toString().trim();
  const files = ["app", "public", "scripts", "install.mjs"];
  const archive = git("archive", sha, ...files, "package.json", "README.md");
  execFileSync("tar", ["-xf", "-", "-C", staging], { input: archive });
  const path = join(staging, "package.json");
  const pkg = JSON.parse(await readFile(path, "utf8"));
  delete pkg.bin;
  pkg.files = files;
  pkg.version += "-runtime.g" + sha.slice(0, 12);
  pkg.gitHead = sha;
  pkg.private = true;
  await writeFile(path, JSON.stringify(pkg, null, 2) + "\n");
  execFileSync("npm", ["pack", "--silent", "--pack-destination", destination], {
    cwd: staging,
    stdio: "inherit",
  });
} finally {
  await rm(staging, { recursive: true, force: true });
}
