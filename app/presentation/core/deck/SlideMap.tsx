import { useId, useLayoutEffect, useRef, useState } from "react";
import type { DeckController } from "./useDeckController";
import { controlShortcuts, matchesShortcut } from "../keyboardShortcuts";
import "../styles/slide-map.css";

type Graph = NonNullable<DeckController["liveGraph"]>;
type Point = { x: number; y: number; id: number };
type Lane = { name: string; ids: number[] };
type Edge = { to: number; from: number; kind: string };
const width = 1420;
const palette = [
  "#8bc2ff",
  "#a6a8fc",
  "#5dd5c6",
  "#75c3f6",
  "#d2a8ff",
  "#f2af8f",
  "#8ad8b4",
  "#c2caee",
];

// Keep a stable reading order, even as the focus moves across the graph.
function allSlides(graph: Graph, ids: number[]) {
  const lanes: Lane[] = [];
  const grouped = ids.some((id) => graph.slides[id].graphGroup);
  const columns = grouped
    ? 19
    : Math.min(21, Math.max(4, Math.ceil(Math.sqrt(ids.length * 1.8))));
  let group = "";
  for (const id of ids) {
    const name = graph.slides[id].graphGroup ?? "";
    const last = lanes.at(-1);
    if (!last || name !== group || last.ids.length === columns) {
      lanes.push({ name, ids: [] });
      group = name;
    }
    lanes.at(-1)!.ids.push(id);
  }
  const height = Math.max(620, 48 + 58 * lanes.length);
  const pitch = Math.min(110, (height - 40) / lanes.length);
  const y = (row: number) =>
    height / 2 + pitch * (row - (lanes.length - 1) / 2);
  const left = grouped ? 225 : 60;
  const dx = Math.min(130, (width - left - 46) / (columns - 1));
  const points = lanes.flatMap((lane, row) =>
    lane.ids.map((id, col) => ({
      id,
      x: grouped
        ? left + col * dx
        : width / 2 + (col - (lane.ids.length - 1) / 2) * dx,
      y: y(row),
    })),
  );
  return { height, points, lanes, y };
}

function neighborhood(index: number, edges: Edge[]) {
  const count = Math.ceil(edges.length / 2);
  const height = Math.max(570, count * 103 + 24);
  const nodes = edges.map(({ to: id }, i) => {
    const rows = i % 2 ? Math.floor(edges.length / 2) : count;
    const t = rows === 1 ? 0 : (Math.floor(i / 2) / (rows - 1)) * 2 - 1;
    return {
      id,
      x: width / 2 + (i % 2 ? 1 : -1) * (336 - 82 * t * t),
      y: height / 2 + t * Math.min(height / 2 - 65, (rows - 1) * 93),
    };
  });
  return [{ id: index, x: width / 2, y: height / 2 }, ...nodes];
}

// Trim the curve along its end tangents so the arrow meets the node's rim.
function path(
  a: Point,
  b: Point,
  r1: number,
  r2: number,
  local: boolean,
  obstacles?: Point[],
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  let bend = local || d < 100 ? 0 : Math.min(115, d * 0.24);
  if (obstacles && bend) {
    // In a dense grid choose the curve with the clearest path to the arrowhead.
    // In the chord's coordinate system each quadratic is a simple parabola.
    let best = Infinity;
    for (const candidate of [
      bend,
      -bend,
      0,
      42,
      -42,
      60,
      -60,
      88,
      -88,
      132,
      -132,
    ]) {
      let cost = Math.abs(candidate) / 1000;
      for (const p of obstacles) {
        if (p === a || p === b) continue;
        const x = p.x - a.x,
          y = p.y - a.y;
        const t = (x * dx + y * dy) / (d * d);
        if (t <= 0 || t >= 1) continue;
        const gap = Math.abs(
          (x * dy - y * dx) / d - 2 * t * (1 - t) * candidate,
        );
        cost += Math.max(0, 24 - gap) ** 2 * (t > 0.85 ? 4 : 1);
      }
      if (cost < best) {
        best = cost;
        bend = candidate;
      }
    }
  }
  const cx = (a.x + b.x) / 2 + (dy * bend) / d;
  const cy = (a.y + b.y) / 2 - (dx * bend) / d;
  const end = (p: Point, r: number) => {
    const f = r / Math.hypot(cx - p.x, cy - p.y);
    return p.x + (cx - p.x) * f + " " + (p.y + (cy - p.y) * f);
  };
  return "M" + end(a, r1) + " Q" + cx + " " + cy + " " + end(b, r2);
}

