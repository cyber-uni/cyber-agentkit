# Verdicts: instruction-check

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | edges R1-E1, E2; tests checker E2; command E4, E11 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R1@5d2ffc1299c8; instruction-check/realization.md#R1@4e204c3dcb1f |
| R2 | holds | edges R2-E1, E2; tests checker E2; command E1, E4 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R2@5c3b2e665d19; instruction-check/realization.md#R2@3123882ae70b |
| R3 | holds | edges R3-E1, E2; tests checker E3; command E2 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R3@f13cd41ac78c; instruction-check/realization.md#R3@eeb47f0d44b8 |
| R4 | holds | edges R4-E1..E3; tests check-instruction-file, instruction-check.command | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R4@cec1c348ebe8; instruction-check/realization.md#R4@3603abba98f2 |
| R5 | holds | edges R5-E1; tests command E5 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R5@47357ea4fa1e; instruction-check/realization.md#R5@71e6a0c5d4ef |
| R6 | holds | edges R6-E1, E2; tests checker E4; command E6 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R6@b1e9201f2462; instruction-check/realization.md#R6@85572325c01d |
| R7 | holds | edges R7-E1..E4; tests instruction-check.command, find-section | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R7@8fa5cca97dce; instruction-check/realization.md#R7@597fd292a0e0 |
| R8 | holds | edges R8-E1..E4; tests instruction-check.command, find-section | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R8@9a070e5a7ca3; instruction-check/realization.md#R8@9fd9bf0780d9 |
| R9 | holds | edges R9-E1; tests instruction-check.command | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R9@ff24e3ab66e0; instruction-check/realization.md#R9@bb7ca984fa24 |
| R10 | holds | edges R10-E1, E2; tests checker E5; command E10 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R10@860c719179f8; instruction-check/realization.md#R10@85c2b4bb09dc |
| R11 | holds | edges R11-E1, E2; tests checker E6, E7; command E12 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R11@88c32b566d03; instruction-check/realization.md#R11@cdd3d1cc1b12 |
| R12 | holds | edges R12-E1, E2; tests checker E6, E7; command E12 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R12@9abc7031d4cf; instruction-check/realization.md#R12@d6c4b1f59036 |
| R13 | holds | edges R13-E1, E2; tests checker E7; command E12 | 2026-12-14 | 97c9e329a |  | instruction-check/README.md#R13@9b01fed8604e; instruction-check/realization.md#R13@cd7a251ea361 |
| R14 | holds | edges R14-E1, E2, E3; tests check-instruction-file, instruction-check.command E17 | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R14@556627be320b; instruction-check/realization.md#R14@587bdb96d63f |
| R15 | holds | edges R15-E1..E3; tests check-instruction-file E10, E11; parse-instruction-file E29, E30, E31; instruction-check.command E18 | 2026-12-14 | 26fa321b7 |  | instruction-check/README.md#R15@fa5a35214cda; instruction-check/realization.md#R15@d3f0f2043e9e |
| R16 | holds | check-instruction-file E5, E12 passed | 2026-12-15 | 79f5435d9 |  | instruction-check/README.md#R16@14b3926660a2; instruction-check/realization.md#R16@a19494bd9d25 |

## Coverage marks

| Criterion | Mark | Found | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- |
| R16 | thin | the edge is labelled command to checker, but its tests stop at the checker; nothing tests the command's text, its JSON output, or its exit 0 with an informational problem | 2026-12-15 | bd8bb40c8 | instruction-check/README.md#R16@14b3926660a2; instruction-check/realization.md#R16@a19494bd9d25 |

## Readiness

| Spec | Sections | Date | Commit | Inputs |
| --- | --- | --- | --- | --- |
| instruction-check/README.md | all | 2026-12-15 | 77d42da95 | instruction-check/README.md@60dbe670bee4 |
