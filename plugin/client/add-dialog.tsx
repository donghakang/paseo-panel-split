import {
  useAgent,
  useAgents,
  useProjects,
  usePaseo,
  useTerminal,
  useTerminals,
  useTranslation,
  useWorkspaces,
  type AgentRef,
  type TerminalRef,
} from "@getpaseo/plugin/client";
import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, TextInput } from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { MessageKey } from "../shared/i18n";
import { uid, type ResourceKind } from "../shared/model";
import { buildTree, projectIndicator, type Indicator, type PickerWorkspace } from "../shared/picker";
import { addTab, decksWithResource, groupsOf, moveTab } from "../shared/split-tree";
import { messages } from "./messages";
import { agentDot, VIEW_META, type AgentDot } from "./tab-bar";
import { activeDeck, updateDeckState, useDeckState } from "./use-deck-state";
import type { NativeApi } from "./native/bridge";
import { NativeIconScope, NativeProjectIcon, NativeProviderIcon } from "./native/icons";

declare const window:
  | {
      addEventListener(t: "keydown", f: (e: { key: string }) => void, c: boolean): void;
      removeEventListener(t: "keydown", f: (e: { key: string }) => void, c: boolean): void;
    }
  | undefined;

type T = (key: MessageKey, args?: Record<string, string | number>) => string;
type Filter = "all" | "running" | "attention" | "unread";
type Placement = "current" | "split";
type TreeWorkspace = PickerWorkspace & { kind: string };

function add(groupId: string, placement: Placement, workspaceId: string, kind: ResourceKind, ref: string, title?: string) {
  updateDeckState((s) => {
    const deck = activeDeck(s);
    const added = addTab(deck, { id: uid(), workspaceId, kind, ref, ...(title ? { title } : {}) }, groupId);
    const next =
      placement === "split" && !added.existed
        ? moveTab(added.deck, added.tabId, { type: "edge", groupId, edge: "right" })
        : added.deck;
    return { ...s, decks: s.decks.map((d) => (d.id === deck.id ? next : d)) };
  });
}

function indicatorColor(theme: PluginTheme, i: Indicator | null): string | null {
  if (i === "needs_input") return theme.colors.statusWarning;
  if (i === "failed") return theme.colors.statusDanger;
  if (i === "running") return theme.colors.accent;
  if (i === "attention") return theme.colors.statusSuccess;
  return null;
}

function bucket(dot: AgentDot): Exclude<Filter, "all"> | "idle" {
  if (dot === "running") return "running";
  if (dot === "permission" || dot === "error") return "attention";
  if (dot === "unread") return "unread";
  return "idle";
}

function StatusDot({ theme, indicator }: { theme: PluginTheme; indicator: Indicator | null }) {
  return <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: indicatorColor(theme, indicator) ?? "transparent" }} />;
}

function Row({ theme, icon, label, detail, onPress, selected, trailing, disabled, leading }: {
  theme: PluginTheme; icon: string; label: string; detail?: string | null; onPress?(): void;
  selected?: boolean; trailing?: ReactNode; disabled?: boolean; leading?: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 6, backgroundColor: selected ? theme.colors.surface2 : "transparent", opacity: disabled ? 0.45 : 1 }}
    >
      {icon ? <Icon name={icon} size={14} color={theme.colors.foregroundMuted} /> : null}
      {leading}
      <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.foreground, fontSize: 13 }}>{label}</Text>
      {detail ? <Text numberOfLines={1} style={{ color: theme.colors.foregroundMuted, fontSize: 11, maxWidth: "45%" }}>{detail}</Text> : null}
      {trailing}
    </Pressable>
  );
}

function Search({ theme, value, onChange, placeholder }: { theme: PluginTheme; value: string; onChange(v: string): void; placeholder: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, paddingHorizontal: 8 }}>
      <Icon name="Search" size={13} color={theme.colors.foregroundMuted} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={placeholder}
        style={{ flex: 1, color: theme.colors.foreground, paddingVertical: 6, fontSize: 13 }} />
    </View>
  );
}

