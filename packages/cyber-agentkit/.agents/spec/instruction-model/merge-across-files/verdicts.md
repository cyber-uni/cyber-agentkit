# Verdicts: merge-across-files

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 11, 2, 1 | [outcome] C7 R23 against R1 and statement-override R254: the override's text for the dropped section moves up under the kept heading, while the author's stays under a subheading, so the override no longer matches it | claude-opus-5-6 (same-model) | Counting a list item, or an override's section, as a use in one shared place settles what each command does to it. | False here: rename and delete follow or refuse an item, but a merge adds to what the section holds, and following the item to the kept section takes in more statements than before. | [outcome] C7 R23: over values stay as written although the command rewrites words they cover, so the next load warns, rename R21 answers the same case the other way; [outcome] C6 R23: a laid-over list item that names a section of the changed file is not followed, listed, or refused; [outcome] C5 R21: whether a named file is an override cannot always be decided from the files named, and the undecided case has no outcome; [outcome] C5 R22: handles has no failing case, the outcome is only in the next statement; [outcome] Oracle R22 (decided): in the named files is not in the quoted words; [outcome] C6 R24: the refusal is not an extension of UC1, and the criterion that no file is written lists only the older ones; [outcome] C6 R23: a citation of the override's own statement or section is not followed when its label or place changes; [outcome] C6 R23: what happens when the override has no section for the target is not said; [outcome] C5 K1: that declaration reads as the kept one, and the dropped section and what is under it are meant; [outcome] C2 R21: changing a file that is itself an override, which brings the author's statement back, is neither a rule nor a non-goal; [mechanics] C7 R21: the rule is repeated in six specs, and defines override apart from statement-override K51; C6 R23, R24: a list item that takes a section, when the change alters what that section holds, has no one answer; C5 R23: whether the other text of an override's section goes with its statements, and whether an emptied heading stays, is not said; [outcome] C7 R23 against R1 and statement-override R254: the override's text for the dropped section moves up under the kept heading, while the author's stays under a subheading, so the override no longer matches it | outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, outcome, mechanics, outcome, outcome |  | e047e6a1aa23 | 2026-12-28 | e9c0ce03a |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | 6a0703baae3e | 2026-12-27 | 88b7ce001 |
