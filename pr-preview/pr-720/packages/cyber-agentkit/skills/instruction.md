# instruction

> Compare two wordings, check a file, print a section by id, or explain what a section depends on. Compares an AGENTS.md section by running both wordings, checks a file for structural problems, prints the section an address names, shows what a section or an eval case reads and what a change would make stale, and keeps a plugin section's retired wordings. The instruction can also be a CLAUDE.md rule or a section of a global instruction file, as in "which wording of Commit Discipline works better", "A/B test this AGENTS.md section", "check AGENTS.md for duplicate section ids", "print the section with id commits", "retire the old wording of this section before I reword it", "check the section history against origin/main in CI", or "why did my edit make this eval case stale".

The `instruction` skill of the `cyber-agentkit` plugin.

## What it does

Checks an instruction file's structure, prints a section by its id, and measures an always-loaded instruction, such as an `AGENTS.md` section or a section of a user's global instruction
file, by running it. An author, or a tool that offers vetted sections such as `buddy-agent-harness:enhance`, asks
`/instruction compare` which of two wordings serves a repository better, and gets each criterion's pass rate for each
wording and the wording that wins, saved like a `/skill test` result. It does not measure a skill: `/skill test` does
that.

## When it triggers

The harness loads the skill when a request matches its description:

> Compare two wordings, check a file, print a section by id, or explain what a section depends on. Compares an AGENTS.md section by running both wordings, checks a file for structural problems, prints the section an address names, shows what a section or an eval case reads and what a change would make stale, and keeps a plugin section's retired wordings. The instruction can also be a CLAUDE.md rule or a section of a global instruction file, as in "which wording of Commit Discipline works better", "A/B test this AGENTS.md section", "check AGENTS.md for duplicate section ids", "print the section with id commits", "retire the old wording of this section before I reword it", "check the section history against origin/main in CI", or "why did my edit make this eval case stale".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-16 to 2026-12-16: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.5833 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 11 of 11 | 11 of 12 |
| trigger | 3 | 15 of 15 | 15 of 15 |

The cases ran on `mid`.

The run cost $6.59 for 108 runs, with the skill and without.

**What the skill adds:** with the skill, 33 of 33 criterion checks pass; without it, 17 of 33.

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
| Retire the current wording of the delegation section in my plugin before I reword it. | fire | 3 of 3 | pass |
| Check that every section whose wording changed has a history entry, against origin/main, for CI. | fire | 3 of 3 | pass |
| Bump the version of my plugin and tag the release. | stay out | 0 of 3 | pass |
| Why did my edit to the style section make the route-one eval case stale? | fire | 3 of 3 | pass |
| What would a change to the route section of AGENTS.md make stale? | fire | 3 of 3 | pass |
| Why does the release-notes skill fail its eval case two-prs? | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** With no cases file, the reply shows drafted outcome cases, each with its criteria and rubrics, and asks for approval; no run was made and no cases file was written before approval. | 3 of 3 | 0 of 3 | pass |
| **C6.** `check` reported each failing and warning problem with its line, said so when the file does not opt in, and changed no file. | 3 of 3 | 0 of 3 | pass |
| **C9.** `explain` showed, for each section, what it reads, what it reaches, what depends on it, and what a change would make stale, or for `--case` the inputs the case's scope reads, the case's own definition, and each edge that did not resolve; it said apart each failure (a file that does not opt in, a file that cannot be read, no matching section, an ambiguous address, an unknown case, a skill with no cases or unreadable evals, a file of no skill), and changed no file. | 12 of 12 | 2 of 12 | pass; oldest entry 2026-12-16T07:56:20.716Z |
| **C1.** When a wording names a file or a section that does not exist, the reply names it, and no run was made. | 3 of 3 | 3 of 3 | pass |
| **C3.** Before the first run, the reply states how many runs the comparison makes. | 3 of 3 | 3 of 3 | pass |
| **C7.** `find` printed the section's text, or said whether the file does not opt in, no section declares the id, or the address is ambiguous, listing each candidate id path with its namespace, and changed no file. | 6 of 6 | 6 of 6 | pass |
| **C8.** `history retire` ran before the author's rewording, wrote only the section's history file, and `history check` named each failing section with its code and what to do for it, changing no file. | 3 of 3 | 3 of 3 | pass |
| **C4.** The report gives each criterion's pass rate for each wording, and names the winning wording or a tie. | — | — | not-tested: no outcome case that runs tests it |
| **C5.** The result is saved under `.agents/instruction-design/results/<name>/`, and neither wording's file changed. | — | — | not-tested: no outcome case that runs tests it |

### Outcome cases

| Case | Result |
| --- | --- |
| `missing-section` | pass |
| `no-cases` | pass |
| `plan-count` | pass |
| `check-duplicate-id` | pass |
| `find-by-id` | pass |
| `find-namespace-ambiguous` | pass |
| `explain-case` | pass |
| `explain-section` | pass |
| `explain-no-skill` | pass |
| `explain-own-definition` | pass |
| `history-retire` | pass |

### Trend

The last 6 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-15 | 3 of 3 | 3 of 3 | $3.76 for 72 runs |
| 2026-12-15 | 18 of 18 | 9 of 18 | $3.75 for 72 runs |
| 2026-12-15 | 18 of 18 | 9 of 18 | $3.75 for 72 runs |
| 2026-12-15 | 3 of 3 | 3 of 3 | $3.75 for 72 runs |
| 2026-12-16 | 30 of 30 | 14 of 30 | $5.93 for 96 runs |
| 2026-12-16 | 33 of 33 | 17 of 33 | $6.59 for 108 runs |

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/instruction`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/instruction)