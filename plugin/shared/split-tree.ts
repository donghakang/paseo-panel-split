import {
  emptyDeck,
  emptyGroup,
  resourceKey,
  uid,
  type Deck,
  type DeckState,
  type DropTarget,
  type Edge,
  type Group,
  type Node,
  type Split,
  type Tab,
} from "./model.ts";

const equal = (n: number) => Array.from({ length: n }, () => 1 / n);
const dirOf = (edge: Edge): Split["dir"] => (edge === "left" || edge === "right" ? "row" : "col");
const before = (edge: Edge) => edge === "left" || edge === "top";

export function groupsOf(node: Node): Group[] {
  return node.type === "group" ? [node] : node.children.flatMap(groupsOf);
}

function mapGroups(node: Node, fn: (g: Group) => Group): Node {
  return node.type === "group"
    ? fn(node)
    : { ...node, children: node.children.map((c) => mapGroups(c, fn)) };
}

/** Removes a group; sibling sizes reset to equal when the count changes; one-child splits collapse. */
function removeGroup(node: Node, groupId: string): Node | null {
  if (node.type === "group") return node.id === groupId ? null : node;
  const children = node.children.map((c) => removeGroup(c, groupId));
  const kept = children.filter((c): c is Node => c !== null);
  if (kept.length === 0) return null;
  if (kept.length === 1) return kept[0];
  const sizes = kept.length === node.children.length ? node.sizes : equal(kept.length);
  return { ...node, children: kept, sizes };
}

function splitAt(node: Node, groupId: string, edge: Edge, added: Group): Node {
  const dir = dirOf(edge);
  if (node.type === "group") {
    if (node.id !== groupId) return node;
    return {
      type: "split",
      dir,
      children: before(edge) ? [added, node] : [node, added],
      sizes: [0.5, 0.5],
    };
  }
  const i = node.children.findIndex((c) => c.type === "group" && c.id === groupId);
  if (i >= 0 && node.dir === dir) {
    const children = [...node.children];
    children.splice(before(edge) ? i : i + 1, 0, added);
    return { ...node, children, sizes: equal(children.length) };
  }
  return { ...node, children: node.children.map((c) => splitAt(c, groupId, edge, added)) };
}

export function findTab(deck: Deck, tabId: string): { group: Group; index: number } | null {
  for (const group of groupsOf(deck.root)) {
    const index = group.tabs.findIndex((t) => t.id === tabId);
    if (index >= 0) return { group, index };
  }
  return null;
}

function withActive(group: Group, tabs: Tab[], removedIndex: number): Group {
  const stillActive = tabs.some((t) => t.id === group.activeTabId);
  const fallback = tabs[Math.min(removedIndex, tabs.length - 1)]?.id ?? null;
  return { ...group, tabs, activeTabId: stillActive ? group.activeTabId : fallback };
}

export function addTab(deck: Deck, tab: Tab, groupId?: string): { deck: Deck; tabId: string; existed: boolean } {
  const key = resourceKey(tab);
  for (const group of groupsOf(deck.root)) {
    const found = group.tabs.find((t) => resourceKey(t) === key);
    if (found) {
      const root = mapGroups(deck.root, (g) => (g.id === group.id ? { ...g, activeTabId: found.id } : g));
      return { deck: { ...deck, root, focusedGroupId: group.id }, tabId: found.id, existed: true };
    }
  }
  const target = groupId ?? deck.focusedGroupId;
  const exists = groupsOf(deck.root).some((g) => g.id === target);
  const into = exists ? target : groupsOf(deck.root)[0].id;
  const root = mapGroups(deck.root, (g) =>
    g.id === into ? { ...g, tabs: [...g.tabs, tab], activeTabId: tab.id } : g,
  );
  return { deck: { ...deck, root, focusedGroupId: into }, tabId: tab.id, existed: false };
}

export function closeTab(deck: Deck, tabId: string): Deck {
  const hit = findTab(deck, tabId);
  if (!hit) return deck;
  const tabs = hit.group.tabs.filter((t) => t.id !== tabId);
  if (tabs.length === 0 && groupsOf(deck.root).length > 1) return dropGroup(deck, hit.group.id);
  const root = mapGroups(deck.root, (g) => (g.id === hit.group.id ? withActive(g, tabs, hit.index) : g));
  return { ...deck, root };
}