function Chip({ theme, label, active, onPress }: { theme: PluginTheme; label: string; active: boolean; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: active ? theme.colors.surface2 : "transparent" }}>
      <Text style={{ color: active ? theme.colors.foreground : theme.colors.foregroundMuted, fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

/** Project/workspace data via groupBy keys, so the tree renders without a hook per row. */
function useTreeData(): { projects: { id: string; name: string; rootPath: string }[]; workspaces: TreeWorkspace[] } {
  const projectGroups = useProjects({ groupBy: (p) => ({ key: JSON.stringify([p.ref.id, p.rootPath]), title: p.displayName }) });
  const workspaceGroups = useWorkspaces({
    groupBy: (w) => ({ key: JSON.stringify([w.id, w.projectId, w.title ?? w.name, w.branch, w.indicator, w.kind]) }),
  });
  return useMemo(() => {
    const workspaces = workspaceGroups.map((g): TreeWorkspace => {
      const [id, projectId, title, branch, indicator, kind] = JSON.parse(g.key) as [string, string, string, string | null, Indicator, string];
      return { id, projectId, title, branch, indicator, kind };
    });
    const projects = projectGroups.map((g) => {
      const [id, rootPath] = JSON.parse(g.key) as [string, string];
      return { id, rootPath, name: g.title ?? id };
    });
    return { projects, workspaces };
  }, [projectGroups, workspaceGroups]);
}

function AgentRow({ agentRef, filter, onAdd, theme, t }: { agentRef: AgentRef; filter: Filter; onAdd(id: string, title: string | null): void; theme: PluginTheme; t: T }) {
  const agent = useAgent(agentRef);
  const { state } = useDeckState();
  if (!agent) return null;
  const dot = agentDot(agent);
  if (filter !== "all" && bucket(dot) !== filter) return null;
  const decks = decksWithResource(state, { workspaceId: agent.workspaceId, kind: "agent", ref: agent.id });
  const dotIndicator: Indicator | null =
    dot === "running" ? "running" : dot === "permission" ? "needs_input" : dot === "error" ? "failed" : dot === "unread" ? "attention" : null;
  return (
    <Row
      theme={theme}
      icon=""
      leading={<NativeProviderIcon provider={agent.provider} size={14} color={theme.colors.foreground} />}
      trailing={<StatusDot theme={theme} indicator={dotIndicator} />}
      label={agent.title ?? "Agent"}
      detail={decks.length ? t("addInDecks", { names: decks.join(", ") }) : null}
      onPress={() => onAdd(agent.id, agent.title)}
    />
  );
}

function TerminalRow({ termRef, onAdd, theme }: { termRef: TerminalRef; onAdd(id: string, title: string): void; theme: PluginTheme }) {
  const term = useTerminal(termRef);
  if (!term) return null;
  return <Row theme={theme} icon="SquareTerminal" label={term.title} onPress={() => onAdd(term.ref.id, term.title)} />;
}

const FILTER_LABEL: Record<Filter, MessageKey> = { all: "filterAll", running: "filterRunning", attention: "filterAttention", unread: "filterUnread" };

type Mode = "existing" | "here" | "worktree";

function NewTile({ theme, icon, label, onPress, busy, primary }: {
  theme: PluginTheme; icon: string; label: string; onPress(): void; busy?: boolean; primary?: boolean;
}) {
  const fg = primary ? theme.colors.accentForeground : theme.colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={busy}
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, minWidth: 150, flexGrow: 1, flexBasis: "30%", borderColor: primary ? theme.colors.accent : theme.colors.border, backgroundColor: primary ? theme.colors.accent : "transparent", opacity: busy ? 0.5 : 1 }}
    >
      <Icon name={icon} size={15} color={fg} />
      <Text numberOfLines={1} style={{ color: fg, fontSize: 13, fontWeight: primary ? "600" : "400" }}>{label}</Text>
    </Pressable>
  );
}

