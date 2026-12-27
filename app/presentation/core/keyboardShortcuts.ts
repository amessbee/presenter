type Shortcut = { keys: string; description: string };

export const controlShortcuts = {
  map: { keys: "Shift+G", description: "Show or close the slide map" },
  previous: { keys: "ArrowLeft PageUp", description: "Previous slide" },
  next: {
    keys: "ArrowRight PageDown Space",
    description: "Next slide or reveal",
  },
  skipExercises: {
    keys: "Shift+Space",
    description: "Skip the current or upcoming exercise slides",
  },
  first: { keys: "Home", description: "First slide" },
  overview: { keys: "O", description: "Slide overview" },
  actionItems: { keys: "A", description: "Show or return from action items" },
  exercises: { keys: "Q", description: "Exercise slides only" },
  hideExercises: { keys: "X", description: "Hide or show exercise slides" },
  notes: { keys: "N", description: "Speaker notes" },
  editTools: { keys: "Shift+I", description: "Choose an editing tool" },
  addNotes: { keys: "W Shift+W", description: "Add a new notes page" },
  edit: { keys: "E", description: "Edit slide text" },
  pen: { keys: "P", description: "Pen" },
  highlighter: { keys: "H", description: "Highlighter" },
  blackout: { keys: "B", description: "Blackout mask" },
  shapes: { keys: "I", description: "Insert and edit shapes" },
  appearance: { keys: "T", description: "Appearance and animation" },
  transitions: { keys: "V", description: "Slide transitions" },
  timer: { keys: "C", description: "Open and start the countdown timer" },
  timeMachine: {
    keys: "M",
    description: "Start or stop the time machine slide log",
  },
  hideSlide: { keys: "S", description: "Hide or unhide this slide" },
  hiddenSlides: {
    keys: "Shift+S",
    description: "Include or skip hidden slides",
  },
  fillWindow: { keys: "G", description: "Fill window or restore framed slide" },
  fullscreen: { keys: "F", description: "Toggle fullscreen" },
  tablet: { keys: "Shift+K", description: "Connect tablet" },
  pdf: { keys: "D", description: "PDF export options" },
  help: { keys: "?", description: "Keyboard help" },
  controls: { keys: "U", description: "Hide or show the control bar" },
  smallerText: { keys: "-", description: "Smaller slide text" },
  resetText: { keys: "0", description: "Reset slide text size" },
  largerText: { keys: "+ =", description: "Larger slide text" },
} satisfies Record<string, Shortcut>;

export const extraShortcuts = {
  returnToOrigin: {
    keys: "Backspace",
    description: "Return from a slide link",
  },
  last: { keys: "End", description: "Last slide" },
  feedback: {
    keys: "1",
    description: "Show or return from the course feedback slide",
  },
  reveal: { keys: "R", description: "Reveal or hide slide answers" },
  close: { keys: "Escape", description: "Close the current panel or tool" },
  pin: { keys: "K", description: "Pin or auto-hide the editing toolbar" },
  restore: { keys: "Shift+E", description: "Restore slide text" },
  undo: { keys: "Z", description: "Undo the last annotation or blackout mask" },
  clear: {
    keys: "Shift+Z",
    description: "Clear annotations or blackout masks",
  },
  table: { keys: "Shift+T", description: "Insert or remove a truth table" },
  rotateShape: {
    keys: "[ ]",
    description: "Shapes: rotate left or right by 15°",
  },
  stretchWidth: {
    keys: "Shift+ArrowLeft Shift+ArrowRight",
    description: "Shapes: narrower or wider",
  },
  stretchHeight: {
    keys: "Shift+ArrowUp Shift+ArrowDown",
    description: "Shapes: shorter or taller",
  },
  shapeFill: { keys: "Shift+F", description: "Shapes: toggle fill" },
} satisfies Record<string, Shortcut>;

const keyLabels: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Escape: "Esc",
};

export function shortcutLabel(keys: string) {
  return keys
    .split(" ")
    .map((key) =>
      key
        .split("+")
        .map((part) => keyLabels[part] ?? part)
        .join("+"),
    )
    .join(" / ");
}

/** The tooltip, accessibility hint, and key handler share this one binding. */
export function shortcutProps(
  shortcut: Shortcut,
  description = shortcut.description,
) {
  return {
    title: `${description} (${shortcutLabel(shortcut.keys)})`,
    "aria-keyshortcuts": shortcut.keys,
    "data-shortcut": shortcut.keys,
  };
}

export function keyShortcut(keys: string, description: string) {
  return shortcutProps({ keys, description });
}

export function matchesShortcut(event: KeyboardEvent, keys: string) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing)
    return false;
  return keys.split(" ").some((binding) => {
    const shifted = binding.startsWith("Shift+");
    const key = shifted ? binding.slice(6) : binding;
    // Shift is already part of typing punctuation such as ? and +.
    if (
      (shifted || key.length > 1 || /^[a-z0-9]$/i.test(key)) &&
      event.shiftKey !== shifted
    )
      return false;
    if (shifted && /^\d$/.test(key)) return event.code === `Digit${key}`;
    return (
      (key === "Space" ? " " : key.toLowerCase()) === event.key.toLowerCase()
    );
  });
}

/** Activate the actual control, including its disabled state and latest callback. */
export function activateControlShortcut(
  root: HTMLElement,
  event: KeyboardEvent,
) {
  const modal =
    root.querySelector<HTMLElement>(".modal.help") ??
    root.querySelector<HTMLElement>(".modal.overview") ??
    root.querySelector<HTMLElement>(".presentation-timer");
  const scopes = modal
    ? [modal]
    : [
        root.querySelector<HTMLElement>(".editing-tools-panel:not([hidden])"),
        root.querySelector<HTMLElement>(".theme-panel"),
        root.querySelector<HTMLElement>(".edit-toolbar, .annotation-toolbar"),
        root.querySelector<HTMLElement>(".notes-panel"),
        root.querySelector<HTMLElement>(".controls"),
        // Tool commands remain available while their selector is closed.
        root.querySelector<HTMLElement>(".editing-tools-panel[hidden]"),
      ];
  for (const scope of scopes) {
    const control = Array.from(
      scope?.querySelectorAll<HTMLElement>("[data-shortcut]") ?? [],
    ).find((node) => matchesShortcut(event, node.dataset.shortcut ?? ""));
    if (!control) continue;
    event.preventDefault();
    if (
      control.matches(":disabled, [aria-disabled='true']") ||
      (event.repeat &&
        ![
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
        ].includes(event.key))
    )
      return true;
    if (control instanceof HTMLInputElement && control.type !== "checkbox") {
      control.focus();
    } else {
      control.click();
    }
    return true;
  }
  // Dialogs keep unmatched shortcuts from changing the slide underneath them.
  return Boolean(modal);
}
