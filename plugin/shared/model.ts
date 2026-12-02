export type ResourceKind = "agent" | "terminal" | "file" | "view";

/** `ref` is the agentId, terminalId, workspace-relative file path, or (view) the native target as JSON. */
export interface Tab {
  id: string;
  workspaceId: string;
  kind: ResourceKind;
  ref: string;
  title?: string;
}

export interface Group {
  type: "group";
  id: string;
  tabs: Tab[];
  activeTabId: string | null;
}

export interface Split {
  type: "split";
  dir: "row" | "col";
  children: Node[];
  sizes: number[];
}

export type Node = Group | Split;

export interface Deck {
  id: string;
  name: string;
  root: Node;
  focusedGroupId: string;
  maximizedGroupId: string | null;
}

export interface DeckState {
  version: 1;
  decks: Deck[];
  activeDeckId: string;
}

export type Edge = "left" | "right" | "top" | "bottom";

export type DropTarget =
  | { type: "tabbar"; groupId: string; index: number }
  | { type: "center"; groupId: string }
  | { type: "edge"; groupId: string; edge: Edge };

export const uid = (): string => crypto.randomUUID();

export function resourceKey(t: Pick<Tab, "workspaceId" | "kind" | "ref">): string {
  return `${t.workspaceId}\u0000${t.kind}\u0000${t.ref}`;
}

export function emptyGroup(): Group {
  return { type: "group", id: uid(), tabs: [], activeTabId: null };
}

export function emptyDeck(name: string): Deck {
  const root = emptyGroup();
  return { id: uid(), name, root, focusedGroupId: root.id, maximizedGroupId: null };
}

export function emptyState(name: string): DeckState {
  const deck = emptyDeck(name);
  return { version: 1, decks: [deck], activeDeckId: deck.id };
}
