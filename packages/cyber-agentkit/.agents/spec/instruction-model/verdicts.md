# Verdicts: instruction-model

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | holds | edges R1-E1; tests parse E1 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R1@16c2ccccf402; instruction-model/realization.md#R1@e94325e8ea0f |
| R2 | holds | edges R2-E1, E2, E3; tests annotations E1; parse-instruction-file E2, E3, E5, E11, E13, E14, E15 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R2@69e776409516; instruction-model/realization.md#R2@6644e4d366a1 |
| R4 | holds | edges R4-E1, E2; tests resolve-edges E1, E3, E5, E6; parse E10 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R4@841c8caaddd0; instruction-model/realization.md#R4@3b903d8b3bf6 |
| R5 | holds | edges R5-E1..E4; tests parse-instruction-file E9, E12, E24, E27; section-address E3 | 2026-12-14 | e02ca4086 |  | instruction-model/README.md#R5@c632133742a5; instruction-model/realization.md#R5@7f6e456ecba1 |
| R6 | holds | edges R6-E1, E2, E3; tests resolve-edges E2, E4, E8, E9; section-address E1 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R6@11871d2c6c8e; instruction-model/realization.md#R6@15d29403504f |
| R7 | holds | edges R7-E1; tests parse E6 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R7@c735977a3270; instruction-model/realization.md#R7@292e5fc4b044 |
| R8 | holds | edges R8-E1, E2; tests annotations E2; parse E7 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R8@a651cef29e05; instruction-model/realization.md#R8@509e2b95507a |
| R9 | holds | edges R9-E1, E2; tests annotations E3; parse E8 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R9@42f536d1e6a1; instruction-model/realization.md#R9@3a7241958bfe |
| R10 | holds | edges R10-E1; tests schema E1, E2, E3, E4 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R10@3d6838cfd530; instruction-model/realization.md#R10@db1d45225d6c |
| R12 | holds | edges R12-E1; tests parse E17 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R12@f787a5a69eda; instruction-model/realization.md#R12@c0fb2006764f |
| R13 | holds | edges R13-E1; tests parse E16; schema E5 | 2026-12-13 | c90aa51e8 |  | instruction-model/README.md#R13@2e2675a21224; instruction-model/realization.md#R13@12d3adc2c613 |
| R14 | holds | edges R14-E1, E2, E3, E4, E5, E6; tests parse-instruction-file E22, E26; resolve-edges E7, E9; instruction-model-schema E6; section-address E1, E4 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R14@f6cc982f8898; instruction-model/realization.md#R14@65c4edc888cd |
| R15 | holds | edges R15-E1, E2; tests parse-instruction-file E3; find-section E1, E6 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R15@927bd79c6946; instruction-model/realization.md#R15@24cbb8c957e4 |
| R16 | holds | edges R16-E1; tests find-section E2, E7 | 2026-12-14 | 62d2848db |  | instruction-model/README.md#R16@f9ab72f53ab9; instruction-model/realization.md#R16@881621b59432 |
| R17 | holds | edges R17-E1; tests find-section E3 | 2026-12-14 | 62d2848db |  | instruction-model/README.md#R17@2c1b62bd19eb; instruction-model/realization.md#R17@df2da5b8c219 |
| R18 | holds | edges R18-E1, E2; tests find-section | 2026-12-14 | e02ca4086 |  | instruction-model/README.md#R18@fb36c8f4fd7a; instruction-model/realization.md#R18@09b7f1d80d45 |
| R19 | holds | edges R19-E1..E4; tests parse-instruction-file, section-address | 2026-12-14 | e02ca4086 |  | instruction-model/README.md#R19@f59806045eb7; instruction-model/realization.md#R19@16f787ea06dd |
| R20 | holds | edges R20-E1, E2; tests parse-instruction-file, section-address | 2026-12-14 | e02ca4086 |  | instruction-model/README.md#R20@78f74be7f557; instruction-model/realization.md#R20@474ff47d6a2d |
| R21 | holds | edges R21-E1, E2; tests parse-instruction-file E23, E25; instruction-model-schema E7 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R21@dc224f1e5723; instruction-model/realization.md#R21@38a23c0f00bf |
| R22 | holds | edges R22-E1, E2, E3; tests section-address E1, E4; resolve-edges E8; parse-instruction-file E26 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R22@04d22b4f2028; instruction-model/realization.md#R22@1a70a3920dd9 |
| R23 | holds | edges R23-E1, E2, E3; tests section-address E2; resolve-edges E8, E9, E10; instruction-model-schema E7 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R23@8fa526c99137; instruction-model/realization.md#R23@7553cf320722 |
| R24 | holds | edges R24-E1, E2; tests find-section, section-address | 2026-12-14 | e02ca4086 |  | instruction-model/README.md#R24@ddd037b55252; instruction-model/realization.md#R24@eb03f04bb459 |
| R27 | holds | edges R27-E1, E2; tests parse-instruction-file E29, E30, E33; section-address E9 | 2026-12-14 | 26fa321b7 |  | instruction-model/README.md#R27@e09d07b1bdf9; instruction-model/realization.md#R27@be11b8ea3463 |
| R28 | holds | edges R28-E1..E6; tests section-address E5, E6, E7, E8; find-section E12, E13; resolve-edges E12, E13 | 2026-12-14 | 26fa321b7 |  | instruction-model/README.md#R28@7424b11a2d21; instruction-model/realization.md#R28@178b9c6082fa |
| R29 | holds | edges R29-E1, E2; tests parse-instruction-file E31; resolve-edges E13 | 2026-12-14 | 26fa321b7 |  | instruction-model/README.md#R29@ea92d69ab204; instruction-model/realization.md#R29@52be2b4a4151 |
| R30 | holds | edges R30-E1, E4, E5, E2, E3; tests parse-instruction-file E32, E28; find-section E8, E14; section-address E1, E2, E3, E4; instruction-model-schema E8; resolve-edges E12, E11 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R30@bfcb924e701a; instruction-model/realization.md#R30@7f137e7cdb5d |
| R26 | unevaluated | untraced: no collaboration graph | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R26@42db0fdca7c6; instruction-model/realization.md#R26@missing |
| R31 | holds | edges R31-E1, E2; tests parse-instruction-file E29, E32; find-section E13 | 2026-12-14 | 26fa321b7 |  | instruction-model/README.md#R31@752c0a70064c; instruction-model/realization.md#R31@0acbe9140d1f |
| R32 | holds | edges R32-E1; tests passed | 2026-12-15 | 81132d162 |  | instruction-model/README.md#R32@634076f99b4e; instruction-model/realization.md#R32@08efd63b2714 |
| R33 | holds | edges R33-E1, E2, E3, E4, E5; tests parse-instruction-file E1, E34, E35, E36; dependency-closure E18; front-matter E4; instruction-explain.layers R33, R36, R37, R38, only layer, R33, R34, R36, R37, R38, top layer passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R33@93bb4774b7e8; instruction-model/realization.md#R33@53acdfb3a375 |
| R34 | holds | edges R34-E1, E2, E3, E4, E5, E6; tests parse-instruction-file E35; dependency-closure E18; instruction-explain.layers R34: a description-only plugin layer over a comment-form default makes the run read the reference whole, R34: with metadata.ail in the composed front matter, the run reads the reference by its sections, R34: a notice-only plugin layer adds no front matter, so the comment form still opts the reference in, R33, R34, R36, R37, R38, top layer passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R34@1f457bfbefef; instruction-model/realization.md#R34@c8581f84442b |
| R35 | holds | edges R35-E1, E2, E3; tests parse-instruction-file E36; front-matter E1, E4; instruction-explain.layers R33, R36, R37, R38, only layer passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R35@cb9ee40482db; instruction-model/realization.md#R35@3002df006d1c |
| R36 | holds | edges R36.1, R36.2, R36.3, R36.4, R36.5, R36.6, R36.7; tests front-matter E2, E3; parse-instruction-file E34, E37; instruction-explain.layers "R33, R36, R37, R38, only layer", "R33, R34, R36, R37, R38, top layer"; short-keys E14; declaration-inputs E17 passed | 2026-12-23 | 3e32ebcf5 |  | instruction-model/README.md#R36@ed905e5fb129; instruction-model/realization.md#R36@ca9e5284ee79 |
| R37 | holds | edges R37-E1, E2, E3, E4; tests front-matter E1; parse-instruction-file E38; instruction-explain.layers R33, R36, R37, R38, only layer, R33, R34, R36, R37, R38, top layer passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R37@b50606f87f1a; instruction-model/realization.md#R37@c4f53ccdb0ba |
| R38 | holds | edges R38-E1, E2, E3, E4; tests front-matter E3; parse-instruction-file E37; instruction-explain.layers R33, R36, R37, R38, only layer, R33, R34, R36, R37, R38, top layer passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R38@c19663a32b9c; instruction-model/realization.md#R38@4204711afdd4 |
| R39 | holds | R39-E1, E2; parse-instruction-file E31 and judge-sections E22 passed | 2026-12-16 | baf976fc1 |  | instruction-model/README.md#R39@ed29b1f4c1cb; instruction-model/realization.md#R39@a5226e036c03 |
| R40 | holds | edges R40-E1, E2, E3, E4, E5, E6, E7, E8; tests parse-instruction-file E39, E69, E70; judge-sections E22; check-instruction-file E12; apply-enhancement E10, E11; enhance.command E21; recognise-sections E9 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R40@8b528f15c2bc; instruction-model/realization.md#R40@24fdfe1932ac |
| R41 | holds | edges R41-E1, E2; tests annotations E4; parse-instruction-file E40 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R41@2c81050d44ab; instruction-model/realization.md#R41@9daa68e98f9a |
| R42 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-model/README.md#R42@c66b137deba1; packages/cyber-agentkit/.agents/spec/instruction-model/realization.md#R42@cc55fffda8ff |
| R43 | holds | edges R43-E1, E2; tests parse-instruction-file E42, E58; check-instruction-file E19, E20 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R43@f14ed27587ca; instruction-model/realization.md#R43@0bdce131f33a |
| R44 | holds | edges R44-E1; tests parse-instruction-file E41 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R44@11b7240e831d; instruction-model/realization.md#R44@d0ab50f44bc8 |
| R46 | holds | edges and tests pass: R46-E1 parse-instruction-file E44 | 2026-12-16 | 885aeb852 |  | instruction-model/README.md#R46@ee6e41c5358c; instruction-model/realization.md#R46@f91659dfb773 |
| R47 | holds | edges R47-E1; tests parse-instruction-file E45 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R47@b99f76c42c21; instruction-model/realization.md#R47@9efdd50d0836 |
| R48 | holds | edges R48-E1, E2; tests parse-instruction-file E46; resolve-edges E14 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R48@f3f31d51f233; instruction-model/realization.md#R48@1d15b9eae869 |
| R49 | holds | edges and tests pass: R49-E1 parse-instruction-file E47, E55 | 2026-12-16 | 885aeb852 |  | instruction-model/README.md#R49@b0792ba37427; instruction-model/realization.md#R49@f1039935e9d8 |
| R50 | holds | edges and tests pass: R50-E1 annotations E6 \| R50-E2 parse-instruction-file E48 | 2026-12-16 | 885aeb852 |  | instruction-model/README.md#R50@5b25576a747f; instruction-model/realization.md#R50@48fa10ee18a4 |
| R51 | holds | edges R51-E1, E2; tests annotations E5; parse-instruction-file E49 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R51@fad00d32b517; instruction-model/realization.md#R51@e92113304795 |
| R52 | holds | edges R52-E1; tests parse-instruction-file E50 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R52@de0fa58b355a; instruction-model/realization.md#R52@1b258e4d8afe |
| R53 | holds | edges R53-E1; tests parse-instruction-file E51 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R53@48a9487c2adc; instruction-model/realization.md#R53@d1d565091c47 |
| R55 | holds | edges R55-E1; tests instruction-model-schema E9 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R55@4e4f7173dc6e; instruction-model/realization.md#R55@a382a1c713a7 |
| R56 | holds | edges R56-E1, E2, E3; tests parse-instruction-file E41, E43, E55; section-address E10; check-instruction-file E23 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R56@97c03f58d38a; instruction-model/realization.md#R56@2e62b6c384e0 |
| R57 | holds | edges and tests pass: R57-E1 parse-instruction-file E41 \| R57-E2 find-section E15, E16 \| R57-E3 section-address E11 \| R57-E4 resolve-edges E14 | 2026-12-16 | 885aeb852 |  | instruction-model/README.md#R57@421c9bd93af7; instruction-model/realization.md#R57@5a84746966ac |
| R58 | holds | edges R58-E1, E2; tests parse-instruction-file E5, E53, E57; heading-annotation-run E1 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R58@8fce1d4bfee4; instruction-model/realization.md#R58@f9435962df82 |
| R59 | holds | edges R59-E1, E2; tests parse-instruction-file E45, E54; section-address E10 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R59@218add3c2c16; instruction-model/realization.md#R59@0a8b2d734707 |
| R60 | holds | 395 tests in packages/cyber-agentkit/src/instruction-language and src/instruction-design pass; gate --script pass | 2026-12-17 | 45688366a |  | packages/cyber-agentkit/.agents/spec/instruction-model/README.md#R60@98f5ce865276; packages/cyber-agentkit/.agents/spec/instruction-model/realization.md#R60@aec4f4f8dd1f |
| R61 | holds | edges R61-E1, E2; tests parse-instruction-file E5, E60; heading-annotation-run E1, E2 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R61@db07d316f358; instruction-model/realization.md#R61@360baa34d2d4 |
| R62 | holds | tests parse-instruction-file E61, E68 | 2026-12-28 | d848761b3 |  | .agents/spec/instruction-model/README.md#R62@cf173f11a70b; .agents/spec/instruction-model/realization.md#R62@6218d7eba86e |
| R63 | holds | edges R63-E1, E2; tests resolve-edges E3; lookup-instruction-file E1 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R63@88e4d70d50f6; instruction-model/realization.md#R63@320f3ce07378 |
| R64 | holds | edges R64-E1; tests parse-instruction-file E67 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R64@3f0e619b5183; instruction-model/realization.md#R64@9ed1e3c185d3 |
| R65 | holds | edges R65-E1, E2; tests parse-instruction-file E19; check-instruction-file E3 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R65@bfba2f6a4451; instruction-model/realization.md#R65@b67c5db86ce7 |
| R66 | holds | edges R66-E1, E2; tests parse-instruction-file E9, E24, E43; find-section E5, E10 passed | 2026-12-22 | dbad1b975 |  | instruction-model/README.md#R66@64f2830e5294; instruction-model/realization.md#R66@0f2f416c1336 |
| R70 | holds | edges R70.1; tests parse-instruction-file E61 | 2026-12-28 | d848761b3 |  | .agents/spec/instruction-model/README.md#R70@623a5c8ce29c; .agents/spec/instruction-model/realization.md#R70@7d206a9465e4 |

