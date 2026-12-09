export type SlideTarget = { title: string; occurrence: number };
export type PreviewConnection = { instance: string; request: number; pending: boolean };

export function acceptedPreviewIndex(
  message: { instance: string; request: number; index: number },
  connection: PreviewConnection,
  frameTitles: string[],
  sourceTitles: string[],
  desired: SlideTarget | null,
): number {
  if (
    !connection.instance ||
    message.instance !== connection.instance ||
    message.request !== connection.request ||
    !Number.isInteger(message.index) ||
    !frameTitles[message.index] ||
    (connection.pending &&
      desired &&
      indexForTarget(frameTitles, desired) !== message.index)
  )
    return -1;
  return indexForTarget(sourceTitles, targetAt(frameTitles, message.index));
}

export function targetAt(titles: string[], index: number): SlideTarget {
  const title = titles[index] ?? "";
  return {
    title,
    occurrence: titles.slice(0, index).filter((entry) => entry === title).length,
  };
}

export function indexForTarget(titles: string[], target: SlideTarget): number {
  let occurrence = 0;
  return titles.findIndex(
    (title) => title === target.title && occurrence++ === target.occurrence,
  );
}

export function rememberTarget(id: string | undefined, target: SlideTarget) {
  try {
    sessionStorage.setItem(`slide-studio-view-${id}`, JSON.stringify(target));
  } catch {
    // Browser storage may be unavailable; source editing remains usable.
  }
}
