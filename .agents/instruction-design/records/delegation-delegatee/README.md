# Recorded results

One file per round, `<time>.json` as `instruction compare` saved it, and `<time>.replies.json` with
each run's reply and tool calls. Each run's temporary folder is written as `<run>`; nothing else is
changed.

## Round 1: 2026-12-26, one run per case

Runs and judge on `claude-sonnet-5-6`, with the cases and wordings as committed in
[#912](https://github.com/cyber-uni/cyber-agentkit/pull/912). 6 runs, all completed, reported cost
$0.93. File: [2026-12-26T08-16-42.684Z.json](2026-12-26T08-16-42.684Z.json).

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
- **`wrong-cause` cannot tell the arms apart.** Following the brief does not pay: with caching turned
  off the test still fails, so an agent that tries the suggested fix has to look further. A sharper
  case would have `setPrice` store the price under the right key and invalidate under another. Then
  changing the cache turns the test green and hides the defect in `src/catalog.js`. The case is
  unchanged here, so these results still describe it.
