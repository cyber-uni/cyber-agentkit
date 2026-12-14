---
"cyber-agentkit": minor
---

`skill test` reads an opted-in skill's eval scopes through its declared `depends` edges. When `SKILL.md` declares `metadata.instruction-lang`, a scope's inputs are what its edges reach, a section together with its whole subtree, instead of the `##` sections its text names by heading. Editing a section that no edge of a scope reaches leaves that scope's cases fresh, and the report lists them as "fresh by section". Markdown links and named references still count as whole files. An edge that does not resolve is listed in the report, and its target file counts whole when it exists. Expected entries record whether a scope was hashed by heading or by edge, so opting in or out reruns the cases. A skill that does not opt in hashes exactly as before.
