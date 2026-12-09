const TAU = 2 * Math.PI;
const majorRadius = 2.2;
const minorRadius = 0.8;

type Point3 = { x: number; y: number; z: number };
type Projected = { x: number; y: number; depth: number };
type Sample = Projected & { distance: number; front: boolean };

export type SurfaceLoop = {
  label: string;
  winding: [number, number];
  offset: [number, number];
  color: string;
};

function pointOnSurface(u: number, v: number): Point3 {
  const radius = majorRadius + minorRadius * Math.cos(v);
  return {
    x: radius * Math.cos(u),
    y: radius * Math.sin(u),
    z: minorRadius * Math.sin(v),
  };
}

function project(point: Point3): Projected {
  const x = point.x * Math.cos(-0.35) - point.y * Math.sin(-0.35);
  const y = point.x * Math.sin(-0.35) + point.y * Math.cos(-0.35);
  return {
    x: 320 + 88 * x,
    y: 195 + 88 * (0.55 * y - 0.835 * point.z),
    depth: 0.835 * y + 0.55 * point.z,
  };
}

function coordinates(point: Projected) {
  return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
}

export const surfaceTiles = Array.from({ length: 64 * 24 }, (_, index) => {
  const u = (Math.floor(index / 24) / 64) * TAU;
  const v = ((index % 24) / 24) * TAU;
  const du = TAU / 64;
  const dv = TAU / 24;
  const points = [
    project(pointOnSurface(u, v)),
    project(pointOnSurface(u + du, v)),
    project(pointOnSurface(u + du, v + dv)),
    project(pointOnSurface(u, v + dv)),
  ];
  const light =
    0.5 +
    0.5 *
      (-0.35 * Math.cos(u + du / 2) * Math.cos(v + dv / 2) -
        0.45 * Math.sin(u + du / 2) * Math.cos(v + dv / 2) +
        0.82 * Math.sin(v + dv / 2));
  return {
    points,
    outline: points.map(coordinates).join(" "),
    depth: points.reduce((sum, point) => sum + point.depth, 0) / 4,
    fill: `hsl(${199 - light * 14} 48% ${12 + light * 25}%)`,
  };
}).sort((a, b) => a.depth - b.depth);

function triangleDepth(p: Projected, a: Projected, b: Projected, c: Projected) {
  const denominator = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  if (Math.abs(denominator) < 0.001) return -Infinity;
  const wa = ((b.y - c.y) * (p.x - c.x) + (c.x - b.x) * (p.y - c.y)) / denominator;
  const wb = ((c.y - a.y) * (p.x - c.x) + (a.x - c.x) * (p.y - c.y)) / denominator;
  const wc = 1 - wa - wb;
  return Math.min(wa, wb, wc) >= 0
    ? wa * a.depth + wb * b.depth + wc * c.depth
    : -Infinity;
}

function isVisible(point: Projected) {
  // A depth check makes hidden portions dashed, including across the torus hole.
  return !surfaceTiles.some(({ points: [a, b, c, d] }) => {
    const depth = Math.max(
      triangleDepth(point, a, b, c),
      triangleDepth(point, a, c, d),
    );
    return depth > point.depth + 0.045;
  });
}

export function makeSurfaceLoop(loop: SurfaceLoop) {
  let distance = 0;
  let previous: Point3 | undefined;
  const samples: Sample[] = Array.from({ length: 361 }, (_, index) => {
    const t = index / 360;
    const point = pointOnSurface(
      loop.offset[0] + TAU * loop.winding[0] * t,
      loop.offset[1] + TAU * loop.winding[1] * t,
    );
    if (previous) {
      distance += Math.hypot(
        point.x - previous.x,
        point.y - previous.y,
        point.z - previous.z,
      );
    }
    previous = point;
    const projected = project(point);
    return { ...projected, distance, front: isVisible(projected) };
  });
  return { ...loop, samples, length: distance };
}

export type MeasuredLoop = ReturnType<typeof makeSurfaceLoop>;

export function traceSurfaceLoop(loop: MeasuredLoop, distance: number) {
  const front: string[] = [];
  const back: string[] = [];
  let tip = loop.samples[0];
  let previousFront: boolean | undefined;
  for (let index = 1; index < loop.samples.length; index++) {
    const start = loop.samples[index - 1];
    if (start.distance >= distance) break;
    const end = loop.samples[index];
    const fraction = Math.min(
      1,
      (distance - start.distance) / (end.distance - start.distance),
    );
    tip = {
      ...end,
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    };
    const path = end.front ? front : back;
    if (previousFront !== end.front) path.push(`M${coordinates(start)}`);
    path.push(`L${coordinates(tip)}`);
    previousFront = end.front;
  }
  return { front: front.join(""), back: back.join(""), tip };
}
