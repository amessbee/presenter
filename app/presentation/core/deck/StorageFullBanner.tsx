import { useEffect, useState } from "react";
import { storageFullEvent } from "./safeStorage";

/** Warns once per page load when the browser refuses to save deck changes. */
export function StorageFullBanner() {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const show = () => setVisible(true);
    window.addEventListener(storageFullEvent, show);
    return () => window.removeEventListener(storageFullEvent, show);
  }, []);
  if (!visible || dismissed) return null;
  return (
    <div className="storage-full-banner" role="alert">
      <span>
        Browser storage is full, so new ink, notes, and edits will be lost on reload.
        Use the trash button to clear old saved notes.
      </span>
      <button onClick={() => setDismissed(true)}>Dismiss</button>
    </div>
  );
}
