# Verdicts: parse-instruction-file

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| instruction-language/parse-instruction-file.spec.md | judge: parse-instruction-file.test.ts:95 and :106 two tests share the title prefix E5: | known-issue | 5aab36cba | 2026-12-17 |  |  | low severity, raised only by a fresh judge after five rounds | instruction-language/parse-instruction-file.spec.md@0be106f2aa8c; instruction-language/parse-instruction-file.test.ts@df73fdf9fbc4 |
| E61 | src/instruction-language/parse-instruction-file.test.ts: E61 (instruction-model#R62, R70): only the strings "0.1" and "1.0" are versions this reader knows; any other metadata.ail is an unknown-version problem, and the version is kept as written | holds | 5290855cf | 2026-12-28 |  | E61 (derived) | recheck: tests compared with the new text | src/instruction-language/parse-instruction-file.spec.md#E61@e1a72876748f; src/instruction-language/parse-instruction-file.ts@5b6a6a3afeb8; src/instruction-language/parse-instruction-file.test.ts@32fe8efccf72 |
