export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export type Path = (string | number)[];
export type SourceDocument = { file: string; revision: string; data: Json };
export type SourceSlide = {
  index: number;
  title: string;
  file?: string;
  path?: Path;
  data: Record<string, Json>;
};
export type EditorLecture = {
  lecture: { id: string; title: string; slug: string };
  documents: SourceDocument[];
  slides: SourceSlide[];
  groups: { key: string; file: string; path: Path; indices: number[] }[];
  canRestructure: boolean;
  structureReason: string;
  assets: string[];
};
export const atPath = (value: Json, path: Path): Json =>
  path.reduce<Json>((v, k) => (v as Record<string, Json>)?.[k], value);
export function setPath(value: Json, path: Path, next: Json): Json {
  if (!path.length) return next;
  const [key, ...rest] = path;
  if (Array.isArray(value)) {
    const copy = [...value];
    copy[Number(key)] = setPath(copy[Number(key)], rest, next);
    return copy;
  }
  return {
    ...(value as object),
    [key]: setPath((value as Record<string, Json>)?.[key] ?? null, rest, next),
  };
}
export function patchDocument(
  model: EditorLecture,
  file: string,
  path: Path,
  value: Json,
): EditorLecture {
  return {
    ...model,
    documents: model.documents.map((d) =>
      d.file === file ? { ...d, data: setPath(d.data, path, value) } : d,
    ),
  };
}
export function currentSlides(model: EditorLecture): SourceSlide[] {
  if (!model.canRestructure)
    return model.slides.map((s) => ({
      ...s,
      data:
        s.file && s.path
          ? (atPath(
              model.documents.find((d) => d.file === s.file)!.data,
              s.path,
            ) as Record<string, Json>)
          : s.data,
    }));
  return model.groups
    .flatMap((g) =>
      (
        atPath(model.documents.find((d) => d.file === g.file)!.data, g.path) as Record<
          string,
          Json
        >[]
      ).map((data, i) => ({
        file: g.file,
        path: [...g.path, i],
        data,
        title: String(data.title),
        index: 0,
      })),
    )
    .map((s, index) => ({ ...s, index }));
}
export function reorderSlides(
  model: EditorLecture,
  from: number,
  to: number,
): EditorLecture {
  const slides = currentSlides(model);
  if (
    !model.canRestructure ||
    from === to ||
    from === 0 ||
    to === 0 ||
    to < 0 ||
    to >= slides.length
  )
    return model;
  const a = slides[from],
    b = slides[to];
  const dataA = atPath(
    model.documents.find((d) => d.file === a.file)!.data,
    a.path!.slice(0, -1),
  ) as Json[];
  const dataB = atPath(
    model.documents.find((d) => d.file === b.file)!.data,
    b.path!.slice(0, -1),
  ) as Json[];
  const ai = Number(a.path!.at(-1)),
    bi = Number(b.path!.at(-1));
  if (
    a.file === b.file &&
    JSON.stringify(a.path!.slice(0, -1)) === JSON.stringify(b.path!.slice(0, -1))
  ) {
    const next = [...dataA];
    const [item] = next.splice(ai, 1);
    next.splice(bi, 0, item);
    return patchDocument(model, a.file!, a.path!.slice(0, -1), next);
  }
  const nextA = [...dataA],
    nextB = [...dataB];
  const [item] = nextA.splice(ai, 1);
  nextB.splice(bi + (from < to ? 1 : 0), 0, item);
  return patchDocument(
    patchDocument(model, a.file!, a.path!.slice(0, -1), nextA),
    b.file!,
    b.path!.slice(0, -1),
    nextB,
  );
}
export function changeSlides(
  model: EditorLecture,
  index: number,
  mode: "duplicate" | "add" | "delete",
) {
  if (!model.canRestructure || (index === 0 && mode === "delete")) return model;
  const slide = currentSlides(model)[index],
    parent = slide.path!.slice(0, -1),
    pos = Number(slide.path!.at(-1));
  const list = [
    ...(atPath(
      model.documents.find((d) => d.file === slide.file)!.data,
      parent,
    ) as Json[]),
  ];
  if (mode === "delete") list.splice(pos, 1);
  else {
    const copy = structuredClone(slide.data);
    delete copy.exerciseId;
    delete copy.spotlightAfter;
    copy.title = mode === "add" ? "New slide" : `${copy.title} — copy`;
    if (mode === "add") {
      for (const key of [
        "image",
        "imageAlt",
        "animationKey",
        "questions",
        "beats",
        "formula",
        "rows",
        "headers",
        "options",
        "agenda",
        "kind",
        "symbol",
        "caption",
      ])
        delete copy[key];
      Object.assign(copy, {
        layout: "proof",
        composition: "statement",
        body: "Add your main idea here.",
        note: "",
        timing: "1–2 minutes",
        bookRef: "",
        bookRefHref: "",
      });
    }
    list.splice(pos + 1, 0, copy);
  }
  return patchDocument(model, slide.file!, parent, list);
}
