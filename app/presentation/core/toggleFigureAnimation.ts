import "./styles/animation-pause.css";

const interactive =
  'a, button, input, select, textarea, [role="button"], [contenteditable="true"]';

/** Pause a figure as one unit, including its CSS and scripted motion. */
export function toggleFigureAnimation(target: Element, stage: HTMLElement) {
  if (target.closest(interactive)) return false;
  const scriptedRoot = target.closest("[data-slide-animation]");
  const container = target.closest("figure");
  let figure =
    target.closest('[data-animation-paused="true"]') ??
    (scriptedRoot && (!container || scriptedRoot.contains(container))
      ? scriptedRoot
      : (container ?? scriptedRoot)) ??
    target.closest("svg, img, table, video") ??
    // A decorative gradient pseudo-element may sit over background artwork.
    (target.matches(".slide")
      ? target.querySelector(":scope > img, :scope > video")
      : null);
  if (!figure) {
    // Some older diagrams are made entirely from ordinary HTML elements.
    for (
      let node: Element | null = target;
      node && !node.matches(".slide, .stage");
      node = node.parentElement
    ) {
      if (
        node
          .getAnimations()
          .some(
            (animation) =>
              animation.playState !== "finished" && animation.playState !== "idle",
          )
      ) {
        figure = node;
        break;
      }
    }
  }
  if (!figure || !stage.contains(figure)) return false;
  const scripted = [
    ...(figure.matches("[data-slide-animation]") ? [figure] : []),
    ...figure.querySelectorAll("[data-slide-animation]"),
  ];
  const cssMotion = figure
    .getAnimations({ subtree: true })
    .some(
      (animation) =>
        animation.playState !== "finished" && animation.playState !== "idle",
    );
  const videos = [
    ...(figure instanceof HTMLVideoElement ? [figure] : []),
    ...figure.querySelectorAll<HTMLVideoElement>("video:not([controls])"),
  ];
  if (!scripted.length && !cssMotion && !videos.length) return false;
  const completed = scripted.some(
    (element) => element.getAttribute("data-animation-complete") === "true",
  );
  const paused = !completed && figure.getAttribute("data-animation-paused") !== "true";
  if (paused) figure.setAttribute("data-animation-paused", "true");
  else figure.removeAttribute("data-animation-paused");
  for (const video of videos) {
    if (paused) video.pause();
    else void video.play().catch(() => {});
  }
  for (const element of scripted) {
    element.dispatchEvent(new CustomEvent("slide-animation-pause", { detail: paused }));
  }
  return true;
}
