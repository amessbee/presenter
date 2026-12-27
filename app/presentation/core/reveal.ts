import "./styles/reveal.css";

// Spread onto the element itself so lists, grids and flex layouts keep the
// same children and dimensions throughout a reveal.
export function revealWhen(visible: boolean) {
  if (visible) return {};
  return {
    "data-reveal-pending": "",
    "aria-hidden": true,
    inert: true,
  } as const;
}
