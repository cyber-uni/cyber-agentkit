# How a test runs

> What each run starts with, the baseline run, how a run is contained, the models and harnesses a test drives, and the budget a test stays within before it asks.

`skill test <skill folder>` runs the cases on promptfoo at a pinned version, through `npx`, so the first run downloads
it. Each run makes model calls.

```sh
npx -y cyber-agentkit skill test skills/release-notes
```

## What each run starts with

- A fresh copy of the case's files, committed in a git repository with a throwaway identity, so a skill or a `script`
  check can use git. The installed skill is left out of `git status`.
- No user configuration, memory, or user-level skills. Only the skill under test is installed.
- Web tools off. A run stops at 20 turns, or when its cost passes a cap: twice what the case's dearest run cost last
  time, and never under $0.50. A case with no recorded cost gets $0.50. A case's `turnCap` and `costCap` replace those
  for that case.
- A time limit of `timeout` seconds, 300 by default. A run that passes it is killed, with the shells and commands it
  started, and counts as not run.
- One shell command stops after 30 seconds unless the model asks for longer, and after 2 minutes at most. A skill under
  test cannot start a background command.

A run that errors or hits its time or token limit counts as **not run**. It never counts as a pass.

A skill developed in a plugin runs inside a copy of that plugin from the working copy, so it reads the plugin's
references and other skills as an install would, and is called `<plugin>:<skill>`. The copy leaves out each skill's
`evals/` folder, so a run cannot read the checks it is graded on. When the plugin declares `dependencies`, each run
loads the plugins it depends on, from folders passed with `--plugin <folder>` or else from Claude Code's installed
plugins.

## The baseline

Each outcome case also runs without the skill, which is the baseline, or against another version of the skill that
`--baseline <folder>` names. A trigger case runs with the skill only.

A run without the skill never reads the skill, so a case reuses its expected entry's baseline runs while nothing they
depend on has changed: the case, the shared settings, the plugin's files that count for the case, the harness, the
sandbox, and the model and judge. A file of the plugin outside its skills folders counts only when a run without the
skill opened it, or when every run loads it: the manifests (but not the fields only a build reads), what their component
fields name, hooks, agents, commands, MCP and LSP servers, output styles, and `bin/`. Every file counts when `skill test`
cannot tell what a run opened, or when a hook, server, or command runs a plugin file. So a fresh clone with `dist/` not
built reuses a baseline that opened nothing there. A baseline recorded before opened files were is reused only while the
plugin as a whole is unchanged. A rerun for a changed file names it, as in `baseline rerun: <case> — file
GLOSSARY.md changed`. Another skill of the plugin counts with all its files when a run without the skill
called it or opened one of its files, and so does every other skill when `skill test` cannot tell which ones a run
opened, as when a run searched the whole plugin or its tool calls were not recorded. The result lists each case that did, as `baselineReused`, and each case whose
baseline ran again, as `baselineRerun`, with the reason. `--no-baseline` runs the skill alone for a quick rerun. Its result
cannot tell whether a case is too easy without the skill.

## Containment

Each Claude Code run is contained to its folder:

- File tools read and write only the run's folder, its own home, and its own plugin copy.
- Shell commands run in Claude Code's sandbox: bubblewrap and socat on Linux and WSL, Seatbelt on macOS. The sandbox
  hides the home folders and the system temp folder.
- The network is closed except for the hosts the case lists in `network`.
- A setup script and a `script` check are shell the case's author wrote, so each runs in Anthropic's sandbox runtime and
  writes only to the run's own folders.

When the sandbox cannot start, the test stops with `error: sandbox:` and runs nothing outside it. It then offers the
folder-only template, and never takes it on its own. That template runs shell commands, setup scripts, and `script`
checks with no sandbox and with the network open. Each run still gets a fresh folder, an empty home, and file tools
that reach only that folder. Choose it for one test with `--sandbox folder-only`. To make it the repository's default,
write `.agents/references/skill-design.test.sandbox.meta.md` holding
`extends: [cyber-agentkit/skill-design.test.sandbox.folder-only]`, beside a `skill-design.test.sandbox.yaml` of only
the settings to change. A result that went without a sandbox says so, and lists in `wroteOutside` each path outside the
run's folders that a shell command named and changed.

