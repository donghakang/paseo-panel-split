import { useEffect, useRef } from "react";
import { createActionBus } from "../shared/action-bus";
import type { Edge } from "../shared/model";
import { cycleTab, focusNeighbor, groupsOf, splitGroup, switchDeck, toggleMaximize } from "../shared/split-tree";
import { getBindings, useBindingsSync } from "./bindings";
import { useDeck } from "./deck-context";
import { subscribeKeys, type KeyAction } from "./native/keys";
import { updateActiveDeck, updateDeckState } from "./use-deck-state";

const bus = createActionBus<KeyAction>();

/** Runs `a` on the visible Deck screen; held until one is visible (commands open the screen first). */
export function dispatchDeckAction(a: KeyAction): void {
  bus.dispatch(a);
}

const FOCUS: Record<string, Edge> = { "focus.left": "left", "focus.right": "right", "focus.up": "top", "focus.down": "bottom" };

/** Keyboard shortcuts and Command Center actions for the mounted Deck screen. */
export function DeckActions({ visible }: { visible: boolean }) {
  const ctx = useDeck();
  useBindingsSync();
  const latest = useRef({ ctx });
  latest.current = { ctx };

  useEffect(() => {
    const handle = (a: KeyAction): void => {
      const { ctx } = latest.current;
      const deck = ctx.deck;
      const focused = groupsOf(deck.root).find((g) => g.id === deck.focusedGroupId) ?? groupsOf(deck.root)[0];
      switch (a.action) {
        case "deck.switch":
          return updateDeckState((s) => switchDeck(s, a.arg ?? 1));
        case "focus.left":
        case "focus.right":
        case "focus.up":
        case "focus.down":
          return updateActiveDeck((d) => focusNeighbor(d, FOCUS[a.action]));
        case "split.right":
        case "split.down":
          return updateActiveDeck((d) => splitGroup(d, focused.id, a.action === "split.right" ? "right" : "bottom"));
        case "group.maximize":
          return updateActiveDeck((d) => toggleMaximize(d, focused.id));
        case "add.open":
          return ctx.openAdd(focused.id);
        case "tab.close": {
          const tab = focused.tabs.find((t) => t.id === focused.activeTabId) ?? focused.tabs[0];
          return tab ? ctx.requestClose(tab) : undefined;
        }
        case "tab.next":
        case "tab.prev":
          return updateActiveDeck((d) => cycleTab(d, a.action === "tab.next" ? 1 : -1));
      }
    };
    const accept = (a: KeyAction) => {
      if (!latest.current.ctx.isVisible()) return false;
      handle(a);
      return true;
    };
    const unsubscribeBus = bus.subscribe(accept);
    const unsubscribeKeys = subscribeKeys(ctx.api, handle, () => latest.current.ctx.isVisible(), getBindings);
    return () => {
      unsubscribeBus();
      unsubscribeKeys();
    };
  }, [ctx.api]);
  // A command that opened this screen is delivered once it is laid out.
  useEffect(() => {
    if (visible) bus.flush();
  }, [visible]);
  return null;
}
