# Verdicts: reference-document

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| references/reference-document.ts | judge: reference-document.ts pickSections and parseSections spread Map keys, repeated includes, hard splice | known-issue | f7170c9b8 | 2026-12-17 | claude-sonnet-5-5 |  | low severity only; all fan-out criteria hold | src/references/reference-document.ts@9af845f49d2d; src/references/reference-document.test.ts@72f40bc7d5d5 |
