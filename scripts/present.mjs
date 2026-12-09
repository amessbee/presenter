import { createServer, request } from "node:http";
import { createServer as createProbe } from "node:net";
import { spawn } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createPresenterRelay } from "./presenter/relay.mjs";

export function createPresentationServer(upstreamPort) {
  const server = createServer((req, res) => {
    if (relay.handle(req, res)) return;
    if (!relay.authorized(req)) {
      res.writeHead(403, { "Content-Type": "text/plain", "Cache-Control": "no-store" });
      res.end(
        "Scan the pairing QR code on the MacBook to open this presenter session.",
      );
      return;
    }
    const proxy = request(
      {
        hostname: "127.0.0.1",
        port: upstreamPort,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${upstreamPort}` },
      },
      (response) => {
        res.writeHead(response.statusCode, {
          ...response.headers,
          "Referrer-Policy": "no-referrer",
        });
        response.pipe(res);
      },
    );
    proxy.on("error", () => {
      if (!res.headersSent) res.writeHead(502);
      res.end("Lecture server is unavailable. Restart npm run present.");
    });
    req.on("aborted", () => proxy.destroy());
    req.pipe(proxy);
  });
  const relay = createPresenterRelay(server);
  server.on("upgrade", (req, socket, head) => {
    if (!relay.upgrade(req, socket, head)) socket.destroy();
  });
  server.on("close", () => relay.close());
  return { server, relay };
}

async function main() {
  if (!existsSync("dist/server/index.js")) {
    throw new Error("Build the slides first: npm run build");
  }
  const args = process.argv.slice(2);
  const port = Number(args[args.indexOf("--port") + 1] || 4173);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid --port");
  const probe = createProbe();
  await new Promise((done, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", done);
  });
  const upstreamPort = probe.address().port;
  await new Promise((done) => probe.close(done));
  const child = spawn(
    process.execPath,
    [
      resolve("node_modules/vinext/dist/cli.js"),
      "start",
      "-p",
      String(upstreamPort),
      "--hostname",
      "127.0.0.1",
    ],
    {
      stdio: "inherit",
      env: { ...process.env, WRANGLER_LOG_PATH: ".wrangler/wrangler.log" },
    },
  );
  const { server, relay } = createPresentationServer(upstreamPort);
  const stop = () => {
    relay.close();
    server.close();
    server.closeAllConnections();
    child.kill("SIGTERM");
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  child.once("error", (error) => {
    console.error(error.message);
    stop();
    process.exitCode = 1;
  });
  child.once("exit", (code) => {
    stop();
    process.exitCode = code ?? 0;
  });
  try {
    const deadline = Date.now() + 60_000;
    while (true) {
      if (child.exitCode !== null) throw new Error("Lecture server stopped.");
      try {
        if ((await fetch(`http://127.0.0.1:${upstreamPort}`)).ok) break;
      } catch {
        /* Starting. */
      }
      if (Date.now() > deadline)
        throw new Error("Lecture server did not become ready.");
      await new Promise((done) => setTimeout(done, 200));
    }
    await new Promise((done, reject) => {
      server.once("error", reject);
      server.listen(port, "0.0.0.0", done);
    });
    console.log(
      `\nOpen http://localhost:${port} on the MacBook, choose a lecture, then Connect tablet.\nKeep this terminal open. Both devices must use the same trusted Wi-Fi.\n`,
    );
  } catch (error) {
    stop();
    throw error;
  }
}
if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
