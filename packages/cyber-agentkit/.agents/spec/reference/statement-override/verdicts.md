# Verdicts: statement-override

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Readiness

| Spec | Sections | Statements | Judge | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| spec.md | all | all | claude-opus-5-6 (same-model) | 2026-12-28 | b7a310570 | statements:spec.md@2168dc174349 |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| spec.md | 4 | C7, C5 R270 with R269 and R290 (spec.md lines 214, 212, 264): in a plugin's or default's list, a whole file and a section of it, as [base#A, base], has two answers: R270 and R290 skip the later item, so only A applies with a warning, R269 and resolve R246 bring the whole file in; C7 R288 (spec.md line 259): 'A file the list names applies only as named' is not limited to the list that builds the stack, in a plugin's or default's list an entry only brings its file in (R269, resolve R8), so another item can still bring in more of it; C6, C5 R288 (spec.md line 259): only the item is given without the files its plugin builds on, a file named before it still brings in its own when the step replaced or dropped them, so {house: {extends: [{base: {extends: [core]}}]}} written as core, base, house with no-base gains what base's own file builds on; C5 R288 (spec.md line 259): 'The guide is the same when each file so named applies at the place and in the way it did for the step' is circular, and the cases after 'It is not always' leave out a file that moves below another file an earlier item builds on, which changes which rule wins | claude-sonnet-5-6 |  |  | C7, C5 R270 with R269 and R290 (spec.md lines 214, 212, 264): in a plugin's or default's list, a whole file and a section of it, as [base#A, base], has two answers: R270 and R290 skip the later item, so only A applies with a warning, R269 and resolve R246 bring the whole file in; C7 R288 (spec.md line 259): 'A file the list names applies only as named' is not limited to the list that builds the stack, in a plugin's or default's list an entry only brings its file in (R269, resolve R8), so another item can still bring in more of it; C6, C5 R288 (spec.md line 259): only the item is given without the files its plugin builds on, a file named before it still brings in its own when the step replaced or dropped them, so {house: {extends: [{base: {extends: [core]}}]}} written as core, base, house with no-base gains what base's own file builds on; C5 R288 (spec.md line 259): 'The guide is the same when each file so named applies at the place and in the way it did for the step' is circular, and the cases after 'It is not always' leave out a file that moves below another file an earlier item builds on, which changes which rule wins |  |  | 8bfca9b4a83c | 2026-12-28 | ed2ff9f86 |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| spec.md | claude-sonnet-5-6 | 9347359ccf73 | 2026-12-28 | 6ee445db2 |
