---
"cyber-agentkit": minor
---

`asset load`, `names`, `where`, `select`, `create --copy`, and `loadAsset` take an asset's full file name, such as `permissions.json` or `run.bat`, and answer with the file of exactly that name. A name without the extension finds the same files as before, unless a file is named exactly that. A binary file now answers with its `path` and no `content`, with the format `binary`. `asset create` and `asset update` refuse a `--from` file they cannot read with the code `from-unreadable`. `asset names` takes `--default <skill folder>`, so it lists the skill's own files too. `asset create` and `asset update` write the bytes of a `--from` file unchanged, so a binary file is no longer corrupted.
