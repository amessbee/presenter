import { randomBytes, randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadLecture, saveDocuments, EditorError } from "./store.mjs";

export function slideEditorPlugin() {
  let root,
    queue = Promise.resolve();
  const token = randomBytes(32).toString("hex");
  return {
    name: "local-slide-editor",
    enforce: "pre",
    apply: "serve",
    configResolved(config) {
      root = config.root;
    },
    configureServer(server) {
      server.middlewares.use("/__slide-editor", async (req, res) => {
        const send = (status, data) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(data));
        };
        try {
          const host = req.headers.host ?? "";
          if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host))
            throw new EditorError(
              "The source editor is available on this computer only.",
              403,
            );
          if (
            req.headers.origin &&
            req.headers.origin !== `http://${host}` &&
            req.headers.origin !== `https://${host}`
          )
            throw new EditorError("Cross-origin requests are not allowed.", 403);
          if (req.headers["sec-fetch-site"] === "cross-site")
            throw new EditorError("Cross-site requests are not allowed.", 403);
          const path = new URL(req.url, "http://localhost").pathname;
          if (req.method === "GET" && path === "/catalog") {
            const lectures = JSON.parse(
              await readFile(join(root, "data/lectures.json"), "utf8"),
            );
            return send(200, {
              token,
              lectures: lectures.filter((l) => l.deckSource !== "outline"),
            });
          }
          const match = path.match(/^\/lectures\/(\d{2})(\/assets)?$/);
          if (!match) throw new EditorError("Editor endpoint not found.", 404);
          const id = match[1];
          if (req.method === "GET" && !match[2])
            return send(200, await loadLecture(root, id));
          if (req.method !== "POST") throw new EditorError("Method not allowed.", 405);
          if (req.headers["x-slide-editor-token"] !== token)
            throw new EditorError("Refresh the editor to reconnect.", 403);
          let body = "";
          for await (const chunk of req) {
            body += chunk;
            if (Buffer.byteLength(body) > 8 * 1024 * 1024)
              throw new EditorError("Choose an image smaller than 5 MB.", 413);
          }
          const data = JSON.parse(body);
          if (match[2]) {
            const deck = await loadLecture(root, id),
              bytes = Buffer.from(data.base64 ?? "", "base64");
            const signatures = {
              png: bytes
                .subarray(0, 8)
                .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
              jpg: bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
              webp:
                bytes.toString("ascii", 0, 4) === "RIFF" &&
                bytes.toString("ascii", 8, 12) === "WEBP",
              gif: ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)),
            };
            const ext = Object.keys(signatures).find((k) => signatures[k]);
            if (!ext || bytes.length > 5 * 1024 * 1024)
              throw new EditorError("Use a PNG, JPEG, WebP, or GIF image under 5 MB.");
            const filename = `editor-${randomUUID()}.${ext}`,
              directory = join(root, "public/lectures", deck.lecture.slug);
            await mkdir(directory, { recursive: true });
            await writeFile(join(directory, filename), bytes);
            return send(200, { url: `/lectures/${deck.lecture.slug}/${filename}` });
          }
          const result = queue.then(() => saveDocuments(root, id, data.changes));
          queue = result.catch(() => {});
          return send(200, await result);
        } catch (error) {
          send(error.status ?? 500, { error: error.message });
        }
      });
    },
  };
}
