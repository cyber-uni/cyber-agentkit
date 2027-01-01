# Results and the expected result

> What a saved result holds, which cases a test runs, how an accepted result becomes the committed expected result, and how to carry or migrate entries without a run.

A test keeps two kinds of file. The **result** of a run stays on the machine that ran it. The **expected result** is
committed with the skill, so a team compares with the same record.

## What a result holds

The result goes to `.agents/skill-design/results/<skill name>/latest.json` at the repository root, or under `~/` when
the skill is outside a repository. The previous `latest.json` moves beside it as `<its at>.json`. Each save keeps
`latest.json` and the 5 most recent past results. The results folder holds a `.gitignore` containing `*`.

A result carries the model and judge, the run count and threshold, and:

| Field | Holds |
| --- | --- |
| `trigger`, `cases` | Each case with its status and its `passed` out of `ran` |
| `criteria` | Each criterion's status, pass rate, baseline rate, and failures |
| `notRun` | A case or run that did not count, as `skipped` (planned) or `failed` (a run that errored), with the reason |
| `sandboxFailures` | A run the test sandbox broke. It counts toward no pass rate |
| `blocked` | What a run tried and its containment refused: a `read`, `write`, or `network` target |
| `baselinePasses` | A criterion that passes without the skill as often as with it, in a case that is not a guard |
| `changed`, `moved` | Cases that went between pass and fail since the expected result, and cases whose pass rate differs across the kept accepted results |
| `comparison` | Whether the skill improved, worsened, or is inconclusive against the result it is compared with |
| `incomplete` | The usage limit stopped the test |
| `replies` | The file, beside the result, holding the reply of every run, passed or failed, with its tool calls |

A criterion has a `status` of `pass`, `fail`, `known-failure`, `not-run`, or `not-tested`. A `not-tested` criterion
has a reason, such as no rubric or a judge it ran without. A case is `not-run` when it did not run.

A sandbox failure is not the skill's failure, so a test reports it before any pass rate and offers no fix for it. A
case with a sandbox failure gets no expected entry, and `skill accept` saves it once you have seen it.

## Improved, worsened, or inconclusive

A case that passes 2 of 3 runs before an edit and 1 of 3 after may have changed by chance alone. So a test decides over the
whole suite whether the skill changed. It counts the cases whose pass rate went up and those whose pass rate went
down since the result it compares with, and applies an exact two-sided sign test:

```text
verdict against the expected result, on claude-sonnet-5-6: improved (8 better, 1 worse, of 14 cases compared; two-sided sign test, p = 0.0391)
```

- A p below 0.05 is `improved` or `worsened`. Anything else is `inconclusive`.
- No verdict is possible until at least 6 cases differ, and the line says so when fewer do.
- Each model has a verdict of its own. A case that ran on another model before, or that was itself edited, counts in
  none, and the report names it.

A case listed under `moved` has `inconclusive: true` when its own runs are too few to show a change. Three runs never
are enough: 3 of 3 falling to 0 of 3 has a p of 0.1.

The verdict changes neither which cases pass nor the exit code.

## The score

`skill test` and `skill report` show one weighted score for the result, a line per category, and coverage. The score
is the weighted mean of the category pass rates, over the categories that have a verdict. A case passes when it meets
the result's threshold. Coverage is the share of each category, and of the weight, that has a verdict.

