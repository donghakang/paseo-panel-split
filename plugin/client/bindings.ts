import { useSettings } from "@getpaseo/plugin/client";
import { useEffect, useSyncExternalStore } from "react";
import { preferenceSettings } from "../shared/settings";
import { DEFAULT_BINDINGS, resolveBindings, type Binding } from "../shared/shortcuts";

// Current key bindings, shared by the key listener, ⌘K titles and settings screen.
let current: Binding[] = DEFAULT_BINDINGS;
let signature = "{}";
const listeners = new Set<() => void>();

export const getBindings = (): Binding[] => current;

export function subscribeBindings(l: () => void): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Keeps the shared bindings in step with the saved preference. Mount wherever bindings matter. */
export function useBindingsSync(): Binding[] {
  const prefs = useSettings(preferenceSettings);
  const overrides = prefs.status === "ready" ? prefs.values.bindings : null;
  const next = overrides ? JSON.stringify(overrides) : null;
  useEffect(() => {
    if (next === null || next === signature) return;
    signature = next;
    current = resolveBindings(JSON.parse(next) as Record<string, string>);
    listeners.forEach((l) => l());
  }, [next]);
  return useSyncExternalStore(subscribeBindings, getBindings);
}
