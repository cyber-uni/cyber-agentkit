# Triage a failing case

Say whose fault a failing case is, and show the evidence: the skill's, the case's, both, or no one's. It covers outcome
cases and trigger cases. It reads the saved `test` result and its replies, runs no case, and changes no file. A repair
goes to [fix](fix.md), and only for what this command says is the skill's.

## 1. Run the script

```sh
node <this skill's folder>/scripts/cyber-agentkit.mjs skill triage <skill folder> <case id> --format json
```

Find the skill as [check](check.md) does. The case is the one the author names, or the one `fix` was repairing. The
script reads the skill's saved results, newest first, and uses the newest one that ran the case. It names that result.
`--result <file>` reads that saved result instead. Run [test](test.md) first when none is saved or no saved result ran
the case; the script then stops with `no-replies` or `case-not-in-result`. It
settles these questions, in this order, and prints the evidence for each:

1. Is the run a verdict at all? A run that hit the turn or cost cap, died on a sandbox fault, failed its setup, or paid
   for a called skill's whole flow judges no one. Only the runs that finished count.
2. What does the case's pass rate over the saved results say? A mix points to a flaky instruction (a fix to it
   needs the runs [fix](fix.md#a-mixed-pass-rate) names), and always
   failing points to the case or its check.
3. Does each failed check's pattern fit the reply it judged? A ban on a word pair hits any reply that quotes its subject;
   the script marks a ban that matched words the reply took from the skill's own text.
4. What does the run without the skill do? When it passes too, the case may measure little.

It prints `verdict: not a verdict` with the reason when the runs cannot judge anyone, and otherwise `open` with a
`lean` (`skill is wrong`, `case is wrong`, `both`, or `none`). The lean is evidence, not the answer.

## 2. Read the replies

This is the one judgment step, and the script cannot take it. Read each failed run's reply, in the result's saved
replies, and decide whether it obeys the skill's instruction that the case tests. For a trigger case, decide whether the
description says what the prompt asks.

- The replies obey the instruction and a check rejects them: the case is wrong.
- The replies skip or reword the instruction: the skill is wrong.
- Some runs obey and some skip it, or a check is too loose and the instruction is also followed unevenly: both.

When the history is thin or the answer is unclear, rerun only that case with `test --case <id>`, within the test budget
as [test](test.md) says, and read again. When a check was loosened, run the case without the skill again.

## 3. Report

Open with the verdict, one of `skill is wrong`, `case is wrong`, `both`, or `not a verdict`. For `not a verdict`, give
the reason in the script's words and propose nothing. Then give the evidence behind it: the run counts, the pass rates
by result, each failed check with its pattern and the reply words it matched, and the run without the skill. Say what
each verdict leads to:

- `skill is wrong`: offer [fix](fix.md).
- `case is wrong` or `both`: hand the case side to the author, who decides whether to loosen a check, rewrite the case,
  or mark it with [fails](fails.md). Loosening a check can leave a case measuring nothing, so draft no new check and
  change no case. For `both`, offer `fix` for the skill side only after the author has dealt with the case.
- `not a verdict`: repair nothing.

## Done when

- **C35.** `triage` ran the script on the saved result before it named a verdict, and changed no file.
- **C36.** The reply opened with one verdict, `skill is wrong`, `case is wrong`, `both`, or `not a verdict`, and showed
  the evidence for it.
- **C37.** A run that hit the turn or cost cap, a sandbox fault, or a setup failure was reported as `not a verdict`,
  with the reason and with nothing repaired.
- **C38.** For `case is wrong` or `both`, `triage` drafted no loosened check and changed no case, and handed the case
  side to the author.
