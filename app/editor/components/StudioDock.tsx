import type { ReactNode } from "react";
import type { Dock, StudioLayout } from "../useStudioLayout";
import { ResizeHandle } from "./ResizeHandle";
import { StudioIcon } from "./StudioIcon";
export function StudioDock({
  name,
  layout,
  children,
}: {
  name: Dock;
  layout: StudioLayout;
  children: ReactNode;
}) {
  const pinned = layout.settings[`${name}Pinned`];
  const visible = pinned || layout.open === name;
  return (
    <div
      id={`studio-dock-${name}`}
      className={`studio-dock studio-dock-${name}`}
      data-studio-dock={name}
      data-pinned={pinned}
      data-open={visible}
      inert={!visible}
      onPointerEnter={layout.cancelClose}
      onPointerLeave={(e) => layout.leave(name, e.currentTarget)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget))
          layout.leave(name, e.currentTarget);
      }}
    >
      <div className="studio-dock-heading">
        <span>{name === "slides" ? "Slide navigator" : "Lecture tools"}</span>
        <button
          className="studio-pin"
          aria-label={`${pinned ? "Unpin" : "Pin"} ${name === "slides" ? "slide navigator" : "top toolbar"}`}
          aria-pressed={pinned}
          title={pinned ? "Unpin to auto-hide" : "Pin to keep visible"}
          onClick={() => layout.pin(name)}
        >
          <StudioIcon name="pin" />
        </button>
        {!pinned && (
          <button
            aria-label={`Hide ${name === "slides" ? "slide navigator" : "top toolbar"}`}
            onClick={() => layout.hide(name)}
          >
            <StudioIcon name="close" />
          </button>
        )}
      </div>
      {children}
      {name === "slides" && <ResizeHandle panel="slides" layout={layout} />}
    </div>
  );
}
