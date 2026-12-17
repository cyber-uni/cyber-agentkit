# Verdicts: heading-annotation-run

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| instruction-language/heading-annotation-run.spec.md | judge: heading-annotation-run.ts three lows: readComment placement and BodyComment name; commentStart repeats the parser's rule; readComment exported with an unstated precondition | known-issue | f7170c9b8 | 2026-12-17 | claude-sonnet-5-5 |  | low severity only; all fan-out criteria hold | src/instruction-language/heading-annotation-run.spec.md@b5524358af4b; src/instruction-language/heading-annotation-run.ts@3d965fad835c |
