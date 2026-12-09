import { keyShortcut } from "../keyboardShortcuts";

export function PdfOption({
  id,
  label,
  description,
  shortcut,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  shortcut?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="pdf-option">
      <label htmlFor={id} title={description || undefined}>
        <b>{label}</b>
      </label>
      {description && (
        <span id={`${id}-description`} hidden>
          {description}
        </span>
      )}
      <input
        {...(shortcut
          ? keyShortcut(shortcut, `Toggle ${label.toLowerCase()}`)
          : { title: label })}
        id={id}
        type="checkbox"
        aria-label={label}
        aria-describedby={description ? `${id}-description` : undefined}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </div>
  );
}
