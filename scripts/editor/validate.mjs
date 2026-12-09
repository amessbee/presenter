/** Validate editable scene contracts before touching source files. */
export function validateEditorData(value) {
  if (!value || typeof value !== "object") return;
  if (value.kind === "construction" && Array.isArray(value.elements)) {
    const ids = new Set();
    for (const element of value.elements) {
      if (typeof element.id !== "string" || !element.id || ids.has(element.id))
        throw Error("Every diagram element needs a unique ID.");
      ids.add(element.id);
      for (const key of ["x", "y", "radius", "width", "height", "fontSize", "opacity"])
        if (element[key] !== undefined && !Number.isFinite(element[key]))
          throw Error(`Diagram ${key} must be a finite number.`);
    }
    for (const edge of value.elements.filter((e) => e.kind === "edge"))
      if (!ids.has(edge.from) || !ids.has(edge.to))
        throw Error("An edge must connect two existing nodes.");
    let previous = 0;
    for (const step of value.steps ?? []) {
      if (!Number.isFinite(step.at) || step.at < previous)
        throw Error("Animation steps must be in time order.");
      previous = step.at;
      for (const id of Object.keys(step.targets ?? {}))
        if (!ids.has(id)) throw Error("An animation step refers to a missing element.");
    }
    if (!Number.isFinite(value.durationMs) || value.durationMs < previous * 1000 + 1500)
      throw Error(
        "Animation duration must allow the last step to finish, plus 1.5 seconds.",
      );
  }
  for (const child of Object.values(value)) validateEditorData(child);
}