The saved result does not store the score. It is computed when the report is shown, from that result's verdicts and
the categories and weights in `evals.yaml` now, so changing either does not take a new run. The score is for the one
result, which names its harness and model. How a case gets its category, and the shipped weights, are in
[Categories and the score](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1018/skill-testing/cases/#categories-and-the-score).

## Comparing two versions in one session

A model may answer differently from one day to another, and a comparison with a result saved earlier reads that as a
change of the skill. To compare without it, run both versions in one session:

```sh
npx -y cyber-agentkit skill test skills/release-notes --all --compare main --estimate
npx -y cyber-agentkit skill test skills/release-notes --all --compare main
```

`--compare` takes a git revision, read from the skill's own folder, or a folder holding the other version's `SKILL.md`.
Both versions run the same cases on the same model, trigger cases included, with their runs mixed in time. The verdict
then says `against the skill at main (1a2b3c4d5)`, and each case that differs is listed with both rates.

- It makes about twice the runs, and the estimate counts them all. Add `--batches all` when that is over the budget, so
  one verdict covers every batch.
- It replaces the run without the skill, so the entries it writes hold no baseline, and the next test of those cases
  that needs one runs it.
- Only the skill's own folder differs. The plugin's other files are the working copy's in both.
- A failed case does not stop the later rounds, and no saved run is reused.

## Comparing models

Test a skill on a second model to choose one for it, or to see whether the skill needs adjusting:

```sh
npx -y cyber-agentkit skill test skills/release-notes --all --keep-going --model low
```

When two models ran the same case, `skill test` and `skill report` show what each made of it, side by side:

```text
score on claude-haiku-5-5 (this run): 0.375, 6 of 7 cases pass, coverage 8 of 8 weight
score on claude-sonnet-5-6: 1, 7 of 7 cases pass, coverage 8 of 8 weight
by model two-prs: claude-haiku-5-5 fail 0 of 3 | claude-sonnet-5-6 pass 3 of 3
```

Each score stands on its own. There is no combined score, pass, or verdict across models. A result recorded on an
earlier version of the skill is marked `earlier version`. The JSON report holds the same under `models`.

`expected.json` keeps the entry of each model, named by the model ID that ran when the harness reports one. The entry in
`entries` leads: it decides whether the case is stale, so a test on another model makes no case stale. Those of the
other models are in `otherModels`. A run is compared with its own model's entries, and reuses only its own model's
baseline. Accepting a result makes its model's entries the leading ones and keeps the others. A file from before, with
one entry per case, is read as the entries of the model it names.

## Which cases run

With no `--case` and no `--all`, a test runs only the stale cases:

- a case with no entry in the expected result;
- a case whose own definition changed since its entry was recorded: its files, setup script, and the rubrics it tests;
- a case whose scope has an input that changed.

A scope's inputs come from the skill. An instructions file's scope reads that file, each file it links or names, each
reference it loads by name, its eval folder, and the sections of `SKILL.md` every part reads. The root scope reads the whole
`SKILL.md` body and what it reaches. The trigger scope reads the description and the descriptions of the plugin's other skills.
Whitespace and line wrapping are no change.

### What a changed input is

An input is compared by a hash of its text. These are left out of it, so a change to them alone keeps a passing case
current:

- A [state](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1018/instruction-language/syntax/#states) after a bold label, or on its own line under a heading.
  A case that failed does go stale for it, since the new state may be the fix. The report lists the states that changed
  since a passing case ran.
- The `from`, `seal`, and `plugin` keys of an `ail` comment.
- Every `<tool>.<key>` in an `ail` comment, such as `sdd.grade`. The language keeps a tool's key and does not read it.
- The declarations of short keys. What a key stands for counts where a `depends` uses it.
- Whitespace and line wrapping.

Everything else in the input counts, including:

- the other keys of an `ail` comment, such as `depends`;
- a comment without the `ail` tag;
- a bold ID, so renumbering a rule counts;
- anything in a code block or inline code. A state or a comment written there is an example the text teaches, so
  changing it makes the case stale.

A skill that tells its reader to act on a tool's key in its own comments does not go stale when that key changes. Write
what the reader acts on in the text.

The files a case owns (its `files` folder, setup script, stubs, and `beside` copies) are hashed as written, with only
whitespace and line wrapping left out.

A [`seal`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1018/instruction-language/syntax/#states) covers something else: the text its owner confirmed. A
statement's seal covers its state and words, and leaves out the bold ID and each comment on a line of its own. It guards
a `<tool>.<key>` only when its value names that key.

A change to built scripts, the harness, or the Verification implementation selects no case, and the test reports it as
`notSelecting`. When every case is current, nothing runs and the reply says so.

- `--case <id>` runs the named cases, repeatable. The result is marked partial and is compared with those entries only.
- `--all` runs every case.
- `--runs <n>` runs the chosen cases that many times, for one test. A skill that keeps the default pass mark, no
  `threshold` or 2 of 3, passes on more than half of them, so 3 of 5. A stricter mark of its own keeps its share, rounded
  up. A case with fewer saved runs keeps them, as [Adding runs](../runs/#adding-runs) says.

`skill check` warns about every stale case without a run (VER-18), naming the scope and the input that changed. That is how a
change shows its reach before a test starts. A case marked [`effects: outside`](../cases/) is never run, so it is never
stale and never warned about. The test names it as skipped.

## The expected result

Each scope keeps its expected result in its own file: `evals/<name>/expected.json` for an eval folder's cases, and
`evals/expected.json` for the trigger and root cases, which also holds the attested passes. A file holds one entry per
case, keyed by its ID, or one per model when you tested a case on several. An entry has the case's status, each criterion it tests, its model, its cost, when it was recorded, and
hashes of its definition and its scope's inputs.

An entry is written without an accept in two situations:

- a case with no entry on the model it ran on, whose runs pass;
- a stale case with an entry, when every run finished, none was a sandbox failure, the case passed, and each criterion
  passed in at least the share of runs its entry records.

Any other case keeps its entry until you accept a new one, such as a case that went from pass to fail, or a
criterion that dropped while still over the threshold. A case with no entry that did not pass gets none, and the test
lists it as `notSavedAsExpected` with why.

To keep a result:

```sh
npx -y cyber-agentkit skill accept skills/release-notes
```

`skill accept` writes the entry of each case the newest saved result finished, with no run and no cost, and names that
result. `--case <id>` reads the newest saved result that ran that case and writes its entry only. `--result <file>`
reads that file. `skill test --accept`
runs the test and then does the same. Either leaves every other entry as it was, so a run of some cases updates those
cases only. A case that failed with no entry yet gets none, unless you pass `--allow-failing` to keep that failing
result. `skill test --accept-passing` writes the entry of the cases that passed only, and leaves the entry of a case
that failed as it was, so a failing run keeps every case that passed and a plain rerun runs the failures. When an accept replaces or drops an entry, the old scope file moves to `accepted/<its at>.json` beside it
first, and the 3 newest stay. `moved` compares across them.

## Carrying entries forward

A change that alters no behavior, such as a typo fix, would make cases stale for no reason. Carry their entries to the
current inputs instead of running them:

```sh
npx -y cyber-agentkit skill carry skills/release-notes --scope root --reason "typo fix in references/check.md"
```

A carried entry takes the current hashes, keeps its result and the date it was recorded, and is marked `carried` with
the reason. A later test lists each one under `comparedCarried`, and `skill check` warns about it (VER-19). It is never
a pass from a run. Carry only a change you know alters no behavior.

## Migrating to eval folders

A skill whose evals are one list runs every case after any edit. `skill migrate` splits them into scopes without a
run. It prints a plan and writes nothing without `--write`:

- the ID each trigger case gets, with `--id <from>=<id>` to pick another;
- the cases each eval folder takes, and those that stay at the root;
- per scope, the entries carried, those already behind, and the cases with no entry.

A carried entry reads `carried by migration` with the date it was recorded. The next test runs only the cases with no
entry or already behind.

## Exit codes

`skill test` exits 1 on an unmarked failure in any category, on an incomplete result, and
on a harness failure: a run that errored, a sandbox failure even when the other runs pass, or no finished run though
the plan had some. A planned skip, a `not-tested` criterion, an attested pass, and a known failure exit 0. None of them counts as a pass. A mark the runs have outgrown still exits 1
(`fixed?`).