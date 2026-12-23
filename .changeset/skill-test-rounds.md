---
"cyber-agentkit": minor
---

`skill test` runs a skill's evals in rounds of up to four related cases and stops at the first round with a failure, so a
broken skill no longer pays for the rest of its suite. The cases that failed last time run first. The report says how many
rounds ran and which cases it did not reach, and the cases that passed are still saved. Pass `--keep-going` to run every
round anyway.

A failure in any category now makes the command exit 1. Before, a failing trigger, unit, or edge case was listed and the
command still exited 0. Mark a failure you accept with `skill fails`.
