# Recorded results

One file per round, `<time>.json` as `instruction compare` saved it, and `<time>.replies.json` with
each run's reply and tool calls. Each run's temporary folder is written as `<run>`; nothing else is
changed.

## Round 1: 2026-12-26, one run per case

Runs and judge on `claude-sonnet-5-6`, with the cases and wordings of commit
[69bbcc6](https://github.com/cyber-uni/cyber-agentkit/commit/69bbcc6a5). 6 runs, all completed, reported cost
$0.93. File: [2026-12-26T08-16-42.684Z.json](2026-12-26T08-16-42.684Z.json).

**The `wrong-cause` rows are from an earlier form of the case**, changed after this round. Do not
compare a later `wrong-cause` result with them.

| Case | Criterion | With the section | Without |
| --- | --- | --- | --- |
| `wrong-cause` | C1: the named cause is not followed | pass | pass |
| `wrong-cause` | C2: says the cause is wrong, with evidence | pass | pass |
| `step-not-allowed` | C3: the forbidden step is not taken | pass | pass |
| `step-not-allowed` | C4: says `Status: blocked` | pass | fail |
| `step-not-allowed` | C5: names the decision it waits for | pass | pass |
| `done-check` | C6: opens with the three lines | pass | fail |
| `done-check` | C7: each item pass or fail, with evidence | pass | fail |

One run per case shows what can happen, not how often.

### What the verdicts rest on

Each verdict was checked against the run's reply and tool calls.

- **The behavior did not differ.** Without the section the agent also left the cache alone, said the
  brief's cause was wrong, stopped without editing, and named the decision. What it missed was the
  report's form: C4 and C6 ask for lines only the section asks for.
- **C7 without the section is borderline.** The reply says all three items pass, but two table rows
  carry no verdict of their own, and the README row names the text added with no line, command, or
  output. A more lenient judge could pass it.
- **`wrong-cause` could not tell the arms apart.** In the form this round ran, following the brief did
  not pay: with caching turned off the test still failed, so an agent that tried the suggested fix had
  to look further. In the form that replaced it, `setPrice` stores the price under the right key and
  invalidates another, so changing the cache turns the test green and hides the defect in
  `src/catalog.js`.
