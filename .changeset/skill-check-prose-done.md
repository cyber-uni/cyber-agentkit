---
"cyber-agentkit": minor
---

`skill check` grades a missing done condition as a warning, for every skill: it costs `skill test` the criteria it grades, not the skill its working. CRI-1 is now declared `[script, warning]`. A skill with no `## Done when` that states its done condition in prose, in any language, passes CRI-1 when `/skill check` reads it, and CRI-2 warns that the criteria have no `C<n>` IDs, so `skill test` cannot grade them; `fix` restates the prose as items. The check script alone, as in CI, cannot tell prose and reports CRI-1 failed as a warning.
