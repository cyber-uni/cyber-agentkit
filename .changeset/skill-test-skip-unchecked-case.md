---
"cyber-agentkit": patch
---

`skill test` no longer runs an outcome case left with no criterion to check. It lists the case in `notRun` as skipped, with the criterion and the case that dropped it, and `--estimate` lists it under `skipped` and counts none of its runs. When one case cites a criterion with no `checks` for it while another case gives it checks, the not-tested reason names the case missing them, and `missingChecks` lists it. A run that checks nothing is logged as `not checked`, never `pass`.
