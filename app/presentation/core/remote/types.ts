import type { AnnotationStroke } from "../deck/deckShared";

export type Pairing = { id: string; hostToken: string; links: string[] };
export type Credentials = { id: string; token: string; role: "host" | "tablet" };
export type Mirror = {
  basePath: string;
  html: string;
  styles: string;
  attributes: Record<string, string>;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
};
export type RemoteView = {
  type: "view";
  viewId: string;
  label: string;
  notes: string;
  hasPrevious: boolean;
  hasNext: boolean;
  mirror: Mirror;
  strokes: AnnotationStroke[];
};
export type InkMessage = {
  type: "ink";
  viewId: string;
  strokes: AnnotationStroke[];
};
export type TabletMessage =
  | { type: "command"; viewId: string; command: string }
  | {
      type: "ink-start";
      viewId: string;
      id: number;
      tool: "pen" | "highlighter";
      color: string;
      width: number;
      points: [number, number][];
    }
  | { type: "ink-points"; viewId: string; id: number; points: [number, number][] }
  | { type: "ink-end"; viewId: string; id: number };
