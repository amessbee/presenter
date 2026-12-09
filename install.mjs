import { cp, mkdir, readlink, symlink } from "node:fs/promises";
import { resolve, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const source = dirname(fileURLToPath(import.meta.url));
const course = process.cwd();
const runtime = resolve(course, ".presenter");
await mkdir(runtime, { recursive: true });
for (const path of ["app", "scripts", "public"]) {
  await cp(resolve(source, path), resolve(runtime, path), { recursive: true });
}
for (const path of ["data", "app/presentation/lectures", "app/presentation/shared"]) {
  const destination = resolve(runtime, path);
  const target = relative(dirname(destination), resolve(course, path));
  try {
    await symlink(target, destination, "dir");
  } catch (error) {
    if (error.code !== "EEXIST" || (await readlink(destination)) !== target)
      throw error;
  }
}
