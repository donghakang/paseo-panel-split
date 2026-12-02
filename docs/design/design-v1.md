# Panel Split — Design

Date: 2026-12-02 · Status: draft for approval

## Intent

A Paseo plugin that shows native Agents, terminals and files from **different workspaces and
worktrees** side by side in one split view. Functionally it does what
[paseo-deck](https://github.com/MinLeeV5/paseo-deck) (v1.2.2) does. It is written from scratch
because paseo-deck:

1. has UI labels hard-coded in Chinese, with no way to change them,
2. marks each workspace in the sidebar too loudly ("Deck 1, 3" text badge),
3. supports only one Deck and few shortcuts,
4. depends on private Paseo internals throughout, so Paseo updates break it (0.16 did),
5. has no license, so it can't be forked or redistributed.

The user plans to keep adding features after v1, so the code must be easy to extend and to repair
when Paseo changes.

## Goals (v1)

- Add existing Agents, terminals and files from any workspace or worktree on the connected host to
  a Deck, shown in the **native** Paseo panels (full chat, composer, permissions, terminal, file
  editor), not re-implemented views.
- Split view: split right/down, resize with dividers, equal-size reflow when the split count
  changes, maximize/restore one split.
- Tabs per split; **drag tabs** to reorder, move to another split, or drop on an edge to create a
  new split (same rules as paseo-deck's table: tab bar = reorder/move, content center = join group,
  content edge = new split). Esc cancels.
- **Multiple Decks**: each Deck is a named board with its own layout and tabs. Create, rename,
  delete, switch.
- **Shortcuts** (see below), each also available as a ⌘K Command Center item.
- **i18n**: English default, Korean translation, via the official `defineTranslations`.
- **Subtle Deck marker** on workspace rows: a small dot, tooltip lists which Decks, can be turned
  off in settings.
- Layout persists and restores (tabs, splits, sizes, active tab, active Deck).
- Native Agent status on tabs (running / unread / needs input / failed).
- Closing a tab removes only the view. Agents keep running and terminals stay alive.

## Supported clients

*My call:* the **desktop app and the web client** (same renderer, same bridge). Phones and compact
layouts are out of v1. On a compact layout the Deck screen shows "Deck needs a wider window" and
the rest of Paseo is unaffected.

## Non-goals (v1, possible later)

- Creating a workspace or worktree from inside a Deck.
- Auto-opening subagents as tabs.
- Workspace script buttons / plugin buttons in the tab bar.
- Cross-host Decks (one Deck mixing several daemons).
- Phone / compact layouts.
- Draft sync between a Deck tab and the Agent's home workspace beyond what the native composer
  gives for free.

## Anti-goals

- Copying paseo-deck code. Its approach may be studied. The code is written fresh against Paseo
  source and public docs.
- Private-internals code spread across the plugin. If a Paseo update breaks the plugin, the fix
  must be confined to one module.
- A loud sidebar. The marker must not compete with Paseo's own row badges.
- Asking Paseo upstream for API changes (user decision: not pursuing).

## Constraints and findings

- **Paseo versions**: installed app and daemon are 0.18.2. Target `requirements.paseo` = `>=0.18.2`.
  Raise it only when a newer public API is adopted.
- **The official API alone is not enough (verified 2026-12-02).** Paseo main (upcoming 0.18.3)
  adds `workspaceLayout.open({ panelId: "paseo/agent" | "paseo/terminal" | "paseo/file", ... })`.
  A spike opened two foreign Agents and one foreign terminal into a workspace's layout. They
  appeared, then were removed within 2 s by layout reconciliation:
  `packages/app/src/stores/workspace-layout-actions.ts:2628`, "Explicit opens survive absent
  directory entries, but not known foreign ownership." This is intended behavior, so the official
  layout API can't host cross-workspace tabs.
- **No public embed of native panels and no public shortcut API.** `@getpaseo/plugin/client/ui`
  exports Markdown, Modal, Settings and sidebar kits, not the Agent/Terminal/File panels.
- Native panels need their full pane environment: host, workspace, tab identity, navigation and
  file-open callbacks, focus, and the composer edit scope (see paseo-deck `RESEARCH.md` §"源码中有四处证据").
- Plugins are unsandboxed trusted code. The plugin must only touch the user's own host.

## Approaches considered

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| A. Official API only, one hidden "Deck workspace" per Deck that hosts foreign tabs | Fully public and update-safe, but reconciliation deletes foreign tabs (verified) | Rejected: does not work |
| B. Like paseo-deck: private internals everywhere | Everything is possible, including real shortcuts, but each Paseo update can break it anywhere | Rejected: this is the main complaint |
| **C. Public API for everything possible, plus one isolated "native bridge" module for panel embedding and key handling** | Embedding is still private and can break, but breakage is confined to one module with a version-checked contract | **Chosen by the user** |
| D. File an upstream request and wait | Clean, but timing is unknown | User declined |

## Architecture

```
plugin/
  paseo-plugin.json        id, name, translations, requirements.paseo >=0.18.2
  index.client.tsx         registers screen, sidebar item, row badge, commands, settings
  index.server.ts          registers settings documents (layout store)
  shared/
    model.ts               Deck / SplitTree / Tab types + pure operations (no React)
    split-tree.ts          split, close, move, reflow, resize, maximize; pure functions
    drag.ts                drop-target resolution (tab bar index / center / edge); pure
    shortcuts.ts           default bindings + matching; pure
    settings.ts            defineSettings documents (decks layout, preferences)
    i18n.ts                defineTranslations: en (default), ko
  client/
    deck-screen.tsx        the Deck page: tab bars, splits, dividers, drag layer
    add-dialog.tsx         workspace tree → Agents / terminals / files picker
    sidebar-item.tsx       "Deck" row + Deck list (create/rename/delete/switch) + status counts
    row-badge.tsx          subtle dot + tooltip on workspace rows
    commands.ts            ⌘K items mirroring every shortcut
    native/                ← the ONLY place that touches Paseo internals
      bridge.ts            locate internal modules at runtime, validate contract, expose API
      native-pane.tsx      <NativePane target={{workspaceId, kind, id|path}} />
      keys.ts              keyboard listener + host overlay detection
      contract.ts          list of required internal exports; version notes
tools/
  *.test.mjs               node --test for shared/ pure logic
```

**Key boundary.** Everything outside `client/native/` uses only `@getpaseo/plugin` public
exports (`usePaseo`, `useWorkspaces`, `useAgents`, `useTerminal`, `defineSettings`,
`defineTranslations`, `addScreen`, `addSidebarHeaderItem`, `addWorkspaceRowBadgeItem`,
`addCommandCenterItem`, the `/client/ui` kit). `client/native/` exposes a small typed API:

- `NativePane` renders a native Agent, terminal or file panel for a `{ workspaceId, target }`,
  with the source workspace's context, so file links, permissions and cwd resolve in that
  workspace.
- `subscribeKeys(handler)` handles global key events, paused while a host overlay or menu is open.
- `bridgeStatus()` returns `ok` or `{ missing: string[] }`. When the contract fails, the Deck
  screen shows a clear "incompatible with this Paseo version" state listing what's missing,
  instead of crashing. Public parts (Deck list, add dialog, layout) keep working.

**Resource identity.** A tab stores `{ host, workspaceId, kind: "agent"|"terminal"|"file", id or
relative path, title? }`, never only an id, because display location and ownership are separate.

## Data model and persistence

- `Deck { id, name, root: SplitNode, activeSplitId }`
- `SplitNode = { type: "split", dir: "row"|"col", children: SplitNode[], sizes: number[] }
  | { type: "group", id, tabs: Tab[], activeTabId }`
- `DeckState { decks: Deck[], activeDeckId }`

Persisted with `defineSettings` (scope **`device`**, available in 0.18.2), versioned schema with
zod. Writes are debounced (~300 ms) and flushed when leaving the screen. *My call: per device, as
Paseo's docs recommend for layout. Two clients never overwrite each other's splits. Decks don't
sync between devices in v1.*

**Duplicates.** *My call:* within one Deck a resource appears at most once. Adding it again
focuses the existing tab, as paseo-deck does. The same resource may sit in several Decks, because
only the active Deck is mounted, so a native panel is never mounted twice by the plugin. It may
also stay open in its home workspace at the same time. The bridge spike must confirm that a Deck
tab and the home-workspace tab of the same Agent coexist (paseo-deck does this on 0.18.2).

## Shortcuts (defaults)

| Action | Default | Notes |
| --- | --- | --- |
| Switch to Deck N | `⌃1`…`⌃9` | |
| Focus split left/right/up/down | `⌘⌥←/→/↑/↓` | |
| Split focused group right / down | `⌘⌥\` / `⌘⌥-` | |
| Close tab | `⌘W` (only while the Deck screen is focused) | asks before closing a running Agent tab |
| Next / previous tab in group | follow the host's tab-switch binding | read from host config when available |
| Open add dialog | `⌘⌥N` | |
| Maximize / restore split | `⌘⌥↩` | |

The builder must check every default against Paseo's own bindings
(`docs/keyboard-shortcuts.md` in Paseo source) and change any that collide. Shortcuts only fire
while the Deck screen is active and no host overlay is open.

## Deck marker

`addWorkspaceRowBadgeItem` renders a `WorkspaceRowBadge` with a small dot icon, tone `muted`, no
label, `accessibilityLabel` "In Deck: Frontend, Review". Hidden when the workspace is in no Deck.
*My call:* the public badge has **no hover tooltip** (props are only icon/label/tone/
accessibilityLabel), and drawing a custom one would pull private code outside `client/native/`.
So v1 shows just the dot. Which Decks a workspace is in is visible in the add dialog and the
sidebar Deck list. A preference toggle turns it off, and the user can also hide it from the sidebar's
**Show** menu (built into Paseo).

## i18n

All user-visible strings go through `defineTranslations` with `en` (source and fallback) and `ko`.
No hard-coded UI text outside `shared/i18n.ts`. The manifest has `translations.ko` for name and
description.

## Error handling

- Bridge contract failure: degraded screen plus a "what's missing" list, logged once.
- Resource gone (Agent archived, terminal killed, file deleted, workspace archived): the tab shows
  a "no longer available" placeholder with a Remove button. It is not silently dropped.
- Host disconnected: tabs show reconnecting state. The layout is kept.
- Closing a running Agent tab: confirm. The Agent keeps running.
- Closing a file tab with unsaved edits: confirm via the native editor's dirty state (bridge).

## Testing

- `node --test` unit tests for `shared/`: split-tree operations, reflow, drag drop-target
  resolution, shortcut matching, settings schema migration.
- `npm run typecheck` against `@getpaseo/plugin@0.18.2`.
- Manual acceptance on the installed desktop app (0.18.2). Two workspaces plus one worktree:
  chat in both Agents, a terminal command, edit and save a file, drag a tab to an edge, switch
  Decks with `⌃2`, restart the app, and confirm the layout restores. Check that the marker dot
  and tooltip are correct. Switch the app to Korean.
- Install: `paseo plugin install plugin/`, reload with
  `paseo plugin reload <id>`, logs with `paseo plugin logs <id>`.

## Build order

1. **Bridge spike first (throwaway).** On the installed 0.18.2 desktop app, mount one native Agent
   panel from workspace B on a plugin screen next to one from workspace C. Chat in both, then
   open the same Agent in its home workspace. Embedding is a hard requirement. paseo-deck already
   runs on this exact 0.18.2 install, so it is known to be feasible. If the spike fails anyway,
   stop and re-plan with the user. There is no "link back to workspace" fallback.
2. Pure `shared/` logic with tests, then the screen, add dialog, drag, Decks, shortcuts, marker,
   and i18n.

## Left to the builder

- Plugin id/name (suggest `panel-split` / "Panel Split"). Must not clash with installed `paseo-deck`.
- How `client/native/bridge.ts` locates internals. Study Paseo 0.18.2 source
  (`packages/app/src/panels/*`, `screens/workspace/workspace-pane-content.tsx`) and paseo-deck's
  docs for the technique, then write it fresh.
- Visual details of the tab bar, dividers and drag preview: follow Paseo's own look via `theme`.
- Upper limit on open panes (paseo-deck used 8) if performance requires it.
