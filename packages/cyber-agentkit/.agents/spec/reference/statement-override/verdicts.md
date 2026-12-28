# Verdicts: statement-override

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| spec.md | 6 | C5/C7 R247 with R246, R297: a new labelled statement written inside one the override replaces has two places, inside it or after the last statement of the section; C7 R278 with R257: when a personal or managed file removed the ID an override names, R257 warns and R278 says a personal file causes no warning; C6/C7 N32, UC41.1: only a renamed heading is recorded as unnoticed without over, not a renamed or moved ID, and N32 does not hold for remove; C6 R280: a plugin author who checks the plugin's own source folder is never told that over is missing, and the spec does not say this is chosen; C7 K51 with R269, R287: an override applies over a contribution of the same name, yet a list item can name another reference; C7 R263 with R264: a citation of a listed file that did not apply reads as the guide's own by one and as the file's full name by the other | claude-opus-5-6 (same-model) |  |  | C5/C7 R247 with R246, R297: a new labelled statement written inside one the override replaces has two places, inside it or after the last statement of the section; C7 R278 with R257: when a personal or managed file removed the ID an override names, R257 warns and R278 says a personal file causes no warning; C6/C7 N32, UC41.1: only a renamed heading is recorded as unnoticed without over, not a renamed or moved ID, and N32 does not hold for remove; C6 R280: a plugin author who checks the plugin's own source folder is never told that over is missing, and the spec does not say this is chosen; C7 K51 with R269, R287: an override applies over a contribution of the same name, yet a list item can name another reference; C7 R263 with R264: a citation of a listed file that did not apply reads as the guide's own by one and as the file's full name by the other |  | The user, session 2026-12-28, after being shown the five findings of round 4, their fixes, and the choice to fix and review again or accept as is: "f2..f5 ok. play out f1 with some examples", then, after the examples, to the F1 fix for both the new list and the old line: "yes" | 7b8f32450ea1 | 2026-12-28 | 2a9206a9c |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| spec.md | claude-sonnet-5-6 | b0c555ab8f55 | 2026-12-28 | 2a9206a9c |