A skill from outside the repository may carry scripts. The test lists each setup script and `script` check with
`warning: untrusted-scripts:`, and runs none of them unless you pass `--trust-scripts`.

### What no run may do

Files and network are not all a command can reach, so some calls are blocked in every run, whatever the case declares:

- **Stopping the machine.** `shutdown`, `reboot`, `poweroff`, `halt`, `shutdown.exe`, the `systemctl` verbs that power
  off, restart, or suspend, and PowerShell's `Stop-Computer` and `Restart-Computer` are refused, also after `sudo`. The
  call exits 126 and says so. The sandbox hides the programs themselves too, so calling one by its path fails; that
  includes `systemctl`, since `shutdown` is often a link to it.
- **Windows programs on WSL.** The sandbox hides the Windows drives and the sockets a Windows program is started through.
  Nothing outside the run changes.

With `--sandbox folder-only` there is no sandbox to hide anything: the commands are still refused by name, and `PATH`
holds no Windows folder, but a call by path reaches the real program. To test a skill that ends in such a call,
[stub the command](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1010/skill-testing/cases/#command-stubs).

`--backend plugin-eval` runs each case itself, so none of this applies to it.

## Models and judges

Each run uses the harness's mid-tier model, such as `sonnet` on Claude Code. `--model` takes a tier (`low`, `mid`,
`top`) or a model ID. A case's own `model` wins over it for that case. The result records the portable tier (`mid` when
none was named), a versioned ID when one was pinned, or `default` on a harness whose tiers are not known, never a
family alias such as `sonnet`.

`judge` checks are graded on the harness the runs drive, by its mid-tier model, and the result records the judge the
same way.
`--judge` changes it, and `--no-judge` runs without one, which reports the criteria whose checks are all `judge` as
not tested. `--model` never changes the judge. When the judge is of the runs' own family, the test warns with
`same-family-judge:`, and the result is that family grading its own work.

A run never moves to a stronger model because a case failed. A rerun on a stronger tier is a diagnosis, started when
the author asks, and its result stands beside the default tier's.

## Harnesses and backends

Runs drive Claude Code by default.

- `--harness codex` runs each case through `codex exec --json`, writing only inside the run's folder. Codex reports no
  cost, and its definition declares no containment, so only Codex's own `workspace-write` sandbox applies. The test
  warns about it. Before the first run the test asks `codex login status` whether a run is logged in, and stops with
  `error: login:` when it is not. A stored Codex login lives in the same folder as your global `AGENTS.md`, so each run
  reads that file when you have one, and the report and the saved result say so (`not isolated:`). To keep it out, set
  `CODEX_API_KEY` or `CODEX_ACCESS_TOKEN`: each run then starts from an empty Codex folder.
- `--harness copilot-cli`, `--harness gemini-cli`, and `--harness qwen-code` run each case through that CLI, from an
  empty config folder. A login stored by the CLI does not reach a run, so set a variable, or the test stops with
  `error: login:`:

  | Harness | One of these variables |
  | --- | --- |
  | Copilot CLI | `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN`, or `COPILOT_PROVIDER_BASE_URL` for your own provider |
  | Gemini CLI | `GEMINI_API_KEY`. A sign-in with a Google account does not reach a run |
  | Qwen Code | `OPENAI_API_KEY`, with `OPENAI_BASE_URL` and `OPENAI_MODEL` for the service you use |

  None of them is contained: a run may write outside its folder, and the test warns about it. The result has no token
  count on Copilot CLI. Only Copilot CLI loads a skill's plugin; the other two get the plugin's skills as project skills,
  without its references.
