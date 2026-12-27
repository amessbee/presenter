/** Ordinary paging never adds a stop. Revisiting any ancestor unwinds the trail. */
export function follow(path: number[], from: number, to: number, jump = true) {
  if (from === to) return path;
  const prior = path.indexOf(to);
  if (prior >= 0) return path.slice(0, prior);
  if (!jump) return path;
  const here = path.indexOf(from);
  return [...(here < 0 ? path : path.slice(0, here)), from];
}
