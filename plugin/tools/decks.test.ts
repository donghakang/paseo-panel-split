import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyState } from "../shared/model.ts";
import { createDeck, deleteDeck, renameDeck, switchDeck } from "../shared/split-tree.ts";

test("createDeck appends and activates", () => {
  const s = createDeck(emptyState("Deck 1"), "Review");
  assert.deepEqual(s.decks.map((d) => d.name), ["Deck 1", "Review"]);
  assert.equal(s.activeDeckId, s.decks[1].id);
});

test("renameDeck renames by id; blank names are ignored", () => {
  const s0 = emptyState("Deck 1");
  const id = s0.decks[0].id;
  assert.equal(renameDeck(s0, id, "Front").decks[0].name, "Front");
  assert.equal(renameDeck(s0, id, "   ").decks[0].name, "Deck 1");
});

test("the last Deck cannot be deleted", () => {
  const s0 = emptyState("Deck 1");
  assert.deepEqual(deleteDeck(s0, s0.decks[0].id), s0);
});

test("deleting the active Deck activates its neighbor", () => {
  let s = createDeck(createDeck(emptyState("A"), "B"), "C");
  const [a, b, c] = s.decks;
  s = { ...s, activeDeckId: b.id };
  const after = deleteDeck(s, b.id);
  assert.deepEqual(after.decks.map((d) => d.name), ["A", "C"]);
  assert.equal(after.activeDeckId, c.id);
  assert.equal(deleteDeck({ ...after, activeDeckId: c.id }, c.id).activeDeckId, a.id);
});

test("switchDeck is 1-based and ignores out-of-range", () => {
  const s = createDeck(emptyState("A"), "B");
  assert.equal(switchDeck(s, 1).activeDeckId, s.decks[0].id);
  assert.equal(switchDeck(s, 9), s);
  assert.equal(switchDeck(s, 0), s);
});

test("cycleTab moves the active tab in the focused group and wraps", async () => {
  const { addTab, cycleTab } = await import("../shared/split-tree.ts");
  let d = emptyState("A").decks[0];
  for (const r of ["a", "b", "c"]) d = addTab(d, { id: r, workspaceId: "w", kind: "agent", ref: r }).deck;
  const active = (x: typeof d) => (x.root as { activeTabId: string | null }).activeTabId;
  assert.equal(active(d), "c");
  assert.equal(active(cycleTab(d, 1)), "a");
  assert.equal(active(cycleTab(d, -1)), "b");
});

test("decksContainingWorkspace returns Deck names in order, empty when none", async () => {
  const { addTab, decksContainingWorkspace } = await import("../shared/split-tree.ts");
  const a = addTab(emptyState("A").decks[0], { id: "1", workspaceId: "w1", kind: "file", ref: "x" }).deck;
  const b = addTab(emptyState("B").decks[0], { id: "2", workspaceId: "w1", kind: "agent", ref: "y" }).deck;
  const c = addTab(emptyState("C").decks[0], { id: "3", workspaceId: "w2", kind: "agent", ref: "z" }).deck;
  const s = { decks: [a, b, c] };
  assert.deepEqual(decksContainingWorkspace(s, "w1"), ["A", "B"]);
  assert.deepEqual(decksContainingWorkspace(s, "nope"), []);
});
