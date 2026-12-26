---
tests:
  - instruction-cases.test.ts
  - instruction-compare-budget.command.test.ts
metadata:
  ail: "1.0"
  ail.implements.instruction-compare-budget: ../../.agents/spec/instruction-compare-budget/spec.md
---

# Planning the runs of a comparison's cases

## Intent

Turns the cases file of `instruction compare` into the plan of its runs: how many runs each case makes with each wording, and how many of them a criterion has to pass.

- **E1** (assumed) with no run count from the cases file or the author, 5 runs of each case are planned with each wording.
  <!-- ail sdd.from: instruction-compare-budget#R1 -->
- **E2** (assumed) the run count the cases file sets is planned in place of 5.
  <!-- ail sdd.from: instruction-compare-budget#R2 -->
- **E3** (assumed) the run count the author gives is planned in place of the cases file's and of 5.
  <!-- ail sdd.from: instruction-compare-budget#R3 -->
- **E4** (assumed) with no threshold in the cases file, the threshold is more than half of the planned runs.
  <!-- ail sdd.from: instruction-compare-budget#R4 -->
- **E5** (assumed) the threshold the cases file sets is planned, whatever the run count.
  <!-- ail sdd.from: instruction-compare-budget#R5 -->

## Use cases

None yet.

## Decision graph

```mermaid
flowchart TD
  A[a comparison is planned] --> D{what holds}
  D -->|"E1: no count is set"| O1([done])
  D -->|"E2: the cases file sets a count"| O2([done])
  D -->|"E3: the author gives a count"| O3([done])
  D -->|"E4: no threshold is set"| O4([done])
  D -->|"E5: the cases file sets a threshold"| O5([done])
```
