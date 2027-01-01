---
'cyber-agentkit': minor
---

`skill test` says whether the skill improved, worsened, or is inconclusive against the result it is compared with. It applies an exact two-sided sign test over the cases whose pass rate differs, needs at least 6 of them, and gives each model a verdict of its own. The saved result holds it as `comparison`.

A case listed under `moved` is marked `inconclusive` when its own runs are too few to show a change. Which cases pass, and the exit code, do not change.
