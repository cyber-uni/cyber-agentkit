---
"cyber-agentkit": minor
---

Add `cyber-agentkit instruction uninstall <name>`, which takes out what `instruction install` added and nothing else, and `cyber-agentkit instruction list`, which shows what is installed and what is out of date. `instruction install --as section` now records what it wrote in `.agents/instructions/<name>.sections.json`.
