---
implements:
  test: ../../.agents/spec/skill-design/test/README.md
tests:
  - test-rounds.test.ts
metadata:
  ail: "1.0"
---

# Test rounds: the order a test's cases run in, and where it stops

## Intent

Splits a test's cases into rounds of a few related ones and runs them one after another, so a failure stops the test
before the rest is paid for.

## Actors

- **A1** (induced) `skill test`, which plans a test's cases and runs them.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->

## Use cases

- Trigger (induced) a test is planned.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Entry node (induced) `P` in the flowchart.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Entry points (induced) `planRounds`.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Inputs (induced) the cases, each one's scope and weight, the cases that failed last time, and the scopes that share a changed input.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Success (induced) the rounds, in the order they run.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Extensions (induced) none, a test with no case has no round.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->

- Trigger (induced) the planned test starts.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Entry node (induced) `R` in the flowchart.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Entry points (induced) `runRounds`.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Inputs (induced) the rounds, what runs one, and whether to keep going after a failure.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Success (induced) what ran, what failed, and what was not reached.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->
- Extensions (induced) none, a round that cannot run ends the test with its reason.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts -->

## Decision graph

```mermaid
flowchart TD
  P[a test's cases to order] --> F{which cases are left}
  R[a round ended] --> D{did a case fail}
  F -->|"E1: a scope and category"| O1([rounds of at most four])
  F -->|"E2: failed last time, then the rest"| O2([heaviest first, by scope])
  F -->|"E3: scopes share a changed input"| O3([a probe round])
  F -->|"E4: the next case passes the ceiling"| O4([a new round])
  D -->|"E5: yes, and not told to keep going"| O5([no later round starts])
  D -->|"E6: the rounds are reported"| O6([failed, ran, and not reached])
  P -->|"E7: a stopped test is resumed"| O7([the rounds with runs left])
```

## Criteria

- **E1** (induced) A round holds at most four cases, all of one scope and one category.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R241 -->
- **E2** (induced) The cases that failed in the last result come first, then the rest, each part heaviest weight first and grouped by scope within a weight. No case is in two rounds.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R242 -->
- **E3** (induced) When two or more scopes hold the same changed input and still have a case left, one round after the failed ones holds one case of each, for up to four scopes, the heaviest first. The root scope counts as holding the shared text of `SKILL.md` when its own text changed with it.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R243 -->
- **E4** (induced) A round is cut where the next case would take it over a batch's ceiling. A case over the ceiling alone is a round of its own.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R251 -->
- **E5** (induced) Each round starts after the one before it ended, and none starts after a round with a failed case, unless the run was told to keep going.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R244 -->
- **E6** (induced) The report names the failed cases, how many rounds ran of how many, and the cases not reached. A failure that stops a batch counts the rounds and cases of the batches after it too.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R246 -->
- **E7** (induced) A resume takes up the stopped test's rounds in their order, each cut to its cases with runs left. The first is the rest of the round the usage limit cut off.
  <!-- ail sdd.from: src/skill-design/test-rounds.ts; sdd.serves: test#R163 -->
