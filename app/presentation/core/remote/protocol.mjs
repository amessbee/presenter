export const presenterPrefix = "/__presenter";
export const maxMessageBytes = 4 * 1024 * 1024;
export const remoteCommands = ["previous", "next", "reveal", "undo", "clear", "notes"];

const finite = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
export function validPoints(points) {
  return (
    Array.isArray(points) &&
    points.length > 0 &&
    points.length <= 512 &&
    points.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        finite(p[0], 0, 1000) &&
        finite(p[1], 0, 562.5),
    )
  );
}
export function validTabletMessage(message) {
  if (
    !message ||
    typeof message !== "object" ||
    typeof message.viewId !== "string" ||
    message.viewId.length > 160
  )
    return false;
  if (message.type === "command") return remoteCommands.includes(message.command);
  if (!Number.isSafeInteger(message.id) || message.id < 1) return false;
  if (message.type === "ink-end") return true;
  if (message.type === "ink-points") return validPoints(message.points);
  if (message.type !== "ink-start") return false;
  return (
    ["pen", "highlighter"].includes(message.tool) &&
    /^#[0-9a-f]{6}$/i.test(message.color) &&
    finite(message.width, 1, 32) &&
    validPoints(message.points)
  );
}
