---
"cyber-agentkit": minor
---

`skill check` grades a missing done condition by what it costs. A skill with no `## Done when` that states its done condition in a sentence ("The session is done when ...") passes CRI-1, and CRI-2 warns that the criteria have no `C<n>` IDs, so `skill test` cannot grade them; `fix` restates the sentence as items. A skill with no done condition at all still fails CRI-1 as critical in the repository being worked on, and for any skill with eval cases, but only as a warning on someone else's skill: one outside the repository root, or under `node_modules`. `skill check` tells each aspect's check script whose skill it is with `--owner own|theirs`, and a check script may report `severity: "warning"` to lower a critical check for that skill.
