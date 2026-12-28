# Verdicts: reference

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R219 | holds | holds on every realization edge (edges R219-E1 to E2); its 2 involved tests pass (vitest -t over the 2 involved tests in 2 files, 2 pass, 0 fail, at 8f74c11bc with the two titles opened with R219 and no assertion changed); no thin mark | 2026-12-22 | 8f74c11bc |  | reference/README.md#R219@ca26fbddedcc; reference/realization.md#R219@bee9e9a68b3e |

## Readiness

| Spec | Sections | Statements | Judge | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| resolve/README.md | all |  | claude-sonnet-5-5 | 2026-12-17 | 6a030cc22 | resolve/README.md@2e382c909a7d |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 37, 3 | C7 K49: the composed front matter holds no laid-over list, yet its printed form is said to leave out only five keys and be unchanged; C7 K5: leaves out that the author's section must hold labelled statements (statement-override R246), and matches by heading path against R254; Not graded this round: the findings of round 1, all on text this change did not touch, stand as recorded in the row above | claude-opus-5-6 (same-model) | The parent can repeat a child's rule in its own words, and patching each repeat keeps the two in step. | False: 20 of the 39 findings of the two rounds are C7, two texts that state one rule differently, and both findings on this change (K5, K49) are the parent repeating a rule statement-override holds; so the parent now names the child's statement and leaves the rule there. The 37 findings of round 1 were read from commit 6cfa990a1 to sort them. | C7 K49: the composed front matter holds no laid-over list, yet its printed form is said to leave out only five keys and be unchanged; C7 K5: leaves out that the author's section must hold labelled statements (statement-override R246), and matches by heading path against R254; Not graded this round: the findings of round 1, all on text this change did not touch, stand as recorded in the row above | outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, mechanics, mechanics, mechanics, mechanics, mechanics, mechanics, outcome, mechanics, mechanics, mechanics, mechanics, mechanics, mechanics, mechanics, mechanics, mechanics, outcome, outcome, mechanics |  | ff13746bc78a | 2026-12-27 | 88b7ce001 |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | 85fcf9d9dcfe | 2026-12-27 | 88b7ce001 |