function ModeCard({ theme, icon, title, detail, selected, onPress }: {
  theme: PluginTheme; icon: string; title: string; detail: string; selected: boolean; onPress(): void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ flex: 1, minWidth: 0, gap: 6, padding: 12, borderRadius: 10, borderWidth: selected ? 2 : 1, borderColor: selected ? theme.colors.accent : theme.colors.border, backgroundColor: selected ? theme.colors.surface2 : "transparent" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Icon name={icon} size={16} color={selected ? theme.colors.accent : theme.colors.foregroundMuted} />
        <View style={{ flex: 1 }} />
        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: selected ? 4 : 1, borderColor: selected ? theme.colors.accent : theme.colors.border }} />
      </View>
      <Text numberOfLines={2} style={{ color: theme.colors.foreground, fontSize: 13, fontWeight: "600" }}>{title}</Text>
      <Text numberOfLines={1} style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>{detail}</Text>
    </Pressable>
  );
}

function SectionTitle({ theme, children }: { theme: PluginTheme; children: string }) {
  return <Text style={{ color: theme.colors.foreground, fontSize: 12, fontWeight: "600", marginTop: 10, marginBottom: 4 }}>{children}</Text>;
}

function WorkspacePane({ workspace, projectName, done, theme, t }: {
  workspace: TreeWorkspace; projectName: string; done(kind: ResourceKind, ref: string, title?: string | null, workspaceId?: string): void; theme: PluginTheme; t: T;
}) {
  const paseo = usePaseo();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setMode] = useState<Mode | null>(null);
  const q = query.trim().toLowerCase();
  const agentGroups = useAgents({
    where: (a) => a.workspaceId === workspace.id && (!q || (a.title ?? "").toLowerCase().includes(q)),
    groupBy: (a) => bucket(agentDot(a)),
  });
  const agents = agentGroups.flatMap((g) => g.items);
  const count = (f: Filter) => (f === "all" ? agents.length : (agentGroups.find((g) => g.key === f)?.items.length ?? 0));
  const terminals = useTerminals({ where: (term) => term.workspace.id === workspace.id && (!q || term.title.toLowerCase().includes(q)) });
  const totalAgents = useAgents({ where: (a) => a.workspaceId === workspace.id }).length;
  const totalTerminals = useTerminals({ where: (term) => term.workspace.id === workspace.id }).length;
  // Start on what this workspace already has; an empty one starts on creating.
  const mode: Mode = chosen ?? (totalAgents + totalTerminals > 0 ? "existing" : "here");
  // A New action runs in this workspace, or first cuts a new worktree (Paseo picks the branch) from its project.
  const run = (act: (workspaceId: string) => unknown) => {
    setCreating(true);
    setError(null);
    const target = mode === "worktree"
      ? paseo.workspaces.create({ source: { kind: "worktree", projectId: workspace.projectId, action: "branch-off" } }).then((h) => h.id)
      : Promise.resolve(workspace.id);
    target
      .then(act)
      .catch((e: unknown) => setError(String(e instanceof Error ? e.message : e)))
      .finally(() => setCreating(false));
  };
  const view = (kind: string, extra: Record<string, string> = {}) =>
    run((id) => done("view", JSON.stringify({ kind, ...extra }), undefined, id));
  const newTerminal = () => run((id) => paseo.terminals.create({ workspaceId: id }).then((h) => done("terminal", h.id, undefined, id)));
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingTop: 14 }}>
        <StatusDot theme={theme} indicator={workspace.indicator} />
        <Text numberOfLines={1} style={{ color: theme.colors.foreground, fontSize: 15, fontWeight: "600", flexShrink: 1 }}>{workspace.title}</Text>
        {workspace.branch ? <Text numberOfLines={1} style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{workspace.branch}</Text> : null}
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 14, gap: 4 }}>
        <SectionTitle theme={theme}>{t("addStepMode")}</SectionTitle>
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 8 }}>
          <ModeCard theme={theme} icon="History" title={t("modeExisting")} selected={mode === "existing"} onPress={() => setMode("existing")}
            detail={t("modeExistingDetail", { agents: totalAgents, terminals: totalTerminals })} />
          <ModeCard theme={theme} icon="Folder" title={t("modeHere")} selected={mode === "here"} onPress={() => setMode("here")}
            detail={t("modeHereDetail", { name: workspace.branch ?? workspace.title })} />
          <ModeCard theme={theme} icon="GitBranch" title={t("modeWorktree")} selected={mode === "worktree"} onPress={() => setMode("worktree")}
            detail={t("modeWorktreeDetail", { project: projectName })} />
        </View>
        <SectionTitle theme={theme}>{t("addStepWhat")}</SectionTitle>
        {mode === "existing" ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4, flexWrap: "wrap" }}>
              <View style={{ flex: 1, minWidth: 160 }}>
                <Search theme={theme} value={query} onChange={setQuery} placeholder={t("addSearchAgents")} />
              </View>
              {(["all", "running", "attention", "unread"] as const).map((f) => (
                <Chip key={f} theme={theme} active={filter === f} onPress={() => setFilter(f)} label={`${t(FILTER_LABEL[f])} ${count(f)}`} />
              ))}
            </View>
            {agents.map((r) => <AgentRow key={r.key} agentRef={r} filter={filter} theme={theme} t={t} onAdd={(id, title) => done("agent", id, title)} />)}
            {filter === "all" && terminals.map((r) => <TerminalRow key={r.key} termRef={r} theme={theme} onAdd={(id, title) => done("terminal", id, title)} />)}
            {agents.length === 0 && (filter !== "all" || terminals.length === 0) ? (
              <Text style={{ color: theme.colors.foregroundMuted, padding: 8 }}>{t("addNone")}</Text>
            ) : null}
          </>
        ) : (
          <>
            {mode === "worktree" ? (
              <View style={{ flexDirection: "row", gap: 8, padding: 10, borderRadius: 8, backgroundColor: theme.colors.surface2, marginBottom: 6 }}>
                <Icon name="Info" size={14} color={theme.colors.foregroundMuted} />
                <Text style={{ flex: 1, color: theme.colors.foregroundMuted, fontSize: 12 }}>{t("worktreeHint", { project: projectName })}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              <NewTile theme={theme} primary icon="SquarePen" label={t("viewNewAgent")} onPress={() => view("draft", { draftId: `draft_${uid()}` })} busy={creating} />
              <NewTile theme={theme} icon="SquareTerminal" label={t("newTerminal")} onPress={newTerminal} busy={creating} />
              {(["working_diff", "files", "pull_request"] as const).map((kind) => (
                <NewTile key={kind} theme={theme} icon={VIEW_META[kind].icon} label={t(VIEW_META[kind].label)} onPress={() => view(kind)} busy={creating} />
              ))}
            </View>
            {creating && mode === "worktree" ? <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12, marginTop: 6 }}>{t("creatingWorktree")}</Text> : null}
          </>
        )}
        {error ? <Text style={{ color: theme.colors.statusDanger, fontSize: 12, marginTop: 6 }}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
}

