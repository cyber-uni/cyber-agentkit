---
"cyber-agentkit": minor
---

Eval staleness now leaves every tool's key, such as `sdd.grade`, out of the hash of a skill's inputs, so changing one keeps a passing case current. It no longer leaves a state, `from`, `seal`, or `plugin` out of a code block or inline code, so a skill that teaches the syntax goes stale when its example changes.

A skill that holds a tool's key, or shows one of these in code, has its recorded entries go stale once. Run the cases, or carry the entries that were current before upgrading with `skill carry`.
