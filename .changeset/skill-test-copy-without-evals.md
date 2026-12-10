---
"cyber-agentkit": patch
---

`skill test` leaves each skill's `evals/` folder out of the plugin copy a run loads, and out of the installed copy of a skill that is in no plugin, so the agent under test can no longer open `evals.yaml` and read the checks it is graded on. A case's `files`, `setup`, and stubs are still placed from the original. The baseline key already left every skill's eval folder out, so no recorded baseline reruns because of this change.
