# Verdicts: instruction-model

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | edges R1-E1; tests parse-instruction-file E1 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R1@16c2ccccf402; instruction-model/realization.md#R1@e94325e8ea0f |
| R2 | holds | edges R2-E1, E2, E3; tests annotations E1; parse E2, E3, E5, E11, E13, E14, E15 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R2@ad8b8b71ba92; instruction-model/realization.md#R2@6644e4d366a1 |
| R3 | holds | edges R3-E1; tests parse E4 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R3@c57f60bb60f0; instruction-model/realization.md#R3@b1909053886c |
| R4 | holds | edges R4-E1, E2; tests resolve-edges E1, E3, E5, E6; parse E10 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R4@841c8caaddd0; instruction-model/realization.md#R4@3b903d8b3bf6 |
| R5 | holds | edges R5-E1, E2; tests parse E9, E12 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R5@6636b2a9d050; instruction-model/realization.md#R5@da371e9fc6c6 |
| R6 | holds | edges R6-E1; tests resolve E2, E4 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R6@310349b66335; instruction-model/realization.md#R6@1f13e980d9e0 |
| R7 | holds | edges R7-E1; tests parse E6 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R7@c735977a3270; instruction-model/realization.md#R7@292e5fc4b044 |
| R8 | holds | edges R8-E1, E2; tests annotations E2, E3; parse E7 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R8@a651cef29e05; instruction-model/realization.md#R8@509e2b95507a |
| R9 | holds | edges R9-E1, E2; tests parse E8; schema E1-E4 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R9@42f536d1e6a1; instruction-model/realization.md#R9@3a7241958bfe |
| R10 | holds | edges R10-E1; tests schema E1-E4 | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R10@3d6838cfd530; instruction-model/realization.md#R10@db1d45225d6c |
| R11 | unevaluated | thin mark stands; edges R11-E1, R11-E2 hold; tests parse E2, E3 pass | 2026-12-13 | b8ae57950 |  | instruction-model/README.md#R11@3086aacb32e7; instruction-model/realization.md#R11@3408ac4ad70b |

## Coverage marks

| Criterion | Mark | Found | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- |
| R11 | thin | R11 says every slice-1 example in the design reads to "the model it shows", but the design document shows no model for any example, so the tests check a model the builder chose and R11 cannot fail against the design. | 2026-12-13 | 165205c94 | instruction-model/README.md#R11@3086aacb32e7 |

## Readiness

| Spec | Sections | Date | Commit | Inputs |
| --- | --- | --- | --- | --- |
| instruction-model/README.md | all | 2026-12-13 | 165205c94 | instruction-model/README.md@ce5503b7329a |
