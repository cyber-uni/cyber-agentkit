---
"cyber-agentkit": patch
---

`skill test` adds only the missing baseline runs when the run count grows. The run count is no longer part of a case's
baseline key, and the expected entry records how many baseline runs its counts are over. A test with more runs than
recorded makes only the rest and adds their counts and cost to the recorded ones; `--estimate` counts only those. A
test with fewer runs reuses every recorded run, and judges `baseline-passes` by their pass rate. The report says how
many baseline runs were reused and how many were new.
