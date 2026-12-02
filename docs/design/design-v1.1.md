# Panel Split v1.1 — short design (approved 2026-12-02)

1. **More tab types.** New tab kind `view` stores Paseo's own tab target (JSON) so the native panel renders it:
   Changes (`working_diff`), Pull request (`pull_request`), file tree (`files`), commit diff (`commit_diff`),
   provider subagent (`provider_subagent`). Arrive via the add dialog "Views" section and via pane callbacks
   (openTab / openPreferredTarget / openTargetToSide → "to the side" = new split on the right).
   Not included: browser (needs an existing browser instance). Agent pane "View changes" writes to the home
   workspace layout directly and is not intercepted.
2. **Sidebar `+`** next to `⇅`: opens the add dialog for the active Deck (opens the Deck screen first).
3. **Add dialog redesign (modeled on paseo-deck):** wider; project/workspace search; projects in sidebar order,
   collapsible, status dots, projects without workspaces greyed; right header with workspace name; tabs
   Agents · Terminals · Files · Views; Agents search + status filters (all / running / needs attention / unread);
   footer "Open in: current split / new split". Not included: creating Agents or workspaces.

Deferred: dragging a sidebar workspace into a Deck (revisit on Paseo 0.18.3 with the public layout API).
