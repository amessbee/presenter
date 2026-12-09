import { presenterPrefix } from "./protocol.mjs";
import type { Credentials } from "./types";

export type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "ended";
export function connectPresenter(
  credentials: Credentials,
  receive: (message: unknown) => void,
  status: (value: ConnectionStatus) => void,
) {
  let socket: WebSocket | undefined;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let delay = 500;
  let lastReceived = Date.now();
  const open = () => {
    clearTimeout(retry);
    if (stopped || !navigator.onLine) return;
    const url = new URL(`${presenterPrefix}/socket`, location.origin);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    Object.entries(credentials).forEach(([key, value]) =>
      url.searchParams.set(key, value),
    );
    const ws = new WebSocket(url);
    socket = ws;
    ws.onopen = () => {
      if (stopped || socket !== ws) {
        ws.close();
        return;
      }
      delay = 500;
      lastReceived = Date.now();
      status("connected");
    };
    ws.onmessage = (event) => {
      if (stopped || socket !== ws) return;
      lastReceived = Date.now();
      try {
        const message = JSON.parse(event.data);
        if (message.type !== "pong") receive(message);
      } catch {
        ws.close(1008, "Invalid response");
      }
    };
    ws.onclose = (event) => {
      if (stopped || socket !== ws) return;
      if ([4001, 4002, 1008].includes(event.code)) {
        stopped = true;
        status("ended");
        return;
      }
      status("reconnecting");
      retry = setTimeout(open, delay);
      delay = Math.min(5000, delay * 2);
    };
    ws.onerror = () => ws.close();
  };
  const offline = () => {
    if (stopped) return;
    clearTimeout(retry);
    socket?.close();
    status("reconnecting");
  };
  const online = () => {
    if (stopped) return;
    socket?.close();
    status("reconnecting");
    open();
  };
  window.addEventListener("offline", offline);
  window.addEventListener("online", online);
  // Browser WebSocket ping frames are hidden from JS. An application heartbeat
  // also detects silent network loss, including tablets returning from sleep.
  const heartbeat = setInterval(() => {
    if (stopped || socket?.readyState !== WebSocket.OPEN) return;
    if (Date.now() - lastReceived > 15_000) online();
    else socket.send(JSON.stringify({ type: "ping" }));
  }, 5000);
  status("connecting");
  open();
  return {
    send(message: unknown) {
      if (stopped || !navigator.onLine || socket?.readyState !== WebSocket.OPEN)
        return false;
      if (socket.bufferedAmount > 512 * 1024) {
        online();
        return false;
      }
      socket.send(JSON.stringify(message));
      return true;
    },
    close() {
      stopped = true;
      clearTimeout(retry);
      clearInterval(heartbeat);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      socket?.close();
    },
  };
}
