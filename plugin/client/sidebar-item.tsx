import { useAgents, useTranslation, type PluginPopoverProps, type PluginSidebarItemProps } from "@getpaseo/plugin/client";
import { Icon, SidebarRow, TextInput } from "@getpaseo/plugin/client/ui";
import type { PluginTheme } from "@getpaseo/plugin";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { MessageKey } from "../shared/i18n";
import { createDeck, deleteDeck, groupsOf, renameDeck } from "../shared/split-tree";
import { useBindingsSync } from "./bindings";
import { dispatchDeckAction } from "./deck-actions";
import { messages } from "./messages";
import { agentDot, type AgentDot } from "./tab-bar";
import { updateDeckState, useDeckState } from "./use-deck-state";
import { PanelSplitLogo } from "./logo";

type T = (key: MessageKey, args?: Record<string, string | number>) => string;

const COUNTED: Array<{ dot: Exclude<AgentDot, null>; color: (t: PluginTheme) => string }> = [
  { dot: "permission", color: (t) => t.colors.statusWarning },
  { dot: "error", color: (t) => t.colors.statusDanger },
  { dot: "running", color: (t) => t.colors.foregroundMuted },
];

function StatusCounts({ theme }: { theme: PluginTheme }) {
  const { state } = useDeckState();
  const ids = new Set(state.decks.flatMap((d) => groupsOf(d.root).flatMap((g) => g.tabs.filter((t) => t.kind === "agent").map((t) => t.ref))));
  const groups = useAgents({ where: (a) => ids.has(a.id), groupBy: (a) => agentDot(a) ?? "none" });
  const count = (dot: string) => groups.find((g) => g.key === dot)?.items.length ?? 0;
  return (
    <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
      {COUNTED.filter((c) => count(c.dot) > 0).map((c) => (
        <View key={c.dot} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.color(theme) }} />
          <Text style={{ fontSize: 11, color: theme.colors.foregroundMuted }}>{count(c.dot)}</Text>
        </View>
      ))}
    </View>
  );
}

function DeckList({ theme, close, openScreen }: PluginPopoverProps) {
  const { t: translate } = useTranslation(messages);
  const t = translate as T;
  const { state } = useDeckState();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const open = (id: string) => {
    updateDeckState((s) => ({ ...s, activeDeckId: id }));
    openScreen({ screenId: "deck" });
    close();
  };
  const btn = (label: string, icon: string, onPress: () => void, color = theme.colors.foregroundMuted) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ padding: 4 }}>
      <Icon name={icon} size={13} color={color} />
    </Pressable>
  );
  return (
    <View style={{ minWidth: 240, padding: 6, gap: 2 }}>
      {state.decks.map((d, i) => (
        <View key={d.id} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, backgroundColor: d.id === state.activeDeckId ? theme.colors.surface2 : "transparent" }}>
          {editing?.id === d.id ? (
            <TextInput
              autoFocus
              value={editing.name}
              accessibilityLabel={t("deckNamePlaceholder")}
              placeholder={t("deckNamePlaceholder")}
              onChangeText={(name) => setEditing({ id: d.id, name })}
              onSubmitEditing={() => {
                updateDeckState((s) => renameDeck(s, d.id, editing.name));
                setEditing(null);
              }}
              onBlur={() => setEditing(null)}
              style={{ flex: 1, color: theme.colors.foreground, fontSize: 13 }}
            />
          ) : (
            <Pressable accessibilityRole="button" onPress={() => open(d.id)} style={{ flex: 1, flexDirection: "row", gap: 8 }}>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11, width: 22 }}>{i < 9 ? `⌃${i + 1}` : ""}</Text>
              <Text numberOfLines={1} style={{ color: theme.colors.foreground, fontSize: 13, flex: 1 }}>{d.name}</Text>
            </Pressable>
          )}
          {confirmDelete === d.id ? (
            <Pressable accessibilityRole="button" onPress={() => { updateDeckState((s) => deleteDeck(s, d.id)); setConfirmDelete(null); }}>
              <Text style={{ color: theme.colors.statusDanger, fontSize: 12 }}>{t("deckDelete")}?</Text>
            </Pressable>
          ) : (
            <>
              {btn(t("deckRename"), "Pencil", () => setEditing({ id: d.id, name: d.name }))}
              {state.decks.length > 1 ? btn(t("deckDelete"), "Trash2", () => setConfirmDelete(d.id)) : null}
            </>
          )}
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          updateDeckState((s) => createDeck(s, t("deckDefaultName", { n: s.decks.length + 1 })));
          openScreen({ screenId: "deck" });
          close();
        }}
        style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 6, paddingVertical: 6 }}
      >
        <Icon name="Plus" size={13} color={theme.colors.foregroundMuted} />
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: 13 }}>{t("deckNew")}</Text>
      </Pressable>
    </View>
  );
}

export function DeckSidebarItem({ theme, currentScreen, openScreen, openPopover }: PluginSidebarItemProps) {
  useBindingsSync(); // keeps ⌘K titles current even before the Deck screen opens
  const { t: translate } = useTranslation(messages);
  const t = translate as T;
  const { state } = useDeckState();
  const active = state.decks.find((d) => d.id === state.activeDeckId);
  const label = state.decks.length > 1 && active ? `${t("sidebarTitle")} · ${active.name}` : t("sidebarTitle");
  return (
    <SidebarRow
      icon={PanelSplitLogo}
      label={label}
      active={currentScreen?.screenId === "deck"}
      onPress={() => openScreen({ screenId: "deck" })}
      trailing={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <StatusCounts theme={theme} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("addTitle")}
            onPress={() => {
              openScreen({ screenId: "deck" });
              dispatchDeckAction({ action: "add.open" });
            }}
            style={{ padding: 4 }}
          >
            <Icon name="Plus" size={13} color={theme.colors.foregroundMuted} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t("deckList")} onPress={() => openPopover(DeckList)} style={{ padding: 4 }}>
            <Icon name="ChevronsUpDown" size={13} color={theme.colors.foregroundMuted} />
          </Pressable>
        </View>
      }
    />
  );
}
