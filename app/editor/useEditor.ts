"use client";
import course from "../../data/course.json";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EditorLecture } from "./model";

export function useEditor() {
  const [catalog, setCatalog] = useState<{ id: string; title: string }[]>([]);
  const [model, setModel] = useState<EditorLecture | null>(null);
  const [baseline, setBaseline] = useState<EditorLecture | null>(null);
  const [error, setError] = useState(""),
    [status, setStatus] = useState("Connecting…");
  const [busy, setBusy] = useState(false),
    [autosave, setAutosave] = useState(true),
    [version, setVersion] = useState(0);
  const [recovery, setRecovery] = useState<EditorLecture | null>(null);
  const [history, setHistory] = useState<{
    past: EditorLecture[];
    future: EditorLecture[];
  }>({ past: [], future: [] });
  const token = useRef(""),
    active = useRef(model),
    base = useRef(baseline),
    saving = useRef(false),
    generation = useRef(0);
  useEffect(() => {
    active.current = model;
    base.current = baseline;
  }, [model, baseline]);
  const dirty =
    !!model &&
    !!baseline &&
    model.documents.some(
      (d) =>
        JSON.stringify(d.data) !==
        JSON.stringify(baseline.documents.find((x) => x.file === d.file)?.data),
    );
  const request = useCallback(async (path: string, body?: unknown) => {
    const response = await fetch(
      `/__slide-editor${path}`,
      body === undefined
        ? undefined
        : {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Slide-Editor-Token": token.current,
            },
            body: JSON.stringify(body),
          },
    );
    let result;
    try {
      result = await response.json();
    } catch {
      throw Error(
        "Start the local development server with npm run dev to edit lecture sources. Browser presentation is still available.",
      );
    }
    if (!response.ok) throw Error(result.error ?? "Could not complete this change.");
    return result;
  }, []);
  const load = useCallback(
    async (id: string) => {
      const run = ++generation.current;
      setBusy(true);
      setError("");
      setStatus("Opening lecture…");
      try {
        const next = (await request(`/lectures/${id}`)) as EditorLecture;
        if (run !== generation.current) return;
        setModel(next);
        setBaseline(next);
        setHistory({ past: [], future: [] });
        setRecovery(null);
        setStatus("All changes saved");
        try {
          const session = JSON.parse(
            sessionStorage.getItem(
              `${course.editorStoragePrefix ?? course.id + "-"}slide-studio-session`,
            ) ?? "null",
          );
          if (
            session?.model?.lecture?.id === id &&
            Array.isArray(session.history?.past) &&
            Array.isArray(session.history?.future) &&
            JSON.stringify(
              session.model.documents.map((d: { file: string; data: unknown }) => [
                d.file,
                d.data,
              ]),
            ) === JSON.stringify(next.documents.map((d) => [d.file, d.data]))
          )
            setHistory(session.history);
          const saved = JSON.parse(
            localStorage.getItem(
              `${course.editorStoragePrefix ?? course.id + "-"}slide-studio-draft-${id}`,
            ) ?? "null",
          );
          if (
            saved?.documents &&
            saved.documents.some(
              (d: { file: string; data: unknown }) =>
                JSON.stringify(d.data) !==
                JSON.stringify(next.documents.find((x) => x.file === d.file)?.data),
            )
          )
            setRecovery(saved);
        } catch {
          // A malformed browser draft must not prevent opening saved source.
        }
        const url = new URL(location.href);
        url.searchParams.set("lecture", id);
        window.history.replaceState(null, "", url);
      } catch (e) {
        setError((e as Error).message);
        setStatus("Could not open lecture");
      } finally {
        if (run === generation.current) setBusy(false);
      }
    },
    [request],
  );
  useEffect(() => {
    let mounted = true;
    request("/catalog")
      .then((result) => {
        if (!mounted) return;
        token.current = result.token;
        setCatalog(result.lectures);
        void load(new URLSearchParams(location.search).get("lecture") ?? "25");
      })
      .catch((e) => {
        if (mounted) {
          setError(e.message);
          setStatus("Local editor unavailable");
        }
      });
    return () => {
      mounted = false;
    };
  }, [load, request]);
  const edit = useCallback((next: EditorLecture) => {
    const previous = active.current;
    if (!previous) return;
    setHistory((h) => ({ past: [...h.past, previous].slice(-80), future: [] }));
    setModel(next);
    setStatus("Unsaved changes");
    setError("");
  }, []);
  const save = useCallback(async () => {
    const snapshot = active.current,
      original = base.current;
    if (!snapshot || !original || saving.current) return false;
    const changes = snapshot.documents.filter(
      (d) =>
        JSON.stringify(d.data) !==
        JSON.stringify(original.documents.find((x) => x.file === d.file)?.data),
    );
    if (!changes.length) return true;
    saving.current = true;
    setBusy(true);
    setStatus("Saving…");
    try {
      const result = await request(`/lectures/${snapshot.lecture.id}`, {
        changes: changes.map((d) => ({
          ...d,
          revision: original.documents.find((x) => x.file === d.file)!.revision,
        })),
      });
      const revise = (m: EditorLecture) => ({
        ...m,
        documents: m.documents.map((d) => ({
          ...d,
          revision: result.revisions[d.file] ?? d.revision,
        })),
      });
      setBaseline(revise(snapshot));
      setModel((current) =>
        current?.lecture.id === snapshot.lecture.id ? revise(current) : current,
      );
      setVersion((v) => v + 1);
      setStatus("All changes saved");
      setError("");
      return true;
    } catch (e) {
      setError((e as Error).message);
      setStatus("Save paused");
      setAutosave(false);
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }, [request]);
  useEffect(() => {
    if (!model) return;
    try {
      sessionStorage.setItem(
        `${course.editorStoragePrefix ?? course.id + "-"}slide-studio-session`,
        JSON.stringify({
          model,
          history: { past: history.past.slice(-8), future: history.future.slice(0, 8) },
        }),
      );
    } catch {
      /* Disk snapshots and the unsaved browser draft remain available. */
    }
  }, [model, history]);
  useEffect(() => {
    if (!model || !dirty) return;
    try {
      localStorage.setItem(
        `${course.editorStoragePrefix ?? course.id + "-"}slide-studio-draft-${model.lecture.id}`,
        JSON.stringify(model),
      );
    } catch {
      queueMicrotask(() =>
        setError("Browser draft storage is full. Save changes to keep your work."),
      );
    }
    if (!autosave || busy || recovery) return;
    const timeout = setTimeout(() => void save(), 850);
    return () => clearTimeout(timeout);
  }, [model, dirty, autosave, busy, recovery, save]);
  useEffect(() => {
    if (model && !dirty && !recovery)
      localStorage.removeItem(
        `${course.editorStoragePrefix ?? course.id + "-"}slide-studio-draft-${model.lecture.id}`,
      );
  }, [model, dirty, recovery]);
  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => window.removeEventListener("beforeunload", unload);
  }, [dirty]);
  const undo = () => {
    const prev = history.past.at(-1);
    if (!prev || !model) return;
    setHistory({ past: history.past.slice(0, -1), future: [model, ...history.future] });
    setModel(prev);
    setStatus("Unsaved changes");
  };
  const redo = () => {
    const next = history.future[0];
    if (!next || !model) return;
    setHistory({ past: [...history.past, model], future: history.future.slice(1) });
    setModel(next);
    setStatus("Unsaved changes");
  };
  const restore = () => {
    if (!recovery || !model) return;
    if (
      recovery.documents.some(
        (d) => model.documents.find((x) => x.file === d.file)?.revision !== d.revision,
      )
    ) {
      setError(
        "This draft is based on older source files. Download the draft before reloading; it will not overwrite newer changes.",
      );
      return;
    }
    edit(recovery);
    setRecovery(null);
  };
  return {
    catalog,
    model,
    error,
    status,
    busy,
    autosave,
    setAutosave,
    version,
    dirty,
    history,
    recovery,
    setRecovery,
    restore,
    load,
    edit,
    save,
    undo,
    redo,
    request,
  };
}
