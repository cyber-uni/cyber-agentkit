---
"cyber-agentkit": minor
---

`skill test` takes `--runs <n>` to run the chosen cases that many times instead of the skill's own count, for one test, so a fix to a mixed-rate case can be verified over 5 runs without editing the evals. The threshold keeps its share of the runs, the result and each expected entry record the count they rest on, and `--estimate` counts the runs chosen.
