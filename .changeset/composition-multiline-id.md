---
'cyber-agentkit': patch
---

Keep a section's id when a layer patches a reference whose id comment spans more than one line, or has text after its `-->`. Composition now reads the comments under a heading as the instruction parser does, so `## Tone` with `<!-- ail id:` and `tone -->` on two lines keeps id `tone` once a project layer patches it, and an id comment with text after it is kept as written, as `instruction format` keeps it ([#732](https://github.com/cyber-uni/cyber-agentkit/issues/732)).

A composed section's annotation comment stands one blank line under its heading. Between the comment and the text that follows, composition keeps what the layer that wrote the comment had there: `## A`, `<!-- ail id: a -->`, `Body.` on consecutive lines composes with no blank line before `Body.`, also when a layer above changes only the text. When the layer that wrote the comment has no text, the spacing comes from the layer whose text follows. After a heading that holds only another tool's comments, composition writes one blank line, as before.
