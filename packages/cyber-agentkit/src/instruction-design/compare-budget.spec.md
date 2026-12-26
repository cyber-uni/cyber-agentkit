---
tests:
  - compare-budget.test.ts
  - instruction-compare-budget.command.test.ts
metadata:
  ail: "1.0"
  ail.implements.instruction-compare-budget: ../../.agents/spec/instruction-compare-budget/spec.md
---

# Estimating a comparison and holding it to a budget

## Intent

Says, before the first run of `instruction compare`, what the comparison is expected to make and cost, which budget holds it, and whether it is within that budget. It reads `skill-design.autonomy` without the plugins' and skills' copies, since only what the repository or user set counts.

- **E1** (assumed) the estimate counts one judge call per judged criterion per run per wording toward its cost, and only the planned runs toward the run limit.
  <!-- ail sdd.from: instruction-compare-budget#R7 -->
- **E2** (assumed) a run is priced at what the last saved comparison cost per run, else at the harness's default cost per run.
  <!-- ail sdd.from: instruction-compare-budget#R9 -->
- **E3** (assumed) with no price known the estimate has no cost, and the run limit alone decides.
  <!-- ail sdd.from: instruction-compare-budget#R10 -->
- **E4** (assumed) an estimate is within its budget when it is at or under both limits, and over it otherwise.
  <!-- ail sdd.from: instruction-compare-budget#R13 -->
- **E5** (assumed) the budget is the compare budget, else the test budget, of the managed, local, repo, or user tier, or of a project section holding the working folder.
  <!-- ail sdd.from: instruction-compare-budget#R17 -->
- **E6** (assumed) no plugin's copy of the reference and no skill's default is read for a budget.
  <!-- ail sdd.from: instruction-compare-budget#R19 -->
- **E7** (assumed) with neither budget set, the budget is $10 or 100 runs.
  <!-- ail sdd.from: instruction-compare-budget#R20 -->
- **E8** (assumed) a compare budget naming one limit keeps $10 or 100 runs for the other, and a test budget naming one limit keeps $5 or 60 runs.
  <!-- ail sdd.from: instruction-compare-budget#R21 -->
- **E9** (assumed) a budget heading that names no limit that can be read counts as not set, and is returned as unread.
  <!-- ail sdd.from: instruction-compare-budget#R23 -->
- **E10** (assumed) a configured limit of zero applies as written.
  <!-- ail sdd.from: instruction-compare-budget#R31 -->
- **E11** (assumed) a limit the author gives replaces the limit of its kind and leaves the other.
  <!-- ail sdd.from: instruction-compare-budget#R15 -->
- **E12** (assumed) the refusal of an estimate over budget states the estimate, the budget and where each limit came from, and how to go on.
  <!-- ail sdd.from: instruction-compare-budget#R12 -->
- **E13** (assumed) a judge call is priced from the harness's default cost per judge call, apart from the run price; on a harness with none, as a run.
  <!-- ail sdd.from: instruction-compare-budget#R8 -->
- **E14** (assumed) a judge call's default cost is adjusted to the rates the package holds for the judge model's family, the highest it holds when the name tells no family it holds.
  <!-- ail sdd.from: instruction-compare-budget#R8 -->

## Use cases

None yet.

## Decision graph

```mermaid
flowchart TD
  A[a comparison is planned] --> D{what holds}
  D -->|"E1: a criterion is judged"| O1([done])
  D -->|"E2: a price is known"| O2([done])
  D -->|"E3: no price is known"| O3([done])
  D -->|"E4: the estimate meets the budget"| O4([done])
  D -->|"E5: the repository or user set a budget"| O5([done])
  D -->|"E6: a plugin or skill ships a budget"| O6([done])
  D -->|"E7: neither budget is set"| O7([done])
  D -->|"E8: a heading names one limit"| O8([done])
  D -->|"E9: a heading names no limit"| O9([done])
  D -->|"E10: a limit is zero"| O10([done])
  D -->|"E11: the author gives a limit"| O11([done])
  D -->|"E12: the estimate is over"| O12([done])
  D -->|"E13: a judge call is priced"| O13([done])
  D -->|"E14: the judge model is priced"| O14([done])
```
