---
"cyber-agentkit": patch
---

`skill test` no longer reruns a case's baseline when only how it is graded changed. The baseline key's case part now covers only what a run sees: the case's prompt, files, setup, and stubs, not its checks, rubrics, criteria, or marks. Each criterion's checks are hashed apart and recorded under `hashes.baselineGrading`. When only a `judge` check changed, or a new criterion is graded by a judge alone, the case's saved baseline replies are graded again with judge calls, as `skill rescore` grades them, and no baseline run is made. `--estimate` says `baseline regrade:`, the result lists the case under `baselineRegraded`, and the text report says `baseline regraded:`. A changed criterion with any other check, such as a `script`, file, or text check, needs the run itself, so the baseline runs again and `baseline rerun:` says so. If the saved replies are gone, the baseline also runs again, and the reason says that too.
