---
"cyber-agentkit": minor
---

A plugin's section in an `AGENTS.md` or `CLAUDE.md` can now carry the plugin's name on its id, as
`<!-- id: buddy-agent-harness:delegation -->`, so two plugins can each keep a `delegation` section without a
duplicate-id failure. Only those two files take a namespace, and only when they opt in with the comment form. A
namespaced id in any other file fails `instruction check` as an invalid id.

An address may leave the namespace out. `instruction find` and edges resolve it when one section matches, and report
it as ambiguous, listing each full id path, when several do. An address equal to a section's full id path wins over
sections that differ from it only by namespace, so `delegation` names the owner's own section. A top-level `b` beside
a nested `a/b` stays ambiguous for `b`.

Each section of the model gains an optional `namespace`, and the published JSON Schema describes it. `instruction
compare` keeps a namespaced section's cases and results under an `@<plugin>/` folder. Every file that was valid before
stays valid and names the same section. The agent instruction language is experimental.
