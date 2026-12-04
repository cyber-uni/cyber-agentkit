---
"cyber-agentkit": patch
---

`reference defaults` now bundles data references too: it copies a loaded `.json`, `.yaml`, `.yml`, `.toml`, or `.txt` reference byte for byte as `<name>.default.<ext>`, with its metadata file as `<name>.default.meta.md`, checks those copies, and reports orphans of every extension. A Markdown copy now keeps the blank line after its frontmatter, so it matches the plugin's file; existing copies read `stale` once and are rewritten by running `reference defaults` again.
