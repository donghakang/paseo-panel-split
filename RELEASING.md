# Releasing

Every release is a `vX.Y.Z` tag on `main`. `CHANGELOG.md` is the single source of release notes; the
[Release workflow](.github/workflows/release.yml) turns the tag's section into the GitHub Release.

## Versioning

- **Patch** (`0.1.1` → `0.1.2`): fixes, wording, screenshots, compatibility checks.
- **Minor** (`0.1.x` → `0.2.0`): new features or a new minimum Paseo version (`requirements.paseo`).
- **Major**: reserved for `1.0.0` and breaking changes to saved Panels or shortcuts.

## While working

Add a line under `## [Unreleased]` in `CHANGELOG.md` for every user-visible change, in one of
`Added`, `Changed`, `Fixed`, `Removed` or `Compatibility`. Write what a user notices, not how it was built.

## Cutting a release

1. Check it works:
   ```bash
   cd plugin && npm run typecheck && npm test
   ```
   Then try the change in the Paseo app (`paseo plugin reload panel-split`, then `⌘R`).
2. Bump the version:
   ```bash
   npm pkg set version=X.Y.Z --prefix plugin
   ```
3. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` and add a new empty
   `## [Unreleased]` above it.
4. Commit and tag:
   ```bash
   git commit -am "Panel Split X.Y.Z"
   git tag -a vX.Y.Z -m "Panel Split X.Y.Z"
   git push origin main vX.Y.Z
   ```
5. The Release workflow checks that the tag matches `plugin/package.json` and that `CHANGELOG.md` has the
   section, then publishes the GitHub Release. If it fails, fix the cause, move the tag
   (`git tag -fa vX.Y.Z` and `git push -f origin vX.Y.Z`) and push again.
6. Registry: Git-sourced plugins are not updated automatically. Reply on the plugin's registry review PR
   (or open a new submission) with the new tag, e.g.
   `https://github.com/donghakang/paseo-panel-split/tree/vX.Y.Z/plugin`.

## Fixing notes for an existing release

Edit the version's section in `CHANGELOG.md` on `main`, push, then run the Release workflow manually
(Actions → Release → Run workflow) with the tag, e.g. `v0.1.0`. It updates the existing release.
