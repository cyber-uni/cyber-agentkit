---
"cyber-agentkit": minor
---

`skill test` now saves the expected entry of a stale case that already has one, without `skill accept`, when every run of the case finished, none was a sandbox failure, the case passed, and each criterion it tests (a trigger case: its own rate) passed in at least the share of runs the stored entry records. A criterion that dropped, a case that went from pass to fail, or a run that broke still keeps the old entry until the author accepts. So an edit whose rerun is no worse leaves `skill check` clean, with no VER-18 and no second rerun.

In the `skill test` JSON report, `expectedWritten` is now a list of `{ by, cases }` groups, since one run can write entries for more than one reason; `by` is `accept`, `pass`, or the new `no-worse`.
