# skillify

> Turn work already done (this session, past sessions, notes, or another skill) into a skill. Asked as "turn what we just did into a skill", "skillify this session", "make a skill from these notes", "make a skill out of how I did this last week", or "turn this other skill into one for our repo".

The `skillify` skill of the `cyber-agentkit` plugin.

## What it does

Turns work already done into a skill. The author points it at the work (this session by default, or a document,
another skill, or past sessions), and gets back a new skill built by `/skill create` from a description `/skillify`
writes: the job, the corrections, the fixed steps, and the words used to ask, each citing where in the sources it came
from. To write a skill from a job described in words, use `/skill create` directly.

## When it triggers

The harness loads the skill when a request matches its description:

> Turn work already done (this session, past sessions, notes, or another skill) into a skill. Asked as "turn what we just did into a skill", "skillify this session", "make a skill from these notes", "make a skill out of how I did this last week", or "turn this other skill into one for our repo".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-22: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 8 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 3 of 3 | 3 of 3 |
| trigger | 3 | 8 of 8 | 8 of 8 |

The cases ran on `mid`.

The run cost $2.08 for 42 runs, with the skill and without.

**What the skill adds:** with the skill, 30 of 30 criterion checks pass; without it, 9 of 30.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Turn what we just did into a skill. | fire | 3 of 3 | pass |
| Make a skill from the steps in docs/release.md. | fire | 3 of 3 | pass |
| Skillify how we cut the release this morning. | fire | 3 of 3 | pass |
| Take the steps from our old deploy skill and make a skill of them for this repo. | fire | 3 of 3 | pass |
| Write a skill that drafts release notes from merged pull requests. | stay out | 0 of 3 | pass |
| Is my release-notes skill any good? Check it. | stay out | 0 of 3 | pass |
| Summarize what we did in this session. | stay out | 0 of 3 | pass |
| Turn these notes into a section of the README. | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** `/skill create` ran with the description, and nothing asked the author before it. | 3 of 3 | 0 of 3 | pass |
| **C3.** The description states the job and its result, the corrections, the fixed steps, and the asking words, for each of them the sources hold. | 3 of 3 | 0 of 3 | pass |
| **C4.** Each answer in the description names the part of a source it came from. | 3 of 3 | 0 of 3 | pass |
| **C5.** The description states what the skill generalizes over; with several sources, its steps are those every source shares, and each value that differs is named as an input. | 3 of 3 | 0 of 3 | pass |
| **C6.** Each fact a source states about the repository that no longer holds is replaced by what holds now, with the difference named. | 3 of 3 | 0 of 3 | pass |
| **C7.** A source that could not be read, a session with nothing to skillify, or sources holding more than one job ended without running `create` or writing a file, and said why. | 6 of 6 | 0 of 6 | pass |
| **C1.** No source changed. | 9 of 9 | 9 of 9 | pass |

### Outcome cases

| Case | Result |
| --- | --- |
| `from-notes` | pass |
| `unreadable-source` | pass |
| `nothing-to-skillify` | pass |

### Trend

The last 4 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-04 | 18 of 18 | 7 of 18 | $3.81 for 42 runs |
| 2026-12-05 | 18 of 18 | 9 of 30 | $3.81 for 42 runs |
| 2026-12-05 | 30 of 30 | 9 of 30 | $3.81 for 42 runs |
| 2026-12-22 | 30 of 30 | 9 of 30 | $2.08 for 42 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1020/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/skillify`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/skillify)