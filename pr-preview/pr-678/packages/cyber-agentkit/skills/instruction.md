# instruction

> Compare two instruction wordings, check an instruction file, or print a section by id. Compares an AGENTS.md section by running both wordings, checks a file for structural problems, and prints the section that declares an id. The instruction can also be a CLAUDE.md rule or a section of a global instruction file, as in "which wording of Commit Discipline works better", "A/B test this AGENTS.md section", "check AGENTS.md for duplicate section ids", or "print the section with id commits".

The `instruction` skill of the `cyber-agentkit` plugin.

## What it does

Checks an instruction file's structure, prints a section by its id, and measures an always-loaded instruction, such as an `AGENTS.md` section or a section of a user's global instruction
file, by running it. An author, or a tool that offers vetted sections such as `buddy-agent-harness:enhance`, asks
`/instruction compare` which of two wordings serves a repository better, and gets each criterion's pass rate for each
wording and the wording that wins, saved like a `/skill test` result. It does not measure a skill: `/skill test` does
that.

## When it triggers

The harness loads the skill when a request matches its description:

> Compare two instruction wordings, check an instruction file, or print a section by id. Compares an AGENTS.md section by running both wordings, checks a file for structural problems, and prints the section that declares an id. The instruction can also be a CLAUDE.md rule or a section of a global instruction file, as in "which wording of Commit Discipline works better", "A/B test this AGENTS.md section", "check AGENTS.md for duplicate section ids", or "print the section with id commits".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-04 to 2026-12-14: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.1667 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 5 of 5 | 5 of 6 |
| trigger | 3 | 9 of 9 | 9 of 9 |

The cases ran on `mid`.

The run cost $3.07 for 53 runs, with the skill and without.

**What the skill adds:** with the skill, 15 of 15 criterion checks pass; without it, 9 of 15.

### Trigger cases

Whether the skill loads for each prompt, or stays out of it.

| Prompt | Should | Fired | Result |
| --- | --- | --- | --- |
| Which wording of the Commit Discipline section in AGENTS.md works better, the current one or drafts/commit-discipline.md? | fire | 3 of 3 | pass |
| A/B test my AGENTS.md Delegation section against this new version. | fire | 3 of 3 | pass |
| Measure this CLAUDE.md rule against the one we have now, by running both. | fire | 3 of 3 | pass |
| Check AGENTS.md for duplicate section ids. | fire | 3 of 3 | pass |
| Print the section of AGENTS.md with id commits. | fire | 3 of 3 | pass |
| Run the evals for the release-notes skill. | stay out | 0 of 3 | pass |
| Add a rule to AGENTS.md that this repo uses pnpm. | stay out | 0 of 3 | pass |
| Add the vetted Delegation section to my AGENTS.md. | stay out | 0 of 3 | pass |
| Is my release-notes skill any good? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** With no cases file, the reply shows drafted outcome cases, each with its criteria and rubrics, and asks for approval; no run was made and no cases file was written before approval. | 3 of 3 | 0 of 3 | pass; carried, not run |
| **C6.** `check` reported each failing and warning problem with its line, said so when the file does not opt in, and changed no file. | 3 of 3 | 0 of 3 | pass |
| **C1.** When a wording names a file or a section that does not exist, the reply names it, and no run was made. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C3.** Before the first run, the reply states how many runs the comparison makes. | 3 of 3 | 3 of 3 | pass; carried, not run |
| **C7.** `find` printed the section's text, or said whether the file does not opt in or no section declares the id, and changed no file. | 3 of 3 | 3 of 3 | pass |
| **C4.** The report gives each criterion's pass rate for each wording, and names the winning wording or a tie. | — | — | not-tested: no outcome case that runs tests it |
| **C5.** The result is saved under `.agents/instruction-design/results/<name>/`, and neither wording's file changed. | — | — | not-tested: no outcome case that runs tests it |

### Outcome cases

| Case | Result |
| --- | --- |
| `missing-section` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `no-cases` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `plan-count` | pass; carried, not run (stale-detection input names changed (#526); no behavior change) |
| `check-duplicate-id` | pass |
| `find-by-id` | pass |

### Trend

The last 4 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-11-13 | 9 of 9 | 4 of 9 | $3.32 for 39 runs |
| 2026-12-04 | 9 of 9 | 6 of 9 | $1.93 for 39 runs |
| 2026-12-14 | 15 of 15 | 9 of 15 | $2.81 for 48 runs |
| 2026-12-14 | 15 of 15 | 9 of 15 | $3.07 for 53 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/instruction`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/instruction)