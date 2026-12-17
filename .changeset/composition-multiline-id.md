---
'cyber-agentkit': patch
---

Keep a section's id when a layer patches a reference whose id comment spans more than one line, or has text after its `-->`. Composition now reads the comments under a heading as the instruction parser does, so `## Tone` with `<!-- ail id:` and `tone -->` on two lines keeps id `tone` once a project layer patches it, and an id comment with text after it is kept as written, as `instruction format` keeps it ([#732](https://github.com/cyber-uni/cyber-agentkit/issues/732)).
