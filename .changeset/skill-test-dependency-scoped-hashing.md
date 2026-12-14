---
"cyber-agentkit": minor
---

`skill test` reads an opted-in skill's eval scopes through its declared `depends` edges. When `SKILL.md` declares `metadata.instruction-lang`, each scope counts only what its edges reach, a section with its whole subtree, instead of the `##` sections its text names by heading.

- An opted-in Markdown reference counts the way the `SKILL.md` root does, whether it is linked by path or loaded by name: its front matter, the text that no section with an id owns, and what its own edges reach. A section with an id counts only when an edge reaches it.
- An edge can name a reference loaded by name as `ref:<name>` or `ref:<name>#<id>`.
- A file that does not opt in still counts whole.
- A front matter `description` counts only for triggering.
- Editing text that no edge of a scope reaches leaves that scope's cases fresh, and the report lists them as "fresh by section".
- The report lists each edge that does not resolve.
- Expected entries record whether a scope was hashed by heading or by edge, so opting in or out reruns the cases.

A skill that does not opt in hashes exactly as before. `parseInstructionFile` reads a `ref:` item as a reference edge that carries the reference name, and `resolveInstructionEdges` takes an optional lookup by name to resolve it.