function dropGroup(deck: Deck, groupId: string): Deck {
  const root = removeGroup(deck.root, groupId) ?? emptyGroup();
  const ids = groupsOf(root).map((g) => g.id);
  return {
    ...deck,
    root,
    focusedGroupId: ids.includes(deck.focusedGroupId) ? deck.focusedGroupId : ids[0],
    maximizedGroupId: deck.maximizedGroupId === groupId ? null : deck.maximizedGroupId,
  };
}

export function splitGroup(deck: Deck, groupId: string, side: Edge, tab?: Tab): Deck {
  const added: Group = tab
    ? { type: "group", id: uid(), tabs: [tab], activeTabId: tab.id }
    : emptyGroup();
  return { ...deck, root: splitAt(deck.root, groupId, side, added), focusedGroupId: added.id };
}

export function moveTab(deck: Deck, tabId: string, to: DropTarget): Deck {
  const hit = findTab(deck, tabId);
  if (!hit || !groupsOf(deck.root).some((g) => g.id === to.groupId)) return deck;
  const source = hit.group;
  const tab = source.tabs[hit.index];
  const sameGroup = source.id === to.groupId;
  if (sameGroup && to.type === "center") return deck;
  if (sameGroup && to.type === "edge" && source.tabs.length === 1) return deck;

  const remaining = source.tabs.filter((t) => t.id !== tabId);
  let root = mapGroups(deck.root, (g) => (g.id === source.id ? withActive(g, remaining, hit.index) : g));
  let focused = to.groupId;

  if (to.type === "edge") {
    const added: Group = { type: "group", id: uid(), tabs: [tab], activeTabId: tab.id };
    root = splitAt(root, to.groupId, to.edge, added);
    focused = added.id;
  } else {
    root = mapGroups(root, (g) => {
      if (g.id !== to.groupId) return g;
      const tabs = [...g.tabs];
      let index = to.type === "tabbar" ? to.index : tabs.length;
      if (sameGroup && hit.index < index) index -= 1;
      tabs.splice(Math.max(0, Math.min(index, tabs.length)), 0, tab);
      return { ...g, tabs, activeTabId: tab.id };
    });
  }

  let next: Deck = { ...deck, root, focusedGroupId: focused };
  if (remaining.length === 0 && !sameGroup) next = dropGroup(next, source.id);
  return { ...next, focusedGroupId: focused };
}

function splitAtPath(node: Node, path: number[]): Split | null {
  let cur: Node = node;
  for (const i of path) {
    if (cur.type !== "split" || !cur.children[i]) return null;
    cur = cur.children[i];
  }
  return cur.type === "split" ? cur : null;
}

function replaceAtPath(node: Node, path: number[], next: Node): Node {
  if (path.length === 0) return next;
  if (node.type !== "split") return node;
  const [i, ...rest] = path;
  const children = node.children.map((c, j) => (j === i ? replaceAtPath(c, rest, next) : c));
  return { ...node, children };
}

export function resize(deck: Deck, splitPath: number[], sizes: number[]): Deck {
  const target = splitAtPath(deck.root, splitPath);
  if (!target || sizes.length !== target.children.length) return deck;
  const clamped = sizes.map((s) => Math.min(0.9, Math.max(0.1, s)));
  const sum = clamped.reduce((a, b) => a + b, 0);
  const normalized = clamped.map((s) => Math.round((s / sum) * 1e6) / 1e6);
  return { ...deck, root: replaceAtPath(deck.root, splitPath, { ...target, sizes: normalized }) };
}

export function toggleMaximize(deck: Deck, groupId: string): Deck {
  return { ...deck, maximizedGroupId: deck.maximizedGroupId === groupId ? null : groupId };
}

interface Box { x: number; y: number; w: number; h: number }

function layoutBoxes(node: Node, box: Box, out: Map<string, Box>): Map<string, Box> {
  if (node.type === "group") return out.set(node.id, box);
  let offset = 0;
  node.children.forEach((child, i) => {
    const share = node.sizes[i] ?? 1 / node.children.length;
    const childBox =
      node.dir === "row"
        ? { x: box.x + offset * box.w, y: box.y, w: share * box.w, h: box.h }
        : { x: box.x, y: box.y + offset * box.h, w: box.w, h: share * box.h };
    offset += share;
    layoutBoxes(child, childBox, out);
  });
  return out;
}

