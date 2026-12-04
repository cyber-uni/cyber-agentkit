---
"cyber-agentkit": minor
---

`/skill fix` and `/skill enhance` handle each criterion a `skill test` result lists under `baselinePasses`. For each one they draft a harder eval case, where the natural move without the skill breaks the criterion, and add it with `skill case add`. They run it and keep it only when the run without the skill fails it and the skill passes. When the author says the behavior is meant to hold without the skill, they mark the case `guard: true` instead. They never drop or weaken the criterion. `skill test` itself only warns.
