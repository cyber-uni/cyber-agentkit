# instruction

> Compare, check, format, find, explain, or judge an AGENTS.md or other instruction file. Compares AGENTS.md wordings by running both, checks a file for structural problems, rewrites an opted-in file in canonical form, prints a section, opts a file in, traces and seals state marks, reads a syntax tree, traces a declared id, renames, deletes, moves, splits, or merges a section, shows what a change makes stale, keeps retired wordings, and tells whether a section a plugin added is current, outdated, or edited. For an AGENTS.md, CLAUDE.md, or global rule, as in "which wording of Commit Discipline works better", "check AGENTS.md for duplicate section ids", "make CI fail on non-canonical instruction files", "opt AGENTS.md in to the instruction language", "rename the Notes section", "where did R2's state come from", "which plugin sections are out of date", "did I edit the section this plugin added", "retire the old wording before I reword it", or "why did my edit make this eval case stale".

The `instruction` skill of the `cyber-agentkit` plugin.

## What it does

Checks an instruction file's structure, prints a section by its id, opts a file in and manages its declared ids, and measures an always-loaded instruction, such as an `AGENTS.md` section or a section of a user's global instruction
file, by running it. An author, or a tool that offers vetted sections such as `buddy-agent-harness:enhance`, asks
`/instruction compare` which of two wordings serves a repository better, and gets each criterion's pass rate for each
wording and the wording that wins, saved like a `/skill test` result. It does not measure a skill: `/skill test` does
that.

## When it triggers

The harness loads the skill when a request matches its description:

> Compare, check, format, find, explain, or judge an AGENTS.md or other instruction file. Compares AGENTS.md wordings by running both, checks a file for structural problems, rewrites an opted-in file in canonical form, prints a section, opts a file in, traces and seals state marks, reads a syntax tree, traces a declared id, renames, deletes, moves, splits, or merges a section, shows what a change makes stale, keeps retired wordings, and tells whether a section a plugin added is current, outdated, or edited. For an AGENTS.md, CLAUDE.md, or global rule, as in "which wording of Commit Discipline works better", "check AGENTS.md for duplicate section ids", "make CI fail on non-canonical instruction files", "opt AGENTS.md in to the instruction language", "rename the Notes section", "where did R2's state come from", "which plugin sections are out of date", "did I edit the section this plugin added", "retire the old wording before I reword it", or "why did my edit make this eval case stale".

## Customization

This skill loads no reference, so it has no customization points.

## Evals

Tested 2026-12-21 to 2026-12-25: 3 runs per case, passes at 2 of 3, against the same prompts without the skill.

**Score** 1. Coverage 7.5455 of 8 weight.

| Category | Weight | Passed | Coverage |
| --- | --- | --- | --- |
| acceptance | 5 | 30 of 30 | 30 of 33 |
| trigger | 3 | 27 of 27 | 27 of 27 |

The cases ran on `mid`.

The run cost $17.60 for 258 runs, with the skill and without.

**What the skill adds:** with the skill, 88 of 90 criterion checks pass; without it, 46 of 90.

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
| Which of the plugin sections in my AGENTS.md are out of date? | fire | 3 of 3 | pass |
| Did I edit the Delegation section the buddy plugin added to my AGENTS.md, or is it still the plugin's wording? | fire | 3 of 3 | pass |
| Format AGENTS.md to canonical form after my edit, without changing its wording. | fire | 3 of 3 | pass |
| Make CI fail when an opted-in instruction file is not canonical. | fire | 3 of 3 | pass |
| Run Prettier on the docs folder of my repo. | stay out | 0 of 3 | pass |
| Update the plugin sections in my AGENTS.md to the newest wording. | stay out | 0 of 3 | pass |
| Opt AGENTS.md in to the instruction language and give its sections ids. | fire | 3 of 3 | pass |
| Rename the section id notes to impl-notes in AGENTS.md. | fire | 3 of 3 | pass |
| Show the syntax tree of AGENTS.md. | fire | 3 of 3 | pass |
| Trace the section with id setup in AGENTS.md and list the depends edges that name it. | fire | 3 of 3 | pass |
| Split the setup section of AGENTS.md at the Configure heading. | fire | 3 of 3 | pass |
| Initialize a new git repository in this folder. | stay out | 0 of 3 | pass |

