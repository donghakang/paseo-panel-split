import type { PluginClientContext, PluginMessage } from "@getpaseo/plugin/client";
import { PanelSplitLogo } from "./logo";
import type { MessageKey } from "../shared/i18n";
import { formatCombo, type ShortcutAction } from "../shared/shortcuts";
import { getBindings, subscribeBindings } from "./bindings";
import { dispatchDeckAction } from "./deck-actions";
import { messages } from "./messages";
import { getDeckState, subscribeDeckState } from "./use-deck-state";

const ACTIONS: ReadonlyArray<{ action: Exclude<ShortcutAction, "deck.switch">; title: MessageKey; icon: string }> = [
  { action: "add.open", title: "cmdAddOpenKeyed", icon: "Plus" },
  { action: "split.right", title: "cmdSplitRightKeyed", icon: "Columns2" },
  { action: "split.down", title: "cmdSplitDownKeyed", icon: "Rows2" },
  { action: "focus.left", title: "cmdFocusLeftKeyed", icon: "ArrowLeft" },
  { action: "focus.right", title: "cmdFocusRightKeyed", icon: "ArrowRight" },
  { action: "focus.up", title: "cmdFocusUpKeyed", icon: "ArrowUp" },
  { action: "focus.down", title: "cmdFocusDownKeyed", icon: "ArrowDown" },
  { action: "group.maximize", title: "cmdGroupMaximizeKeyed", icon: "Maximize2" },
  { action: "tab.close", title: "cmdTabCloseKeyed", icon: "X" },
  { action: "tab.next", title: "cmdTabNextKeyed", icon: "ChevronRight" },
  { action: "tab.prev", title: "cmdTabPrevKeyed", icon: "ChevronLeft" },
];

// Keyed titles all take string args; the generic signature can't express a union of keys.
const msg = messages.message as unknown as (key: MessageKey, args: Record<string, string>) => PluginMessage;

const keysFor = (action: ShortcutAction, arg?: number) => {
  const b = getBindings().find((x) => x.action === action && (arg === undefined || x.arg === arg));
  return b ? formatCombo(b.combo) : "";
};

export function registerCommands(client: PluginClientContext): () => void {
  const open = client.addCommandCenterItem({
    id: "deck-open",
    title: messages.message("cmdOpen"),
    icon: PanelSplitLogo,
    keywords: ["deck", "split"],
    context: "global",
    onSelect: ({ openScreen }) => openScreen({ screenId: "deck" }),
  });

  // Action items show their current key; re-registered when bindings change.
  let actionItems: Array<() => void> = [];
  let actionSignature = "";
  const syncActions = () => {
    const next = ACTIONS.map((a) => keysFor(a.action)).join("|");
    if (next === actionSignature) return;
    actionSignature = next;
    actionItems.forEach((c) => c());
    actionItems = ACTIONS.map((a) =>
      client.addCommandCenterItem({
        id: `deck-${a.action.replace(".", "-")}`,
        title: msg(a.title, { keys: keysFor(a.action) }),
        icon: a.icon,
        keywords: ["deck", "split", "panel"],
        context: "global",
        onSelect: ({ openScreen }) => {
          openScreen({ screenId: "deck" });
          dispatchDeckAction({ action: a.action });
        },
      }),
    );
  };

  // One "switch to" item per Deck, re-registered when names or order change.
  let switchers: Array<() => void> = [];
  let switchSignature = "";
  const syncSwitchers = () => {
    const decks = getDeckState()?.decks ?? [];
    const next = decks.map((d) => `${d.id}:${d.name}`).join("|");
    if (next === switchSignature) return;
    switchSignature = next;
    switchers.forEach((c) => c());
    switchers = decks.map((d, i) =>
      client.addCommandCenterItem({
        id: `deck-switch-${d.id}`,
        title: msg("cmdDeckSwitchKeyed", { name: d.name, keys: i < 9 ? keysFor("deck.switch", i + 1) : "" }),
        icon: PanelSplitLogo,
        keywords: ["deck", d.name],
        context: "global",
        onSelect: ({ openScreen }) => {
          openScreen({ screenId: "deck" });
          dispatchDeckAction({ action: "deck.switch", arg: i + 1 });
        },
      }),
    );
  };

  syncActions();
  syncSwitchers();
  const offBindings = subscribeBindings(syncActions);
  const offDecks = subscribeDeckState(syncSwitchers);
  return () => {
    offBindings();
    offDecks();
    actionItems.forEach((c) => c());
    switchers.forEach((c) => c());
    open();
  };
}
