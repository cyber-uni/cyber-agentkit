# Verdicts: split-across-files

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 12, 1, 1 | [outcome] C7 R28: what an override adds or writes under the split heading both goes with the second part and stays with the part that keeps the id | claude-opus-5-6 (same-model) | Counting a list item, or an override's section, as a use in one shared place settles what each command does to it. | False here: rename and delete follow or refuse an item, but a split divides what the section holds, and no statement says which part the item takes. | C7 R28: over values stay as written although the command rewrites words they cover, so the next load warns, rename R21 answers the same case the other way; C6 R28: a laid-over list item that names a section of the changed file is not followed, listed, or refused; C5 R26: whether a named file is an override cannot always be decided from the files named, and the undecided case has no outcome; C7 R26: the rule is repeated in six specs, and defines override apart from statement-override K51; C5 R27: handles has no failing case, the outcome is only in the next statement; Oracle R27 (decided): in the named files is not in the quoted words; C6 R29: the refusal is not an extension of UC1, and the criterion that no file is written lists only the older ones; C6 R28: a citation of the override's own statement or section is not followed when its label or place changes; C6 R28: what happens when the override has no section for the target is not said; C5 R28, R29: which part an added statement belongs to is not said, so any added statement may refuse the split; C5 K1: that declaration names none before it; C2 R26: changing a file that is itself an override, which brings the author's statement back, is neither a rule nor a non-goal; C6 R28, R29: a list item that takes a section, when the change alters what that section holds, has no one answer; [outcome] C7 R28: what an override adds or writes under the split heading both goes with the second part and stays with the part that keeps the id | outcome, outcome, outcome, mechanics, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome |  | 47bc40e1caa8 | 2026-12-28 | e9c0ce03a |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | eb3b11fa4b5b | 2026-12-27 | 88b7ce001 |
