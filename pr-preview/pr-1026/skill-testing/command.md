# The skill test commands

> Every skill subcommand a test uses, what each writes, the options that change a test, the output, and the exit codes, with the skill that runs them.

Every subcommand runs as `npx -y cyber-agentkit skill <subcommand>`, and from the `skill` skill's bundled launcher.
Each name below links to its CLI page, which lists every argument and option.

## Subcommands

| Subcommand | Does | Writes |
| --- | --- | --- |
| [`test <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-test/) | Runs the stale cases, each beside a run without the skill, and saves the result. `--estimate` makes no run and prints the cost against the budget | The result, and with `--accept` the expected result |
| [`accept <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-accept/) | Writes the entry of each case the newest saved result finished, and names that result. `--case` and `--result` choose which result | `evals/**/expected.json` |
| [`carry <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-carry/) | Carries entries forward to the current inputs for a change that alters no behavior | `evals/**/expected.json` |
| [`rescore <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-rescore/) | Grades a saved result's replies again with the current judge and rubrics, and names that result | No |
| [`triage <folder> <case>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-triage/) | Says whose fault a failing case is, from the newest saved result that ran it | No |
| [`case add`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-case-add/), [`remove`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-case-remove/) | Adds or removes one case, with its files and its `evals.yaml` entry | The skill's `evals/` folder |
| [`case try <folder> <case>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-case-try/) | Runs one case's setup script alone, with no model call | The results folder |
| [`fails <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-fails/) | Lists, adds, or clears known-failure marks | The eval file that lists the case |
| [`attest <folder> <target> <url>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-attest/) | Records that a criterion or case passed in real use | `evals/expected.json` |
| [`report <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-report/) | Prints the accepted results as Markdown or JSON | No |
| [`migrate <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-migrate/) | Plans the move of evals into eval folders; `--write` applies it | With `--write` |
| [`structure <folder>`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/skill-structure/) | Measures how isolated each eval scope is, with no model | No |

`skill check` reads the same eval files without a run, and reports the checks a script decides, such as
[VER-18](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/skill-testing/results/#which-cases-run) for stale cases.

The pages of this section explain them by task:

- [Writing eval cases](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/skill-testing/cases/): `case add`, `case remove`, and `case try`.
- [How a test runs](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/skill-testing/runs/): `test` and its options.
- [Results and the expected result](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/skill-testing/results/): `accept`, `carry`, and `migrate`.
- [When a case fails](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/skill-testing/failures/): `triage`, `fails`, `attest`, `rescore`, and `report`.

## Options of test

| Option | Does |
| --- | --- |
| `--case <id>` | Runs only the named cases. Repeatable |
| `--all` | Chooses every case, including those already current, not only the stale ones |
| `--runs <n>` | Runs each chosen case that many times for this test, [keeping the saved runs](../runs/#adding-runs) |
| `--model <tier or ID>` | Chooses the model each run uses |
| `--judge <tier or ID>`, `--no-judge` | Chooses the judge, or runs without one |
| `--baseline <folder>`, `--no-baseline` | Compares with another version of the skill, or skips the baseline |
| `--compare <folder or revision>` | Runs another version of the skill in the same session and [says which did better](../results/#comparing-two-versions-in-one-session) |
| `--sandbox <template>` | Picks a sandbox template for this test, such as `folder-only` |
| `--harness`, `--backend`, `--sequential` | Picks what drives the runs |
| `--plugin <folder>` | Loads a dependency of the skill's plugin from that folder. Repeatable |
| `--trust-scripts` | Runs the scripts of a skill from outside the repository |
| `--accept` | Writes the expected entry of each case the test finished |
| `--accept-passing` | Writes the expected entry of each case that passed, and none for a case that failed. Cannot be used with `--accept` |
| `--resume` | Runs the runs a usage limit left |
| `--keep-going` | Carries on after a failure instead of stopping at the first round with one. The budget still applies |
| `--estimate` | Makes no run and prints the estimate of the prefix this command would run against the budget, the rounds they take, and the batches a test over it splits into |
| `--budget-cost`, `--budget-runs` | Overrides the budget |
| `--batch-cost`, `--batch-runs` | Overrides the ceiling of each batch, which is the budget by default |
| `--batches all` | Runs every batch of a test split into batches, one after another. It still stops at a failure, without `--keep-going`. The last saved result holds every case that command ran |

## Output

A command prints the fields that answer it. The global `--format` is `toon` (the default), `json`, or `text`. A test
prints one progress line on stderr for each finished run, `[n/total] <case> run <k> (<arm>): <outcome>`, and a
`still running` line when none has finished for 30 seconds.

## Exit codes

| Exit | Means |
| --- | --- |
| 0 | The command answered. For `test`, this includes a planned skip, a `not-tested` criterion, an attested pass, and a known failure |
| 1 | An unmarked case failed, a run errored, a run was a sandbox failure, the usage limit stopped the test, or a `fixed?` mark is still set |
| 2 | A usage error |