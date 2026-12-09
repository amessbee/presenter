import { useEffect, useRef } from "react";
import type { useDeckState } from "./useDeckState";
import type { useDeckNavigation } from "./useDeckNavigation";

/** A new player must receive the editor's selection before publishing navigation. */
export function useSlideEditorBridge(
  deck: ReturnType<typeof useDeckState> & ReturnType<typeof useDeckNavigation>,
) {
  const latest = useRef(deck);
  const publish = useRef<(() => void) | null>(null);
  useEffect(() => {
    latest.current = deck;
  }, [deck]);
  useEffect(() => {
    if (
      window.parent === window ||
      new URLSearchParams(location.search).get("studio") !== "1"
    )
      return;
    const instance = crypto.randomUUID();
    const setView = (mode: "card" | "present") => {
      document.documentElement.dataset.slideStudioView = mode;
      const url = new URL(location.href);
      url.searchParams.set("studioView", mode);
      history.replaceState(null, "", url);
    };
    setView(
      new URLSearchParams(location.search).get("studioView") === "present"
        ? "present"
        : "card",
    );
    let request: number | null = null;
    const send = (type: string) =>
      window.parent.postMessage(
        {
          type,
          instance,
          request,
          index: latest.current.indexRef.current,
          slides: latest.current.slides.map((s) => ({ title: s.title, kind: s.kind })),
        },
        location.origin,
      );
    publish.current = () => {
      if (request !== null) send("slide-studio:state");
    };
    const receive = (event: MessageEvent) => {
      if (event.source !== window.parent || event.origin !== location.origin) return;
      const data = event.data;
      if (
        data?.type === "slide-studio:view" &&
        data.instance === instance &&
        (data.mode === "card" || data.mode === "present")
      )
        setView(data.mode);
      if (data?.type === "slide-studio:query") send("slide-studio:ready");
      if (
        data?.type !== "slide-studio:go" ||
        data.instance !== instance ||
        typeof data.title !== "string"
      )
        return;
      const matches = latest.current.slides
        .map((s, i) => (s.title === data.title ? i : -1))
        .filter((i) => i >= 0);
      const index = matches[data.occurrence ?? 0] ?? data.index;
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= latest.current.slides.length
      )
        return;
      request = data.request;
      // Preferences also restore from this hash. Set it before any queued startup
      // work runs, so it cannot overwrite this request with the cover slide.
      const url = new URL(location.href);
      url.hash = `slide-${index + 1}`;
      history.replaceState(null, "", url);
      latest.current.go(index);
      publish.current?.();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape")
        window.parent.postMessage({ type: "slide-studio:exit" }, location.origin);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("message", receive);
    send("slide-studio:ready");
    return () => {
      delete document.documentElement.dataset.slideStudioView;
      publish.current = null;
      window.removeEventListener("message", receive);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    publish.current?.();
  }, [deck.index, deck.slides]);
}
