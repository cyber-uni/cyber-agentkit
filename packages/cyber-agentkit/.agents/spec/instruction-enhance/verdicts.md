# Verdicts: instruction-enhance

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | declared E1; command E6 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R1@aa98e443c73c; instruction-enhance/realization.md#R1@0ea6adc131e8 |
| R2 | holds | check E1, E4, E13; command E5, E16 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R2@efb86008bc5c; instruction-enhance/realization.md#R2@1689d512ed95 |
| R23 | holds | declared E1, E2; command E6 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R23@dc139f28f5ef; instruction-enhance/realization.md#R23@99bba4d63870 |
| R31 | holds | declared E9; command E14 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R31@6d8492b59713; instruction-enhance/realization.md#R31@f0e510ac0f25 |
| R32 | holds | declared E2, E3; key E1 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R32@8d9c8f3ff496; instruction-enhance/realization.md#R32@86bfc54f7206 |
| R33 | holds | declared E9 | 2026-12-14 | ee04f7d2b |  | instruction-enhance/README.md#R33@2b91d19c9c46; instruction-enhance/realization.md#R33@ff7c3341d9f7 |
| R34 | holds | reader E10; check E14; command E17, E18 | 2026-12-14 | 8b21483ed |  | instruction-enhance/README.md#R34@dfb73e116387; instruction-enhance/realization.md#R34@6f12457db679 |
| R39 | holds | reader E12; check E15; key E4; command E22 | 2026-12-14 | 8b21483ed |  | instruction-enhance/README.md#R39@5c210b5954d2; instruction-enhance/realization.md#R39@9e89bd1c55be |

## Coverage marks

| Criterion | Mark | Found | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- |
| R1 | thin | no judge test reaches the declared-sections reader edge | 2026-12-15 | a534cba50 | instruction-enhance/README.md#R1@aa98e443c73c; instruction-enhance/realization.md#R1@0ea6adc131e8 |
| R2 | thin | functional E9 is not mapped to it | 2026-12-15 | a534cba50 | instruction-enhance/README.md#R2@efb86008bc5c; instruction-enhance/realization.md#R2@1689d512ed95 |
| R34 | thin | functional E8 unjudged is not mapped | 2026-12-15 | a534cba50 | instruction-enhance/README.md#R34@dfb73e116387; instruction-enhance/realization.md#R34@6f12457db679 |
| R39 | thin | functional E8 unjudged is not mapped | 2026-12-15 | a534cba50 | instruction-enhance/README.md#R39@5c210b5954d2; instruction-enhance/realization.md#R39@9e89bd1c55be |
| R12 | thin | no judge test reaches the classify edge; the tied base is untested | 2026-12-15 | a534cba50 | instruction-enhance/judge/README.md#R12@7492f5725159; instruction-enhance/realization.md#R12@6ea931d72c03 |
| R14 | thin | the UC3.2 half is carried only by a mock | 2026-12-15 | a534cba50 | instruction-enhance/judge/README.md#R14@9e6bde5e6ab7; instruction-enhance/realization.md#R14@d718e82bf804 |
| R36 | thin | no test covers subsections without an id | 2026-12-15 | a534cba50 | instruction-enhance/judge/README.md#R36@39e8b602332d; instruction-enhance/realization.md#R36@55f0a5e1118a |

## Readiness

| Spec | Sections | Date | Commit | Inputs |
| --- | --- | --- | --- | --- |
| instruction-enhance/README.md | all | 2026-12-15 | b524f912c | instruction-enhance/README.md@c84d6d644aea |
| instruction-enhance/judge/README.md | Use cases, Criteria | 2026-12-15 | a534cba50 | instruction-enhance/judge/README.md@40f71fcc1e51 |
