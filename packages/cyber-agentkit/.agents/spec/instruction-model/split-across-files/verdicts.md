# Verdicts: split-across-files

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 12 | C7 R28: over values stay as written although the command rewrites words they cover, so the next load warns, rename R21 answers the same case the other way; C6 R28: a laid-over list item that names a section of the changed file is not followed, listed, or refused; C5 R26: whether a named file is an override cannot always be decided from the files named, and the undecided case has no outcome; C7 R26: the rule is repeated in six specs, and defines override apart from statement-override K51; C5 R27: handles has no failing case, the outcome is only in the next statement; Oracle R27 (decided): in the named files is not in the quoted words; C6 R29: the refusal is not an extension of UC1, and the criterion that no file is written lists only the older ones; C6 R28: a citation of the override's own statement or section is not followed when its label or place changes; C6 R28: what happens when the override has no section for the target is not said; C5 R28, R29: which part an added statement belongs to is not said, so any added statement may refuse the split; C5 K1: that declaration names none before it; C2 R26: changing a file that is itself an override, which brings the author's statement back, is neither a rule nor a non-goal | claude-opus-5-6 (same-model) |  |  | C7 R28: over values stay as written although the command rewrites words they cover, so the next load warns, rename R21 answers the same case the other way; C6 R28: a laid-over list item that names a section of the changed file is not followed, listed, or refused; C5 R26: whether a named file is an override cannot always be decided from the files named, and the undecided case has no outcome; C7 R26: the rule is repeated in six specs, and defines override apart from statement-override K51; C5 R27: handles has no failing case, the outcome is only in the next statement; Oracle R27 (decided): in the named files is not in the quoted words; C6 R29: the refusal is not an extension of UC1, and the criterion that no file is written lists only the older ones; C6 R28: a citation of the override's own statement or section is not followed when its label or place changes; C6 R28: what happens when the override has no section for the target is not said; C5 R28, R29: which part an added statement belongs to is not said, so any added statement may refuse the split; C5 K1: that declaration names none before it; C2 R26: changing a file that is itself an override, which brings the author's statement back, is neither a rule nor a non-goal |  |  | a97aff83e8c7 | 2026-12-27 | 88b7ce001 |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | eb3b11fa4b5b | 2026-12-27 | 88b7ce001 |
