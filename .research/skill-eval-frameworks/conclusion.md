# Conclusion: what `skill test` should take from an overview of 16 eval frameworks

## Last updated

December 2026

## Question

[cyber-agentkit#404](https://github.com/cyber-uni/cyber-agentkit/issues/404): compare `skill test` with the ideas in an
overview of 16 eval frameworks (E1) and say which would make it better.

## Verdict

`skill test` already has the article's Data, Target, Judgment, and Run parts, repeats with a threshold, a no-skill
baseline, saved replies, a cost cap, and a saved result gated on an expected file. Five gaps are worth a change. Five
ideas are rejected.

## Gaps to fix (each filed as its own issue)

| ID | Gap | Article idea | Issue |
| --- | --- | --- | --- |
| G1 | No measure of how often the model judge agrees with a person | The grader needs its own grade (E3) | [#503](https://github.com/cyber-uni/cyber-agentkit/issues/503) |
| G2 | Cost is a dollar total; tokens and time are not recorded, and no figure per passing run | Tokens, latency, cost per success; SkillEvaluator's lift plus token cost (E4, E6) | [#504](https://github.com/cyber-uni/cyber-agentkit/issues/504) |
| G3 | Replies keep the final text only; tool calls are not kept or gradable | Tool choice and path levels (E2) | [#505](https://github.com/cyber-uni/cyber-agentkit/issues/505) |
| G4 | A changed rubric or judge forces a rerun of the skill | Rescore saved outputs without rerunning (E5) | [#506](https://github.com/cyber-uni/cyber-agentkit/issues/506) |
| G5 | `check` does not compare a skill with others for repeated guidance | SkillEvaluator tier two, overlap (E4) | [#507](https://github.com/cyber-uni/cyber-agentkit/issues/507) |

## Rejected, with reasons

- **R1 Seeds.** The Claude and Codex drivers expose no seed or temperature, so a seed cannot be set or recorded.
  Repeats with a threshold are the stability control; the result already records `runs` and `threshold`.
- **R2 Reducers such as majority vote and pass-at-k.** The per-case threshold (k of n) is pass-at-k already.
- **R3 Flaky marks.** A case that passes some runs but not the threshold is already reported with its rate, and
  `moved` shows the rate over time.
- **R4 Conversation-level grading.** A skill case is one request and one run. No skill in this repository asks for a
  multi-turn eval. Reopen when one does.
- **R5 Online scoring of live traffic and an annotation platform.** Out of scope: `skill test` gates a change before
  release, and replacing it with a platform is excluded by the issue.

## Already covered

- Data, target, judgment, run: cases folder, harness drivers, criteria and checks, saved result with `changed` and `moved`.
- Separate factual and style checks: one rubric per criterion ID, so one number hides one disagreement.
- Judge pinning: the result names the judge and warns `same-family-judge:`; a stronger judge is an explicit rerun.
- Skill lift: the baseline arm, `baselinePasses`, and guard cases ([#255](https://github.com/cyber-uni/cyber-agentkit/issues/255)).
- Judge use and case coverage: [#307](https://github.com/cyber-uni/cyber-agentkit/issues/307).
- Static form and safety tier: `skill check` and its security script.

## Confidence

Medium. The article is a survey with no new experiment (E1); the SkillEvaluator claims come from the article, not the
vendor (see `evidence.md`).
