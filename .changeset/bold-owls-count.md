---
'cyber-agentkit': patch
---

A skill whose evals set no `threshold` now passes a case only on more than half of its runs, such as 3 of 5. The mark was
2 runs whatever the run count. A skill that sets `runs` above 3 and no `threshold` may now fail cases that passed before.
A saved result does not turn stale for this, so run `skill test --all` to judge such a skill again. A single run with no
`threshold` now passes on that run, and `skill check` no longer fails it.
