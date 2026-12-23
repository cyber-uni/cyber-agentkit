---
"cyber-agentkit": minor
---

An opted-in instruction file can now depend on an asset by its full file name, as `asset:issue-template.md`, written out or through a short key. The `unsupported-asset` warning is gone.

`instruction check` and `skill check` now fail a dependency on an asset that is missing or that two plugins hold, or that carries a `#` part, and `skill test` marks a case stale when the asset it depends on changes.
