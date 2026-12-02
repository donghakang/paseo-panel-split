import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyState, type Deck, type Group, type Split, type Tab } from "../shared/model.ts";
import {
  addTab,
  closeTab,
  findTab,
  focusNeighbor,
  moveTab,
  resize,
  splitGroup,
  toggleMaximize,
} from "../shared/split-tree.ts";

const tab = (ref: string, workspaceId = "w1"): Tab => ({ id: `t-${ref}`, workspaceId, kind: "agent", ref });
const deck = (): Deck => emptyState("Deck 1").decks[0];
const groupId = (d: Deck) => (d.root as Group).id;
const groups = (n: Deck["root"]): Group[] =>
  n.type === "group" ? [n] : n.children.flatMap(groups);

test("addTab dedupes the same resource and focuses the existing tab", () => {
  const d0 = deck();
  const a = addTab(d0, tab("a"));
  const b = addTab(a.deck, { ...tab("a"), id: "other-id" });
  assert.equal(b.existed, true);
  assert.equal(b.tabId, a.tabId);
  const g = b.deck.root as Group;
  assert.equal(g.tabs.length, 1);
  assert.equal(g.activeTabId, a.tabId);
});

test("splitGroup right on a single group makes a row with equal sizes", () => {
  const d0 = deck();
  const d1 = splitGroup(d0, groupId(d0), "right", tab("x"));
  const root = d1.root as Split;
  assert.equal(root.type, "split");
  assert.equal(root.dir, "row");
  assert.equal(root.children.length, 2);
  assert.deepEqual(root.sizes, [0.5, 0.5]);
});

test("closing the last tab of the middle group reflows to equal sizes", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = splitGroup(d, groupId(d), "right", tab("b"));
  const right = groups(d.root)[1].id;
  d = splitGroup(d, right, "right", tab("c"));
  assert.equal((d.root as Split).children.length, 3);
  d = closeTab(d, "t-b");
  const root = d.root as Split;
  assert.equal(root.children.length, 2);
  assert.deepEqual(root.sizes, [0.5, 0.5]);
});

test("resize keeps manual sizes and clamps to [0.1, 0.9]", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = splitGroup(d, groupId(d), "right", tab("b"));
  d = resize(d, [], [0.05, 0.95]);
  assert.deepEqual((d.root as Split).sizes, [0.1, 0.9]);
  d = resize(d, [], [0.3, 0.7]);
  assert.deepEqual((d.root as Split).sizes, [0.3, 0.7]);
});

test("moving a lone tab onto its own group's edge is a no-op", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  const before = structuredClone(d);
  const after = moveTab(d, "t-a", { type: "edge", groupId: groupId(d), edge: "right" });
  assert.deepEqual(after, before);
});

test("moving the last tab out removes the group and collapses a one-child split", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = splitGroup(d, groupId(d), "right", tab("b"));
  const [left] = groups(d.root);
  d = moveTab(d, "t-b", { type: "center", groupId: left.id });
  assert.equal(d.root.type, "group");
  assert.deepEqual((d.root as Group).tabs.map((t) => t.id), ["t-a", "t-b"]);
});

test("moving into a tab bar inserts at the index", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = addTab(d, tab("b")).deck;
  d = addTab(d, tab("c")).deck;
  d = moveTab(d, "t-c", { type: "tabbar", groupId: groupId(d), index: 0 });
  assert.deepEqual((d.root as Group).tabs.map((t) => t.id), ["t-c", "t-a", "t-b"]);
});

test("dropping on an edge of another group creates a split there", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = addTab(d, tab("b")).deck;
  const g = groupId(d);
  d = moveTab(d, "t-b", { type: "edge", groupId: g, edge: "bottom" });
  const root = d.root as Split;
  assert.equal(root.dir, "col");
  assert.deepEqual(groups(root).map((x) => x.tabs.map((t) => t.id)), [["t-a"], ["t-b"]]);
});

test("focusNeighbor right from the left group focuses the right group", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = splitGroup(d, groupId(d), "right", tab("b"));
  const [left, right] = groups(d.root);
  d = { ...d, focusedGroupId: left.id };
  assert.equal(focusNeighbor(d, "right").focusedGroupId, right.id);
  assert.equal(focusNeighbor(d, "left").focusedGroupId, left.id);
});

test("toggleMaximize and findTab", () => {
  let d = deck();
  d = addTab(d, tab("a")).deck;
  const g = groupId(d);
  assert.equal(toggleMaximize(d, g).maximizedGroupId, g);
  assert.equal(toggleMaximize(toggleMaximize(d, g), g).maximizedGroupId, null);
  assert.equal(findTab(d, "t-a")?.index, 0);
  assert.equal(findTab(d, "nope"), null);
});

test("decksWithResource lists Deck names containing the resource, in Deck order", async () => {
  const { decksWithResource } = await import("../shared/split-tree.ts");
  const s = emptyState("Deck 1");
  const d1 = addTab(s.decks[0], tab("a")).deck;
  const d2 = addTab({ ...emptyState("Review").decks[0] }, tab("a")).deck;
  const d3 = emptyState("Empty").decks[0];
  const state = { ...s, decks: [d1, d2, d3] };
  assert.deepEqual(decksWithResource(state, { workspaceId: "w1", kind: "agent", ref: "a" }), ["Deck 1", "Review"]);
  assert.deepEqual(decksWithResource(state, { workspaceId: "w1", kind: "agent", ref: "zzz" }), []);
});

test("closeGroup removes an empty split and reflows; the last group stays", async () => {
  const { closeGroup } = await import("../shared/split-tree.ts");
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = splitGroup(d, groupId(d), "right");
  const [, empty] = groups(d.root);
  const after = closeGroup(d, empty.id);
  assert.equal(after.root.type, "group");
  assert.equal(closeGroup(after, (after.root as Group).id), after);
});

test("retargetTab swaps a tab's resource in place, keeping id and position", async () => {
  const { retargetTab } = await import("../shared/split-tree.ts");
  let d = deck();
  d = addTab(d, tab("a")).deck;
  d = addTab(d, { id: "draft", workspaceId: "w1", kind: "view", ref: '{"draftId":"x","kind":"draft"}' }).deck;
  d = addTab(d, tab("c")).deck;
  const after = retargetTab(d, "draft", { workspaceId: "w1", kind: "agent", ref: "new-agent" });
  const g = after.root as Group;
  assert.deepEqual(g.tabs.map((t) => [t.id, t.kind, t.ref]), [["t-a", "agent", "a"], ["draft", "agent", "new-agent"], ["t-c", "agent", "c"]]);
  assert.equal(retargetTab(d, "missing", { workspaceId: "w1", kind: "agent", ref: "z" }), d);
});
