# Bridge spike (Task 1) — 2026-12-02

**Result: PASS.** On Paseo 0.18.2 (official web client app.paseo.sh, same build as desktop),
a plugin screen rendered four native panels at once, each owned by a different workspace:
two Agent chats (full timeline, composer, model picker, subagent pill), one live terminal,
one file (Preview/Source). No layout reconciliation removed them (they are not in any
workspace layout).

## How internals are reached
- Bundle URL: the `document.scripts` entry matching `/_expo/static/js/web/index-*.js`; `fetch` it.
- Module id: find `.<Export>=` or `"<Export>"` inside a `\n__d(` … `},<id>,[deps]);` segment.
- Load: `window.__r(id)[Export]` (production bundle exposes `__r`).

## Exports used (all resolved on 0.18.2)
WorkspacePaneContent, buildWorkspacePaneContentModel (same module), ensurePanelsRegistered,
WorkspaceFocusProvider, DiffDocumentWorkspaceCacheProvider,
WorkspaceComposerEditingSessionsProvider, NewTabLauncherProvider,
AssistantFileLinkResolverProvider, useSessionStore, SheetPaneHostProvider, ForgeShorthandProvider.

## Provider stack per pane (outer → inner)
WorkspaceFocusProvider{workspaceKey} → DiffDocumentWorkspaceCacheProvider →
WorkspaceComposerEditingSessionsProvider{workspaceKey, tabIds} → NewTabLauncherProvider{value} →
SheetPaneHostProvider{value: {workspaceKey, serverId, workspaceId, isWorkspaceFocused, buildContent}} →
AssistantFileLinkResolverProvider{serverId, workspaceId, workspaceRoot} →
ForgeShorthandProvider{forge, remoteUrl, forgeWeb} → WorkspacePaneContent{content, isWorkspaceFocused, isPaneFocused}

- `workspaceKey` = `${serverId}:${workspaceId}`; `serverId` = PluginScreenProps `host.id`.
- `tabId` = `${kind}_${id}`; tab = `{ key: tabId, tabId, kind, target }`; targets:
  `{kind:"agent",agentId}`, `{kind:"terminal",terminalId}`, `{kind:"file",path}`.
- `host: "main"` in buildWorkspacePaneContentModel.

## Surprises
1. Agent panes spin forever until the chat is registered as visible:
   `useSessionStore.getState().sessions[serverId].viewedTimelineSync.replaceVisibleAgentIds(ownerKey, agentIds)`;
   clear with `[]` on unmount. (Workspace screen does this per workspace.)
2. `SubagentsTrack` asserts `SheetPaneHostProvider` with a non-null host.
3. Chrome test browser needed `local-network-access` permission to reach ws://localhost from https.

## Not verified here (left to Task 11 / user, to avoid touching the user's real sessions)
Sending messages, typing in the terminal, saving a file, and the same Agent open in its home
workspace at the same time.
