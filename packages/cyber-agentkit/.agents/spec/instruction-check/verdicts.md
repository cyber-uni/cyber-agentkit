# Verdicts: instruction-check

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | edges R1-E1, E2; tests checker E2; command E4, E11 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R1@5d2ffc1299c8; instruction-check/realization.md#R1@4e204c3dcb1f |
| R2 | holds | edges R2-E1, E2; tests checker E2; command E1, E4 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R2@5c3b2e665d19; instruction-check/realization.md#R2@3123882ae70b |
| R3 | holds | edges R3-E1, E2; tests checker E3; command E2 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R3@f13cd41ac78c; instruction-check/realization.md#R3@eeb47f0d44b8 |
| R5 | holds | edges R5-E1; tests command E5 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R5@47357ea4fa1e; instruction-check/realization.md#R5@71e6a0c5d4ef |
| R6 | holds | edges R6-E1, E2; tests checker E4; command E6 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R6@b1e9201f2462; instruction-check/realization.md#R6@85572325c01d |
| R7 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R7@45c4fef1ffdb; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R7@597fd292a0e0 |
| R8 | holds | edges R8-E1, E2, E3, E4, E5; tests find-section E4, E9; instruction-check.command E9, E16, E23 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R8@059544c2285d; instruction-check/realization.md#R8@79618a4590f5 |
| R9 | holds | edges R9-E1; tests instruction-check.command E3, E5, E6, E9 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R9@f8a25500e5bb; instruction-check/realization.md#R9@bb7ca984fa24 |
| R10 | holds | edges R10-E1, E2; tests check-instruction-file E5; instruction-check.command E10 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R10@156567d1e0f7; instruction-check/realization.md#R10@85c2b4bb09dc |
| R11 | holds | edges and tests pass: R11-E1 check-instruction-file E6, E7 \| R11-E2 instruction-check.command E12 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R11@fe80a87bccc7; instruction-check/realization.md#R11@cdd3d1cc1b12 |
| R12 | holds | edges R12-E1, E2; tests check-instruction-file E6, E7; instruction-check.command E12 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R12@bec32b984893; instruction-check/realization.md#R12@d6c4b1f59036 |
| R13 | holds | edges R13-E1, E2; tests checker E7; command E12 | 2026-12-14 | 97c9e329a |  | instruction-check/README.md#R13@9b01fed8604e; instruction-check/realization.md#R13@cd7a251ea361 |
| R14 | holds | edges R14-E1, E2, E3; tests check-instruction-file E9; resolve-edges E8, E9; instruction-check.command E17 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R14@c4f8983f6d35; instruction-check/realization.md#R14@587bdb96d63f |
| R15 | holds | edges R15-E1, E2, E3; tests check-instruction-file E10, E11; parse-instruction-file E29, E30, E31; instruction-check.command E18 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R15@b424d3b0652b; instruction-check/realization.md#R15@d3f0f2043e9e |
| R16 | holds | edges R16-E1, E2; tests check-instruction-file E5, E12; instruction-check.command E19 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R16@a237a7daebb1; instruction-check/realization.md#R16@03151e186626 |
| R17 | holds | edges R17-E1, E2; tests check-instruction-file E15, E23 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R17@303092eae679; instruction-check/realization.md#R17@1200a9a49291 |
| R18 | holds | edges R18-E1; tests check-instruction-file E16, E24 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R18@819a4517a567; instruction-check/realization.md#R18@89156eb49cec |
| R19 | holds | edges R19-E1; tests check-instruction-file E17 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R19@5977979888bb; instruction-check/realization.md#R19@d1bb9cc5b553 |
| R20 | holds | edges R20-E1; tests check-instruction-file E18 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R20@e346b782db27; instruction-check/realization.md#R20@9591568af331 |
| R21 | holds | edges R21-E1, E2; tests check-instruction-file E19, E20; parse-instruction-file E42, E53, E58 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R21@1bf6e32e1b3f; instruction-check/realization.md#R21@5cce78d02142 |
| R22 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R22@afeb7576b385; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R22@3c8f62c25e8f |
| R23 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R23@e34d9ef63410; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R23@cc385b41fd5e |
| R24 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R24@7a45e1b651f7; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R24@9826c42f2e34 |
| R25 | holds | edges R25-E1; tests check-instruction-file E22 passed | 2026-12-22 | 3450e1242 |  | instruction-check/README.md#R25@e93f0a1b34e5; instruction-check/realization.md#R25@a7ceb1867fdc |
| R26 | holds | edges R26-E1, E2; tests check-instruction-file E3; instruction-check.command E2 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R26@3c6726e541f9; instruction-check/realization.md#R26@7e28db1fcf43 |
| R27 | holds | edges R27-E1, E2; tests find-section E12; instruction-check.command E18, E25, E26 passed | 2026-12-22 | 3450e1242 |  | instruction-check/README.md#R27@fed1520456b9; instruction-check/realization.md#R27@baa0c37664e0 |
| R28 | holds | edges R28-E1; tests instruction-check.command E8, E24 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R28@64e4c14a60ec; instruction-check/realization.md#R28@41072696e993 |
| R29 | holds | edges R29-E1, E2; tests check-instruction-file E2, E24; instruction-check.command E4 passed | 2026-12-22 | dbad1b975 |  | instruction-check/README.md#R29@a257261c4c01; instruction-check/realization.md#R29@e3c4e51809f8 |
| R30 | holds | edges R30-E1; integration test mentions.test 'is no edge, and fails the check when it names nothing' passed | 2026-12-22 | 3450e1242 |  | instruction-check/README.md#R30@be5458b56858; instruction-check/realization.md#R30@e3ac61d1f33c |
| R38 | holds | edges R38.1, R38.2; tests instruction-check.command E10, E35, E34; instruction-short-keys.command E38 passed | 2026-12-23 | 3e32ebcf5 |  | instruction-check/README.md#R38@0bbd61a1b09a; instruction-check/realization.md#R38@b91509dfd6d7 |
| R43 | holds | edges R43.1; tests instruction-short-keys.command E38, E40 passed | 2026-12-23 | 3e32ebcf5 |  | instruction-check/README.md#R43@9aae4b687170; instruction-check/realization.md#R43@da3923724a20 |
| R44 | holds | edges R44.1; tests instruction-short-keys.command E39 passed | 2026-12-23 | 3e32ebcf5 |  | instruction-check/README.md#R44@136d7d4a86b8; instruction-check/realization.md#R44@ebda80e38b2f |
| R53 | holds | edges R53.1, R53.2; tests language-version E22; instruction-version.command R53 | 2026-12-28 | d848761b3 |  | .agents/spec/instruction-check/README.md#R53@2aaf9acf884f; .agents/spec/instruction-check/realization.md#R53@0540fc1beb7b |

## Readiness

| Spec | Sections | Statements | Judge | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| instruction-check/README.md | all |  |  | 2026-12-16 | bc42c7ed0 | instruction-check/README.md@4c1a71cea9f1 |
| README.md | all |  | claude-opus-5-6 | 2026-12-23 | 8fee4fe10 | README.md@a9d3e3961c2b |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 2, 0 |  | claude-opus-5-6 (same-model) |  |  | C7 K1: lists R49 as a failing problem, and its definition does not cover a list that names a file twice; C5 R49: whether two sections of one file in the list name that file twice has two readings |  |  | 293544beb94b | 2026-12-28 | f3abdf0ee |
| README.md | 0 |  | claude-sonnet-5-6 |  |  |  |  |  | 38dcd8b51ca8 | 2026-12-28 | d848761b3 |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | 8f49c887327c | 2026-12-27 | 88b7ce001 |
