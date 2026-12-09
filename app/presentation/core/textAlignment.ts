import type { CSSProperties } from "react";

export type TextAlignment = "left" | "center" | "right" | "justify";
export type TextField = "title" | "kicker" | "body" | "prompt" | "formula" | "caption";
export type TextAlignmentContent = {
  textAlign?: Partial<Record<TextField, TextAlignment>>;
};

/** Omitted fields retain the layout's existing alignment. */
export function textAlignment(
  content: TextAlignmentContent,
  field: TextField,
): CSSProperties | undefined {
  const align = content.textAlign?.[field];
  return align ? { textAlign: align } : undefined;
}
