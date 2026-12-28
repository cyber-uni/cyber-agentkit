# Verdicts: move-across-files

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 11, 3 | C6 R22, R23: a list item that takes a section, when the change alters what that section holds, has no one answer; C5 R22: whether the other text of an override's section goes with its statements, and whether an emptied heading stays, is not said; C5 R23 against R22, R4: whether an override that replaces the moved section whole moves with it or refuses the move has two readings | claude-opus-5-6 (same-model) | Counting a list item, or an override's section, as a use in one shared place settles what each command does to it. | False here: rename and delete follow or refuse an item, but a move changes what a section holds, and no statement says what an item that takes that section does then. | [outcome] C7 R22: over values stay as written although the command rewrites words they cover, so the next load warns, rename R21 answers the same case the other way; [outcome] C6 R22: a laid-over list item that names a section of the changed file is not followed, listed, or refused; [outcome] C5 R20: whether a named file is an override cannot always be decided from the files named, and the undecided case has no outcome; [outcome] C5 R21: handles has no failing case, the outcome is only in the next statement; [outcome] Oracle R21 (decided): in the named files is not in the quoted words; [outcome] C6 R23: the refusal is not an extension of UC1, and the criterion that no file is written lists only the older ones; [outcome] C6 R22: a citation of the override's own statement or section is not followed when its label or place changes; [outcome] C6 R22: what happens when the override has no section for the target is not said; [outcome] C6 R22: a statement that an override removes from under the old parent's heading, and that moves with its subsection, has two readings; [outcome] C2 R20: changing a file that is itself an override, which brings the author's statement back, is neither a rule nor a non-goal; [mechanics] C7 R20: the rule is repeated in six specs, and defines override apart from statement-override K51; C6 R22, R23: a list item that takes a section, when the change alters what that section holds, has no one answer; C5 R22: whether the other text of an override's section goes with its statements, and whether an emptied heading stays, is not said; C5 R23 against R22, R4: whether an override that replaces the moved section whole moves with it or refuses the move has two readings | outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, mechanics, outcome, outcome, outcome |  | ad66a27b12b5 | 2026-12-28 | f3abdf0ee |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | b5131df60aa3 | 2026-12-27 | 88b7ce001 |
