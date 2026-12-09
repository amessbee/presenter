/* Browser storage and remote snapshots are external state, reconciled after mount. */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { createPortal } from "react-dom";
import { ControlIcon } from "../deck/ControlIcon";
import { controlShortcuts, shortcutProps } from "../keyboardShortcuts";
import type { DeckController } from "../deck/useDeckController";
import type { Pairing } from "./types";
import { useRemoteHost } from "./useRemoteHost";
import { presenterPrefix } from "./protocol.mjs";
import "./remote.css";

function validPairing(value: unknown): value is Pairing {
  if (!value || typeof value !== "object") return false;
  const item = value as Pairing;
  if (
    !/^[a-f0-9]{48}$/.test(item.id) ||
    !/^[a-f0-9]{48}$/.test(item.hostToken) ||
    !Array.isArray(item.links) ||
    !item.links.length
  )
    return false;
  return item.links.every((link) => {
    try {
      return typeof link === "string" && new URL(link).protocol === "http:";
    } catch {
      return false;
    }
  });
}

export function TabletConnection({ deck }: { deck: DeckController }) {
  const [pairing, setPairing] = useState<Pairing | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [linkIndex, setLinkIndex] = useState(0);
  const [qr, setQr] = useState("");
  const remote = useRemoteHost(deck, pairing);
  const key = `tablet-pairing:${deck.deckId}`;
  useEffect(() => {
    // PDF tabs can inherit sessionStorage from their opener. Never let them
    // replace the live host connection while the instructor exports a handout.
    if (new URLSearchParams(location.search).get("pdf") === "1") return;
    try {
      const stored = sessionStorage.getItem(key);
      const value: unknown = stored ? JSON.parse(stored) : null;
      if (validPairing(value)) setPairing(value);
      else if (stored) sessionStorage.removeItem(key);
    } catch {
      /* Pairing is optional when browser storage is unavailable. */
    }
  }, [key]);
  useEffect(() => {
    let cancelled = false;
    const link = pairing?.links[linkIndex];
    if (link)
      void QRCode.toDataURL(link, { width: 300, margin: 2 })
        .then((image) => {
          if (!cancelled) setQr(image);
        })
        .catch(() => {
          if (!cancelled) setQr("");
        });
    return () => {
      cancelled = true;
    };
  }, [pairing, linkIndex]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [open]);
  if (deck.printMode) return null;
  const start = async () => {
    setOpen(true);
    if (pairing && remote.status !== "ended") return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${presenterPrefix}/session`, { method: "POST" });
      if (!response.ok)
        throw new Error(
          "Open this lecture through npm run present on the MacBook at http://localhost:4173, then connect again.",
        );
      const value = (await response.json()) as Pairing;
      if (!validPairing(value))
        throw new Error("The local presenter service is unavailable.");
      try {
        sessionStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* A live session still works without reload persistence. */
      }
      setLinkIndex(0);
      setPairing(value);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start pairing.");
    } finally {
      setBusy(false);
    }
  };
  const stop = () => {
    remote.end();
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* Storage may be disabled. */
    }
    setPairing(null);
    setQr("");
    setOpen(false);
  };
  const label = !pairing
    ? "Connect tablet"
    : remote.status === "ended"
      ? "Pair tablet again"
      : remote.status !== "connected"
        ? "Tablet reconnecting"
        : remote.tabletConnected
          ? "Tablet connected"
          : "Pair tablet";
  return (
    <>
      <button
        className={`tablet-connect-button${remote.tabletConnected && pairing ? " active" : ""}`}
        onClick={start}
        aria-expanded={open}
        aria-label={label}
        {...shortcutProps(controlShortcuts.tablet, label)}
      >
        <ControlIcon name="tablet" />
      </button>
      {open &&
        createPortal(
          <section
            className="tablet-pair-panel"
            role="dialog"
            aria-label="Connect tablet"
          >
            <button
              className="tablet-panel-close"
              aria-label="Close tablet pairing"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
            <h2>Connect your tablet</h2>
            <p>
              Put both devices on the same Wi-Fi. Scan this code on the S7, then open it
              in Chrome.
            </p>
            {busy && <p role="status">Starting session…</p>}
            {error && <p role="alert">{error}</p>}
            {pairing && !error && (
              <>
                {qr && (
                  <img src={qr} width="240" height="240" alt="Tablet pairing QR code" />
                )}
                {pairing.links.length > 1 && (
                  <label>
                    MacBook network address
                    <select
                      aria-label="MacBook network address"
                      value={linkIndex}
                      onChange={(e) => setLinkIndex(Number(e.target.value))}
                    >
                      {pairing.links.map((link, i) => (
                        <option key={link} value={i}>
                          {new URL(link).host}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Or open this link on your tablet
                  <input
                    aria-label="Tablet pairing link"
                    readOnly
                    value={pairing.links[linkIndex]}
                    onFocus={(e) => e.target.select()}
                  />
                </label>
                <p role="status">{label}</p>
                <p>Keep this link private. Close this panel before projecting.</p>
                <button onClick={stop}>End tablet session</button>
              </>
            )}
          </section>,
          document.body,
        )}
    </>
  );
}
