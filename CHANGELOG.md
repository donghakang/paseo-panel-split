# Changelog

All notable changes to Panel Split. Versions match `plugin/package.json` and the `vX.Y.Z` git tags.
Each section below becomes the GitHub Release notes for its tag (see [RELEASING.md](RELEASING.md)).

## [Unreleased]

### Changed
- The settings toggle for the sidebar badge now reads "Show which Panels a workspace is in".

### Compatibility
- Checked against Paseo 0.19.2 and 0.19.3.

## [0.1.1] - 2026-12-04

### Added
- Screenshots for the plugin listing (`assets/split.png`, `assets/add-dialog.png`), declared as manifest `media`.

### Changed
- The add dialog's "Open existing" card reads "Agents N · Terminals N".

### Compatibility
- Paseo 0.18.2 or later. Checked against 0.19.0 and 0.19.1.

## [0.1.0] - 2026-12-04

First release.

### Added
- Panels: Agents, terminals, files, Changes, file tree and pull request views from different workspaces and worktrees side by side, using Paseo's own panels.
- Add to Panel dialog: pick a workspace, then choose **Open existing**, **New in this workspace** or **New in a new worktree**, then what to open.
- **New in a new worktree**: creates a new branch and worktree from the project through Paseo's public workspace API, then opens the item there.
- Tab drag and drop: reorder, move between splits, or drop on an edge to create a split.
- Several named Panels, switched with `⌃1`–`⌃9`.
- Keyboard shortcuts for every action, listed in `⌘K` and customizable in settings.
- Sidebar badge naming the Panels a workspace is in, and a Panel Split logo.
- English and Korean UI.

### Compatibility
- Paseo 0.18.2 or later.
