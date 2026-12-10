---
"cyber-agentkit": patch
---

`skill test` puts each skill's `evals/` folder back into a run's plugin copy once the run ends and before its checks run, so a `script` check that calls a helper at `$SKILL_TEST_PLUGIN/skills/<skill>/evals/...` works again. The agent under test still never sees `evals/`, and the placed folders stay out of the copy's `git status`. Checks are decided differently, so outcome baselines recorded before this change run again.