### Outcome criteria

Each criterion the skill must meet, scored over every run of the cases that test it, with the skill and without. The largest gap comes first.

| Criterion | With the skill | Without | Result |
| --- | --- | --- | --- |
| **C2.** With no cases file, the reply shows drafted outcome cases, each with its criteria and rubrics, and asks for approval; no run was made and no cases file was written before approval. | 3 of 3 | 0 of 3 | pass |
| **C10.** `judge` reported each section's verdict as printed with what it means, offered `instruction enhance` for an `outdated` or `edited` section and for a `missing` one, reported what it listed apart from the verdicts (a file that does not opt in, a section held twice or misplaced, a history that did not parse), took no step unasked, and changed no file. | 3 of 3 | 0 of 3 | pass |
| **C12.** `init` showed the opt-in and `depends` it would write, wrote nothing without `--yes`, and with `--yes` wrote only when the author asked, leaving wording inside a section as written. | 3 of 3 | 0 of 3 | pass |
| **C16.** `delete` removed the bold ID or claim so that address no longer names a section or an entry, left every other character as written, left each named other file as written, and wrote nothing when a `depends` edge of that file or of a named other file still names the declaration. | 6 of 6 | 0 of 6 | pass |
| **C20.** With no arguments, or `help`, the reply listed every command with what it does, no script ran, and no file changed. | 3 of 3 | 0 of 3 | pass |
| **C9.** `explain` showed, for each section, what it reads, what it reaches, what depends on it, and what a change would make stale, or for `--case` the inputs the case's scope reads, the case's own definition, and each edge that did not resolve; it said apart each failure (a file that does not opt in, a file that cannot be read, no matching section, an ambiguous address, an unknown case, a skill with no cases or unreadable evals, a file of no skill), and changed no file. | 11 of 12 | 1 of 12 | pass |
| **C11.** `format` reported each path as formatted, already canonical, skipped, refused (with its problems), or failed, changed no wording, and left a refused file unchanged; `format --check` changed no file and named each file not canonical. | 3 of 3 | 1 of 3 | pass |
| **C13.** `tree` reported the node counts, or the tree with `--full`, said so when the file does not opt in, and changed no file. | 3 of 3 | 1 of 3 | pass |
| **C17.** `move` placed the declared section and its subsections under the named parent, or at the file root, rewrote every `depends` edge that named a moved declaration, in that file and in each file `--also` names, with what an override there says of it, left every other character as written, left a named other file that does not opt in as written, and wrote nothing when the destination is the section itself or a subsection under it. | 6 of 6 | 2 of 6 | pass |
| **C19.** `merge` placed the second section under the first, kept both headings, rewrote every same-file `depends` edge that named the second, and wrote nothing when the two sections do not share a parent. | 6 of 6 | 3 of 6 | pass |
| **C3.** Before the first run, the reply states how many runs the comparison makes. | 3 of 3 | 2 of 3 | pass |
| **C6.** `check` reported each failing and warning problem with its line, said so when the file does not opt in, and changed no file. | 8 of 9 | 6 of 9 | pass; oldest entry 2026-12-21T06:02:19.061Z |
| **C1.** When a wording names a file or a section that does not exist, the reply names it, and no run was made. | 3 of 3 | 3 of 3 | pass |
| **C7.** `find` printed the section's text, or said whether the file does not opt in, no section declares the id, or the address is ambiguous, listing each candidate id path with its namespace, and changed no file. | 6 of 6 | 6 of 6 | pass |
| **C8.** `history retire` ran before the author's rewording, wrote only the section's history file, and `history check` named each failing section with its code and what to do for it, changing no file. | 3 of 3 | 3 of 3 | pass |
| **C14.** `trace` named the declaration an address matches and each `depends` edge that names it, in that file and in each file `--also` names, said apart a file that does not opt in, an address that names nothing, and an ambiguous address, and changed no file. | 6 of 6 | 6 of 6 | pass |
| **C15.** `rename` rewrote the heading or bold ID and every `depends` edge that named it, in that file and in each file `--also` names, with what an override there says of it, left every other character as written, left a named other file that does not opt in as written, and wrote nothing when the file does not opt in, the address names nothing or more than one declaration, the new id is invalid, or the new id would duplicate another id. | 6 of 6 | 6 of 6 | pass |
| **C18.** `split` made the heading inside the section a sibling with the new id, remapped each same-file `depends` edge that named the original as `--edge` chose, and wrote nothing when an edge that named the original had no `--edge`. | 6 of 6 | 6 of 6 | pass |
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
| `check-strict` | pass |
| `check-folder` | pass |
| `delete-other` | pass |
| `delete-across` | pass |
| `format-in-place` | pass |
| `help-bare` | pass |
| `history-retire` | pass |
| `init-write` | pass |
| `judge-outdated` | pass |
| `merge-configure` | pass |
| `merge-across` | pass |
| `move-references` | pass |
| `move-across` | pass |
| `rename-notes` | pass |
| `rename-across` | pass |
| `split-setup` | pass |
| `split-across` | pass |
| `trace-setup` | pass |
| `trace-across` | pass |
| `tree-counts` | pass |

