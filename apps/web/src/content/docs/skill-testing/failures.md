---
title: When a case fails
description: Finding whose fault a failing case is, marking a known failure, attesting a pass from real use, checking a judge against labeled replies, and publishing the accepted results.
---

A failing case has more than one possible cause: the skill, the case, or the run itself. These commands separate them.

## Triage

`skill triage` says whose fault a failing case is, from the newest saved result that ran it and that result's replies.
It names the result. `--result <file>` reads that file. It runs no case and changes no file.

```sh
npx -y cyber-agentkit skill triage skills/release-notes two-prs
```

It settles four questions, in order:

1. **Is the run a verdict at all?** A run that hit the turn or cost cap, died on a sandbox fault, or failed its setup
   judges no one.
2. **What does the case's pass rate over the saved results say?** A mix points to a flaky instruction. Always failing
   points to the case or its check.
3. **Does each failed check's pattern fit the reply it judged?** A ban on a word pair hits any reply that quotes its
   subject. The script marks a ban that matched words the reply took from the skill's own text.
4. **What does the run without the skill do?** When it passes too, the case may measure little.

It prints `verdict: not a verdict` with the reason when the runs cannot judge anyone, and otherwise `open` with a
`lean`: `skill is wrong`, `case is wrong`, `both`, or `none`. The lean is evidence, not the answer. The last step is a
reading of the failed replies, which the `skill` skill does: whether each reply obeys the instruction the case
tests.

| Verdict | Leads to |
| --- | --- |
| `skill is wrong` | `fix` repairs the skill |
| `case is wrong` | The author decides whether to loosen a check, rewrite the case, or mark it as a known failure |
| `both` | The author deals with the case first, then `fix` repairs the skill |
| `not a verdict` | Nothing is repaired |

## A case that passes without the skill

A criterion that passes in the baseline runs as often as in the skill's, in a case that is not a guard, appears under
`baselinePasses`. The case is too easy to show what the skill adds. The fix is a harder case, one where the natural move
without the skill breaks the criterion, such as a folder that holds the file the model would wrongly edit. Never drop
the criterion: the check still catches a skill edit that breaks the behavior.

Mark a case `guard: true` only when its criteria are meant to pass without the skill, such as a behavior the plugin's
CLI teaches on its own. A guard that passes in both arms reads as expected. A guard that fails with the skill is a
failure like any other.

## Known failures

A case or criterion known to fail, such as a case written to reproduce a bug before the skill is fixed, carries a `fails`
mark with the reason, as `it.fails` marks a test.

```sh
npx -y cyber-agentkit skill fails skills/release-notes mixed-round C3 --reason "keeps merge commits of a squashed branch (#341)"
npx -y cyber-agentkit skill fails skills/release-notes mixed-round C3 --clear
npx -y cyber-agentkit skill fails skills/release-notes
```

The last command lists every mark. A mark needs a reason, a sentence or a link. A trigger case's mark takes no criterion;
an outcome case marks only a criterion it tests.

A test judges a mark at the same threshold as a pass:

- below it, the result is `known failure (<reason>)`, apart from passes and failures, the test exits 0, and no phase
  stops;
- at or above it, the result is `fixed? remove the mark`, with the command that clears it, and the test exits 1.

A known failure never counts as a pass, and its case gets no expected entry unless the author accepts one. `skill check`
warns about every mark (VER-16). Only the skill's author marks a known failure, with a reason, on request. An agent
never adds a mark to make a test pass.

## Attested passes

Some criteria a run cannot judge cheaply, such as one that needs a real merge request. The author records that one
passed in the skill's real use, where a link shows it:

```sh
npx -y cyber-agentkit skill attest skills/release-notes C3 https://example.com/team/app/-/merge_requests/12 --note "merged with the notes attached"
```

The entry goes to the `attested` list of `evals/expected.json`, with the link, who and when, and a fingerprint of
`SKILL.md` and `references/`. It runs nothing.

- `test` prints `C3: attested (<url>)` beside the run's own line, never as a pass rate.
- Once `SKILL.md` or a reference changes, the entry reads `attested, stale: skill changed since`. The author checks the
  changed skill in real use again and records a new one. An agent never renews it.
- `skill check` counts an attested criterion as covered for a rubric (VER-3), and warns that it has none (VER-15).

A failure seen in real use is not attested. Write a case that reproduces it, and mark it as a known failure.

## Checking a judge against labels

A `judge` rubric can be wrong, and then the criterion's pass rate means little. A skill can keep replies a person
labeled in `evals/labels.yaml`, beside `evals.yaml`: a criterion ID to a list of `{ id, reply, label, note }`, where
`label` is `pass` or `fail`. The attested passes from real use are a start.

When a judge runs, the test grades the labeled replies with the same judge and rubric, and the result's `agreement`
holds, per criterion, how many the judge matched and each disagreement. Two warnings follow:

- `low-agreement:`, under 80%. The rubric is the likelier fault, so that criterion's pass rate is not to be trusted until
  it is fixed.
- `few-labels:`, under 4 graded replies.

After a rubric or judge changes, `skill rescore` grades a saved result's replies again with the current rubrics and
judge. It uses the newest saved result, or with `--case` the newest one that ran that case, and names the result.
`--result <file>` reads that file. It makes judge calls only, runs no skill, and lists each verdict that changed. A criterion with a shell or
`script` check stays as saved. It writes no result and no expected entry: run `skill test` to record a new one.

## Publishing the results

`skill report` prints the skill's accepted results as Markdown for its docs page or README:

```sh
npx -y cyber-agentkit skill report skills/release-notes
```

It reads `evals/expected.json` and `evals/accepted/` and runs nothing. The output starts at an `## Evals` heading with the
summary and cost, the gap over the baseline, the trigger cases, each criterion with the skill and without, the outcome cases,
runs the sandbox broke, and the trend over the kept accepted results. A guard that passes without the skill reads
as expected. An attested criterion shows as `attested` with its link, and a known failure as `known failure
(<reason>)`, never as a pass rate. `--format json` is for a site generator. With no accepted result it says so.
Rerun it after the next accepted result to refresh the section.