export function focusNeighbor(deck: Deck, dir: Edge): Deck {
  const boxes = layoutBoxes(deck.root, { x: 0, y: 0, w: 1, h: 1 }, new Map());
  const from = boxes.get(deck.focusedGroupId);
  if (!from) return deck;
  const cx = from.x + from.w / 2;
  const cy = from.y + from.h / 2;
  let best: { id: string; dist: number } | null = null;
  for (const [id, b] of boxes) {
    if (id === deck.focusedGroupId) continue;
    const dx = b.x + b.w / 2 - cx;
    const dy = b.y + b.h / 2 - cy;
    const ahead =
      (dir === "right" && dx > 1e-9) || (dir === "left" && dx < -1e-9) ||
      (dir === "bottom" && dy > 1e-9) || (dir === "top" && dy < -1e-9);
    if (!ahead) continue;
    const dist = Math.hypot(dx, dy);
    if (!best || dist < best.dist) best = { id, dist };
  }
  return best ? { ...deck, focusedGroupId: best.id } : deck;
}

export function decksWithResource(
  state: { decks: Deck[] },
  resource: Pick<Tab, "workspaceId" | "kind" | "ref">,
): string[] {
  const key = resourceKey(resource);
  return state.decks
    .filter((d) => groupsOf(d.root).some((g) => g.tabs.some((t) => resourceKey(t) === key)))
    .map((d) => d.name);
}

export function createDeck(state: DeckState, name: string): DeckState {
  const deck = emptyDeck(name);
  return { ...state, decks: [...state.decks, deck], activeDeckId: deck.id };
}

export function renameDeck(state: DeckState, id: string, name: string): DeckState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  return { ...state, decks: state.decks.map((d) => (d.id === id ? { ...d, name: trimmed } : d)) };
}

export function deleteDeck(state: DeckState, id: string): DeckState {
  const i = state.decks.findIndex((d) => d.id === id);
  if (i < 0 || state.decks.length === 1) return state;
  const decks = state.decks.filter((d) => d.id !== id);
  const activeDeckId = state.activeDeckId === id ? decks[Math.min(i, decks.length - 1)].id : state.activeDeckId;
  return { ...state, decks, activeDeckId };
}

export function switchDeck(state: DeckState, index1Based: number): DeckState {
  const deck = state.decks[index1Based - 1];
  return deck && deck.id !== state.activeDeckId ? { ...state, activeDeckId: deck.id } : state;
}

export function cycleTab(deck: Deck, delta: 1 | -1): Deck {
  const group = groupsOf(deck.root).find((g) => g.id === deck.focusedGroupId);
  if (!group || group.tabs.length < 2) return deck;
  const i = Math.max(0, group.tabs.findIndex((t) => t.id === group.activeTabId));
  const next = group.tabs[(i + delta + group.tabs.length) % group.tabs.length].id;
  return { ...deck, root: mapGroups(deck.root, (g) => (g.id === group.id ? { ...g, activeTabId: next } : g)) };
}

export function decksContainingWorkspace(state: { decks: Deck[] }, workspaceId: string): string[] {
  return state.decks
    .filter((d) => groupsOf(d.root).some((g) => g.tabs.some((t) => t.workspaceId === workspaceId)))
    .map((d) => d.name);
}

/** Closes a split's group (its tabs too). The last group always stays. */
export function closeGroup(deck: Deck, groupId: string): Deck {
  return groupsOf(deck.root).length > 1 ? dropGroup(deck, groupId) : deck;
}

/** Points an open tab at another resource (e.g. a draft that became an agent), keeping its id and place. */
export function retargetTab(deck: Deck, tabId: string, next: Pick<Tab, "workspaceId" | "kind" | "ref">): Deck {
  if (!findTab(deck, tabId)) return deck;
  const root = mapGroups(deck.root, (g) => ({
    ...g,
    tabs: g.tabs.map((t) => (t.id === tabId ? { id: t.id, ...next } : t)),
  }));
  return { ...deck, root };
}