/** Own overlay instead of the host Modal so it can be wide enough for the two-column picker. */
export function AddDialog({ groupId, close, theme, api, serverId }: {
  groupId: string | null; close(): void; theme: PluginTheme; api: NativeApi | null; serverId: string;
}) {
  const { t: translate } = useTranslation(messages);
  const t = translate as T;
  const { projects, workspaces } = useTreeData();
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const { state } = useDeckState();
  const [picked, setWorkspaceId] = useState<string | null>(null);
  const [placement, setPlacement] = useState<Placement>("current");
  const tree = useMemo(() => buildTree(projects, workspaces, query), [projects, workspaces, query]);
  // Never open on an empty right side: default to the workspace of the split being added to.
  const fallback = useMemo(() => {
    const group = groupId ? groupsOf(activeDeck(state).root).find((g) => g.id === groupId) : undefined;
    const tab = group?.tabs.find((x) => x.id === group.activeTabId) ?? group?.tabs[0];
    return tab?.workspaceId ?? tree.find((p) => p.workspaces.length)?.workspaces[0]?.id ?? null;
  }, [groupId, state, tree]);
  const workspaceId = picked ?? fallback;
  const selected = workspaces.find((w) => w.id === workspaceId) ?? null;

  useEffect(() => {
    if (groupId === null || typeof window === "undefined") return;
    const onKey = (e: { key: string }) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [groupId, close]);

  if (groupId === null) return null;
  const done = (kind: ResourceKind, ref: string, title?: string | null, target = workspaceId) => {
    if (target) add(groupId, placement, target, kind, ref, title ?? undefined);
    close();
  };
  const toggle = (id: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <NativeIconScope api={api} serverId={serverId} projects={projects}>
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, alignItems: "center", justifyContent: "center" }}>
      <Pressable accessibilityLabel={t("cancel")} onPress={close} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.35)" }} />
      <View
        role="dialog"
        aria-modal
        aria-label={t("addTitle")}
        style={{ width: "92%", maxWidth: 920, height: "88%", maxHeight: 660, backgroundColor: theme.colors.surface0, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, overflow: "hidden" }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.border }}>
          <Text style={{ flex: 1, color: theme.colors.foreground, fontSize: 15, fontWeight: "600" }}>{t("addTitle")}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t("cancel")} onPress={close} style={{ padding: 4 }}>
            <Icon name="X" size={16} color={theme.colors.foregroundMuted} />
          </Pressable>
        </View>
        <View style={{ flex: 1, flexDirection: "row", minHeight: 0 }}>
          <View style={{ width: 300, borderRightWidth: 1, borderRightColor: theme.colors.border }}>
            <View style={{ padding: 10, gap: 8 }}>
              <Text style={{ color: theme.colors.foregroundMuted, fontSize: 11 }}>{t("addProjects")}</Text>
              <Search theme={theme} value={query} onChange={setQuery} placeholder={t("addSearchWorkspaces")} />
            </View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 10, gap: 1 }}>
              {tree.map((p) => {
                const empty = p.workspaces.length === 0;
                const open = query.trim() !== "" || !collapsed.has(p.id);
                return (
                  <View key={p.id}>
                    <Row
                      theme={theme}
                      icon={empty ? "Dot" : open ? "ChevronDown" : "ChevronRight"}
                      leading={<NativeProjectIcon projectId={p.id} name={p.name} size={16} fallbackColor={theme.colors.foregroundMuted} />}
                      label={p.name}
                      disabled={empty}
                      detail={empty ? t("addNoWorkspaces") : null}
                      onPress={() => toggle(p.id)}
                      trailing={!open ? <StatusDot theme={theme} indicator={projectIndicator(p.workspaces)} /> : null}
                    />
                    {open &&
                      p.workspaces.map((w) => (
                        <View key={w.id} style={{ paddingLeft: 14 }}>
                          <Row
                            theme={theme}
                            icon={(w as TreeWorkspace).kind === "worktree" ? "GitBranch" : "Folder"}
                            label={w.title}
                            detail={w.branch}
                            selected={w.id === workspaceId}
                            onPress={() => setWorkspaceId(w.id)}
                            trailing={<StatusDot theme={theme} indicator={w.indicator} />}
                          />
                        </View>
                      ))}
                  </View>
                );
              })}
            </ScrollView>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            {selected ? (
              <WorkspacePane key={selected.id} workspace={selected} projectName={projects.find((p) => p.id === selected.projectId)?.name ?? selected.title} done={done} theme={theme} t={t} />
            ) : (
              <Text style={{ color: theme.colors.foregroundMuted, padding: 16 }}>{t("addPickWorkspace")}</Text>
            )}
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1, borderTopColor: theme.colors.border }}>
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12 }}>{t("addOpenIn")}</Text>
          <Chip theme={theme} label={t("addCurrentSplit")} active={placement === "current"} onPress={() => setPlacement("current")} />
          <Chip theme={theme} label={t("addNewSplit")} active={placement === "split"} onPress={() => setPlacement("split")} />
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" onPress={close} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: theme.colors.foregroundMuted }}>{t("cancel")}</Text>
          </Pressable>
        </View>
      </View>
    </View>
    </NativeIconScope>
  );
}
