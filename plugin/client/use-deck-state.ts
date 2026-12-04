import { useSettings } from "@getpaseo/plugin/client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Deck, DeckState } from "../shared/model";
import { emptyState } from "../shared/model";
import { deckSettings, parseDeckState, toStorable } from "../shared/settings";

type Saver = (state: DeckState) => Promise<boolean>;

// One in-memory copy per plugin lifetime, shared by the screen, sidebar and commands.
let current: DeckState | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let dirty = false;
const listeners = new Set<() => void>();
const savers: Saver[] = [];

const emit = () => listeners.forEach((l) => l());

function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  const save = savers[savers.length - 1];
  if (!dirty || !current || !save) return;
  dirty = false;
  void save(current).then((ok) => {
    if (ok) return;
    dirty = true;
    console.warn("[panel-split] saving the layout failed; retrying on the next change");
  });
}

export function getDeckState(): DeckState | null {
  return current;
}

export function updateDeckState(fn: (s: DeckState) => DeckState): void {
  if (!current) return;
  const next = fn(current);
  if (next === current) return;
  current = next;
  dirty = true;
  emit();
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 300);
}

export function activeDeck(state: DeckState): Deck {
  return state.decks.find((d) => d.id === state.activeDeckId) ?? state.decks[0];
}

export function updateActiveDeck(fn: (d: Deck) => Deck): void {
  updateDeckState((s) => {
    const deck = activeDeck(s);
    const next = fn(deck);
    return next === deck ? s : { ...s, decks: s.decks.map((d) => (d.id === deck.id ? next : d)) };
  });
}

export const subscribeDeckState = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const FALLBACK = emptyState("Panel 1");

/** Loads once from device settings, then keeps every consumer on the same state. */
export function useDeckState(): { ready: boolean; state: DeckState } {
  const settings = useSettings(deckSettings);
  const ready = settings.status === "ready" || settings.status === "invalid";

  useEffect(() => {
    if (current || !ready) return;
    current = parseDeckState(settings.status === "ready" ? settings.values.state : undefined);
    emit();
  }, [ready, settings]);

  const latest = useRef(settings);
  latest.current = settings;
  useEffect(() => {
    const save: Saver = (state) => {
      const s = latest.current;
      return s.status === "ready" ? s.save({ state: toStorable(state) }, s.revision) : Promise.resolve(false);
    };
    savers.push(save);
    return () => {
      savers.splice(savers.indexOf(save), 1);
      // The last consumer leaving writes what is pending.
      if (savers.length === 0 && dirty && current) {
        dirty = false;
        void save(current);
      }
    };
  }, []);

  const state = useSyncExternalStore(subscribeDeckState, () => current) ?? FALLBACK;
  return { ready: current !== null, state };
}
