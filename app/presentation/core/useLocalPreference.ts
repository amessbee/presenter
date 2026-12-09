import { useMemo, useSyncExternalStore } from "react";
import { saveToStorage } from "./deck/safeStorage";

const serverSnapshot = () => null;

function createPreferenceStore(key: string) {
  let value: string | null | undefined;
  const listeners = new Set<() => void>();

  function getSnapshot() {
    if (value === undefined) {
      try {
        value = window.localStorage.getItem(key);
      } catch {
        value = null;
      }
    }
    return value;
  }

  function notify() {
    listeners.forEach((listener) => listener());
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== key) return;
    value = undefined;
    notify();
  }

  function subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  }

  function persist() {
    const current = getSnapshot();
    try {
      if (current === null) window.localStorage.removeItem(key);
      else saveToStorage(key, current);
    } catch {
      // The in-memory preference remains usable when browser storage is blocked.
    }
  }

  function setValue(next: string | null, save = true) {
    value = next;
    if (save) persist();
    notify();
  }

  return { getSnapshot, subscribe, setValue, persist };
}

/** Hydrates a browser preference without reading storage during server rendering. */
export function useLocalPreference(key: string) {
  const store = useMemo(() => createPreferenceStore(key), [key]);
  const value = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    serverSnapshot,
  );
  return { value, setValue: store.setValue, persist: store.persist };
}
