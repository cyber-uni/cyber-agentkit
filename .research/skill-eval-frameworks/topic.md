# Topic: skill test against 16 eval frameworks

Compares the `skill test` command (references `test.md` and the Verification aspect, source under
`packages/cyber-agentkit/src/skill-design`) with the article in E1. The article's frame is four parts; each row says
what `skill test` does today.

## Four-part frame

| Part | `skill test` today |
| --- | --- |
| Data | Trigger cases and outcome cases per skill, `evals.yaml` per skill, drafted by `skill case add` |
| Target | One skill run in a harness through a promptfoo-based driver, with and without the skill |
| Judgment | Script checks, read checks, and a model judge on a rubric per criterion ID |
| Run | One result with pass rates, baseline, `changed` against `expected.json`, `moved` over time, replies file |

## Levels of grading

| Level | Graded today? | Failure it would catch that is missed now |
| --- | --- | --- |
| Final answer | Yes, rubric per criterion | none |
| Single step / tool choice | Only "did the skill fire" for trigger cases; the driver reads tool calls to enforce containment but does not keep them in the replies | A run that reaches the right answer by ignoring the skill's script, or that calls a forbidden tool (G3) |
| Whole path | No | Wasted steps, steps out of order (G3) |
| Conversation | No | None found for single-request skills (R4) |
| Cost, latency, tokens per success | Cost total per arm, cost cap per run; no tokens, no time per run, no per-success figure | A skill that lifts the pass rate but doubles the tokens (G2) |

## Grader under test

The judge is named in the result and a same-family warning exists. Nothing measures agreement with a person (G1).
The `attest` command records passes a person saw in real use, so a human-labeled set has a natural home.

## SkillEvaluator's three tiers

| Tier | In the article | cyber-agentkit |
| --- | --- | --- |
| 1 Static form, safety, loading | Rules and scanners | `skill check` (criteria, security, verification scripts) |
| 2 Overlap with other skills | Repeated guidance wastes context | Nothing (G5) |
| 3 Sandboxed with/without runs | Skill lift plus token cost | Baseline arm gives lift; token cost missing (G2) |

## Repeats, seeds, transcripts

- Repeats: `runs` per case (default 3) and a `threshold`. Matches the article's repeats plus a pass rule.
- Seeds: not controllable on the drivers (R1).
- Transcripts: the replies file keeps each run's final reply and per-criterion verdicts, the 5 most recent results are
  kept, and nothing is cached. The article wants full transcripts and rescoring of saved outputs (G3, G4).

## Frameworks with no idea to take

OpenAI Evals (retiring), HELM (coverage checklist only), lm-evaluation-harness (benchmark comparability), Ragas and
TruLens (retrieval metrics; skills do not retrieve), Evidently (tabular), Braintrust, MLflow, Langfuse, LangSmith,
Phoenix (hosted or server platforms; online scoring is R5). Promptfoo, Inspect, DeepEval, and Pydantic Evals were
weighed in `skill-evals`; Pydantic's span-based trajectory checks are the model for G3.
