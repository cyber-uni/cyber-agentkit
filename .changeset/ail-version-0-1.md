---
'cyber-agentkit': minor
---

AIL files now declare version `0.1`: `ail: "0.1"` in front matter, or `<!-- ail 0.1 -->` before the first heading. The
language is experimental, and its syntax may change in a minor release. While it is `0.x`, a change that breaks existing
files raises the minor number.

A file that says `1.0` is now an `unknown-version` error. Change `1.0` to `0.1` in your files when you upgrade.
`instruction init` and the `enhance` skill opt a file in with `0.1`.