## Readiness

| Spec | Sections | Statements | Judge | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| instruction-model/README.md | all |  |  | 2026-12-16 | bc42c7ed0 | instruction-model/README.md@47dd7e716bff |
| README.md | all |  | claude-opus-5-6 | 2026-12-23 | 8fee4fe10 | README.md@41199abd5467 |

## Review rounds

| Spec | Findings | Left | Judge | Assumption | Showed | Found | Sorted | Council | Graded | Date | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| README.md | 1, 0 |  | claude-opus-5-6 (same-model) |  |  | C6 R68: what the model gives for a remove or over that is misplaced, or whose values do not match the IDs, is not said |  |  | 86a2ac2eef46 | 2026-12-28 | f3abdf0ee |
| README.md | 1, 1 | C5, R62: "as written" could mean the source text or the value YAML reads, C5, K2: "the version" had no one referent (both reworded after the round) | claude-sonnet-5-6 | that the words written for one version still have one reading once the reader knows two | the judge's last grade of the reworded K2, R62 and R70 left no finding | C3/C6, R62 and R70: nothing requires the report of an unknown version to name 0.1 as the version to write (fixed by instruction-check R53); C5, R62: "as written" could mean the source text or the value YAML reads, C5, K2: "the version" had no one referent (both reworded after the round) | outcome, outcome |  | f00d4a29ccad | 2026-12-28 | d848761b3 |

## Reader runs

| Spec | Reader | Intent | Date | Commit |
| --- | --- | --- | --- | --- |
| README.md | claude-sonnet-5-6 | 9be969252259 | 2026-12-27 | 88b7ce001 |
