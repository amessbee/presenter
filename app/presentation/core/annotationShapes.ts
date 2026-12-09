export type ShapeKind =
  | "circle"
  | "ellipse"
  | "rectangle"
  | "square"
  | "line"
  | "arrow"
  | "brace"
  | "bracket"
  | "brace-close"
  | "bracket-close"
  | "parenthesis"
  | "parenthesis-close";
export type ShapePoint = [number, number];

export const shapeChoices: { kind: ShapeKind; label: string }[] = [
  { kind: "circle", label: "Circle" },
  { kind: "ellipse", label: "Ellipse" },
  { kind: "rectangle", label: "Rectangle" },
  { kind: "square", label: "Square" },
  { kind: "line", label: "Line segment" },
  { kind: "arrow", label: "Arrow" },
  { kind: "brace", label: "Opening curly bracket" },
  { kind: "brace-close", label: "Closing curly bracket" },
  { kind: "bracket", label: "Opening square bracket" },
  { kind: "bracket-close", label: "Closing square bracket" },
  { kind: "parenthesis", label: "Opening parenthesis" },
  { kind: "parenthesis-close", label: "Closing parenthesis" },
];

export function isClosedShape(kind: ShapeKind) {
  return ["circle", "ellipse", "rectangle", "square"].includes(kind);
}

export function shapeCenter(points: ShapePoint[]): ShapePoint {
  const { x, y, width, height } = shapeBounds(points);
  return [x + width / 2, y + height / 2];
}

export function rotatePoint(
  point: ShapePoint,
  center: ShapePoint,
  angle: number,
): ShapePoint {
  const radians = (angle * Math.PI) / 180;
  const dx = point[0] - center[0],
    dy = point[1] - center[1];
  return [
    center[0] + dx * Math.cos(radians) - dy * Math.sin(radians),
    center[1] + dx * Math.sin(radians) + dy * Math.cos(radians),
  ];
}

export function normalizeAngle(angle: number) {
  return ((angle % 360) + 360) % 360;
}

/** Keep the opposite handle fixed in slide space, including after rotation. */
export function resizeShape(
  points: ShapePoint[],
  handle: number,
  point: ShapePoint,
  angle: number,
): ShapePoint[] {
  const anchor = rotatePoint(points[1 - handle], shapeCenter(points), angle);
  const center: ShapePoint = [(anchor[0] + point[0]) / 2, (anchor[1] + point[1]) / 2];
  const next = [...points];
  next[1 - handle] = rotatePoint(anchor, center, -angle);
  next[handle] = rotatePoint(point, center, -angle);
  return next;
}

export function stretchShape(
  points: ShapePoint[],
  axis: 0 | 1,
  factor: number,
): ShapePoint[] {
  const center = shapeCenter(points);
  const size = Math.abs(points[1][axis] - points[0][axis]);
  const scale = size ? Math.max(4, Math.min(2000, size * factor)) / size : 1;
  return points.map((point) => {
    const next: ShapePoint = [...point];
    next[axis] = center[axis] + (point[axis] - center[axis]) * scale;
    return next;
  });
}

export function shapeBounds(points: ShapePoint[]) {
  const [start = [0, 0], end = start] = points;
  return {
    x: Math.min(start[0], end[0]),
    y: Math.min(start[1], end[1]),
    width: Math.abs(end[0] - start[0]),
    height: Math.abs(end[1] - start[1]),
  };
}

export function shapeEndpoint(
  kind: ShapeKind,
  start: ShapePoint,
  point: ShapePoint,
): ShapePoint {
  if (kind !== "circle" && kind !== "square") return point;
  const dx = point[0] - start[0];
  const dy = point[1] - start[1];
  const size = Math.min(
    Math.max(Math.abs(dx), Math.abs(dy)),
    dx < 0 ? start[0] : 1000 - start[0],
    dy < 0 ? start[1] : 562.5 - start[1],
  );
  return [start[0] + (dx < 0 ? -size : size), start[1] + (dy < 0 ? -size : size)];
}

export function moveShape(
  points: ShapePoint[],
  delta: ShapePoint,
  angle = 0,
): ShapePoint[] {
  const { x, y, width, height } = shapeBounds(points);
  const corners: ShapePoint[] = [
    [x, y],
    [x + width, y],
    [x, y + height],
    [x + width, y + height],
  ];
  const rotated = corners.map((point) =>
    rotatePoint(point, shapeCenter(points), angle),
  );
  const xs = rotated.map((point) => point[0]);
  const ys = rotated.map((point) => point[1]);
  const bounds = {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
  const dx = Math.max(-bounds.x, Math.min(1000 - bounds.x - bounds.width, delta[0]));
  const dy = Math.max(-bounds.y, Math.min(562.5 - bounds.y - bounds.height, delta[1]));
  return points.map(([x, y]) => [x + dx, y + dy]);
}

/** Paths stay in slide coordinates, including brackets rotated inside their bounds. */
export function shapePath(
  kind: ShapeKind,
  points: ShapePoint[],
  rotation = 0,
  strokeWidth = 4,
) {
  const [start = [0, 0], end = start] = points;
  const { x, y, width: w, height: h } = shapeBounds(points);
  const coord = (u: number, v: number) => {
    if (kind.endsWith("-close")) u = 1 - u;
    for (let turn = 0; turn < rotation % 4; turn++) [u, v] = [1 - v, u];
    return `${x + u * w},${y + v * h}`;
  };
  if (kind === "circle" || kind === "ellipse") {
    const rx = w / 2;
    const ry = h / 2;
    return `M${x},${y + ry}a${rx},${ry} 0 1 0 ${w},0a${rx},${ry} 0 1 0 ${-w},0Z`;
  }
  if (kind === "rectangle" || kind === "square") {
    return `M${x},${y}h${w}v${h}h${-w}Z`;
  }
  if (kind === "parenthesis" || kind === "parenthesis-close") {
    return `M${coord(1, 0)}C${coord(-0.3, 0.25)} ${coord(-0.3, 0.75)} ${coord(1, 1)}`;
  }
  if (kind === "bracket" || kind === "bracket-close") {
    return `M${coord(1, 0)}L${coord(0, 0)}L${coord(0, 1)}L${coord(1, 1)}`;
  }
  if (kind === "brace" || kind === "brace-close") {
    return [
      `M${coord(1, 0)}`,
      `C${coord(0.5, 0)} ${coord(0.5, 0.1)} ${coord(0.5, 0.25)}`,
      `C${coord(0.5, 0.4)} ${coord(0.5, 0.5)} ${coord(0, 0.5)}`,
      `C${coord(0.5, 0.5)} ${coord(0.5, 0.6)} ${coord(0.5, 0.75)}`,
      `C${coord(0.5, 0.9)} ${coord(0.5, 1)} ${coord(1, 1)}`,
    ].join(" ");
  }
  const line = `M${start.join(",")}L${end.join(",")}`;
  if (kind === "line") return line;
  const angle = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const size = Math.min(length * 0.35, Math.max(12, strokeWidth * 3));
  const head = (direction: number) =>
    [
      end[0] - size * Math.cos(angle + (direction * Math.PI) / 6),
      end[1] - size * Math.sin(angle + (direction * Math.PI) / 6),
    ].join(",");
  return `${line}M${head(-1)}L${end.join(",")}L${head(1)}`;
}
