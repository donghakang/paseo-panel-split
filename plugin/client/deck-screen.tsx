import { useHosts, useTranslation, type PluginScreenProps } from "@getpaseo/plugin/client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { uid, type Deck, type Tab } from "../shared/model";
import { addTab, closeTab, groupsOf, moveTab, retargetTab } from "../shared/split-tree";
import { tabFromTarget } from "../shared/targets";
import { setAddRequest, useAddRequest } from "./add-request";
import { isAgentBusy } from "./busy";
import { DeckActions } from "./deck-actions";
import { ConfirmModal, type ConfirmRequest } from "./confirm";
import { DeckContext, type DeckContextValue } from "./deck-context";
import { messages } from "./messages";
import { useBridge, type NativeApi } from "./native/bridge";
import { nativeTabId } from "./native/native-pane";
import { SplitView, type DragHooks } from "./split-view";
import { activeDeck, updateActiveDeck, useDeckState } from "./use-deck-state";

const VISIBLE_OWNER = "panel-split";

function visibleAgentIds(deck: Deck): string[] {
  const groups = groupsOf(deck.root).filter((g) => !deck.maximizedGroupId || g.id === deck.maximizedGroupId);
  return groups
    .map((g) => g.tabs.find((t) => t.id === g.activeTabId) ?? g.tabs[0])
    .filter((t): t is Tab => !!t && t.kind === "agent")
    .map((t) => t.ref);
}

function Centered({ children, color }: { children: ReactNode; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Text style={{ color, textAlign: "center" }}>{children}</Text>
    </View>
  );
}

export interface DeckScreenExtras {
  /** Supplied by later features (drag layer, add dialog, keys). */
  useDrag?(theme: PluginScreenProps["theme"]): { hooks: DragHooks; layer: ReactNode };
  renderAdd?(input: { groupId: string | null; close(): void; serverId: string; theme: PluginScreenProps["theme"]; api: NativeApi | null }): ReactNode;
}

export function createDeckScreen(extras: DeckScreenExtras = {}) {
  return function DeckScreen({ host, theme, layout }: PluginScreenProps) {
    const { t: translate } = useTranslation(messages);
    const t = translate as DeckContextValue["t"];
    const bridge = useBridge();
    const { ready, state } = useDeckState();
    const online = useHosts().find((h) => h.serverId === host.id)?.status === "online";
    const deck = activeDeck(state);
    const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
    const addGroupId = useAddRequest();
    const setAddGroupId = setAddRequest;
    const api = bridge !== "loading" && bridge.ok ? bridge.api : null;
    // Paseo keeps hidden (zero-size) copies of visited screens mounted; only the laid-out one is live.
    // shortcut: layout-based, no public focus API in 0.18.2.
    const [visible, setVisible] = useState(false);
    const visibleRef = useRef(false);
    visibleRef.current = visible;
    const owner = useMemo(() => `${VISIBLE_OWNER}:${uid()}`, []);

    const agentKey = visibleAgentIds(deck).join(",");
    useEffect(() => {
      if (!api || !agentKey || !visible) return;
      api.setVisibleAgents(host.id, owner, agentKey.split(","));
      return () => api.setVisibleAgents(host.id, owner, []);
    }, [api, host.id, agentKey, visible, owner]);

    const ctx = useMemo<DeckContextValue | null>(() => {
      if (!api) return null;
      const requestClose = (tab: Tab) => {
        const doClose = () => updateActiveDeck((d) => closeTab(d, tab.id));
        const ask = (message: string) =>
          setConfirm({ title: t("tabClose"), message, confirmLabel: t("tabClose"), cancelLabel: t("cancel"), onConfirm: doClose });
        if (tab.kind === "file" && api.isTabModified(host.id, tab.workspaceId, nativeTabId(tab))) return ask(t("tabCloseUnsavedConfirm"));
        if (tab.kind === "agent" && isAgentBusy(tab.ref)) return ask(t("tabCloseRunningConfirm"));
        doClose();
      };
      return {
        api,
        serverId: host.id,
        theme,
        deck,
        t,
        requestClose,
        openAdd: setAddGroupId,
        isVisible: () => visibleRef.current,
        retarget: (tabId, workspaceId, target) => {
          const next = tabFromTarget(workspaceId, target);
          if (next) updateActiveDeck((d) => retargetTab(d, tabId, next));
        },
        openTarget: (groupId, workspaceId, target, side) => {
          const tab = tabFromTarget(workspaceId, target);
          if (!tab) return;
          updateActiveDeck((d) => {
            const added = addTab(d, { id: uid(), ...tab }, groupId);
            return side && !added.existed ? moveTab(added.deck, added.tabId, { type: "edge", groupId, edge: "right" }) : added.deck;
          });
        },
      };
    }, [api, host.id, theme, deck, t]);

    // extras never change, so these hook calls keep a stable order.
    const drag = extras.useDrag?.(theme) ?? null;

    if (layout.compact) return <Centered color={theme.colors.foregroundMuted}>{t("screenCompact")}</Centered>;
    if (bridge === "loading" || !ready) return <Centered color={theme.colors.foregroundMuted}>{t("bridgeLoading")}</Centered>;
    if (!bridge.ok) {
      const names = [...bridge.missing, bridge.error].filter(Boolean).join(", ");
      // The Deck list and add dialog keep working; only native panes need the bridge.
      return (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 }}>
          <Text style={{ color: theme.colors.statusDanger, textAlign: "center" }}>{t("bridgeIncompatible", { names })}</Text>
          <Pressable accessibilityRole="button" onPress={() => setAddGroupId(deck.focusedGroupId)}>
            <Text style={{ color: theme.colors.accent }}>{t("addTitle")}</Text>
          </Pressable>
          {extras.renderAdd?.({ groupId: addGroupId, close: () => setAddGroupId(null), serverId: host.id, theme, api })}
        </View>
      );
    }
    return (
      <DeckContext.Provider value={ctx}>
        <View
          style={{ flex: 1, backgroundColor: theme.colors.surface0 }}
          onLayout={(e) => setVisible(e.nativeEvent.layout.width > 0)}
        >
          {visible ? <SplitView root={deck.root} maximizedGroupId={deck.maximizedGroupId} drag={drag?.hooks ?? {}} /> : null}
          {drag?.layer}
          {!online ? (
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: theme.colors.surface0, opacity: 0.85, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: theme.colors.foregroundMuted }}>{t("hostReconnecting")}</Text>
            </View>
          ) : null}
        </View>
        {extras.renderAdd?.({ groupId: addGroupId, close: () => setAddGroupId(null), serverId: host.id, theme, api })}
        <DeckActions visible={visible} />
        <ConfirmModal request={confirm} theme={theme} onClose={() => setConfirm(null)} />
      </DeckContext.Provider>
    );
  };
}
