import { useState } from "react";
import type { PointerEvent } from "react";
import type { Json } from "../model";
import {
  sceneAt,
  sceneEdge,
} from "../../presentation/layouts/construction/sceneTimeline.mjs";
import { MathText } from "../../presentation/core/MathText";
import { Field } from "./Fields";
import { StudioIcon } from "./StudioIcon";

type Element = {
  id: string;
  kind: string;
  x?: number;
  y?: number;
  text?: string;
  from?: string;
  to?: string;
  tone?: string;
  fill?: string;
  radius?: number;
  width?: number;
  height?: number;
  fontSize?: number;
  directed?: boolean;
  opacity?: number;
};
type Diagram = {
  id: string;
  kind: string;
  durationMs: number;
  loop?: boolean;
  alt: string;
  elements: Element[];
  steps: { at: number; travel?: number; targets: Record<string, Partial<Element>> }[];
  captions: { at: number; text: string }[];
};
const colors: Record<string, string> = {
  blue: "#4c69df",
  coral: "#dc6c63",
  teal: "#248d87",
  ink: "#223046",
  paper: "#fff",
  muted: "#7d899c",
  soft: "#e9efff",
};
export function DiagramEditor({
  value,
  onChange,
}: {
  value: Json;
  onChange: (value: Json) => void;
}) {
  const diagram = value as unknown as Diagram;
  const [selected, setSelected] = useState(""),
    [frame, setFrame] = useState(-1),
    [draft, setDraft] = useState<Diagram | null>(null),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const current = draft ?? diagram,
    time = frame < 0 ? 0 : (current.steps[frame]?.at ?? 0);
  const values = sceneAt(current, time) as Record<string, Element>;
  const picked = current.elements.find((e) => e.id === selected);
  const commit = (next: Diagram) => {
    onChange(next as unknown as Json);
  };
  const patch = (key: string, change: Partial<Element>, source = current): Diagram =>
    frame < 0
      ? {
          ...source,
          elements: source.elements.map((e) =>
            e.id === key ? { ...e, ...change } : e,
          ),
        }
      : {
          ...source,
          steps: source.steps.map((s, i) =>
            i === frame
              ? {
                  ...s,
                  targets: { ...s.targets, [key]: { ...s.targets[key], ...change } },
                }
              : s,
          ),
        };
  const position = (event: PointerEvent<SVGElement>) => {
    const svg = event.currentTarget.ownerSVGElement!;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const result = point.matrixTransform(svg.getScreenCTM()!.inverse());
    return {
      x: Math.round(Math.max(30, Math.min(690, result.x))),
      y: Math.round(Math.max(30, Math.min(410, result.y))),
    };
  };
  const remove = () => {
    const ids = new Set(
      current.elements
        .filter((e) => e.id === selected || e.from === selected || e.to === selected)
        .map((e) => e.id),
    );
    commit({
      ...current,
      elements: current.elements.filter((e) => !ids.has(e.id)),
      steps: current.steps.map((s) => ({
        ...s,
        targets: Object.fromEntries(
          Object.entries(s.targets).filter(([id]) => !ids.has(id)),
        ),
      })),
    });
    setSelected("");
  };
  return (
    <div className="studio-diagram">
      <div className="studio-panel-heading">
        <h3>Diagram canvas</h3>
        <span>Drag a node to move it</span>
      </div>
      <label className="studio-field">
        Edit frame
        <select
          value={frame}
          onChange={(e) => {
            setFrame(Number(e.target.value));
            setDraft(null);
          }}
        >
          <option value={-1}>Starting positions</option>
          {diagram.steps.map((s, i) => (
            <option key={i} value={i}>
              Step {i + 1} · {s.at}s
            </option>
          ))}
        </select>
      </label>
      <svg
        className="studio-diagram-canvas"
        viewBox="0 0 720 440"
        aria-label="Editable graph diagram"
      >
        <defs>
          <pattern
            id="studio-grid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1.5" fill="#d6dfec" />
          </pattern>
          <marker
            id="studio-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path d="M0 0L10 5L0 10" fill="none" stroke="context-stroke" />
          </marker>
        </defs>
        <rect width="720" height="440" fill="url(#studio-grid)" />
        {Object.values(values)
          .filter((e) => e.kind === "edge")
          .map((e) => (
            <path
              key={e.id}
              d={sceneEdge(e, values)}
              stroke={colors[e.tone ?? "blue"] ?? e.tone}
              strokeWidth={selected === e.id ? 6 : 3}
              fill="none"
              opacity={Math.max(0.15, e.opacity ?? 1)}
              markerEnd={e.directed ? "url(#studio-arrow)" : undefined}
              onClick={() => setSelected(e.id)}
            />
          ))}
        {Object.values(values)
          .filter((e) => e.kind !== "edge")
          .map((e) => (
            <g
              key={e.id}
              transform={`translate(${e.x ?? 0} ${e.y ?? 0})`}
              opacity={Math.max(0.2, e.opacity ?? 1)}
              onPointerDown={(event) => {
                event.preventDefault();
                setSelected(e.id);
                event.currentTarget.setPointerCapture(event.pointerId);
                setDraft(patch(e.id, position(event)));
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId))
                  setDraft(patch(e.id, position(event)));
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                  commit(patch(e.id, position(event)));
                  setDraft(null);
                }
              }}
              onPointerCancel={() => setDraft(null)}
              style={{ cursor: "grab", touchAction: "none" }}
            >
              {e.kind === "node" || e.kind === "circle" ? (
                <circle
                  r={e.radius ?? 25}
                  fill={colors[e.fill ?? "paper"] ?? e.fill}
                  stroke={
                    selected === e.id ? "#f59e0b" : (colors[e.tone ?? "blue"] ?? e.tone)
                  }
                  strokeWidth={selected === e.id ? 5 : 2.5}
                />
              ) : e.kind === "rect" ? (
                <rect
                  width={e.width}
                  height={e.height}
                  fill={colors[e.fill ?? "paper"]}
                  stroke={colors[e.tone ?? "blue"]}
                />
              ) : null}
              {e.text && (
                <foreignObject
                  x={-(e.width ?? 120) / 2}
                  y={-28}
                  width={e.width ?? 120}
                  height={56}
                >
                  <div className="studio-node-label">
                    <MathText>{e.text}</MathText>
                  </div>
                </foreignObject>
              )}
            </g>
          ))}
      </svg>
      <div className="studio-actions">
        <button
          onClick={() => {
            const id = `node-${Date.now().toString(36)}`;
            commit({
              ...diagram,
              elements: [
                ...diagram.elements,
                {
                  id,
                  kind: "node",
                  x: 360,
                  y: 220,
                  text: "v",
                  radius: 28,
                  tone: "blue",
                  fill: "paper",
                  fontSize: 26,
                },
              ],
            });
            setFrame(-1);
            setSelected(id);
          }}
        >
          <StudioIcon name="plus" /> Node
        </button>
        <button className="studio-danger-quiet" disabled={!picked} onClick={remove}>
          <StudioIcon name="trash" /> Delete selected
        </button>
      </div>
      <div className="studio-edge-builder">
        <select
          aria-label="Edge from"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        >
          <option value="">From…</option>
          {diagram.elements
            .filter((e) => e.kind === "node")
            .map((e) => (
              <option key={e.id}>{e.id}</option>
            ))}
        </select>
        <select aria-label="Edge to" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">To…</option>
          {diagram.elements
            .filter((e) => e.kind === "node")
            .map((e) => (
              <option key={e.id}>{e.id}</option>
            ))}
        </select>
        <button
          disabled={!from || !to}
          onClick={() =>
            commit({
              ...diagram,
              elements: [
                {
                  id: `edge-${Date.now().toString(36)}`,
                  kind: "edge",
                  from,
                  to,
                  tone: "blue",
                },
                ...diagram.elements,
              ],
            })
          }
        >
          <StudioIcon name="plus" /> Edge
        </button>
      </div>
      {picked && (
        <section className="studio-panel">
          <h3>
            {picked.kind} · {picked.id}
          </h3>
          {(frame < 0
            ? ["text", "x", "y", "tone", "fill", "radius", "fontSize", "directed"]
            : ["x", "y", "tone", "fill", "opacity"]
          )
            .filter((k) => k in picked)
            .map((key) => (
              <Field
                key={key}
                name={key}
                value={(values[selected] as unknown as Record<string, Json>)[key]}
                options={
                  ["tone", "fill"].includes(key) ? Object.keys(colors) : undefined
                }
                onChange={(_, next) => commit(patch(selected, { [key]: next }))}
              />
            ))}
        </section>
      )}
      <details className="studio-group">
        <summary>Animation and captions</summary>
        <Field
          name="Duration (ms)"
          value={diagram.durationMs}
          onChange={(_, v) =>
            commit({ ...diagram, durationMs: Math.max(1000, Number(v)) })
          }
        />
        <Field
          name="Loop"
          value={diagram.loop ?? false}
          onChange={(_, v) => commit({ ...diagram, loop: !!v })}
        />
        <Field
          name="Alt description"
          value={diagram.alt}
          onChange={(_, v) => commit({ ...diagram, alt: String(v) })}
        />
        <Field
          name="Captions"
          value={diagram.captions as Json}
          onChange={(path, v) => {
            const next = structuredClone(diagram);
            let target: Record<string, unknown> | unknown[] = next.captions;
            for (const key of path.slice(0, -1))
              target = (target as Record<string, Record<string, unknown>>)[key];
            if (!path.length) next.captions = v as unknown as Diagram["captions"];
            else (target as Record<string, unknown>)[path.at(-1)!] = v;
            commit(next);
          }}
        />
        {diagram.steps.map((step, i) => (
          <div className="studio-timing" key={i}>
            <span>Step {i + 1}</span>
            <Field
              name="At (seconds)"
              value={step.at}
              onChange={(_, v) => {
                const steps = diagram.steps.map((s, j) =>
                  j === i ? { ...s, at: Number(v) } : s,
                );
                if (
                  steps.every(
                    (s, j) => s.at >= 0 && (j === 0 || s.at >= steps[j - 1].at),
                  )
                )
                  commit({ ...diagram, steps });
              }}
            />
            <Field
              name="Travel"
              value={step.travel ?? 1.1}
              onChange={(_, v) =>
                commit({
                  ...diagram,
                  steps: diagram.steps.map((s, j) =>
                    j === i ? { ...s, travel: Math.max(0, Number(v)) } : s,
                  ),
                })
              }
            />
          </div>
        ))}
      </details>
    </div>
  );
}
