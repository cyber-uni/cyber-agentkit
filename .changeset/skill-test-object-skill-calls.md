---
'cyber-agentkit': patch
---

`skill test` no longer fails with `call.split is not a function` after its runs when promptfoo's Claude Agent SDK provider lists a baseline run's Skill calls as objects (#579). The provider now lists only the calls its own log recorded, the run summary reads an object call by its name, and a result whose baseline keys cannot be built is still saved, with a warning, so no finished run is lost.
