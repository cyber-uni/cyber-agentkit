---
"cyber-agentkit": minor
---

An opted-in instruction file can now depend on an asset by its full file name, as `asset:issue-template.md`, written out or through a short key. The `unsupported-asset` warning is gone.

`instruction check` and `skill check` now fail on an asset that is missing or that two plugins hold, whether a short key stands for it or a dependency names it, and on a `#` part on an asset, in a dependency or in square brackets. `instruction format` and `instruction explain` look for assets as the check does, and `skill test` marks a case stale when the asset it depends on changes.
