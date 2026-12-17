---
"cyber-agentkit": minor
---

The agent instruction language no longer defines criteria. A criterion marker such as `- **C1.**` belongs to spec-driven development, not to the language, so the language reads it as ordinary text. `skill check`'s INL-2 no longer reports a criterion id used twice in a file that opts in; CRI-2 still fails a duplicate `C<n>` under `## Done when`, across `SKILL.md` and the files it links. The language is experimental and keeps no backward compatibility: a file that relied on INL-2 to catch a repeated criterion id in a `references/` file that `SKILL.md` does not link no longer gets that failure. The model and its JSON Schema are unchanged; they never listed criteria. Annotations, sections, entries, keys, and edges are unchanged ([#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)).
