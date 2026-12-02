import { useAgent } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import type { PluginTheme } from "@getpaseo/plugin";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import type { Group, Tab } from "../shared/model";
import { closeGroup, groupsOf, toggleMaximize } from "../shared/split-tree";
import { useDeck, type DeckContextValue } from "./deck-context";
import type { MessageKey } from "../shared/i18n";
import { targetOfTab } from "../shared/targets";
import { updateActiveDeck } from "./use-deck-state";
import { setAgentBusy } from "./busy";

export type AgentDot = "running" | "permission" | "error" | "unread" | null;

export function agentDot(a: { status: string; requiresAttention: boolean; attentionReason: string | null } | null): AgentDot {
  if (!a) return null;
  if (a.status === "running" || a.status === "initializing") return "running";
  if (a.attentionReason === "permission") return "permission";
  if (a.status === "error" || a.attentionReason === "error") return "error";
  if (a.requiresAttention && a.attentionReason === "finished") return "unread";
  return null;
}

const ICON: Record<Exclude<Tab["kind"], "view">, string> = { agent: "Bot", terminal: "SquareTerminal", file: "FileText" };

/** Icon and label key for a view tab's native target kind. */
export const VIEW_META: Record<string, { icon: string; label: MessageKey }> = {
  working_diff: { icon: "GitCompare", label: "viewChanges" },
  pull_request: { icon: "GitPullRequest", label: "viewPullRequest" },
  files: { icon: "FolderTree", label: "viewFiles" },
  commit_diff: { icon: "GitCommitHorizontal", label: "viewCommit" },
  provider_subagent: { icon: "Bot", label: "viewSubagent" },
  draft: { icon: "SquarePen", label: "viewNewAgent" },
};

function tabIcon(tab: Tab): string {
  return tab.kind === "view" ? (VIEW_META[targetOfTab(tab).kind]?.icon ?? "PanelTop") : ICON[tab.kind];
}

function basename(path: string) {
  return path.split("/").filter(Boolean).pop() ?? path;
}

function useTabLabel(tab: Tab, t: DeckContextValue["t"]): { title: string; dot: AgentDot } {
  const agent = useAgent(tab.kind === "agent" ? tab.ref : "", (a) => ({
    title: a.title,
    dot: agentDot(a),
  }), (x, y) => x?.title === y?.title && x?.dot === y?.dot);
  const busy = tab.kind === "agent" && agent?.dot === "running";
  useEffect(() => {
    if (tab.kind !== "agent") return;
    setAgentBusy(tab.ref, busy);
    return () => setAgentBusy(tab.ref, false);
  }, [tab.kind, tab.ref, busy]);
  if (tab.kind === "agent") return { title: agent?.title ?? tab.title ?? "Agent", dot: agent?.dot ?? null };
  if (tab.kind === "file") return { title: basename(tab.ref), dot: null };
  if (tab.kind === "view") {
    const target = targetOfTab(tab);
    const meta = VIEW_META[target.kind];
    const sha = typeof target.sha === "string" ? target.sha.slice(0, 7) : "";
    return { title: meta ? t(meta.label, { sha }) : target.kind, dot: null };
  }
  return { title: tab.title ?? "Terminal", dot: null };
}

function Dot({ dot, theme }: { dot: AgentDot; theme: PluginTheme }) {
  if (!dot) return null;
  if (dot === "running") return <ActivityIndicator size={10} color={theme.colors.foregroundMuted} />;
  const color = dot === "permission" ? theme.colors.statusWarning : dot === "error" ? theme.colors.statusDanger : theme.colors.statusSuccess;
  return <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />;
}

export function TabChip({
  tab,
  active,
  groupFocused,
  onPress,
  dragHandlers,
}: {
  tab: Tab;
  active: boolean;
  groupFocused: boolean;
  onPress(): void;
  dragHandlers?: object;
}) {
  const { theme, t, requestClose } = useDeck();
  const { title, dot } = useTabLabel(tab, t);
  return (
    <View
      {...dragHandlers}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 30,
        paddingLeft: 10,
        paddingRight: 4,
        maxWidth: 220,
        backgroundColor: active ? theme.colors.surface0 : "transparent",
        borderTopWidth: 2,
        borderTopColor: active && groupFocused ? theme.colors.accent : "transparent",
        userSelect: "none",
      } as object}
    >
      <Pressable accessibilityRole="tab" accessibilityLabel={title} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
        <Icon name={tabIcon(tab)} size={13} color={theme.colors.foregroundMuted} />
        <Text numberOfLines={1} style={{ color: active ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: 12, flexShrink: 1 }}>
          {title}
        </Text>
        <Dot dot={dot} theme={theme} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t("tabClose")} onPress={() => requestClose(tab)} style={{ padding: 4 }}>
        <Icon name="X" size={12} color={theme.colors.foregroundMuted} />
      </Pressable>
    </View>
  );
}

export function TabBar({
  group,
  focused,
  renderTab,
}: {
  group: Group;
  focused: boolean;
  renderTab(tab: Tab, index: number): React.ReactNode;
}) {
  const { theme, t, deck, openAdd } = useDeck();
  const maximized = deck.maximizedGroupId === group.id;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", height: 32, backgroundColor: theme.colors.surface1, borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ alignItems: "flex-end" }}>
        {group.tabs.map(renderTab)}
      </ScrollView>
      <Pressable accessibilityRole="button" accessibilityLabel={t("addTitle")} onPress={() => openAdd(group.id)} style={{ padding: 6 }}>
        <Icon name="Plus" size={14} color={theme.colors.foregroundMuted} />
      </Pressable>
      {group.tabs.length === 0 && groupsOf(deck.root).length > 1 ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t("closeSplit")} onPress={() => updateActiveDeck((d) => closeGroup(d, group.id))} style={{ padding: 6 }}>
          <Icon name="X" size={13} color={theme.colors.foregroundMuted} />
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("cmdGroupMaximize")}
        onPress={() => updateActiveDeck((d) => toggleMaximize(d, group.id))}
        style={{ padding: 6 }}
      >
        <Icon name={maximized ? "Minimize2" : "Maximize2"} size={13} color={focused ? theme.colors.foreground : theme.colors.foregroundMuted} />
      </Pressable>
    </View>
  );
}
