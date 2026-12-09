import type { ThemeName } from "./types";

export const themes: { id: ThemeName; label: string; colors: [string, string] }[] = [
  { id: "atelier", label: "Atelier", colors: ["#fffdf8", "#ff6259"] },
  { id: "deep-blue", label: "Deep Blue", colors: ["#0b1222", "#37d7ff"] },
  { id: "spacetime", label: "Space / Time", colors: ["#02040d", "#8bd6ff"] },
  { id: "sunset", label: "Sunset", colors: ["#2a1325", "#ffd166"] },
  { id: "dawn", label: "Dawn", colors: ["#10243d", "#86efac"] },
  { id: "paper", label: "Paper", colors: ["#f7f2e8", "#b45309"] },
  { id: "math", label: "Math Ink", colors: ["#ffffff", "#111111"] },
];

export const doodleAssets = [
  ...Array.from(
    { length: 12 },
    (_, index) => `/doodles/doodle_${String(index + 1).padStart(2, "0")}.png`,
  ),
  ...[
    "IrreCrop 2026-09-17 at 06.10.33.png",
    "IrreCrop 2026-09-17 at 06.12.21.png",
    "IrreCrop 2026-09-17 at 06.13.56.png",
    "IrreCrop 2026-09-17 at 06.14.57.png",
    "IrreCrop 2026-09-17 at 06.17.54.png",
    "IrreCrop 2026-09-17 at 06.18.59.png",
    "IrreCrop 2026-09-17 at 06.19.24.png",
    "IrreCrop 2026-09-17 at 06.20.32.png",
    "IrreCrop 2026-09-17 at 06.21.04.png",
    "IrreCrop 2026-09-17 at 06.21.33.png",
    "IrreCrop 2026-09-17 at 06.21.55.png",
  ].map((file) => `/doodles2/${encodeURIComponent(file)}`),
];

export const editableSelector =
  "h1,h2,p,b,strong,small,em,[data-editable='true'],.sheet-tag,.formula-box,.new-prop,.connector-box";
