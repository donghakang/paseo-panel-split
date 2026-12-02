import { matchShortcut, type Binding, type KeyInput, type ShortcutAction } from "../../shared/shortcuts";
import type { NativeApi } from "./bridge";

declare const window:
  | {
      addEventListener(type: "keydown", fn: (e: KeyInput & { preventDefault(): void; stopPropagation(): void }) => void, capture: boolean): void;
      removeEventListener(type: "keydown", fn: (e: never) => void, capture: boolean): void;
    }
  | undefined;

export type KeyAction = { action: ShortcutAction; arg?: number };

/** Capture-phase listener; consumes only matched keys while the Deck screen is active and no host overlay is open. */
export function subscribeKeys(
  api: NativeApi,
  handler: (a: KeyAction) => void,
  isDeckActive: () => boolean,
  bindings: () => readonly Binding[],
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (e: KeyInput & { preventDefault(): void; stopPropagation(): void }) => {
    const ctx = { deckActive: isDeckActive(), overlayOpen: api.isOverlayOpen() };
    const hit: KeyAction | null = matchShortcut(e, ctx, bindings());
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    handler(hit);
  };
  window.addEventListener("keydown", listener, true);
  return () => window.removeEventListener("keydown", listener as never, true);
}
