# Panel Split

**English** · [한국어](README.ko.md)

A [Paseo](https://paseo.sh) plugin that puts Agents, terminals, files, diffs and pull requests from **different
workspaces and worktrees** side by side in one split view, using Paseo's own panels.

Each split view is called a **Deck**. You can keep several Decks and switch between them.

- **Mix workspaces**: an Agent from one worktree, a terminal from another, a diff from a third, all on one screen.
- **Native panels**: the real Paseo chat (composer, model picker, permissions), terminal, file editor, Changes, file
  tree and pull request views. Nothing is re-implemented.
- **Create from the Deck**: start a new Agent (Paseo's own composer), a new terminal, or open Changes / file tree /
  pull request for any workspace.
- **Drag tabs**: reorder, move to another split, or drop on an edge to create a new split.
- **Multiple Decks**: name them and switch with `⌃1`–`⌃9`.
- **Keyboard shortcuts**: every action is in the Command Center (`⌘K`) with its key shown. Keys can be changed.
- **Subtle marker**: a small dot on sidebar workspaces that are in a Deck (can be turned off).
- **English and Korean**: follows Paseo's app language. Other languages fall back to English.

## Requirements

- Paseo **0.18.2 or later**, desktop app or web client.
- Plugins enabled: **Settings → Plugins → Enable plugins**.

## Install

In Paseo, open **Settings → Plugins**, paste this into **Plugin source**, then select **Install plugin**:

```text
git:donghakang/paseo-panel-split:plugin
```

Or from a terminal on the machine running the Paseo daemon:

```bash
paseo plugin install git:donghakang/paseo-panel-split:plugin
```

The `:plugin` suffix selects the `plugin/` folder of this repository. To update later:

```bash
paseo plugin update panel-split
```

## Usage

### Open a Deck and add things

1. Select **Deck** in the sidebar.
2. Press `+`, either in a split's tab bar or on the sidebar Deck row. The **Add to Deck** window opens.
3. Pick a workspace on the left. Projects follow the sidebar order and can be searched and collapsed. The workspace
   of the split you are adding to is selected for you.
4. On the right:
   - **New**: **New agent** opens Paseo's composer in a tab, and the tab becomes the Agent after your first
     message. **New terminal** creates a terminal in that workspace. **Changes**, **File tree** and
     **Pull request** open those views.
   - **Open existing**: Agents and terminals of that workspace, with search and filters (All, Running,
     Needs attention, Unread). Items already in a Deck show where they are.
5. At the bottom, choose **Open in: Current split** or **New split**.

Adding something that is already in the Deck focuses its existing tab instead of opening it twice.

Inside a Deck tab, opening a file from the file tree or a diff opens it as another Deck tab. "Open to the side"
puts it in a new split on the right.

### Arrange splits

- **Drag a tab title**:
  - onto a tab bar to reorder it or move it to that split,
  - onto the middle of a split to join it,
  - onto an edge of a split to create a new split there.

  `Esc` cancels a drag. A split left empty by a drag is removed, and the remaining splits share the space equally.
- Drag the line between splits to resize them.
- The maximize button in a tab bar shows one split alone. Press it again to restore.
- An empty split shows an `×` in its tab bar to close it.
- Closing a tab never stops an Agent or kills a terminal. Closing a running Agent's tab, or a file with unsaved
  changes, asks first.

### Multiple Decks

The `⇅` button on the sidebar Deck row lists your Decks. From there you can create, rename and delete them.
`⌃1`–`⌃9` switch between them. When you have more than one, the sidebar row shows the active Deck's name.

### Keyboard shortcuts

Shortcuts work on the Deck screen only, and never while a menu, dialog or `⌘K` is open.

| Action | Default key |
| --- | --- |
| Switch to Deck 1–9 | `⌃1` … `⌃9` |
| Split right / down | `⌘⌥\` / `⌘⌥-` |
| Focus split left / right / up / down | `⌘⌥←` `⌘⌥→` `⌘⌥↑` `⌘⌥↓` |
| Add to Deck | `⌘⌥N` |
| Maximize / restore split | `⌘⌥↩` |
| Close tab | `⌘W` |
| Next / previous tab | `⌘⌥]` / `⌘⌥[` |

Every action is also in `⌘K` as "Deck: …", with its current key shown. There is also "Deck: switch to \<name\>"
for each Deck.

**To change a key**, open **Settings → Plugins → Panel Split → Shortcuts**:

1. Select **Change** and press the new key. `Esc` cancels.
2. **Reset** restores the default.

A key must include `⌘`, `⌃` or `⌥`, and it cannot be one that Paseo or another Deck command already uses. Keys are
saved per device. Deck switching is always `⌃1`–`⌃9`.

### Workspace marker

Workspaces that are in a Deck get a small dot in the sidebar. Turn it off in
**Settings → Plugins → Panel Split**.

## Limitations

- **Desktop app and web only.** Phones and narrow windows show a "needs a wider window" message.
- **Saved per device.** Decks and keys are stored on each device and do not sync.
- **Some buttons open outside the Deck.** The Agent chat's "View changes" button and its subagent list open in the
  Agent's own workspace, as in Paseo. Open Changes from **Add to Deck → New** instead. Browser tabs are not supported.
- **Draft text isn't shared.** Text typed but not sent stays separate between a Deck tab and the Agent's own
  workspace.
- **One mounted tab per split.** Switching tabs reloads the shown panel, so terminal and file scroll positions reset.

## How it works, and what can break

Everything uses Paseo's public plugin API except the folder `plugin/client/native/`. That folder places Paseo's own
panels inside the Deck by finding them in the running app. Paseo has no public API for this yet.

If a Paseo update renames one of those internals, the Deck screen shows
"Not compatible with this Paseo version. Missing: …". The sidebar, Deck list and add window keep working, and
optional pieces such as icons fall back to plain ones. The list of internals is in
`plugin/client/native/contract.ts`. Details are in [docs/design/native-bridge.md](docs/design/native-bridge.md).

## Development

```bash
cd plugin
npm install
npm test               # unit tests (layout, drag targets, shortcuts, settings, i18n, …)
npm run typecheck

paseo plugin install "$(pwd)"        # install from this checkout
paseo plugin reload panel-split      # after code changes, then reload the app (⌘R)
paseo plugin logs panel-split        # daemon-side logs and load errors
```

Design notes are in [docs/design](docs/design).

## Credits

Inspired by [paseo-deck](https://github.com/MinLeeV5/paseo-deck). Panel Split is written from scratch and shares no
code with it.
