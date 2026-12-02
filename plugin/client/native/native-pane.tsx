import { useWorkspace } from "@getpaseo/plugin/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { createElement as h, memo, useMemo, useRef, type ReactNode } from "react";
import type { Tab } from "../../shared/model";
import { targetOfTab, type NativeTarget } from "../../shared/targets";
import type { NativeApi } from "./bridge";

export interface NativePaneProps {
  api: NativeApi;
  serverId: string;
  tab: Tab;
  focused: boolean;
  onFocus(): void;
  onRequestClose(): void;
  /** A pane asked to open another tab; `side` = beside this pane. */
  onOpenTarget(workspaceId: string, target: NativeTarget, side: boolean): void;
  /** The pane replaced its own target (a new-agent draft becoming the created agent). */
  onRetarget(workspaceId: string, target: NativeTarget): void;
}

const noop = () => {};
const launcher = { showChanges: false, showPullRequest: false, showBrowser: false, terminalDisabled: true, launch: noop };

/** The native tab id for a Deck tab; distinct from the home workspace's own tab of the same resource. */
export const nativeTabId = (tab: Tab) => `deck_${tab.id}`;


export const NativePane = memo(function NativePane(props: NativePaneProps) {
  const { api, serverId, tab, focused } = props;
  const $ = api.internals;
  const workspace = useWorkspace(tab.workspaceId);
  const workspaceKey = `${serverId}:${tab.workspaceId}`;
  const tabId = nativeTabId(tab);
  // Callbacks change identity every render; the pane model must not.
  const latest = useRef(props);
  latest.current = props;

  const build = useMemo(
    () => (descriptor: unknown, close: () => void) =>
      $.buildWorkspacePaneContentModel({
        tab: descriptor,
        normalizedServerId: serverId,
        normalizedWorkspaceId: tab.workspaceId,
        host: "main",
        onOpenTab: (target: NativeTarget) => latest.current.onOpenTarget(tab.workspaceId, target, false),
        onOpenPreferredTarget: (target: NativeTarget) => latest.current.onOpenTarget(tab.workspaceId, target, false),
        onOpenTargetToSide: (target: NativeTarget) => latest.current.onOpenTarget(tab.workspaceId, target, true),
        onCloseCurrentTab: close,
        onRetargetCurrentTab: (target: NativeTarget) => latest.current.onRetarget(tab.workspaceId, target),
        onSetCurrentTabState: noop,
        onOpenWorkspaceFile: (request: { location?: { path?: string } }) => {
          const path = request?.location?.path;
          if (path) latest.current.onOpenTarget(tab.workspaceId, { kind: "file", path }, false);
        },
        onOpenImportSheet: noop,
      }),
    [$, serverId, tab.workspaceId],
  );
  const content = useMemo(() => {
    const target = targetOfTab(tab);
    return build({ key: tabId, tabId, kind: target.kind, target }, () => latest.current.onRequestClose());
  }, [build, tab.kind, tab.ref, tabId]);
  const sheetHost = useMemo(
    () => ({ workspaceKey, serverId, workspaceId: tab.workspaceId, isWorkspaceFocused: true, buildContent: build }),
    [workspaceKey, serverId, tab.workspaceId, build],
  );
  const tabIds = useMemo(() => [tabId], [tabId]);

  const wrap = (C: unknown, p: object, child: ReactNode) => h(C as never, p, child);
  return wrap(QueryClientProvider, { client: $.queryClient },
    wrap($.WorkspaceFocusProvider, { workspaceKey },
    wrap($.DiffDocumentWorkspaceCacheProvider, {},
      wrap($.WorkspaceComposerEditingSessionsProvider, { workspaceKey, tabIds },
        wrap($.NewTabLauncherProvider, { value: launcher },
          wrap($.SheetPaneHostProvider, { value: sheetHost },
            wrap($.AssistantFileLinkResolverProvider,
              { serverId, workspaceId: tab.workspaceId, workspaceRoot: workspace?.directory },
              wrap($.ForgeShorthandProvider, { forge: null, remoteUrl: null, forgeWeb: null },
                h($.WorkspacePaneContent, {
                  content,
                  isWorkspaceFocused: true,
                  isPaneFocused: focused,
                  onFocusPane: () => latest.current.onFocus(),
                })))))))));
});
