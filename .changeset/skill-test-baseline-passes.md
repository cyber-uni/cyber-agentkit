---
"cyber-agentkit": minor
---

`skill test` warns about each criterion the run without the skill passes too, at the threshold, in a case not marked `guard: true`. The result lists them under `baselinePasses`, each criterion with those cases, judged case by case so an easy case shows even when a harder one tests the same criterion. The text report adds a `warning: baseline-passes:` line for each, pointing to a harder case or a guard. The warning fails nothing.