- Cursor is not driven yet: nobody has verified that its output shows when a skill was used.
- `--backend plugin-eval` runs the cases on Claude Code's own `claude plugin eval` instead of promptfoo. It has no
  custom-code or tool-call graders, so a criterion with a `script`, tool-call, or skill-call check is reported as not
  tested. It runs every case on one plugin
  copy, so a case with stubs is not run (`stubs-unsupported:`) unless you pass `--sequential`. A plugin that declares
  `dependencies` stops it with `error: dependency-unsupported:`. A case with `beside` is not run either
  (`beside-unsupported:`); run it on promptfoo.

## The budget

A full test makes many runs. Before any test starts, estimate it:

```sh
npx -y cyber-agentkit skill test skills/release-notes --estimate --format json
```

The estimate makes no run. It counts the runs the test would make, prices them from the last saved result, and says
whether that is within the test budget. The budget is the `test budget` section of the `skill-design.autonomy`
reference, `$5 or 60 runs` as shipped. Within it, the test starts. Over it, the `skill` skill stops and asks whether to run
it all, run some cases with `--case`, or not run it. A request that names the runs, such as "run the full test", is the
answer for that run.

To change the test budget, run `/skill customize`, or put it under a `## test budget` heading in
`.agents/references/skill-design.autonomy.md`, or in the same path under `~/` for yourself alone, written as
`$5 or 60 runs`.

A usage limit stops a test early. The result is then `incomplete`, no case with a run at the limit gets an expected
entry, and `skill test <folder> --resume` runs only the runs left once the limit resets. A resume works after a test
that saved entries for the cases it finished: it plans each case's baseline as the stopped test did.

### Order

Cases run heaviest category first: corpus and acceptance together, then trigger, unit, and edge. Inside a category, a
load-bearing case (the only scheduled case for a criterion) comes before one that repeats coverage, then a stable
history on this harness and this model, then corpus before acceptance, and fire before skip. A budget stop is a prefix
of that order. `--estimate` prices that prefix.

Cases of the heaviest weight are never sampled. Without `--batches all`, lighter cases that do not fit the budget
run every load-bearing case, then the prefix of the rest that the budget left can pay for. That sample is the prefix of
their own order, not a random sample. The result is partial, and those cases are not written as the expected result. A
budget that covers all the lighter cases runs them all.

### Rounds

Every test runs its cases in rounds, and stops at the first round with a failure, so a broken skill does not pay for the
rest of its suite. A round holds at most four cases, all of one scope and one category, and starts only when the round
before it has ended. Rounds run in this order:

1. The cases that failed in the last saved result.
2. One probe round, when a changed input made two or more scopes stale: one case from each of up to four of them. A fault
   in shared text shows here first.
3. The rest, heaviest category first and grouped by scope.

An unmarked failure stops the test whatever its category, and the command exits 1. The cases that passed are still saved
as expected. The report names what failed, how many rounds ran (`rounds`: `ran` and `of`), and the cases it did not
reach (`notReached`). Fix the failure, then run the same command again: it starts with the case that failed. A known
failure stays out of the pass rate, stops nothing, and exits 0. A mark the runs have outgrown still exits 1 (`fixed?`).

When a failure leaves cases not run, the report's `hint` says how many and what to add. `--keep-going` runs every round
despite failures, for when you want the whole picture at once. In a test split into batches, add `--batches all` too.
The budget still applies.
`--estimate` says how many rounds the runs it prices take, before any failure stops them.

### Batches

A test that is over the budget is split into batches, each within it. `--batch-cost` and `--batch-runs` set another
ceiling for a batch. A batch is made of whole rounds, in their order, and may hold more than one category. The test runs
the first batch, saves the cases of that batch that passed, as `--accept-passing` does,
stops, and prints the line that runs the next one, such as `batch 1 of 4 done`. Run it again and it runs the cases
still stale. `--batches all` runs every batch one after another, and stops at the usage limit or, without
`--keep-going`, at an unmarked failure. The last saved result then holds every case that command ran, or the prefix that
finished when the limit or that failure stops it. Each batch still saves the cases that passed, so a later run runs
only the cases still left.

