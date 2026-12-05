---
'cyber-agentkit': minor
---

Add `skill triage`, which says whether a failing eval case is the skill's fault, the case's, both, or no one's, from the saved test result. A script settles whether the runs are a verdict (cap, sandbox, setup), the case's pass rate across saved results, each failed check's pattern against the reply it judged, and the run without the skill; the agent judges whether the reply obeys the instruction. `skill fix` now loads it first for a test failure that has no verdict in the session, and stops for the author when the case is wrong.
