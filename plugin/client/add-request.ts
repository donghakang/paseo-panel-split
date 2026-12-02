import { useSyncExternalStore } from "react";

// Shared, not per screen: opening the Deck screen again creates a new instance, and the dialog must show in the visible one.
let groupId: string | null = null;
const listeners = new Set<() => void>();

export function setAddRequest(next: string | null): void {
  if (next === groupId) return;
  groupId = next;
  listeners.forEach((l) => l());
}

export function useAddRequest(): string | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => groupId,
  );
}