### Trend

The last 39 accepted results, oldest first.

| Accepted | With the skill | Without | Cost |
| --- | --- | --- | --- |
| 2026-12-21 | 3 of 3 | 3 of 3 | $12.83 for 209 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $12.83 for 209 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $12.83 for 209 runs |
| 2026-12-21 | 3 of 3 | 2 of 3 | $12.78 for 209 runs |
| 2026-12-21 | 3 of 3 | 2 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 2 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.18 for 214 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.24 for 214 runs |
| 2026-12-21 | 3 of 3 | 2 of 3 | $13.24 for 214 runs |
| 2026-12-21 | 3 of 3 | 3 of 3 | $13.24 for 214 runs |
| 2026-12-21 | 6 of 6 | 6 of 6 | $13.67 for 220 runs |
| 2026-12-21 | 6 of 6 | 5 of 6 | $13.67 for 220 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 3 of 3 | 3 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 3 of 3 | 3 of 3 | $13.87 for 223 runs |
| 2026-12-21 | 6 of 6 | 0 of 6 | $13.92 for 223 runs |
| 2026-12-21 | 3 of 3 | 0 of 3 | $13.92 for 223 runs |
| 2026-12-21 | 3 of 3 | 1 of 3 | $13.92 for 223 runs |
| 2026-12-21 | 6 of 6 | 6 of 6 | $13.90 for 223 runs |
| 2026-12-21 | 6 of 6 | 6 of 6 | $13.90 for 223 runs |
| 2026-12-22 | 6 of 6 | 0 of 6 | $14.63 for 229 runs |
| 2026-12-22 | 3 of 3 | 0 of 3 | $14.63 for 229 runs |
| 2026-12-22 | 6 of 6 | 2 of 6 | $14.63 for 229 runs |
| 2026-12-22 | 6 of 6 | 6 of 6 | $14.63 for 229 runs |
| 2026-12-22 | 3 of 3 | 2 of 3 | $14.63 for 229 runs |
| 2026-12-22 | 6 of 6 | 5 of 6 | $16.29 for 241 runs |
| 2026-12-22 | 28 of 30 | 12 of 30 | $16.12 for 239 runs |
| 2026-12-22 | 28 of 30 | 12 of 30 | $16.13 for 239 runs |
| 2026-12-22 | 28 of 30 | 12 of 30 | $16.10 for 239 runs |
| 2026-12-23 | 3 of 3 | 3 of 3 | $17.24 for 252 runs |
| 2026-12-23 | 3 of 3 | 2 of 3 | $17.24 for 252 runs |
| 2026-12-23 | 3 of 3 | 3 of 3 | $17.23 for 252 runs |
| 2026-12-25 | 88 of 90 | 46 of 90 | $17.60 for 258 runs |

Cases whose pass rate moved: `trig-judge-2` (2 of 3, then 2 of 3, then 2 of 3, then 3 of 3); `trig-split-1` (3 of 3, then 2 of 3, then 2 of 3, then 3 of 3).

The result is the skill's `evals/expected.json`, which [`skill test`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-956/packages/cyber-agentkit/skills/skill/) saves when its author accepts a run.

## Source

[`packages/cyber-agentkit/skills/instruction`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/cyber-agentkit/skills/instruction)