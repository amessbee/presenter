"use client";
/* eslint-disable @next/next/no-img-element -- Local slide assets retain exact URLs. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useEditor } from "./useEditor";
import { useStudioLayout } from "./useStudioLayout";
import { StudioDock } from "./components/StudioDock";
import { ResizeHandle } from "./components/ResizeHandle";
import { StudioIcon } from "./components/StudioIcon";
import { usePreviewNavigation } from "./usePreviewNavigation";
import {
  changeSlides,
  currentSlides,
  patchDocument,
  reorderSlides,
  type Json,
  type Path,
} from "./model";
import { Field } from "./components/Fields";
import { Typography } from "./components/Typography";
import { DiagramEditor } from "./components/DiagramEditor";
import "./studio.css";
import "./responsive.css";
import "./workspace.css";

type Tab = "Content" | "Design" | "Diagram" | "Notes";
const notesKeys = ["note", "timing", "source", "bookRef", "bookRefHref", "readingRefs"];
const designKeys = [
  "editorStyles",
  "layout",
  "composition",
  "section",
  "image",
  "imageAlt",
  "imageFit",
  "imagePosition",
  "imageRounded",
  "textAlign",
  "titleAlign",
  "bodyAlign",
  "questionColumns",
  "transitionToNext",
  "animationKey",
  "figureKey",
  "visualKey",
  "plotKey",
  "diagramKey",
  "hidden",
  "handoutHidden",
];
const download = (data: unknown, name: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
export default function SlideEditor() {
  const editor = useEditor();
  const layout = useStudioLayout();
  const { model, edit } = editor;
  const [index, setIndex] = useState(0),
    [tab, setTab] = useState<Tab>("Content"),
    [query, setQuery] = useState(""),
    [present, setPresent] = useState(false),
    [deleteOpen, setDeleteOpen] = useState(false),
    [notice, setNotice] = useState("");
  const dragIndex = useRef<number | null>(null);
  const slides = useMemo(() => (model ? currentSlides(model) : []), [model]);
  const titles = useMemo(() => slides.map((s) => String(s.data.title)), [slides]);
  const slide = slides[Math.min(index, slides.length - 1)];
  const animation = model?.documents.find(
    (d) =>
      !Array.isArray(d.data) &&
      typeof d.data === "object" &&
      d.data?.id === slide?.data.animationKey &&
      d.data?.kind === "construction",
  );
  const navigation = usePreviewNavigation({
    lectureId: model?.lecture.id,
    titles,
    index,
    setIndex,
    version: editor.version,
    present,
    setPresent,
  });
  const { frame, choose } = navigation;
  useEffect(() => {
    document
      .querySelector(".studio-slide-card.selected")
      ?.scrollIntoView({ block: "nearest" });
  }, [index]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement)?.closest(
        'input,textarea,select,[contenteditable="true"]',
      );
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void editor.save();
      }
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "z" &&
        !typing
      ) {
        event.preventDefault();
        if (event.shiftKey) editor.redo();
        else editor.undo();
      }
      if (event.key === "Escape") setPresent(false);
      if (!typing && !event.metaKey && !event.ctrlKey) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          choose(index + 1);
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          choose(index - 1);
        }
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const patch = (path: Path, value: Json) => {
    if (model && slide?.file && slide.path)
      edit(patchDocument(model, slide.file, [...slide.path, ...path], value));
  };
  const addField = (key: string) => {
    const defaults: Record<string, Json> = {
      body: "",
      formula: "",
      caption: "",
      kicker: "",
      questions: [["Question", "Answer"]],
      beats: [{ label: "Idea", detail: "" }],
      agenda: [""],
      headers: ["Column 1", "Column 2"],
      rows: [["", ""]],
      image: "",
      imageAlt: "",
      note: "",
      timing: "",
      bookRef: "",
      bookRefHref: "",
      questionColumns: 2,
      transitionToNext: { effect: "crossfade", durationMs: 600 },
      hidden: false,
    };
    patch([key], defaults[key] ?? "");
  };
  const structure = (mode: "add" | "duplicate" | "delete") => {
    if (!model) return;
    const next = changeSlides(model, index, mode);
    const target =
      mode === "delete" ? Math.min(index, currentSlides(next).length - 1) : index + 1;
    edit(next);
    choose(
      target,
      currentSlides(next).map((s) => String(s.data.title)),
    );
    setDeleteOpen(false);
  };
  const move = (from: number, to: number) => {
    if (!model) return;
    const next = reorderSlides(model, from, to);
    edit(next);
    choose(
      to,
      currentSlides(next).map((s) => String(s.data.title)),
    );
  };
  const upload = async (file: File | undefined) => {
    if (!file || !model) return;
    setNotice("Uploading image…");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const result = await editor.request(`/lectures/${model.lecture.id}/assets`, {
        base64,
      });
      patch(["image"], result.url);
      setNotice("Image added. Add a useful alt description below.");
    } catch (e) {
      setNotice((e as Error).message);
    }
  };
  const switchLecture = async (id: string) => {
    if (editor.busy) return;
    if (editor.dirty && !(await editor.save())) return;
    await editor.load(id);
  };
  const importBackup = async (file: File | undefined) => {
    if (!file || !model) return;
    try {
      if (editor.dirty && !(await editor.save())) return;
      const data = JSON.parse(await file.text());
      if (data?.lecture?.id !== model.lecture.id || !Array.isArray(data.documents))
        throw Error("Choose a backup for the current lecture.");
      if (
        data.documents.some(
          (d: { file: string }) => !model.documents.some((x) => x.file === d.file),
        )
      )
        throw Error("This backup contains unknown source files.");
      editor.setRecovery({
        ...model,
        documents: model.documents.map((d) => ({
          ...d,
          data:
            data.documents.find((x: { file: string }) => x.file === d.file)?.data ??
            d.data,
        })),
      });
      editor.setAutosave(false);
      setNotice("Review the restored draft, then Save to apply it.");
    } catch (error) {
      setNotice((error as Error).message);
    }
  };
  const presentNow = async () => {
    if (editor.dirty && !(await editor.save())) return;
    setPresent(true);
    frame.current?.focus();
  };
  const contentFields = slide
    ? Object.entries(slide.data).filter(
        ([key]) =>
          key !== "editorStyles" &&
          (tab === "Notes"
            ? notesKeys.includes(key)
            : tab === "Design"
              ? designKeys.includes(key)
              : !notesKeys.includes(key) &&
                !designKeys.includes(key) &&
                ![
                  "exerciseId",
                  "spotlightAfter",
                  "kind",
                  "animations",
                  "constructionAnimation",
                ].includes(key)),
      )
    : [];
  return (
    <main
      className={`slide-studio${present ? " studio-presenting" : ""}`}
      style={layout.style}
      data-slides-pinned={layout.settings.slidesPinned}
      data-resizing={layout.resizing}
    >
      <div className="studio-chrome-rail">
        {(["slides", "toolbar"] as const).map((dock) => (
          <button
            key={dock}
            data-dock-trigger={dock}
            aria-controls={`studio-dock-${dock}`}
            aria-expanded={layout.settings[`${dock}Pinned`] || layout.open === dock}
            aria-label={`Show ${dock === "slides" ? "slide navigator" : "top toolbar"}`}
            onPointerEnter={() => layout.show(dock)}
            onPointerLeave={(e) => layout.leave(dock, e.currentTarget)}
            onClick={() => layout.show(dock)}
          >
            <StudioIcon name={dock === "slides" ? "slides" : "tools"} />
            {dock === "slides" ? "Slides" : "Tools"}
          </button>
        ))}
        <span className="studio-rail-status">
          {editor.dirty ? "Unsaved changes" : editor.status}
        </span>
        <button title="Reset panel sizes and unpin bars" onClick={layout.reset}>
          <StudioIcon name="reset" />
          Reset layout
        </button>
        <button
          className="studio-primary"
          onClick={() => void presentNow()}
          disabled={!model}
        >
          <StudioIcon name="present" /> Present
        </button>
      </div>
      <StudioDock name="toolbar" layout={layout}>
        <header className="studio-header">
          <a className="studio-brand" href="/editor">
            <span className="studio-logo">
              S<span>·</span>
            </span>
            <div>
              Slide Studio<small>DISCRETE MATHEMATICS</small>
            </div>
          </a>
          <div className="studio-lecture-picker">
            <label htmlFor="lecture-picker">Working on</label>
            <select
              id="lecture-picker"
              value={model?.lecture.id ?? "25"}
              disabled={editor.busy}
              onChange={(e) => void switchLecture(e.target.value)}
            >
              {editor.catalog.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.id} · {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="studio-header-actions">
            <span
              className={`studio-save-status${editor.dirty ? " is-dirty" : ""}`}
              role="status"
            >
              <i />
              {editor.status}
            </span>
            <button
              onClick={() => void editor.save()}
              disabled={!editor.dirty || editor.busy}
              title="Save source changes (⌘S)"
            >
              <StudioIcon name="save" /> Save
            </button>
            <button
              className="studio-primary"
              onClick={() => void presentNow()}
              disabled={!model}
            >
              <StudioIcon name="present" /> Present
            </button>
          </div>
        </header>
        <div className="studio-toolbar">
          <div className="studio-actions">
            <button
              title="Undo (⌘Z outside text fields)"
              aria-label="Undo"
              disabled={!editor.history.past.length || editor.busy}
              onClick={editor.undo}
            >
              <StudioIcon name="undo" /> <span>Undo</span>
            </button>
            <button
              title="Redo (⌘⇧Z)"
              aria-label="Redo"
              disabled={!editor.history.future.length || editor.busy}
              onClick={editor.redo}
            >
              <StudioIcon name="redo" /> <span>Redo</span>
            </button>
            <span className="studio-separator" />
            <button
              aria-label="Move slide up"
              disabled={!model?.canRestructure || index < 2 || editor.busy}
              onClick={() => move(index, index - 1)}
            >
              <StudioIcon name="up" />
            </button>
            <button
              aria-label="Move slide down"
              disabled={
                !model?.canRestructure ||
                index === 0 ||
                index >= slides.length - 1 ||
                editor.busy
              }
              onClick={() => move(index, index + 1)}
            >
              <StudioIcon name="down" />
            </button>
            <button
              disabled={!model?.canRestructure || editor.busy}
              title={model?.structureReason || "Add a content slide"}
              onClick={() => structure("add")}
            >
              <StudioIcon name="plus" /> New slide
            </button>
            <button
              disabled={!model?.canRestructure || editor.busy}
              onClick={() => structure("duplicate")}
            >
              <StudioIcon name="duplicate" /> Duplicate
            </button>
            <button
              className="studio-danger-quiet"
              disabled={!model?.canRestructure || !index || editor.busy}
              onClick={() => setDeleteOpen(true)}
            >
              <StudioIcon name="trash" /> Delete
            </button>
          </div>
          <div className="studio-actions">
            <label className="studio-autosave">
              <input
                type="checkbox"
                checked={editor.autosave}
                onChange={(e) => editor.setAutosave(e.target.checked)}
              />
              Autosave source
            </label>
            <button
              disabled={!model}
              onClick={() =>
                download(
                  editor.recovery ?? model,
                  `lecture-${model?.lecture.id}-editor-backup.json`,
                )
              }
            >
              <StudioIcon name="download" /> Download backup
            </button>
            <label className="studio-restore-file">
              <StudioIcon name="upload" /> Restore backup
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => void importBackup(e.target.files?.[0])}
              />
            </label>
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={`/lectures/${model?.lecture.id ?? "25"}`}
            >
              Open in browser <StudioIcon name="external" />
            </a>
          </div>
        </div>
      </StudioDock>
      {editor.error && (
        <div className="studio-alert" role="alert">
          <span>{editor.error}</span>
          <button onClick={() => model && void editor.load(model.lecture.id)}>
            Reload source
          </button>
        </div>
      )}
      {editor.recovery && (
        <div className="studio-alert studio-recovery">
          <span>An unsaved draft is available for this lecture.</span>
          <button onClick={editor.restore}>Restore draft</button>
          <button onClick={() => editor.setRecovery(null)}>Keep saved source</button>
        </div>
      )}
      {notice && (
        <div className="studio-alert studio-recovery" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>Dismiss</button>
        </div>
      )}
      <div className="studio-workspace">
        <StudioDock name="slides" layout={layout}>
          <aside className="studio-sidebar">
            <div className="studio-sidebar-heading">
              <h2>
                Slides <span>{slides.length}</span>
              </h2>
              <span className="studio-dot" />
            </div>
            <label className="studio-search">
              <StudioIcon name="search" />
              <input
                aria-label="Search slides"
                placeholder="Find a slide…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button aria-label="Clear search" onClick={() => setQuery("")}>
                  <StudioIcon name="close" />
                </button>
              )}
            </label>
            <div
              className="studio-slide-list"
              role="listbox"
              aria-label="Lecture slides"
            >
              {slides.map(
                (s, i) =>
                  String(s.data.title).toLowerCase().includes(query.toLowerCase()) && (
                    <button
                      role="option"
                      aria-selected={i === index}
                      className={`studio-slide-card${i === index ? " selected" : ""}`}
                      key={`${s.file}-${s.path?.join("-")}`}
                      onClick={() => {
                        choose(i);
                        layout.hide("slides");
                      }}
                      draggable={model?.canRestructure && i > 0 && !editor.busy}
                      onDragStart={() => {
                        dragIndex.current = i;
                      }}
                      onDragOver={(e) => {
                        if (model?.canRestructure && i > 0) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex.current !== null) move(dragIndex.current, i);
                        dragIndex.current = null;
                      }}
                    >
                      <span className="studio-slide-number">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="studio-slide-copy">
                        <small>
                          {s.data.kind === "exercise"
                            ? "EXERCISE"
                            : String(s.data.section ?? s.data.layout ?? "SLIDE")}
                        </small>
                        <strong>{String(s.data.title).replace(/\$/g, "")}</strong>
                      </span>
                      {s.data.image ? (
                        <img src={String(s.data.image)} alt="" />
                      ) : (
                        <span className="studio-slide-glyph" aria-hidden="true">
                          {s.data.animationKey
                            ? "⠿"
                            : s.data.kind === "exercise"
                              ? "?"
                              : "≡"}
                        </span>
                      )}
                    </button>
                  ),
              )}
              {!slides.some((s) =>
                String(s.data.title).toLowerCase().includes(query.toLowerCase()),
              ) && <p className="studio-empty">No matching slides.</p>}
            </div>
            <footer className="studio-sidebar-footer">
              {model?.canRestructure
                ? "Drag slides to reorder. The cover stays first."
                : (model?.structureReason ?? "Open a lecture to begin.")}
            </footer>
          </aside>
        </StudioDock>
        <section className="studio-preview-area">
          <div className="studio-preview-heading">
            <div>
              <span className="studio-eyebrow">LIVE PRESENTATION</span>
              <h2>{slide ? `Slide ${index + 1}` : "Preview"}</h2>
            </div>
            <div className="studio-actions">
              <button
                disabled={!index}
                aria-label="Select previous slide"
                onClick={() => choose(index - 1)}
              >
                <StudioIcon name="left" />
              </button>
              <span>{slides.length ? `${index + 1} / ${slides.length}` : "—"}</span>
              <button
                disabled={index >= slides.length - 1}
                aria-label="Select next slide"
                onClick={() => choose(index + 1)}
              >
                <StudioIcon name="right" />
              </button>
              <button
                title="Reload preview"
                aria-label="Reload preview"
                onClick={navigation.refresh}
              >
                <StudioIcon name="refresh" />
              </button>
            </div>
          </div>
          <div className="studio-preview-wrap">
            {model && navigation.preview.id === model.lecture.id ? (
              <iframe
                ref={frame}
                key={`${model.lecture.id}-${navigation.preview.key}`}
                title="Live lecture preview"
                src={navigation.preview.src}
                allow="fullscreen"
                onLoad={() => {
                  navigation.onLoad();
                  if (present) frame.current?.focus();
                }}
              />
            ) : (
              <div className="studio-welcome">
                <div className="studio-welcome-icon">S·</div>
                <h1>Your lecture, in focus.</h1>
                <p>Opening your slide workspace…</p>
              </div>
            )}
          </div>
          <div className="studio-preview-caption">
            <span>
              <i /> Slide preview · Use Present for presentation controls.
            </span>
            <span>
              {editor.dirty
                ? "Preview updates after saving."
                : "Showing saved lecture source."}
            </span>
          </div>
          <ResizeHandle panel="notes" layout={layout} />
          <section className="studio-notes-strip">
            <label htmlFor="quick-notes">SPEAKER NOTES</label>
            <textarea
              id="quick-notes"
              placeholder="Add a teaching cue, example, or reminder…"
              value={String(slide?.data.note ?? "")}
              disabled={!slide?.file}
              onChange={(e) => patch(["note"], e.target.value)}
            />
          </section>
        </section>
        <ResizeHandle panel="inspector" layout={layout} />
        <aside className="studio-inspector">
          <nav className="studio-tabs" aria-label="Slide properties">
            {(["Content", "Design", "Diagram", "Notes"] as Tab[]).map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </nav>
          <div className="studio-inspector-body">
            {!slide?.file ? (
              <p className="studio-empty">
                This generated slide is managed by its source component.
              </p>
            ) : tab === "Diagram" ? (
              animation ? (
                <DiagramEditor
                  key={animation.file}
                  value={animation.data}
                  onChange={(v) =>
                    model && edit(patchDocument(model, animation.file, [], v))
                  }
                />
              ) : (
                <div className="studio-empty">
                  <h3>No editable graph on this slide</h3>
                  <p>
                    Construction diagrams expose nodes, edges, colors, and animation
                    steps here. Use Design to choose an existing diagram or image.
                  </p>
                </div>
              )
            ) : (
              <>
                <div className="studio-panel-heading">
                  <h3>
                    {tab === "Content"
                      ? "Make the idea clear"
                      : tab === "Design"
                        ? "Layout & visual"
                        : "Teaching & references"}
                  </h3>
                  <span>
                    {tab === "Content"
                      ? "Use $…$ for LaTeX."
                      : "Changes save to lecture source."}
                  </span>
                </div>
                {tab === "Design" && (
                  <section className="studio-media">
                    <Typography
                      value={slide.data.editorStyles}
                      onChange={(v) => patch(["editorStyles"], v)}
                    />
                    <label className="studio-upload">
                      <StudioIcon name="upload" /> Upload an image
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={(e) => void upload(e.target.files?.[0])}
                      />
                    </label>
                    <details>
                      <summary>Choose from lecture images</summary>
                      <div className="studio-asset-grid">
                        {model?.assets.map((url) => (
                          <button
                            key={url}
                            title={url.split("/").at(-1)}
                            onClick={() => patch(["image"], url)}
                          >
                            <img src={url} alt={url.split("/").at(-1)} />
                          </button>
                        ))}
                      </div>
                    </details>
                  </section>
                )}
                {contentFields.map(([key, value]) => (
                  <Field
                    key={`${slide.file}-${slide.path?.join("-")}-${key}`}
                    name={key}
                    value={value}
                    path={[key]}
                    onChange={patch}
                    options={
                      ["layout", "composition", "section", "animationKey"].includes(key)
                        ? [
                            ...new Set(
                              slides
                                .map((s) => String(s.data[key] ?? ""))
                                .filter(Boolean),
                            ),
                          ]
                        : key === "imageFit"
                          ? ["cover", "contain"]
                          : undefined
                    }
                  />
                ))}
                <select
                  className="studio-add-field"
                  aria-label="Add slide field"
                  value=""
                  onChange={(e) => addField(e.target.value)}
                >
                  <option value="">+ Add a field…</option>
                  {(tab === "Notes"
                    ? notesKeys
                    : tab === "Design"
                      ? [
                          "image",
                          "imageAlt",
                          "questionColumns",
                          "transitionToNext",
                          "hidden",
                        ]
                      : [
                          "body",
                          "formula",
                          "caption",
                          "kicker",
                          "questions",
                          "beats",
                          "agenda",
                          "headers",
                          "rows",
                        ]
                  )
                    .filter((k) => !(k in slide.data))
                    .map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                </select>
                {notice && (
                  <p role="status" className="studio-inline-notice">
                    {notice}
                  </p>
                )}
              </>
            )}
          </div>
          <footer className="studio-inspector-footer">
            {slide?.file ?? "Source editor"}
            <span>
              {editor.busy ? "Working…" : editor.dirty ? "● Unsaved" : "✓ Saved"}
            </span>
          </footer>
        </aside>
      </div>
      {present && (
        <button className="studio-return" onClick={() => setPresent(false)}>
          <StudioIcon name="left" /> Back to editor <kbd>Esc</kbd>
        </button>
      )}
      {deleteOpen && (
        <div className="studio-modal-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="studio-modal"
          >
            <h2 id="delete-title">Delete this slide?</h2>
            <p>{String(slide?.data.title)}</p>
            <p>You can restore it with Undo.</p>
            <div className="studio-actions">
              <button onClick={() => setDeleteOpen(false)}>Cancel</button>
              <button className="studio-danger" onClick={() => structure("delete")}>
                Delete slide
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