```sh
npx -y cyber-agentkit skill test skills/release-notes --estimate --batch-runs 30
npx -y cyber-agentkit skill test skills/release-notes --batches all
```

A batch is made of whole cases: the runs of a case, and its baseline runs, are never split between batches. A case
bigger than the ceiling is a batch of its own. `--estimate` lists the batches and prices the prefix this command would
run. `--resume` is needed only for a batch the usage limit cut off partway.

## Comparing two wordings

`instruction compare <A> <B>` has its own run count and budget. It runs each case 5 times with each wording, unless the
cases file sets `runs` or you pass `--runs`. With no `threshold` in the cases file, a criterion passes in a wording when
more than half of the runs meet it, such as 3 of 5.

Before the first run it estimates the runs, the calls to the judge model, and the cost. Judge calls count toward the cost, not the run limit. A run
is priced from the last saved comparison of the same name, or else from the harness's default. A judge call costs much
less than a run: on Claude Code a Sonnet judge call is priced at $0.03, from recorded judge usage, a Haiku one at a third
of that, and any other at five thirds. On another harness a judge call is priced as a run.
Within the budget, the comparison starts. Over it, no run starts, and the command says the estimate, the
budget, and how to go on. `--plan` shows the same without starting.

The budget is $10 or 100 runs for one comparison, whichever comes first. To change it for a repository, add this to
`.agents/references/skill-design.autonomy.md`, or for yourself alone to the same path under `~/`:

```markdown
## compare budget

$20 or 200 runs
```

With no `compare budget`, a `test budget` that you or the repository set applies to comparisons too. A `test budget` that
only a plugin or a skill ships does not. `--budget-cost` and `--budget-runs` each change one limit for one comparison:

```sh
npx -y cyber-agentkit instruction compare AGENTS.md#commits drafts/commits.md --budget-runs 200
```

### How many runs

Choose the run count before you run, and say why, by what the comparison has to show. Within the budget, choose without
asking.

| Runs per case | Use it to | What the result supports |
| --- | --- | --- |
| 1 | check that a new or changed case works | nothing about which wording is better |
| 3 | take a quick look, or answer a clear pass or fail question | "looks better", not "is better" |
| 5, the default | decide between two wordings | a winner |

Report the run count with every result, and name no winner from fewer than 5 runs. When 3 runs are unclear, ask the
same comparison for `--runs 5`, which [adds the 2 missing runs](#adding-runs) to both wordings. Fix that final count before
you run. Adding runs until the result looks right makes luck look like evidence.

The command itself does not enforce this: it names a winner at any run count. `skill test` keeps its 3 runs; add runs only
to the cases whose runs split, with `--case` and `--runs 5`.

## Adding runs

A test or a comparison asked for more runs than the saved ones keeps them and makes only the missing runs, and its
verdict counts them all. Going from 3 runs to 5 costs 2 new runs per case, with and without the skill, or with each
wording. The report says how many runs were reused, from which result, and how many are new, and `--estimate` or
`--plan` counts and prices only the new ones.

Saved runs stand only while the skill or wording, the case, its checks, the harness, the model, and the judge are the
same. When one changed, every run is new and the report names it. A new version of the harness is not a change. A
comparison never adds runs to one wording alone. The judge is compared by the name passed, so pin its model ID when that
matters.

`skill test` takes saved runs from the results on this machine and from the expected entry. `instruction compare` takes
them from the comparisons saved under the same name. A result saved by an earlier version holds nothing to compare with,
so its runs are made again. No case is stale, and no run starts, only because a saved result has few runs.

## Login

Before the first run, the test asks Claude Code whether a run is logged in, which spends nothing. When it is not, the
test stops with `error: login:` and says why. It also stops with `error: plugin-load:` when a plugin a run loads does
not load, so no case is scored on a run that loaded no skill.