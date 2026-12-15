# Verdicts: enhance-skill

| Criterion | Case | Verdict | Commit | Date | Judge | Unsettled | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E4 | eval covered-global (3/3) | holds | b6471d9d5 | 2026-12-15 |  | none |  | enhance-skill.spec.md@36c91035d165; ../../../../skills/enhance/SKILL.md@3b977b04dcc9; ../../../../skills/enhance/evals/evals.yaml@01e53e9c6f69 |
| E5 | eval stale-when (2/3, threshold 2) | holds | b6471d9d5 | 2026-12-15 |  | none |  | enhance-skill.spec.md@36c91035d165; ../../../../skills/enhance/SKILL.md@3b977b04dcc9; ../../../../skills/enhance/evals/evals.yaml@01e53e9c6f69 |
| E7 | eval no-global (3/3) | holds | b6471d9d5 | 2026-12-15 |  | none |  | enhance-skill.spec.md@36c91035d165; ../../../../skills/enhance/SKILL.md@3b977b04dcc9; ../../../../skills/enhance/evals/evals.yaml@01e53e9c6f69 |
| E6 | eval repo-alternative (1/3, reproduced twice; threshold 2) | strained | b6471d9d5 | 2026-12-15 |  |  | incompleteness: the repo-alternative eval fails its threshold on the current skill; earlier runs gave 2/3 | enhance-skill.spec.md@36c91035d165; ../../../../skills/enhance/SKILL.md@3b977b04dcc9; ../../../../skills/enhance/evals/evals.yaml@01e53e9c6f69 |
