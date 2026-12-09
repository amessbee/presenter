import "./styles/animation-transition-menu.css";
import { saveToStorage } from "./deck/safeStorage";

export type AnimationTransition = "fade" | "morph";
export type AnimationPlaybackControls = {
  canLoop: boolean;
  state: () => {
    paused: boolean;
    completed: boolean;
    speed: number;
    looping: boolean;
    motionEnabled: boolean;
  };
  togglePlayback: () => void;
  restart: () => void;
  setSpeed: (speed: number) => void;
  setLoop: (looping: boolean) => void;
};
const speeds = [0.25, 0.5, 1, 1.5, 2];
let dismissMenu: (() => void) | undefined;

/** A per-figure preference, remembered on this browser for this lecture. */
export function animationTransitionMenu(
  element: HTMLElement | SVGElement,
  id: string,
  controls: AnimationPlaybackControls,
) {
  const key = `lecture-animation-transition:${location.pathname}:${id}`;
  let mode: AnimationTransition = "fade";
  try {
    if (localStorage.getItem(key) === "morph") mode = "morph";
  } catch {
    // Storage may be unavailable; the current session can still choose a mode.
  }
  const speedKey = `lecture-animation-speed:${location.pathname}:${id}`;
  try {
    const saved = Number(localStorage.getItem(speedKey));
    if (speeds.includes(saved)) controls.setSpeed(saved);
  } catch {
    // Retain normal speed when storage is unavailable.
  }
  element.dataset.animationTransition = mode;
  let close: (() => void) | undefined;
  let refreshOpen: (() => void) | undefined;
  const open = (rawEvent: Event) => {
    const event = rawEvent as MouseEvent;
    if (
      (event.target as Element).closest(
        'a, button, input, textarea, [contenteditable="true"]',
      )
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    dismissMenu?.();
    const previousFocus = document.activeElement;
    const menu = document.createElement("div");
    menu.className = "animation-transition-menu";
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "Animation controls");
    const state = controls.state();
    const buttons: HTMLButtonElement[] = [];
    const heading = (label: string, parent: HTMLElement = menu) => {
      const title = document.createElement("div");
      title.className = "animation-transition-menu-title";
      title.textContent = label;
      parent.append(title);
    };
    const group = (label: string) => {
      const section = document.createElement("div");
      section.setAttribute("role", "group");
      section.setAttribute("aria-label", label);
      section.className = "animation-menu-group";
      heading(label, section);
      menu.append(section);
      return section;
    };
    const item = (
      parent: HTMLElement,
      label: string,
      action: () => void,
      options: { checked?: boolean; checkbox?: boolean; disabled?: boolean } = {},
    ) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute(
        "role",
        options.checkbox
          ? "menuitemcheckbox"
          : options.checked !== undefined
            ? "menuitemradio"
            : "menuitem",
      );
      if (options.checked !== undefined)
        button.setAttribute("aria-checked", String(options.checked));
      button.textContent = label;
      button.setAttribute("aria-label", label);
      button.disabled = options.disabled ?? false;
      button.onclick = () => {
        action();
        close?.();
      };
      parent.append(button);
      buttons.push(button);
      return button;
    };
    heading("Animation");
    const playback = item(
      menu,
      state.completed ? "Replay" : state.paused ? "Play" : "Pause",
      controls.togglePlayback,
      { disabled: !state.motionEnabled },
    );
    const restart = item(menu, "Restart", controls.restart, {
      disabled: !state.motionEnabled,
    });
    refreshOpen = () => {
      const current = controls.state();
      const label = current.completed
        ? "Replay"
        : current.paused || !current.motionEnabled
          ? "Play"
          : "Pause";
      playback.textContent = label;
      playback.setAttribute("aria-label", label);
      playback.disabled = restart.disabled = !current.motionEnabled;
    };
    refreshOpen();
    if (controls.canLoop) {
      item(menu, "Loop", () => controls.setLoop(!state.looping), {
        checked: state.looping,
        checkbox: true,
      });
    }
    const speedGroup = group("Playback speed");
    const speedRow = document.createElement("div");
    speedRow.className = "animation-menu-speeds";
    speedGroup.append(speedRow);
    for (const speed of speeds) {
      const button = item(
        speedRow,
        `${speed}×`,
        () => {
          controls.setSpeed(speed);
          try {
            saveToStorage(speedKey, String(speed));
          } catch {
            // Speed still applies for this session without storage.
          }
        },
        { checked: state.speed === speed },
      );
      button.setAttribute("aria-label", `${speed}× speed`);
    }
    if (controls.canLoop) {
      const transitions = group("Loop transition");
      for (const value of ["fade", "morph"] as const) {
        item(
          transitions,
          value === "fade" ? "Fade" : "Morph",
          () => {
            mode = value;
            element.dataset.animationTransition = value;
            try {
              saveToStorage(key, value);
            } catch {
              // Keep the in-memory selection when persistence is unavailable.
            }
          },
          { checked: mode === value, disabled: !state.looping },
        );
      }
      const hint = document.createElement("small");
      hint.textContent = state.looping
        ? "Transition applies at the next loop."
        : "Enable Loop to choose a transition.";
      transitions.append(hint);
    }
    if (!state.motionEnabled) {
      const hint = document.createElement("small");
      hint.textContent = "Motion is disabled in presentation settings.";
      menu.append(hint);
    }
    const outside = (e: Event) => {
      if (!menu.contains(e.target as Node)) close?.();
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Tab") {
        if (e.key === "Escape") e.preventDefault();
        e.stopPropagation();
        close?.();
      } else if (
        ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(
          e.key,
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
        const enabled = buttons.filter((button) => !button.disabled);
        const index = enabled.indexOf(document.activeElement as HTMLButtonElement);
        const step = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1;
        enabled[
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? enabled.length - 1
              : (index + step + enabled.length) % enabled.length
        ]?.focus();
      }
    };
    const scroll = (event: Event) => {
      if (!menu.contains(event.target as Node)) close?.();
    };
    close = () => {
      if (!menu.isConnected) return;
      refreshOpen = undefined;
      menu.remove();
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", keydown, true);
      window.removeEventListener("resize", close!);
      window.removeEventListener("scroll", scroll, true);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true });
      if (dismissMenu === close) dismissMenu = undefined;
    };
    dismissMenu = close;
    document.body.append(menu);
    menu.style.left = `${Math.max(8, Math.min(event.clientX, innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(event.clientY, innerHeight - menu.offsetHeight - 8))}px`;
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", keydown, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", scroll, true);
    buttons.find((button) => !button.disabled)?.focus({ preventScroll: true });
  };
  element.addEventListener("contextmenu", open);
  return {
    mode: () => mode,
    refresh: () => refreshOpen?.(),
    dispose() {
      close?.();
      element.removeEventListener("contextmenu", open);
      delete element.dataset.animationTransition;
    },
  };
}
