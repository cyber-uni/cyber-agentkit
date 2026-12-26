---
metadata:
  ail: "1.0"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.instruction-command: ../../../src/instruction-design/instruction.command.ts
  ail.imports.instruction-cases: ../../../src/instruction-design/instruction-cases.ts
  ail.imports.test-result: ../../../src/skill-design/test-result.ts
  ail.imports.compare-budget: ../../../src/instruction-design/compare-budget.spec.md
---

# an author compares two wordings with enough runs to trust, without spending past a budget

An author's comparison of two wordings of an instruction runs enough to be trusted without spending past what they allow.
<!-- ail sdd.from: https://github.com/cyber-uni/cyber-agentkit/issues/915 -->

The terms of the parent project spec, [cyber-agentkit — fundamental agent features that work across harnesses](../spec.md), hold here.

## What

An author compares two wordings of an instruction to learn which does better, on enough runs of each to trust a clear result, and within what they or their team allow it to spend. The problem is in issue [#915](https://github.com/cyber-uni/cyber-agentkit/issues/915).

A comparison and a wording are as [instruction-compare](../instruction-compare/README.md) G1 and K1 define them. That node specifies how a wording is named; this one specifies how many runs a comparison makes, when a criterion passes, and what it may spend.

## Key terms

Shared terms: [glossary](../glossary.md).

- **K1** (assumed) **planned runs**: the runs a comparison sets out to judge each case on with each wording, the reused ones included.
  <!-- ail sdd.from: cyber-agentkit#915, cyber-agentkit#923 -->
- **K2** (assumed) **judge call**: one request to the judge model to grade what a run did.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **K3** (accepted) **budget**: a limit on a comparison's cost, which covers its runs and its judge calls, and a limit on its count of runs.
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.from: cyber-agentkit#915; sdd.decided-by: Council 2026-12-26 -->
- **K4** (assumed) **compare budget**: the budget under the `## compare budget` heading of the `skill-design.autonomy` reference, in the form of a test budget, such as `$10 or 100 runs`.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **K5** (assumed) **test budget**: as [skill-design](../skill-design/README.md) K9 defines it; it is written under the `## test budget` heading.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **K6** (assumed) **estimate**: the runs, the judge calls, and the cost a comparison is expected to make, worked out before its first run.
  <!-- ail -->

## Goals

- **G1** (assumed) An author can trust a clear result of a comparison without knowing to raise the run count.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **G2** (assumed) A comparison estimated to spend more than its author allowed does not start without the author choosing to.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **G3** (assumed) A team that set a tight test budget, and no compare budget, has its comparisons held to it, not to a looser default.
  <!-- ail sdd.from: cyber-agentkit#915 -->

## Non-goals

- **N1** (assumed) A total across several comparisons or tests in one piece of work.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **N2** (assumed) Any change to the default runs or the budget of `skill test`.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **N3** (assumed) Choosing which cases a comparison runs.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **N4** (assumed) Any change to how the winner of a comparison is chosen.
  <!-- ail -->

## Actors

Each actor's goal is a goal above.

- **A1** (assumed) instruction author: compares two wordings, and wants a result to trust without surprise spending.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **A2** (assumed) team: the people of a repository, or a user, who set how much comparisons may spend without asking.
  <!-- ail sdd.from: cyber-agentkit#915 -->

## Use cases

### **UC1** (assumed) — Compare with enough runs to trust (A1)

<!-- ail sdd.from: cyber-agentkit#915 -->

- Trigger (assumed) An author compares two wordings.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Entry points (assumed) command `instruction compare`, primary.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Inputs (assumed) the two wordings, the cases file, and optionally a run count.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Success (assumed) each case has the planned runs with each wording, made now or reused, and each criterion passes or fails in each wording.
  <!-- ail sdd.from: cyber-agentkit#915, cyber-agentkit#923 -->
- Extensions:
  - **UC1.1** (assumed) The cases file sets a run count: that count is planned.
    <!-- ail sdd.from: cyber-agentkit#915 -->
  - **UC1.2** (assumed) The author gives a run count: that count is planned.
    <!-- ail sdd.from: cyber-agentkit#915 -->
  - **UC1.3** (assumed) The run count the author gives is not a positive whole number: the comparison is refused and no run starts.
    <!-- ail sdd.from: instruction-command -->
  - **UC1.4** (assumed) A criterion needs more runs than can count: every run that counts has to meet it.
    <!-- ail sdd.from: test-result -->

### **UC2** (assumed) — Be stopped before overspending (A1)

<!-- ail sdd.from: cyber-agentkit#915 -->

- Trigger (assumed) An author starts a comparison, or asks only for its plan.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Entry points (assumed) command `instruction compare`, primary.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Inputs (assumed) the two wordings, the cases file, and optionally a run count and a budget for this comparison.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Success (assumed) a comparison within its budget runs; one over it starts no run and tells the author how to go on.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Extensions:
  - **UC2.1** (assumed) The estimate is over the budget's cost or run limit: no run starts.
    <!-- ail sdd.from: cyber-agentkit#915 -->
  - **UC2.2** (assumed) No price for a run is known: only the run limit applies.
    <!-- ail -->
  - **UC2.3** (assumed) The author asks only for the plan: nothing starts, whether within or over.
    <!-- ail -->
  - **UC2.4** (assumed) A cost limit the author gives is not a positive amount, or a run limit is not a positive whole number: the comparison is refused and no run starts.
    <!-- ail -->
  - **UC2.5** (assumed) A started comparison spends more than was estimated: it is not stopped for that.
    <!-- ail -->

### **UC3** (assumed) — Set what comparisons may spend (A2)

<!-- ail sdd.from: cyber-agentkit#915 -->

- Trigger (assumed) A team sets a budget in its repository or a user in their own settings.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Entry points (assumed) the `skill-design.autonomy` reference, primary.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Inputs (assumed) a compare budget or a test budget.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Success (assumed) later comparisons are held to that budget.
  <!-- ail sdd.from: cyber-agentkit#915 -->
- Extensions:
  - **UC3.1** (assumed) A compare or test budget names only one of the two limits: the other limit is filled in.
    <!-- ail -->
  - **UC3.2** (accepted) Only a plugin or a skill ships a test budget: it does not apply to comparisons.
    <!-- ail from: Council 2026-12-26 -->
    <!-- ail sdd.from: cyber-agentkit#915; sdd.decided-by: Council 2026-12-26 -->
  - **UC3.3** (assumed) A compare budget or test budget heading names no limit that can be read: it counts as not set, and the author is told.
    <!-- ail -->

## Criteria

- **R1** (assumed) When neither the cases file nor the author sets a run count, a comparison plans 5 runs of each case with each wording. (UC1)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R2** (assumed) A run count the cases file sets is planned in place of 5, when the author gives none. (UC1)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R3** (assumed) A run count the author gives is planned in place of both 5 and the cases file's count. (UC1)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R4** (assumed) When the cases file sets no threshold and the planned runs are not 5, a criterion passes in a wording when more than half of the planned runs meet it, such as 2 of 3. (UC1)
  <!-- ail -->
- **R5** (assumed) A threshold the cases file sets is used in place of the majority, whatever run count is planned. (UC1)
  <!-- ail sdd.from: instruction-cases -->
- **R6** (assumed) Before its first run, a comparison estimates the runs it will make and their cost. (UC2)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R7** (accepted) Each judge call the comparison is expected to make counts toward the estimate's cost and not toward the run limit, under a compare budget and under a test budget used as fallback. (UC2)
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.from: cyber-agentkit#915; sdd.decided-by: Council 2026-12-26 -->
- **R8** (assumed) A judge call is priced from the harness's default cost per judge call, adjusted to the rates the package holds for the judge model's family, apart from the price of a run; a judge of a family it holds no rate for, or one the name does not tell, is priced at the highest rate it holds; on a harness with no such default, it is priced as a run. (UC2)
  <!-- ail -->
- **R9** (assumed) A run is priced from what the last saved comparison under the same name cost, divided by the new runs it planned, those it did not reuse, whatever harness or model it ran on; when that comparison records no cost, or there is none, from the harness's default cost per run. (UC2)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R10** (assumed) When no price for a run is known, the estimate says no cost is known, and only the run limit decides whether the comparison is within budget. (UC2)
  <!-- ail -->
- **R11** (assumed) A comparison whose estimate is over the cost limit, or over the run limit, starts no run. (UC2)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R12** (assumed) An author whose comparison is over budget is told the estimate, the budget, and how to go on. (UC2)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R13** (assumed) A comparison whose estimate is at or under both limits starts without asking. (UC2)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R14** (assumed) Asked only for its plan, a comparison reports the estimate, the budget, and whether the estimate is within it, and starts no run. (UC2)
  <!-- ail -->
- **R15** (assumed) A budget limit the author gives for one comparison, higher or lower, replaces the limit of the same kind that would otherwise apply, and leaves the other limit as it would otherwise apply. (UC2)
  <!-- ail -->
- **R16** (assumed) A cost limit the author gives that is not a positive amount, or a run limit that is not a positive whole number, is refused, and no run starts. (UC2)
  <!-- ail -->
- **R17** (assumed) A compare budget that the repository or user set is the budget of a comparison. (UC3)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R18** (assumed) With no compare budget the repository or user set, a test budget that the repository or user set is the budget of a comparison. (UC3)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R19** (accepted) A test budget that only a plugin or skill ships does not apply to a comparison. (UC3)
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.from: cyber-agentkit#915; sdd.decided-by: Council 2026-12-26 -->
- **R20** (assumed) With no compare budget and no test budget the repository or user set, the budget of a comparison is $10 or 100 runs. (UC3)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R21** (assumed) A compare budget that names only one limit keeps $10, or 100 runs, for the other. (UC3)
  <!-- ail -->
- **R22** (assumed) A test budget that names only one limit gives a comparison the same two limits `skill test` would use under it. (UC3)
  <!-- ail -->
- **R23** (assumed) A compare budget or test budget heading that names no limit that can be read counts as not set, and the author is told it was not read. (UC3)
  <!-- ail -->
- **R24** (accepted) A compare budget or test budget set in the managed, local, repo, or user tier of the reference counts as one the repository or user set. (UC3)
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.decided-by: Council 2026-12-26 -->
- **R25** (assumed) The skill's readme and the website's documentation of comparing each state the default run count, the budget, and how to set it. (UC1, UC3)
  <!-- ail sdd.from: cyber-agentkit#915 -->
- **R26** (assumed) A run count the author gives that is not a positive whole number is refused, and no run starts. (UC1)
  <!-- ail sdd.from: instruction-command -->
- **R27** (assumed) A criterion whose threshold is above the planned runs passes in a wording when every run that counts meets it. (UC1)
  <!-- ail sdd.from: test-result -->
- **R28** (assumed) A run lost to a sandbox fault, a failed setup script, or the usage limit does not count: a criterion that then needs more runs than count passes when every counted run meets it, and with none counted it is not run. (UC1)
  <!-- ail sdd.from: test-result -->
- **R29** (assumed) A comparison that has started is not stopped for spending more than was estimated or than the budget allows. (UC2)
  <!-- ail -->
- **R30** (accepted) A compare budget that only a plugin or skill ships does not apply to a comparison. (UC3)
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.decided-by: Council 2026-12-26 -->
- **R31** (assumed) A configured limit of zero applies as written. (UC3)
  <!-- ail -->
- **R32** (assumed) The skill's readme and the website's documentation of comparing each say how to choose the run count: 1 to check that a case works, 3 for a quick look, 5 to decide between two wordings; to fix the final count before running; to answer an unclear 3-run comparison by asking it for 5 runs, which adds the missing runs to both wordings; and to report the run count and name no winner from fewer than 5 runs. (UC1)
  <!-- ail sdd.from: cyber-agentkit#915, cyber-agentkit#923 -->
- **R33** (assumed) A budget that a project section the repository wrote sets counts for a comparison run in that section's folder or below it, the deepest section first, ahead of the main document's budget of the same kind. (UC3)
  <!-- ail sdd.from: compare-budget; sdd.why: as a project section counts for work in its folder -->
- **R34** (accepted) When the cases file sets no threshold and 5 runs are planned, a criterion passes in a wording when at least 3 of them meet it. (UC1)
  <!-- ail from: Council 2026-12-26 -->
  <!-- ail sdd.from: cyber-agentkit#915; sdd.decided-by: Council 2026-12-26 -->

### Added runs

- **R35** (assumed) A comparison that plans more runs (K1) than the last saved comparison under the same name made keeps those runs and makes only the missing ones, of each case with each wording, and the verdict counts them all. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R36** (assumed) Saved runs are reused only while the wording, the case, its checks, the model, the judge, and the harness are the same; when any of them changed, all runs are new. A new version of the harness is not a change. Runs of a saved comparison that records nothing to compare those with, as one saved before runs could be added, are not reused. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R37** (assumed) A comparison never adds runs to one wording only: when the saved runs of either wording cannot be reused, neither wording reuses any. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R38** (assumed) A comparison that plans no more runs than the saved comparison made makes all its runs afresh. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R39** (assumed) Added runs are made even when they can no longer change the verdict. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R40** (assumed) The estimate and the budget count and price only the new runs and their judge calls. (UC2)
  <!-- ail sdd.from: cyber-agentkit#923 -->
- **R41** (assumed) The result and the report say how many runs were reused, from which saved comparison, and how many are new. (UC1)
  <!-- ail sdd.from: cyber-agentkit#923 -->

## Open questions

- Q1: Confirm that with no threshold in the cases file and a planned run count other than 5, a criterion passes on more than half of the planned runs, such as 2 of 3 (R4). Today the default is a fixed 2 passing runs whatever the run count. More than half is recommended: it keeps 2 of 3 as it is. It is assumed.
- Q4: Confirm that a judge dearer than every rate the package holds is priced at the highest of them (R8), so its estimate can be too low. The alternative is a rate for each such family; keeping the held rates is recommended until one is used as a judge. It is assumed.
- Q5: Confirm that judge calls are kept out of the run limit of every budget: R7 names a compare budget and a test budget used as fallback, not the default budget (R20) or a limit the author gives (R15). The alternative is that those two count judge calls; keeping them out is recommended, as K3 and the code say. It is assumed.

## References

- [instruction-compare](../instruction-compare/README.md): what a comparison and a wording are, and how a wording is named.
- [skill-design test](../skill-design/test/README.md) R166: how `skill test` is held to its test budget.
- Issue [#915](https://github.com/cyber-uni/cyber-agentkit/issues/915).
- Research: skipped, the change takes the estimate-then-budget pattern `skill test` already has and the run-count figures the issue states.
