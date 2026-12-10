---
"cyber-agentkit": minor
---

`skill test` reuses an outcome case's saved baseline runs when nothing a run without the skill depends on changed: the case's definition, files, setup, and stubs, the shared eval settings, the run count, the plugin without the skill, the harness, the model, and the judge. The result names each reused baseline with `baselineReused`, and the estimate prices the runs it skips. A new `--no-baseline` option runs only the arm with the skill. Its result records `noBaseline: true` and reports no `baseline-passes`, and `--estimate` prices it that way.
