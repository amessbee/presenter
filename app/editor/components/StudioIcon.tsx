const paths = {
  slides: "M3 3h14v14H3zM7 3v14M3 8h4M3 12h4",
  tools: "M3 5h4m4 0h6M7 3v4M3 10h10m4 0h0M13 8v4M3 15h6m4 0h4M9 13v4",
  present: "m7 4 9 6-9 6Z",
  reset: "M3 3h14v14H3zM7 3v14M7 12h10",
  save: "M4 3h10l3 3v11H3V3h1Zm2 0v5h7V3M6 17v-6h8v6",
  undo: "M7 4 3 8l4 4M3 8h8a5 5 0 0 1 0 10",
  redo: "m13 4 4 4-4 4m4-4H9a5 5 0 0 0 0 10",
  up: "m5 8 5-5 5 5M10 3v14",
  down: "m5 12 5 5 5-5M10 3v14",
  left: "m8 5-5 5 5 5M3 10h14",
  right: "m12 5 5 5-5 5M3 10h14",
  plus: "M10 4v12M4 10h12",
  duplicate: "M7 7h10v10H7zM13 7V3H3v10h4",
  trash: "M3 5h14M8 5V3h4v2M5 5l1 12h8l1-12M8 8v6m4-6v6",
  download: "M10 3v9m-4-4 4 4 4-4M3 13v4h14v-4",
  upload: "M10 12V3m-4 4 4-4 4 4M3 13v4h14v-4",
  external: "M11 3h6v6m0-6-8 8M8 3H3v14h14v-5",
  refresh: "M16 7a6.5 6.5 0 1 0 .5 6M16 3v4h-4",
  search: "M13.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0ZM12 12l5 5",
  close: "m5 5 10 10M15 5 5 15",
  pin: "M6 3h8m-7 0v5l-3 4h12l-3-4V3M10 12v5",
} as const;

export function StudioIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="studio-icon"
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
