/* Browser storage and remote snapshots are external state, reconciled after mount. */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useRef, useState } from "react";
import { AnnotationStrokes } from "../AnnotationStrokes";
import { connectPresenter, type ConnectionStatus } from "./connection";
import type { InkMessage, RemoteView, TabletMessage } from "./types";
import { TabletPreview } from "./TabletPreview";
import { useTabletInk } from "./useTabletInk";
import "./remote.css";

export default function TabletPresenter() {
  const [view, setView] = useState<RemoteView | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [hostConnected, setHostConnected] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [ready, setReady] = useState(false);
  const connection = useRef<ReturnType<typeof connectPresenter> | null>(null);
  useEffect(() => {
    const match = location.hash.slice(1).match(/^([a-f0-9]{48})\.([a-f0-9]{48})$/);
    if (!match) {
      setInvalid(true);
      return;
    }
    connection.current = connectPresenter(
      { id: match[1], token: match[2], role: "tablet" },
      (value) => {
        if (!value || typeof value !== "object" || !("type" in value)) return;
        if (value.type === "peer") {
          const connected = "connected" in value && value.connected === true;
          setHostConnected(connected);
          if (!connected) setReady(false);
        } else if (value.type === "view") {
          setView(value as RemoteView);
          setReady(true);
        } else if (value.type === "ink") {
          const ink = value as InkMessage;
          setView((current) =>
            current?.viewId === ink.viewId
              ? { ...current, strokes: ink.strokes }
              : current,
          );
        }
      },
      (next) => {
        setStatus(next);
        if (next !== "connected") {
          setReady(false);
          setHostConnected(false);
        }
      },
    );
    return () => {
      connection.current?.close();
      connection.current = null;
    };
  }, []);
  const enabled = status === "connected" && hostConnected && ready;
  const send = (message: TabletMessage) =>
    enabled && (connection.current?.send(message) ?? false);
  const ink = useTabletInk(view, enabled, send);
  const command = (name: string) => {
    if (!view || !enabled) return;
    ink.end();
    if (name === "clear" && !window.confirm("Clear all annotations on this slide?"))
      return;
    ink.clearOptimistic();
    send({ type: "command", viewId: view.viewId, command: name });
  };
  const label = invalid
    ? "Scan the pairing QR code on your MacBook."
    : status === "ended"
      ? "Session ended. Pair again on your MacBook."
      : enabled
        ? "Connected to MacBook"
        : status === "connected"
          ? "Waiting for the MacBook…"
          : "Connecting… Keep both devices on the same Wi-Fi.";
  return (
    <main className="tablet-presenter">
      <header className="tablet-header">
        <strong>Tablet presenter</strong>
        <span role="status" data-connected={enabled}>
          {label}
        </span>
        <span>{view?.label}</span>
      </header>
      <div className="tablet-workspace">
        {view ? (
          <div
            className="tablet-canvas"
            style={{ aspectRatio: `${view.mirror.width} / ${view.mirror.height}` }}
          >
            <TabletPreview mirror={view.mirror} />
            <svg
              className="tablet-ink annotation-layer active"
              viewBox="0 0 1000 562.5"
              preserveAspectRatio="none"
              aria-label="Write on the projected slide"
              onPointerDown={ink.begin}
              onPointerMove={ink.move}
              onPointerUp={ink.end}
              onPointerCancel={ink.end}
              onLostPointerCapture={ink.end}
            >
              <AnnotationStrokes
                strokes={ink.strokes}
                selectedShapeId={null}
                colorsInverted={
                  view.mirror.attributes.class?.includes("colors-inverted") ?? false
                }
              />
            </svg>
            {!enabled && (
              <div className="tablet-offline">
                Writing paused until the MacBook reconnects.
              </div>
            )}
          </div>
        ) : (
          <p className="tablet-waiting">{label}</p>
        )}
      </div>
      <nav className="tablet-toolbar" aria-label="Tablet controls">
        <button
          disabled={!enabled || !view?.hasPrevious}
          onClick={() => command("previous")}
        >
          Previous
        </button>
        <button disabled={!enabled || !view?.hasNext} onClick={() => command("next")}>
          Next / Reveal
        </button>
        <button
          disabled={!enabled}
          aria-pressed={ink.tool === "pen"}
          onClick={() => {
            ink.end();
            ink.setTool("pen");
          }}
        >
          Pen
        </button>
        <button
          disabled={!enabled}
          aria-pressed={ink.tool === "highlighter"}
          onClick={() => {
            ink.end();
            ink.setTool("highlighter");
          }}
        >
          Highlighter
        </button>
        <label>
          Color
          <input
            aria-label="Pen color"
            type="color"
            value={ink.color}
            onChange={(e) => ink.setColor(e.target.value)}
          />
        </label>
        <label>
          Width
          <select
            aria-label="Pen width"
            value={ink.width}
            onChange={(e) => ink.setWidth(Number(e.target.value))}
          >
            <option value={2}>Fine</option>
            <option value={4}>Medium</option>
            <option value={7}>Thick</option>
          </select>
        </label>
        <button disabled={!enabled} onClick={() => command("undo")}>
          Undo
        </button>
        <button disabled={!enabled} onClick={() => command("clear")}>
          Clear
        </button>
        <button disabled={!enabled} onClick={() => command("reveal")}>
          Show / hide answer
        </button>
        <button disabled={!enabled} onClick={() => command("notes")}>
          Blank notes
        </button>
        <button aria-pressed={notesOpen} onClick={() => setNotesOpen((v) => !v)}>
          Speaker notes
        </button>
        <button
          onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
        >
          Full screen
        </button>
      </nav>
      {notesOpen && (
        <aside className="tablet-speaker-notes">
          {view?.notes || "No speaker notes for this slide."}
        </aside>
      )}
    </main>
  );
}
