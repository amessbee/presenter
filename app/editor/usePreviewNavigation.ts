import { useCallback, useEffect, useRef, useState } from "react";
import {
  indexForTarget,
  rememberTarget,
  targetAt,
  type SlideTarget,
  acceptedPreviewIndex,
} from "./navigation";

type Selection = SlideTarget & { index: number; frameIndex: number };
type Options = {
  lectureId?: string;
  titles: string[];
  index: number;
  setIndex: (index: number) => void;
  version: number;
  present: boolean;
  setPresent: (present: boolean) => void;
};

export function usePreviewNavigation(options: Options) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(options);
  const selection = useRef<Selection | null>(null);
  const connection = useRef({ instance: "", request: 0, pending: true });
  const frameTitles = useRef<string[]>([]);
  const [preview, setPreview] = useState({ id: "", src: "", key: 0 });
  useEffect(() => {
    latest.current = options;
  }, [options]);
  const sendView = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      {
        type: "slide-studio:view",
        instance: connection.current.instance,
        mode: latest.current.present ? "present" : "card",
      },
      location.origin,
    );
  }, []);
  useEffect(() => {
    sendView();
  }, [options.present, sendView]);
  const sendTarget = useCallback(() => {
    const target = selection.current;
    if (!target) return;
    connection.current.pending = true;
    connection.current.request++;
    frame.current?.contentWindow?.postMessage(
      {
        type: "slide-studio:go",
        ...target,
        index: target.frameIndex,
        request: connection.current.request,
        instance: connection.current.instance,
      },
      location.origin,
    );
  }, []);
  const choose = useCallback(
    (index: number, titles = latest.current.titles) => {
      if (index < 0 || index >= titles.length) return;
      const target = targetAt(titles, index);
      const mapped = indexForTarget(frameTitles.current, target);
      selection.current = {
        ...target,
        index,
        frameIndex: mapped >= 0 ? mapped : (selection.current?.frameIndex ?? index),
      };
      rememberTarget(latest.current.lectureId, selection.current);
      latest.current.setIndex(index);
      sendTarget();
    },
    [sendTarget],
  );
  const refresh = useCallback(() => {
    const { lectureId, present } = latest.current;
    if (!lectureId || !selection.current) return;
    connection.current = { instance: "", request: 0, pending: true };
    const start = selection.current.frameIndex + 1;
    setPreview((p) => ({
      id: lectureId,
      key: p.key + 1,
      src: `/lectures/${lectureId}?studio=1&spotlight=0&studioView=${present ? "present" : "card"}#slide-${start}`,
    }));
  }, []);
  useEffect(() => {
    if (!options.lectureId) return;
    const task = requestAnimationFrame(() => {
      const { titles, lectureId } = latest.current;
      let restored = 0,
        frameIndex = 0;
      try {
        const saved = JSON.parse(
          sessionStorage.getItem(`slide-studio-view-${lectureId}`) ?? "null",
        );
        if (saved) {
          const found = indexForTarget(titles, saved);
          restored = found >= 0 ? found : Math.min(saved.index ?? 0, titles.length - 1);
          frameIndex = saved.frameIndex ?? restored;
        }
      } catch {
        /* Start with the cover if the stored selection is invalid. */
      }
      selection.current = {
        ...targetAt(titles, restored),
        index: restored,
        frameIndex,
      };
      latest.current.setIndex(restored);
      frameTitles.current = [];
      refresh();
    });
    return () => cancelAnimationFrame(task);
  }, [options.lectureId, refresh]);
  // Persist a renamed title before autosave can trigger a development reload.
  useEffect(() => {
    const current = selection.current;
    if (!current || preview.id !== options.lectureId) return;
    const index = Math.max(0, Math.min(options.index, options.titles.length - 1));
    selection.current = {
      ...current,
      ...targetAt(options.titles, index),
      index,
    };
    if (index !== options.index) latest.current.setIndex(index);
    rememberTarget(options.lectureId, selection.current);
  }, [options.titles, options.index, options.lectureId, preview.id]);
  useEffect(() => {
    if (!options.version) return;
    const task = requestAnimationFrame(refresh);
    return () => cancelAnimationFrame(task);
  }, [options.version, refresh]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== location.origin
      )
        return;
      const data = event.data;
      if (data?.type === "slide-studio:exit") latest.current.setPresent(false);
      if (!["slide-studio:ready", "slide-studio:state"].includes(data?.type)) return;
      if (
        !Array.isArray(data.slides) ||
        typeof data.instance !== "string" ||
        !data.slides.every(
          (s: { title?: unknown } | null) => s && typeof s.title === "string",
        )
      )
        return;
      const titles = data.slides.map((s: { title: string }) => s.title);
      frameTitles.current = titles;
      if (data.type === "slide-studio:ready") {
        connection.current.instance = data.instance;
        sendView();
        sendTarget();
        return;
      }
      const index = acceptedPreviewIndex(
        data,
        connection.current,
        titles,
        latest.current.titles,
        selection.current,
      );
      if (index < 0) return;
      const target = targetAt(titles, data.index);
      connection.current.pending = false;
      selection.current = { ...target, index, frameIndex: data.index };
      latest.current.setIndex(index);
      rememberTarget(latest.current.lectureId, selection.current);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [sendTarget, sendView]);
  const onLoad = () => {
    // Loading is not hydration: the player announces readiness again when mounted.
    frame.current?.contentWindow?.postMessage(
      { type: "slide-studio:query" },
      location.origin,
    );
  };
  return { frame, choose, refresh, onLoad, preview };
}
