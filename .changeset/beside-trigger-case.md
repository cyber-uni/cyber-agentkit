---
"cyber-agentkit": minor
---

A trigger case can now list `beside`: saved copies of another skill's `name` and `description`, such as `beside: [files/universal-plugin.md]`. Each run of the case offers the agent that skill, which does no work, beside the skill under test, so a request that belongs to it has somewhere to go. The result says which one took the request, or that none did.

A change to a saved copy makes only its case stale. Cases without `beside` keep their recorded results. The `plugin-eval` backend reports a case with `beside` as not run.
