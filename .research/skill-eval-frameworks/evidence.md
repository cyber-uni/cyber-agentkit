# Evidence: skill test against 16 eval frameworks

| ID | Claim | Source | Confidence |
| --- | --- | --- | --- |
| E1 | Article by Sergii Makarevych, 2026-11-21: an eval is data, target, judgment, run; 16 frameworks; no new experiment run | https://x.com/sermakarevich/status/2124210425331921148 (text read through https://api.fxtwitter.com/sermakarevich/status/2124210425331921148; x.com itself returned 402) | High |
| E2 | Seven grading levels: final answer, step, tool choice, path, conversation, retrieval vs generation, cost/latency/tokens per success. Pydantic Evals checks trajectories deterministically from spans | same | High |
| E3 | "The grader is part of the system you must test"; collect a small human-labeled set and test every judge against it; re-score history when the judge changes | same | High |
| E4 | SkillEvaluator, three tiers (static, overlap, live with/without trials reporting skill lift plus token cost); experimental, claimed 500+ static rules. The article does not name NVIDIA; the issue does | same | Medium (vendor claims, tail of references only summarized) |
| E5 | Rescore means grading saved outputs again with a new scorer without rerunning the model | same (glossary) | High |
| E6 | Repeats, reducers, seeds, flaky marks defined; lm-evaluation-harness reports seed plus repeats with the score | same | High |
| E7 | `skill test` today: runs/threshold, baseline, cost total and cap, replies file with final reply and per-criterion verdicts, no tokens, no tool calls kept | `packages/cyber-agentkit/skills/skill/references/test.md`, `packages/cyber-agentkit/src/skill-design/test-result.ts` (`Reply` type) | High |