export function SlideMap({
  graph,
  active,
  jump,
  close,
}: {
  graph: Graph;
  active: number[];
  jump: (to: number) => void;
  close: () => void;
}) {
  const { slides, index, origin, number, positions } = graph;
  const dialog = useRef<HTMLDialogElement>(null);
  const arrow = useId().replace(/[^a-z0-9]/gi, "");
  const [local, setLocal] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  const ids = active.includes(index)
    ? active
    : [...active, index].sort((a, b) => a - b);
  const available = new Set(ids);
  const at = ids.indexOf(index);
  const outgoing: Edge[] = [];
  const add = (to: number | undefined, kind: string) => {
    if (
      to === undefined ||
      !available.has(to) ||
      to === index ||
      outgoing.some((e) => e.to === to)
    )
      return;
    outgoing.push({ from: index, to, kind });
  };
  add(ids[at - 1], "Previous");
  add(ids[at + 1], "Next");
  add(origin, "Return");
  for (const target of slides[index].graphTargets ?? [])
    add(positions.get(target), "Linked");
  const direct = new Map(outgoing.map((e) => [e.to, e.kind]));
  const layout = allSlides(graph, ids);
  const points = local ? neighborhood(index, outgoing) : layout.points;
  const height = local ? points[0].y * 2 : layout.height;
  const coordinates = new Map(points.map((p) => [p.id, p]));
  const background: Edge[] = [];
  if (!local) {
    const incoming = new Map<string, number>();
    for (const id of ids)
      for (const name of slides[id].graphTargets ?? [])
        incoming.set(name, (incoming.get(name) ?? 0) + 1);
    const used = new Set<string>();
    const connect = (from: number, to: number | undefined, kind: string) => {
      if (
        to === undefined ||
        from === to ||
        to === index ||
        from === index ||
        !available.has(to)
      )
        return;
      const key = Math.min(from, to) + "/" + Math.max(from, to);
      if (!used.has(key)) background.push({ from, to, kind });
      used.add(key);
    };
    ids.forEach((id, i) => {
      if (i && layout.points[i - 1].y === layout.points[i].y)
        connect(ids[i - 1], id, "spine");
    });
    // Suppress only background fan-in to navigation hubs. Always show every
    // outgoing edge of the current slide, including the outline and indexes.
    for (const id of ids)
      for (const name of slides[id].graphTargets ?? []) {
        if ((incoming.get(name) ?? 0) < 12)
          connect(id, positions.get(name), "other");
      }
  }
  const select = (to: number) => {
    close();
    if (to !== index) jump(to);
  };
  const search = query.trim().toLowerCase();
  const hits = search
    ? ids.filter((id) =>
        /^\d+$/.test(search)
          ? number(id) === Number(search)
          : [slides[id].title, slides[id].short, slides[id].graphGroup].some(
              (s) => s?.toLowerCase().includes(search),
            ),
      )
    : [];
  const focus = hover ?? hits[0] ?? index;
  const radius = (id: number) =>
    local
      ? id === index
        ? 54
        : 29
      : id === index
        ? 22
        : direct.has(id)
          ? 18
          : 16;
  const description = (id: number) => number(id) + " · " + slides[id].title;
  return (
    <dialog
      ref={dialog}
      className="slide-map"
      aria-label="Slide map"
      data-slide-interactive
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (
          e.key === "Escape" ||
          (!(e.target instanceof HTMLInputElement) &&
            matchesShortcut(e.nativeEvent, controlShortcuts.map.keys))
        ) {
          e.preventDefault();
          if (!e.repeat) close();
        }
      }}
    >
      <header>
        <div className="map-title">
          <span>
            Slide map <b> / </b> {ids.length} slides
          </span>
          <h2>{description(index)}</h2>
        </div>
        <div className="map-switch">
          <button
            aria-pressed={!local}
            onClick={() => {
              setLocal(false);
              setHover(null);
            }}
          >
            All slides
          </button>
          <button
            aria-pressed={local}
            onClick={() => {
              setLocal(true);
              setHover(null);
              setQuery("");
            }}
          >
            Nearby
          </button>
        </div>
        <button
          className="map-close"
          aria-label="Close map"
          title="Close (Esc)"
          onClick={close}
        >
          ×
        </button>
      </header>
      <div className="map-canvas">
        <svg
          viewBox={"0 0 " + width + " " + height}
          aria-label="Slide connections"
          role="group"
        >
          <defs>
            <marker
              id={arrow}
              markerWidth="9"
              markerHeight="10"
              refX="8"
              refY="5"
              orient="auto"
              markerUnits="userSpaceOnUse"
            >
              <path d="M0 0 9 5 0 10 2.5 5Z" fill="#60f5d8" />
            </marker>
          </defs>
          {!local &&
            layout.lanes.map(
              (lane, i) =>
                lane.name &&
                layout.lanes[i - 1]?.name !== lane.name && (
                  <g key={i} transform={"translate(19 " + layout.y(i) + ")"}>
                    <circle r="4.6" fill={palette[i % palette.length]} />
                    <text x="15" y="6" className="map-group">
                      {lane.name.length > 19
                        ? lane.name.slice(0, 18) + "…"
                        : lane.name}
                    </text>
                  </g>
                ),
            )}
          {background.map(({ from, to, kind }) => (
            <path
              className={"map-" + kind}
              key={from + "-" + to}
              d={path(
                coordinates.get(from)!,
                coordinates.get(to)!,
                17,
                17,
                false,
              )}
              onMouseEnter={() => setHover(to)}
              onMouseLeave={() => setHover(null)}
              onClick={() => select(to)}
              markerEnd={hover === to ? "url(#" + arrow + ")" : undefined}
            >
              <title>{description(to)}</title>
            </path>
          ))}
          {outgoing.map(({ to }) => {
            const d = path(
              coordinates.get(index)!,
              coordinates.get(to)!,
              radius(index) + 2,
              radius(to) + 2,
              local,
              points,
            );
            return (
              <g
                key={to}
                className="map-edge"
                data-to={to + 1}
                data-hover={focus === to}
                onMouseEnter={() => setHover(to)}
                onMouseLeave={() => setHover(null)}
                onClick={() => select(to)}
              >
                <title>{description(to)}</title>
                <path d={d} stroke="#081729" strokeWidth={local ? 9 : 6} />
                <path
                  d={d}
                  className="map-route"
                  strokeWidth={local ? 3.4 : 2.6}
                  markerEnd={"url(#" + arrow + ")"}
                />
                <path d={d} stroke="transparent" strokeWidth="18" />
              </g>
            );
          })}
          {points.map(({ id, x, y }) => {
            const current = id === index;
            const side = x < width / 2 ? -1 : 1;
            const r = radius(id);
            const label = slides[id].short || slides[id].title;
            const selected = focus === id || hits.includes(id);
            return (
              <g
                key={id}
                role="button"
                tabIndex={0}
                aria-current={current ? "page" : undefined}
                aria-label={description(id)}
                data-node={id + 1}
                data-linked={direct.has(id)}
                data-focus={selected}
                className="map-node"
                transform={"translate(" + x + " " + y + ")"}
                onMouseEnter={() => setHover(id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(id)}
                onBlur={() => setHover(null)}
                onClick={() => select(id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(id);
                  }
                }}
              >
                <title>{description(id)}</title>
                <circle r={r + 5} className="map-ring" />
                <circle r={r} className="map-dot" />
                <text
                  className="map-num"
                  y=".35em"
                  fontSize={
                    local
                      ? current
                        ? 40
                        : 21
                      : current
                        ? 19
                        : number(id) > 99
                          ? 12
                          : 14
                  }
                >
                  {number(id)}
                </text>
                {local && !current && (
                  <g textAnchor={side === 1 ? "start" : "end"}>
                    <text x={side * 44} y="-7" className="map-kind">
                      {direct.get(id)}
                    </text>
                    <text x={side * 44} y="19" className="map-neighbor">
                      {label.length > 23 ? label.slice(0, 22) + "…" : label}
                    </text>
                  </g>
                )}
                {local && current && outgoing.length < 9 && (
                  <text className="map-here" textAnchor="middle" y={85}>
                    Current slide
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <footer>
        <div className="map-legend">
          <span>Current</span>
          <span>{outgoing.length} outgoing</span>
        </div>
        <button
          className="map-preview"
          onClick={() => select(focus)}
          disabled={focus === index}
        >
          {search && !hits.length
            ? "No matching slide"
            : focus === index && !search
              ? "Select a slide or an arrow"
              : description(focus)}
          {focus !== index && " ↗"}
        </button>
        <input
          type="search"
          placeholder="Find by title or number"
          aria-label="Find a slide"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLocal(false);
            setHover(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && hits.length) select(hits[0]);
          }}
        />
      </footer>
    </dialog>
  );
}
