---
"cyber-agentkit": minor
---

`reference where` lists only files that loading the reference reads. For a JSON, YAML, TOML, or text reference it gives a file of the same kind, not a Markdown one. A place where no file would be read, such as a folder git ignores, is under `omitted` with the reason. Asked for an older name, it gives the file under the new name. `reference customize --in` now also refuses a folder an ignore file names when its file is tracked, since loading does not read it.
