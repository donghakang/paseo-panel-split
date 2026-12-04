import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDeckState } from "../shared/settings.ts";
import { addTab } from "../shared/split-tree.ts";
import { emptyState } from "../shared/model.ts";

for (const [label, raw] of [["undefined", undefined], ["future version", { version: 99, decks: [] }], ["garbage", "garbage"], ["no decks", { version: 1, decks: [], activeDeckId: "x" }]] as const) {
  test(`parseDeckState falls back to one fresh Deck on ${label}`, () => {
    const s = parseDeckState(raw);
    assert.equal(s.version, 1);
    assert.equal(s.decks.length, 1);
    assert.equal(s.decks[0].name, "Panel 1");
    assert.equal(s.activeDeckId, s.decks[0].id);
  });
}

test("a valid state round-trips", () => {
  const s0 = emptyState("Deck 1");
  const deck = addTab(s0.decks[0], { id: "t", workspaceId: "w", kind: "file", ref: "README.md" }).deck;
  const s = { ...s0, decks: [deck] };
  assert.deepEqual(parseDeckState(JSON.parse(JSON.stringify(s))), s);
});

test("an unknown activeDeckId is repaired to the first Deck", () => {
  const s0 = emptyState("Deck 1");
  assert.equal(parseDeckState({ ...s0, activeDeckId: "gone" }).activeDeckId, s0.decks[0].id);
});

test("toStorable drops undefined fields so the settings JSON validation accepts it", async () => {
  const { toStorable } = await import("../shared/settings.ts");
  const { z } = await import("zod");
  const s0 = emptyState("Deck 1");
  const deck = addTab(s0.decks[0], { id: "t", workspaceId: "w", kind: "file", ref: "README.md", title: undefined }).deck;
  const stored = toStorable({ ...s0, decks: [deck] });
  assert.equal(z.json().safeParse(stored).success, true);
  assert.deepEqual(parseDeckState(stored).decks[0].root, JSON.parse(JSON.stringify(deck.root)));
});
