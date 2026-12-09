import { randomBytes, timingSafeEqual } from "node:crypto";
import { networkInterfaces } from "node:os";
import { WebSocketServer, WebSocket } from "ws";
import {
  presenterPrefix as prefix,
  maxMessageBytes,
  validTabletMessage,
} from "../../app/presentation/core/remote/protocol.mjs";

const lifetime = 4 * 60 * 60 * 1000;
const secret = () => randomBytes(24).toString("hex");
const equal = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  /^[a-f0-9]{48}$/.test(a) &&
  /^[a-f0-9]{48}$/.test(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const isLoopback = (address) =>
  ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(address);
const cookieName = "presenter_session";
const send = (socket, data) => {
  if (socket?.readyState === WebSocket.OPEN) {
    if (socket.bufferedAmount > maxMessageBytes * 2)
      socket.close(4008, "Slow connection");
    else socket.send(JSON.stringify(data));
  }
};
export function createPresenterRelay(server) {
  const rooms = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: maxMessageBytes });
  const remove = (id) => {
    const room = rooms.get(id);
    rooms.delete(id);
    room?.host?.close(4001, "Session ended");
    room?.tablet?.close(4001, "Session ended");
  };
  const getRoom = (id) => {
    const room = rooms.get(id);
    if (room && Date.now() < room.expires) return room;
    if (room) remove(id);
  };
  const localHost = (req) =>
    /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(req.headers.host ?? "");
  const authorized = (req) => {
    if (isLoopback(req.socket.remoteAddress) && localHost(req)) return true;
    const cookie = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(`${cookieName}=`))
      ?.slice(cookieName.length + 1);
    if (!cookie) return false;
    const [id, token] = cookie.split(".");
    return equal(getRoom(id)?.tabletToken, token);
  };
  const sameOrigin = (req) => req.headers.origin === `http://${req.headers.host}`;
  const respond = (res, status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    res.end(JSON.stringify(body));
  };
  const handle = (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (!url.pathname.startsWith(prefix)) return false;
    if (url.pathname === `${prefix}/session` && req.method === "POST") {
      if (
        !isLoopback(req.socket.remoteAddress) ||
        !localHost(req) ||
        !sameOrigin(req)
      ) {
        respond(res, 403, { error: "Start pairing on the MacBook using localhost." });
        return true;
      }
      if (rooms.size >= 8) {
        respond(res, 429, { error: "End an existing presenter session first." });
        return true;
      }
      const id = secret();
      const room = {
        hostToken: secret(),
        tabletToken: secret(),
        expires: Date.now() + lifetime,
      };
      rooms.set(id, room);
      const port = server.address().port;
      const addresses = [
        ...new Set(
          Object.values(networkInterfaces())
            .flat()
            .filter((net) => net && net.family === "IPv4" && !net.internal)
            .map((net) => net.address),
        ),
      ];
      respond(res, 201, {
        id,
        hostToken: room.hostToken,
        links: (addresses.length ? addresses : ["127.0.0.1"]).map(
          (ip) => `http://${ip}:${port}${prefix}/pair/${id}/${room.tabletToken}`,
        ),
      });
      return true;
    }
    const pair = url.pathname.match(
      /^\/__presenter\/pair\/([a-f0-9]{48})\/([a-f0-9]{48})$/,
    );
    if (pair && req.method === "GET" && equal(getRoom(pair[1])?.tabletToken, pair[2])) {
      res.writeHead(303, {
        Location: `/tablet#${pair[1]}.${pair[2]}`,
        "Set-Cookie": `${cookieName}=${pair[1]}.${pair[2]}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${lifetime / 1000}`,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      });
      res.end();
      return true;
    }
    respond(res, 404, {
      error: "Presenter session not found. Pair again on the MacBook.",
    });
    return true;
  };
  const upgrade = (req, socket, head) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname !== `${prefix}/socket`) return false;
    const room = getRoom(url.searchParams.get("id"));
    const role = url.searchParams.get("role");
    const token = url.searchParams.get("token");
    if (
      !sameOrigin(req) ||
      !room ||
      !["host", "tablet"].includes(role) ||
      !equal(token, room[`${role}Token`]) ||
      (role === "host" && (!isLoopback(req.socket.remoteAddress) || !localHost(req)))
    ) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      return true;
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      room[role]?.close(4002, "Connected in another tab");
      room[role] = ws;
      const peer = role === "host" ? "tablet" : "host";
      ws.alive = true;
      ws.on("pong", () => {
        ws.alive = true;
      });
      send(ws, { type: "peer", connected: room[peer]?.readyState === WebSocket.OPEN });
      send(room[peer], { type: "peer", connected: true });
      ws.on("error", () => ws.terminate());
      ws.on("message", (bytes, binary) => {
        if (room[role] !== ws || binary) return;
        let message;
        try {
          message = JSON.parse(bytes.toString());
        } catch {
          return ws.close(1008, "Invalid message");
        }
        if (!message || typeof message !== "object")
          return ws.close(1008, "Invalid message");
        if (message.type === "ping") {
          send(ws, { type: "pong" });
        } else if (role === "host" && message.type === "end") {
          remove(url.searchParams.get("id"));
        } else if (role === "host" && ["view", "ink"].includes(message.type)) {
          send(room.tablet, message);
        } else if (role === "tablet" && validTabletMessage(message)) {
          send(room.host, message);
        } else ws.close(1008, "Invalid message");
      });
      ws.on("close", () => {
        if (room[role] !== ws) return;
        room[role] = undefined;
        send(room[peer], { type: "peer", connected: false });
      });
    });
    return true;
  };
  const heartbeat = setInterval(() => {
    for (const [id, room] of rooms) {
      if (Date.now() >= room.expires) {
        remove(id);
        continue;
      }
      for (const role of ["host", "tablet"]) {
        const ws = room[role];
        if (!ws) continue;
        if (!ws.alive) ws.terminate();
        else {
          ws.alive = false;
          ws.ping();
        }
      }
    }
  }, 5000);
  heartbeat.unref();
  return {
    handle,
    upgrade,
    authorized,
    close() {
      clearInterval(heartbeat);
      for (const id of rooms.keys()) remove(id);
      for (const ws of wss.clients) ws.terminate();
      wss.close();
    },
  };
}
