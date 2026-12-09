import { readFile } from "node:fs/promises";

// Read the authored modules behind an entry point, including ordered CSS imports.
// JSON content is loaded separately through readLectureContent.
export async function readSourceTree(entry, seen = new Set()) {
  if (seen.has(entry.href)) return "";
  seen.add(entry.href);
  const source = await readFile(entry, "utf8");
  const imports = source.matchAll(
    /(?:\bfrom\s*|\bimport\s*|@import\s*)["'](\.[^"']+)["']/g,
  );
  const dependencies = [];
  for (const [, specifier] of imports) {
    if (/\.(json|svg|png|jpe?g|webp)$/.test(specifier)) continue;
    const extensions = /\.(?:[cm]?[jt]sx?|css)$/.test(specifier)
      ? [""]
      : [".ts", ".tsx", ".mjs", "/index.ts", "/index.tsx"];
    let loaded = false;
    for (const extension of extensions) {
      const dependency = new URL(`${specifier}${extension}`, entry);
      try {
        dependencies.push(await readSourceTree(dependency, seen));
        loaded = true;
        break;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        seen.delete(dependency.href);
      }
    }
    if (!loaded) throw new Error(`Cannot resolve ${specifier} from ${entry.pathname}`);
  }
  return [source, ...dependencies].join("\n");
}
