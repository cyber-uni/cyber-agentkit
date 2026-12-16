---
'cyber-agentkit': patch
---

A `skill test` stub with `replies` now answers the call it is given on standard input, counting the earlier calls from its own record, instead of the last call in the run's Skill call log. Before, a run that made two calls to the same stub before it ran either script got the second call's reply for the first, and a once-only (`nth: 1`) patch was applied twice and failed with "patch does not apply". The log's last call is used only when standard input is empty, and an entry whose file changes were already made is not picked again for a later call ([#701](https://github.com/cyber-uni/cyber-agentkit/issues/701)).
