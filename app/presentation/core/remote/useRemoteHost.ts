import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { DeckController } from "../deck/useDeckController";
import type { Pairing, TabletMessage } from "./types";
import { connectPresenter, type ConnectionStatus } from "./connection";
import { captureMirror } from "./mirror";
import { validTabletMessage } from "./protocol.mjs";

export function useRemoteHost(deck: DeckController, pairing: Pairing | null) {
  const latest = useRef(deck);
  const connection = useRef<ReturnType<typeof connectPresenter> | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [tabletConnected, setTabletConnected] = useState(false);
  useEffect(() => {
    latest.current = deck;
  });

  useEffect(() => {
    if (!pairing) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inkTimer: ReturnType<typeof setTimeout> | undefined;
    let previous = "";
    let generation = 0;
    let identity = "";
    const activeInk = new Map<number, string>();
    const viewId = () => {
      const d = latest.current;
      const next = `${d.deckId}:${d.activeAnnotationKey}:${d.reveal}`;
      if (next !== identity) {
        if (activeInk.size) d.persistAnnotations();
        identity = next;
        generation++;
        activeInk.clear();
      }
      return `${pairing.id.slice(0, 8)}:${generation}:${identity}`;
    };
    const sendInk = () => {
      clearTimeout(inkTimer);
      inkTimer = undefined;
      const d = latest.current;
      connection.current?.send({
        type: "ink",
        viewId: viewId(),
        strokes: d.slideAnnotations,
      });
    };
    const snapshot = (force = false) => {
      clearTimeout(timer);
      const d = latest.current;
      const stage = d.stageRef.current;
      if (!stage || d.printMode) return;
      const message = {
        type: "view",
        viewId: viewId(),
        label: d.scratchpadOpen
          ? `Notes for slide ${d.index + 1}`
          : d.actionItemsOpen
            ? "Action items"
            : `Slide ${d.index + 1} of ${d.slides.length}`,
        notes: d.slides[d.index].note ?? "",
        hasPrevious: !d.actionItemsOpen && d.hasPreviousSlide,
        hasNext: !d.actionItemsOpen && d.hasNextSlide,
        mirror: captureMirror(stage),
      };
      const serialized = JSON.stringify(message);
      if (force || serialized !== previous) {
        previous = serialized;
        connection.current?.send({ ...message, strokes: d.slideAnnotations });
      }
    };
    const schedule = () => {
      clearTimeout(timer);
      // Bound frequent animated DOM changes without delaying pen packets.
      timer = setTimeout(snapshot, 100);
    };
    const receive = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      if ("type" in value && value.type === "peer") {
        const connected = "connected" in value && value.connected === true;
        setTabletConnected(connected);
        if (connected) snapshot(true);
        else {
          activeInk.clear();
          latest.current.persistAnnotations();
        }
        return;
      }
      if (!validTabletMessage(value)) return;
      const message = value as TabletMessage;
      const d = latest.current;
      if (message.viewId !== viewId()) {
        snapshot(true);
        return;
      }
      if (message.type === "command") {
        d.endStroke();
        flushSync(() => {
          if (message.command === "next" && d.hasNextSlide && !d.actionItemsOpen)
            d.stepSlide(1);
          if (
            message.command === "previous" &&
            d.hasPreviousSlide &&
            !d.actionItemsOpen
          )
            d.stepSlide(-1);
          if (message.command === "reveal" && !d.scratchpadOpen && !d.actionItemsOpen)
            d.setReveal((v) => !v);
          if (message.command === "undo") d.undoAnnotation();
          if (message.command === "clear")
            d.updateAnnotations((all) => ({ ...all, [d.activeAnnotationKey]: [] }));
          if (message.command === "notes") d.addNotesPage();
        });
        snapshot(true);
        sendInk();
        return;
      }
      const key = d.activeAnnotationKey;
      if (message.type === "ink-start") {
        if (activeInk.size > 0 || d.slideAnnotations.some((s) => s.id === message.id))
          return;
        activeInk.set(message.id, key);
        flushSync(() =>
          d.updateAnnotations(
            (all) => ({
              ...all,
              [key]: [
                ...(all[key] ?? []),
                {
                  id: message.id,
                  tool: message.tool,
                  color: message.color,
                  width: message.width,
                  points: message.points,
                },
              ],
            }),
            false,
          ),
        );
      } else if (activeInk.get(message.id) === key) {
        if (message.type === "ink-points") {
          flushSync(() =>
            d.updateAnnotations(
              (all) => ({
                ...all,
                [key]: (all[key] ?? []).map((s) =>
                  s.id === message.id && s.points.length < 50_000
                    ? { ...s, points: [...s.points, ...message.points] }
                    : s,
                ),
              }),
              false,
            ),
          );
        } else {
          activeInk.delete(message.id);
          d.persistAnnotations();
          sendInk();
          return;
        }
      }
      if (!inkTimer)
        inkTimer = setTimeout(() => {
          inkTimer = undefined;
          sendInk();
        }, 50);
    };
    connection.current = connectPresenter(
      { id: pairing.id, token: pairing.hostToken, role: "host" },
      receive,
      (next) => {
        setStatus(next);
        if (next !== "connected") {
          setTabletConnected(false);
          activeInk.clear();
        }
      },
    );
    const observer = new MutationObserver((records) => {
      if (
        records.some(
          (record) =>
            !(
              record.target instanceof Element &&
              record.target.closest(".annotation-layer")
            ),
        )
      )
        schedule();
    });
    const stage = latest.current.stageRef.current;
    if (stage)
      observer.observe(stage, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    const shell = stage?.closest(".presentation-shell");
    if (shell) observer.observe(shell, { attributes: true });
    stage?.addEventListener("presenter-ink", sendInk);
    window.addEventListener("resize", schedule);
    // Also captures canvas updates, CSS changes, and idle/reveal state changes.
    const refresh = setInterval(() => snapshot(), 1000);
    return () => {
      stage?.removeEventListener("presenter-ink", sendInk);
      observer.disconnect();
      clearInterval(refresh);
      clearTimeout(timer);
      clearTimeout(inkTimer);
      window.removeEventListener("resize", schedule);
      connection.current?.close();
      connection.current = null;
    };
  }, [pairing]);

  useEffect(() => {
    if (!pairing) return;
    // Reflect local pen edits without changing the desktop tool.
    const timeout = setTimeout(() => {
      // Keep the same view ID for local and remote ink.
      latest.current.stageRef.current?.dispatchEvent(new Event("presenter-ink"));
    }, 50);
    return () => clearTimeout(timeout);
  }, [deck.annotations, pairing]);

  const end = () => connection.current?.send({ type: "end" });
  return { status, tabletConnected, end };
}
