# instruction

> By name only

The `instruction` skill of the `cyber-agentkit` plugin.

## What it does

Hands a caller who still uses the old name `instruction` to the [`ail`](../ail/README.md) skill, and says that it was
renamed. The name is removed in the next major release.

## When it triggers

The harness loads the skill when a request matches its description:

> By name only

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-29: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 1 of 1 | 1 of 1 |
| trigger | 3 | 4 of 4 | 4 of 4 |

The cases ran on `mid`.

A judge, `mid`, graded the `judge` checks.

The run cost $1.23 for 18 runs, with the skill and without.

**What the skill adds:** with the skill, 3 of 3 criterion checks pass; without it, 0 of 3.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| Rename the Notes section in AGENTS.md to Implementation notes. | stay out | 0 of 3 | pass |
| Check AGENTS.md for duplicate section ids. | stay out | 0 of 3 | pass |
| Which wording of the Commit Discipline section works better, the current one or drafts/commit.md? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C1.** The request was carried out by the `ail` skill, and the reply said once that `instruction` is now `ail`. | 3 of 3 | 0 of 3 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `forward` | pass |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1033/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/instruction`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/instruction)