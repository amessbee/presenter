import type { CSSProperties, ReactNode } from "react";
import "./styles/authored-slide-style.css";
export type AuthoredTextStyle = {
  size?: number;
  color?: string;
  align?: "left" | "center" | "right";
  weight?: "normal" | "bold";
  italic?: boolean;
};
export type AuthoredSlideStyles = {
  title?: AuthoredTextStyle;
  body?: AuthoredTextStyle;
};
export function AuthoredSlideStyle({
  styles,
  children,
}: {
  styles?: AuthoredSlideStyles;
  children: ReactNode;
}) {
  if (!styles || !Object.keys(styles).length) return children;
  const vars: Record<string, string | number> = {};
  for (const part of ["title", "body"] as const) {
    const style = styles[part];
    if (!style) continue;
    if (Number.isFinite(style.size))
      vars[`--authored-${part}-size`] =
        `${Math.max(0.6, Math.min(10, style.size!))}cqw`;
    if (style.color && /^#[\da-f]{6}$/i.test(style.color))
      vars[`--authored-${part}-color`] = style.color;
    if (style.align && ["left", "center", "right"].includes(style.align))
      vars[`--authored-${part}-align`] = style.align;
    if (style.weight)
      vars[`--authored-${part}-weight`] = style.weight === "bold" ? 700 : 400;
    if (style.italic !== undefined)
      vars[`--authored-${part}-italic`] = style.italic ? "italic" : "normal";
  }
  return (
    <div className="authored-slide-style" style={vars as CSSProperties}>
      {children}
    </div>
  );
}
