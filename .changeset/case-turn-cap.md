---
"cyber-agentkit": minor
---

`skill test` cases can set their own turn cap. An outcome case in `evals.yaml` takes `turnCap`, a whole number of turns, beside `costCap`, so a case that drives several skills is no longer stopped at the fixed 20. A run that uses up the case's own cap says so in its error.
