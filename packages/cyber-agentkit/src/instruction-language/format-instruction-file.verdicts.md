# Verdicts: format-instruction-file

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| instruction-language/format-instruction-file.spec.md | judge: (1) format-instruction-file.ts:136-293 formatInstructionFile is one function of about 160 lines; (2) format-instruction-file.ts:187,196,201 scanning every comment on each pass is quadratic | known-issue | 5aab36cba | 2026-12-17 |  |  | low severity, raised only by a fresh judge after five rounds | instruction-language/format-instruction-file.spec.md@abed3fd4f964; instruction-language/format-instruction-file.ts@bb418700d044 |
