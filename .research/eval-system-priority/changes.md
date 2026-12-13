# Eval system priority Changes

## 2026-12-13

- Changed: First draft of the topic, conclusion, and evidence, written only under `/tmp/research-eval-system-priority/`.
- Why: Draft-mode investigation of how other eval runners order, weigh, score, gate, sample, and treat flaky cases, compared with the settled plan. The cyber-agentkit research root has no `_sources/` registry, and this pass did not write there.
- Material conclusion change: yes
- Trigger: E01–E15, from promptfoo, Claude plugin evals, Inspect, optstop, Anthropic's agent-eval article, Braintrust, Bazel, pytest, and the OpenAI Evals API deprecation notice, fetched 2026-12-13.

## 2026-12-13

- Changed: Corrected the comparison with `skill test`. Repeating a case is already `runs` and `threshold`. A known failure the runs have outgrown already exits 1 (`fixed?`).
- Why: The draft treated both as absent. They are current behavior, checked against the skill-test docs and the known-failure exit rule.
- Material conclusion change: yes
- Trigger: review of the draft before saving it.
