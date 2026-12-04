Panel Split shows Agents, terminals, files, diffs and pull requests from different workspaces and worktrees side by side in one split view. Each split view is called a Panel. You can keep several Panels and switch between them.

## How it works

A Panel tab shows Paseo's own panel, not a copy. An Agent tab has the normal chat, composer, model picker and permission prompts. Terminal, file editor, Changes, file tree and pull request tabs are the same views Paseo uses in a workspace.

Select **Panel** in the sidebar, then press `+` to open **Add to Panel**. Pick a workspace, then either create something new (Agent, terminal, Changes, file tree, pull request) or open an existing Agent or terminal. Choose **New in a new worktree** to have Paseo create a new branch and worktree from that project first and open the item there. Choose whether it opens in the current split or a new one.

Drag a tab to reorder it, move it to another split, or drop it on a split's edge to create a new split. Drag the line between splits to resize them.

## Setup

- Paseo 0.18.2 or later, in the desktop app or web client.
- No accounts, tokens or external tools.

## Capabilities

- Several named Panels, switched with `⌃1`–`⌃9` or from the sidebar Panel row.
- Keyboard shortcuts for splitting, focusing splits, adding, maximizing and closing tabs. Every action is also in the Command Center (`⌘K`). Keys can be changed in **Settings → Plugins → Panel Split → Shortcuts**.
- Sidebar workspaces show which Panels they are in. This can be turned off.
- Closing a tab never stops an Agent or kills a terminal. Closing a running Agent's tab, or a file with unsaved changes, asks first.
- English and Korean, following Paseo's app language.

## Data

Panel Split has no server-side code and sends nothing outside Paseo. Panel layouts and shortcut keys are saved in the plugin's settings on each device and do not sync between devices. Agents and terminals you open in a Panel are the ones Paseo already runs; the plugin does not change what they send to agent providers.

To show Paseo's own panels, the plugin reads the Paseo app's script bundle, which the app already loaded from its own address, and looks up internal modules in it. Paseo has no public API for embedding its panels yet.

## Limitations

- Desktop app and web only. Phones and narrow windows show a "needs a wider window" message.
- Because it uses Paseo internals, a Paseo update can break the Panel screen. If that happens, the Panel shows "Not compatible with this Paseo version" and lists what is missing. The sidebar, Panel list and add window keep working.
- The Agent chat's "View changes" button and its subagent list open in the Agent's own workspace, not in the Panel. Browser tabs are not supported.
- Unsent draft text is not shared between a Panel tab and the Agent's own workspace.
- Each split mounts only its visible tab, so switching tabs resets terminal and file scroll positions.

See the [README](https://github.com/donghakang/paseo-panel-split#readme) for details.
