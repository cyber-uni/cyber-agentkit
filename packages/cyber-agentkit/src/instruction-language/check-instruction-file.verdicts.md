# Verdicts: check-instruction-file

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| check-instruction-file.spec.md | judge: check-instruction-file | holds | 729e6a4bd | 2026-12-28 | claude-sonnet-5-6 (cold judge; producer claude-opus-5-6) | none | no finding after four rounds | src/instruction-language/check-instruction-file.spec.md@bc501b751e61; src/instruction-language/check-instruction-file.ts@2a1e7d740cf4; src/instruction-language/check-instruction-file.test.ts@e2edb4e3b1af; src/instruction-language/language-version.ts@9cd56e62290e; src/instruction-language/language-version.test.ts@ac5643758da6 |
| E22 | src/instruction-language/language-version.test.ts: E22: a version the reader does not know fails, and the message says to write 0.1 | holds | 729e6a4bd | 2026-12-28 |  | E22 (derived) | recheck: the test checks the new text | src/instruction-language/check-instruction-file.spec.md#E22@bc287fd7cca7; src/instruction-language/language-version.test.ts@ac5643758da6; src/instruction-language/check-instruction-file.ts@2a1e7d740cf4; src/instruction-language/language-version.ts@9cd56e62290e |
