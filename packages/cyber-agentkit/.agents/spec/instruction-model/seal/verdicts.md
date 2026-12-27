# Verdicts: seal

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| spec.md | 9, 2, 2 | C5 fence with its opening on a list or quote marker line is not detected, so R3/R4 are not met there; C7 UC9 Trigger omits a paragraph with a bold ID and no annotation; labels K1/N1/R7 do not cover paragraphs | claude-sonnet-5-6 (same model as writer) | The fixes of rounds 1 and 2 assumed that what a seal covers and refuses could be worded from the brief and the judge's findings without checking each claim against the code. | Later comparison with the code found three claims wrong (inline comments, a repeated from, line joining), so the assumption was false and R3, R4, R6 and UC1.3 were reworded from the code's behavior. |  | 4a6d7240cee7 | 2026-12-26 | 4c8e8199d |
