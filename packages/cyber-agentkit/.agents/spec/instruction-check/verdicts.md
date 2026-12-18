# Verdicts: instruction-check

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | edges R1-E1, E2; tests checker E2; command E4, E11 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R1@5d2ffc1299c8; instruction-check/realization.md#R1@4e204c3dcb1f |
| R2 | holds | edges R2-E1, E2; tests checker E2; command E1, E4 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R2@5c3b2e665d19; instruction-check/realization.md#R2@3123882ae70b |
| R3 | holds | edges R3-E1, E2; tests checker E3; command E2 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R3@f13cd41ac78c; instruction-check/realization.md#R3@eeb47f0d44b8 |
| R4 | holds | edges R4-E1..E3; tests check-instruction-file, instruction-check.command | 2026-12-14 | e02ca4086 |  | instruction-check/README.md#R4@cec1c348ebe8; instruction-check/realization.md#R4@3603abba98f2 |
| R5 | holds | edges R5-E1; tests command E5 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R5@47357ea4fa1e; instruction-check/realization.md#R5@71e6a0c5d4ef |
| R6 | holds | edges R6-E1, E2; tests checker E4; command E6 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R6@b1e9201f2462; instruction-check/realization.md#R6@85572325c01d |
| R7 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R7@45c4fef1ffdb; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R7@597fd292a0e0 |
| R8 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R8@35c9af6d658d; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R8@79618a4590f5 |
| R9 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R9@ad5f09e941a9; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R9@bb7ca984fa24 |
| R10 | holds | edges R10-E1, E2; tests checker E5; command E10 | 2026-12-14 | 62d2848db |  | instruction-check/README.md#R10@860c719179f8; instruction-check/realization.md#R10@85c2b4bb09dc |
| R11 | holds | edges and tests pass: R11-E1 check-instruction-file E6, E7 \| R11-E2 instruction-check.command E12 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R11@fe80a87bccc7; instruction-check/realization.md#R11@cdd3d1cc1b12 |
| R12 | holds | edges and tests pass: R12-E1 check-instruction-file E6, E7 \| R12-E2 instruction-check.command E12 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R12@e7d45dbc7f98; instruction-check/realization.md#R12@d6c4b1f59036 |
| R13 | holds | edges R13-E1, E2; tests checker E7; command E12 | 2026-12-14 | 97c9e329a |  | instruction-check/README.md#R13@9b01fed8604e; instruction-check/realization.md#R13@cd7a251ea361 |
| R14 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R14@556627be320b; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R14@587bdb96d63f |
| R15 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R15@0cc119af4269; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R15@d3f0f2043e9e |
| R16 | holds | R16-E1 check-instruction-file E5, E12 (2 passed); R16-E2 instruction-check.command E19 (1 passed) | 2026-12-16 | b4b4364f1 |  | instruction-check/README.md#R16@14b3926660a2; instruction-check/realization.md#R16@03151e186626 |
| R17 | holds | edges and tests pass: R17-E1 check-instruction-file E15 \| R17-E2 check-instruction-file E20 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R17@6dbd3156b3b0; instruction-check/realization.md#R17@710f0a83fd13 |
| R18 | holds | edges and tests pass: R18-E1 check-instruction-file E16 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R18@1605fd0e9e98; instruction-check/realization.md#R18@600ddd9d5739 |
| R19 | holds | edges and tests pass: R19-E1 check-instruction-file E17 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R19@c9db96ad9cba; instruction-check/realization.md#R19@d1bb9cc5b553 |
| R20 | holds | edges and tests pass: R20-E1 check-instruction-file E18 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R20@9219a9858c8d; instruction-check/realization.md#R20@9591568af331 |
| R21 | holds | edges and tests pass: R21-E1 check-instruction-file E19, E20 \| R21-E2 parse-instruction-file E42, E53, E58 | 2026-12-16 | 885aeb852 |  | instruction-check/README.md#R21@7f74c3189a2b; instruction-check/realization.md#R21@5cce78d02142 |
| R22 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R22@afeb7576b385; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R22@3c8f62c25e8f |
| R23 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R23@e34d9ef63410; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R23@cc385b41fd5e |
| R24 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-check/README.md#R24@7a45e1b651f7; packages/cyber-agentkit/.agents/spec/instruction-check/realization.md#R24@9826c42f2e34 |

## Readiness

| Spec | Sections | Judge | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- |
| instruction-check/README.md | all |  | 2026-12-16 | bc42c7ed0 | instruction-check/README.md@4c1a71cea9f1 |
| README.md | all | claude-sonnet-5-5 | 2026-12-17 | b2f59a15d | README.md@e3c6f9e514da |
