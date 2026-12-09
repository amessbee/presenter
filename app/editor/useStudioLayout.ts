import { useEffect, useRef, useState, type CSSProperties } from "react";
export type Dock = "slides" | "toolbar";
export type PanelSize = "slides" | "inspector" | "notes";
export const panelLimits = {
  slides: { min: 180, max: 480, initial: 240 },
  inspector: { min: 240, max: 720, initial: 340 },
  notes: { min: 60, max: 360, initial: 110 },
};
export const clampPanel = (panel: PanelSize, value: number) => {
  const { min, max, initial } = panelLimits[panel];
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : initial;
};
const initial = {
  slides: 240,
  inspector: 340,
  notes: 110,
  slidesPinned: false,
  toolbarPinned: false,
};
export function useStudioLayout() {
  const [settings, setSettings] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState<Dock | null>(null);
  const [resizing, setResizing] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => {
    if (closing.current) clearTimeout(closing.current);
  };
  useEffect(() => {
    const task = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem("slide-studio-layout") ?? "null");
        if (saved)
          setSettings({
            slides: clampPanel("slides", saved.slides),
            inspector: clampPanel("inspector", saved.inspector),
            notes: clampPanel("notes", saved.notes),
            slidesPinned: saved.slidesPinned === true,
            toolbarPinned: saved.toolbarPinned === true,
          });
      } catch {
        /* Default panels work when browser storage is unavailable. */
      }
      setLoaded(true);
    });
    return () => {
      cancelAnimationFrame(task);
      cancelClose();
    };
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("slide-studio-layout", JSON.stringify(settings));
    } catch {
      /* Layout preferences are optional. */
    }
  }, [settings, loaded]);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (
        !(event.target as Element)?.closest("[data-studio-dock], [data-dock-trigger]")
      )
        setOpen(null);
    };
    const blur = () => {
      if (document.activeElement?.tagName === "IFRAME") setOpen(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("pointerdown", outside);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("pointerdown", outside);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  const show = (dock: Dock) => {
    cancelClose();
    setOpen(dock);
  };
  const hide = (dock: Dock) =>
    setOpen((current) => (current === dock ? null : current));
  const leave = (dock: Dock, element: HTMLElement) => {
    cancelClose();
    closing.current = setTimeout(() => {
      const focused = document.activeElement;
      if (
        resizing ||
        (focused &&
          element.contains(focused) &&
          focused.matches("input,textarea,select,:focus-visible"))
      )
        return;
      hide(dock);
    }, 250);
  };
  const pin = (dock: Dock) => {
    setSettings((s) => ({ ...s, [`${dock}Pinned`]: !s[`${dock}Pinned`] }));
    setOpen(null);
  };
  const resize = (panel: PanelSize, value: number) =>
    setSettings((s) => ({ ...s, [panel]: clampPanel(panel, value) }));
  const style = {
    "--studio-slides-width": `${settings.slides}px`,
    "--studio-inspector-width": `${settings.inspector}px`,
    "--studio-notes-height": `${settings.notes}px`,
  } as CSSProperties;
  return {
    settings,
    open,
    resizing,
    style,
    show,
    hide,
    leave,
    pin,
    resize,
    setResizing,
    cancelClose,
    reset: () => setSettings(initial),
  };
}
export type StudioLayout = ReturnType<typeof useStudioLayout>;
