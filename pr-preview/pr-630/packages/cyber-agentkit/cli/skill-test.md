# cyber-agentkit skill test

> Run a skill's evals (evals/evals.yaml, and evals/<name>/evals.yaml for each instructions file's scope) on promptfoo or `claude plugin eval`, several runs per case, each in a fresh folder, beside a run without the skill, and save the result. With no --case or --all, only the stale cases run: those with no expected entry, or whose own definition or a scope input changed since their entry was recorded; the report names, per scope, what changed. When the test is over the budget (`--budget-cost`, `--budget-runs`, or `skill-design.autonomy` `## test budget`), it splits into batches of whole cases within the ceiling (`--batch-cost`, `--batch-runs`), runs the first, saves the cases that passed, and prints the line for the next; `--batches all` runs them all. Makes model calls. Exits 1 when a case or criterion fails, a run errors or is a sandbox failure, or the usage limit stops the test; a case the plan skips, such as one with an outside effect, is no failure.

Run a skill's evals (evals/evals.yaml, and evals/<name>/evals.yaml for each instructions file's scope) on promptfoo or `claude plugin eval`, several runs per case, each in a fresh folder, beside a run without the skill, and save the result. With no --case or --all, only the stale cases run: those with no expected entry, or whose own definition or a scope input changed since their entry was recorded; the report names, per scope, what changed. When the test is over the budget (`--budget-cost`, `--budget-runs`, or `skill-design.autonomy` `## test budget`), it splits into batches of whole cases within the ceiling (`--batch-cost`, `--batch-runs`), runs the first, saves the cases that passed, and prints the line for the next; `--batches all` runs them all. Makes model calls. Exits 1 when a case or criterion fails, a run errors or is a sandbox failure, or the usage limit stops the test; a case the plan skips, such as one with an outside effect, is no failure.

## Synopsis

```text
cyber-agentkit skill test <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md and evals/. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--harness` | string | no | The harness each run drives: claude-code or codex. Defaults to claude-code. |
| `--sandbox` | string | no | The sandbox template each run takes: the name of a `skill-design.test.sandbox.<template>` reference, such as `folder-only`, which runs shell commands, setup scripts, and `script` checks without a sandbox for a machine that cannot run one, or `default` (`claude-code`). Without it, the runs take what `skill-design.test.sandbox` holds in the managed, repo, or user tier, else the plugin's, which extends `claude-code`. |
| `--backend` | string | no | What runs the cases: `promptfoo` (the default), or `plugin-eval` for Claude Code's own `claude plugin eval`, which drives claude-code only and cannot run `script` checks. |
| `--sequential` | boolean | no | Run one run at a time. On promptfoo that is concurrency 1. On plugin-eval, which runs every case of a call on one plugin copy, it makes one `claude plugin eval` call per stub set, one after another, so a case can stub a skill it calls (`stubs`); without it plugin-eval does not run those cases. Inside a call the cases keep the normal concurrency. |
| `--model` | string | no | The model each run uses: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known. A case's own `model` in evals.yaml wins over it. The judge keeps --judge. |
| `--judge` | string | no | The model that decides `judge` rubrics, on the harness the runs drive: a tier (`low`, `mid`, `top`) or a model ID. Defaults to the harness's mid-tier model, or its own default when its tiers are not known. |
| `--no-judge` | boolean | no | Run without a judge: the criteria whose checks are all `judge` are reported as not tested. |
| `--baseline` | string | no | Another version of the skill to compare with, instead of a run without the skill. |
| `--no-baseline` | boolean | no | Run only the arm with the skill, as for a quick rerun after a fix: no case runs without the skill, the result records that it has no baseline, and it reports no `baseline-passes`. `--estimate` prices it that way. Without it, a case whose expected entry holds baseline runs recorded against the same case definition, shared settings, plugin without the skill, harness, model, and judge reuses them instead of running its baseline again, at any run count: with more runs than the entry records it makes only the rest. The report names the result they come from, and how many runs it reused and added. |
| `--plugin` | string[] | no | A plugin folder to load a dependency from, instead of the installed one: when the skill's plugin declares `dependencies`, each run loads them, and theirs, from these folders or else from Claude Code's installed plugins. Repeat it for more. |
| `--root` | string | no | The repository root the result is saved under. Defaults to the nearest folder holding `.git`. |
| `--case` | string[] | no | Run only the case with this ID: a case's own `id`, or `trigger-<n>` for the nth trigger case when it has none; repeat it for more. The result is marked partial and is compared with those cases' expected entries only; accepting it writes theirs only. |
| `--all` | boolean | no | Run every case, not only the stale ones. Without it or --case, a case whose expected entry is current with its definition and its scope's inputs does not run. |
| `--trust-scripts` | boolean | no | Run the setup scripts and `script` checks of a skill whose folder is outside the repository (`--root`, else the one holding the current directory). Without it, test lists them and reports the cases that need them as not run. Read them first: they run on this machine, contained to each run's folder with no network. |
| `--resume` | boolean | no | Run only the runs the last result left when the usage limit stopped it, with the options that run had, and merge them into it. Refused when the last result is not incomplete, or when the skill or its eval cases changed since; takes no --case, --all, --model, --judge, --no-judge, --baseline, --no-baseline, --harness, --backend, or --sequential. |
| `--accept` | boolean | no | After the run, also write the entry of each case it finished to the skill's `evals/expected.json`, the expected result that later runs compare with, leaving every other case's entry as it was. A case whose runs had sandbox failures is held back: accept it with `skill accept` once you have seen it. A case with no entry yet that failed gets none: keep its failing result only with `skill accept --allow-failing`. A case with a run at the usage limit gets no entry. |
| `--accept-passing` | boolean | no | Like --accept, but write an entry only for each finished case that passed, leaving a failing case's entry as it was, or absent. A stopped or failing test then keeps every case that passed, and a plain rerun runs only the failures and the cases left. A case whose runs had sandbox failures is held back, and one with a run at the usage limit gets no entry, as with --accept. Cannot be used with --accept. |
| `--batch-cost` | number | no | The most one batch costs, in US dollars, when a test over its budget is split into batches. Defaults to the budget, as --budget-cost or `skill-design.autonomy` sets it. |
| `--batch-runs` | number | no | The most runs one batch makes, when a test over its budget is split into batches. Defaults to the budget, as --budget-runs or `skill-design.autonomy` sets it. |
| `--batches` | string | no | With `all`, run every batch of a test split into batches, one after another, stopping at the usage limit. Without it only the first batch runs: it saves the cases that passed, and prints the line that runs the next batch. |
| `--runs` | number | no | Run each case this many times, for this test only, instead of the skill's own count (`runs` in evals/evals.yaml, 3 by default). The threshold keeps its share of the runs, rounded up, so 2 of 3 becomes 4 of 6. Name the cases with --case to run only them more times. The result and the expected entries it writes record the count, and --estimate counts the runs it plans. Takes no --resume; a resume runs with the count its test had. |
| `--estimate` | boolean | no | Make no run: print how many runs the test plans (the stale cases only, unless --case or --all), its estimated cost (from the last saved result, else the default per-run cost), whether that is within the budget, and the `Test budget:` line to report. The budget is the one `skill-design.autonomy` sets under `## test budget`, unless --budget-cost or --budget-runs gives one. |
| `--budget-cost` | number | no | The budget --estimate holds the cost to, in US dollars, instead of the one skill-design.autonomy sets. Defaults to 5 when neither sets one. |
| `--budget-runs` | number | no | The budget --estimate holds the run count to when no cost is known, instead of the one skill-design.autonomy sets. Defaults to 60 when neither sets one. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).