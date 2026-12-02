import { useWorkspace, useWorkspaces } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View, type LayoutChangeEvent } from "react-native";
import type { Group, Node, Tab } from "../shared/model";
import { resolveTabResource } from "../shared/resource";
import { closeTab, resize } from "../shared/split-tree";
import { useDeck } from "./deck-context";
import { Divider } from "./divider";
import { NativePane } from "./native/native-pane";
import { TabBar, TabChip } from "./tab-bar";
import { updateActiveDeck } from "./use-deck-state";

export interface DragHooks {
  /** Wraps a tab chip with drag behaviour (Task 7). */
  tabHandlers?(tab: Tab, groupId: string): object | undefined;
  registerGroup?(groupId: string, el: { tabBar: View | null; content: View | null; tabs: (View | null)[] }): void;
  unregisterGroup?(groupId: string): void;
  overlay?(groupId: string): ReactNode;
}

function TabContent({ tab, groupId, focused }: { tab: Tab; groupId: string; focused: boolean }) {
  const { api, serverId, theme, t, openTarget, retarget } = useDeck();
  const hydrated = useWorkspaces().length > 0;
  const workspaceExists = useWorkspace(tab.workspaceId) !== null;
  const state = resolveTabResource(tab, { hydrated, workspaceExists });
  if (state === "unavailable") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 10 }}>
        <Text style={{ color: theme.colors.foregroundMuted }}>{t("tabUnavailable")}</Text>
        <Pressable accessibilityRole="button" onPress={() => updateActiveDeck((d) => closeTab(d, tab.id))}>
          <Text style={{ color: theme.colors.accent }}>{t("tabRemove")}</Text>
        </Pressable>
      </View>
    );
  }
  if (state === "loading") return <View style={{ flex: 1 }} />;
  return (
    <NativePane
      api={api}
      serverId={serverId}
      tab={tab}
      focused={focused}
      onFocus={() => updateActiveDeck((d) => (d.focusedGroupId === groupId ? d : { ...d, focusedGroupId: groupId }))}
      onRequestClose={() => updateActiveDeck((d) => closeTab(d, tab.id))}
      onOpenTarget={(workspaceId, target, side) => openTarget(groupId, workspaceId, target, side)}
      onRetarget={(workspaceId, target) => retarget(tab.id, workspaceId, target)}
    />
  );
}

function GroupView({ group, drag }: { group: Group; drag: DragHooks }) {
  const { deck, theme, t, openAdd } = useDeck();
  const focused = deck.focusedGroupId === group.id;
  const tabBar = useRef<View | null>(null);
  const content = useRef<View | null>(null);
  const tabs = useRef<(View | null)[]>([]);
  useEffect(() => {
    drag.registerGroup?.(group.id, { tabBar: tabBar.current, content: content.current, tabs: tabs.current.slice(0, group.tabs.length) });
    return () => drag.unregisterGroup?.(group.id);
  });
  const active = group.tabs.find((tab) => tab.id === group.activeTabId) ?? group.tabs[0];
  const select = (tab: Tab) =>
    updateActiveDeck((d) => ({
      ...d,
      focusedGroupId: group.id,
      root: replaceGroup(d.root, group.id, (g) => ({ ...g, activeTabId: tab.id })),
    }));
  return (
    <View style={{ flex: 1, minWidth: 0, minHeight: 0 }}>
      <View ref={tabBar} collapsable={false}>
        <TabBar
          group={group}
          focused={focused}
          renderTab={(tab, i) => (
            <View key={tab.id} ref={(el) => void (tabs.current[i] = el)} collapsable={false}>
              <TabChip tab={tab} active={tab.id === active?.id} groupFocused={focused} onPress={() => select(tab)} dragHandlers={drag.tabHandlers?.(tab, group.id)} />
            </View>
          )}
        />
      </View>
      <View ref={content} collapsable={false} style={{ flex: 1, minHeight: 0, backgroundColor: theme.colors.surface0 }}>
        {active ? (
          <TabContent key={active.id} tab={active} groupId={group.id} focused={focused} />
        ) : (
          <Pressable accessibilityRole="button" onPress={() => openAdd(group.id)} style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Icon name="Plus" size={18} color={theme.colors.foregroundMuted} />
            <Text style={{ color: theme.colors.foregroundMuted }}>{t("emptyGroup")}</Text>
          </Pressable>
        )}
        {drag.overlay?.(group.id)}
      </View>
    </View>
  );
}

function replaceGroup(node: Node, id: string, fn: (g: Group) => Group): Node {
  if (node.type === "group") return node.id === id ? fn(node) : node;
  return { ...node, children: node.children.map((c) => replaceGroup(c, id, fn)) };
}

function SplitNode({ node, path, drag }: { node: Node; path: number[]; drag: DragHooks }) {
  const { theme } = useDeck();
  const [size, setSize] = useState(0);
  const start = useRef<number[]>([]);
  if (node.type === "group") return <GroupView group={node} drag={drag} />;
  const row = node.dir === "row";
  const children: ReactNode[] = [];
  node.children.forEach((child, i) => {
    if (i > 0) {
      children.push(
        <Divider
          key={`d${i}`}
          dir={node.dir}
          theme={theme}
          onDragStart={() => (start.current = node.sizes)}
          onDrag={(dx) => {
            if (!size) return;
            const s = [...start.current];
            const delta = dx / size;
            s[i - 1] += delta;
            s[i] -= delta;
            updateActiveDeck((d) => resize(d, path, s));
          }}
        />,
      );
    }
    children.push(
      <View key={i} style={{ flex: node.sizes[i] ?? 1, minWidth: 0, minHeight: 0, flexDirection: row ? "row" : "column" }}>
        <SplitNode node={child} path={[...path, i]} drag={drag} />
      </View>,
    );
  });
  return (
    <View
      style={{ flex: 1, flexDirection: row ? "row" : "column", minWidth: 0, minHeight: 0 }}
      onLayout={(e: LayoutChangeEvent) => setSize(row ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
    >
      {children}
    </View>
  );
}

export function SplitView({ root, maximizedGroupId, drag }: { root: Node; maximizedGroupId: string | null; drag: DragHooks }) {
  const max = maximizedGroupId ? findGroup(root, maximizedGroupId) : null;
  return max ? <GroupView group={max} drag={drag} /> : <SplitNode node={root} path={[]} drag={drag} />;
}

function findGroup(node: Node, id: string): Group | null {
  if (node.type === "group") return node.id === id ? node : null;
  for (const c of node.children) {
    const g = findGroup(c, id);
    if (g) return g;
  }
  return null;
}
