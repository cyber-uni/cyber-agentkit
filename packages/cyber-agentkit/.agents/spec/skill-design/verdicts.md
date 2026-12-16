# Verdicts: skill-design

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R178 | holds | edge R178-E1; test input-hashes E6 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R178@84c430d3ce37; skill-design/realization.md#R178@eee04e35ad24 |
| R181 | holds | edges R181-E1, E2; tests input-hashes E5, stale-cases E1 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R181@2cf226b865e9; skill-design/realization.md#R181@f3fa660bf6d6 |
| R224 | holds | edges and tests pass: R224-E1 input-hashes E1 \| R224-E2 dependency-closure E1 | 2026-12-16 | 885aeb852 |  | skill-design/test/README.md#R224@1a241725ac46; skill-design/realization.md#R224@5c7f1bab8ec5 |
| R225 | holds | edges R225-E1..E3; tests input-hashes E2, closure E4, E6 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R225@62d633b34813; skill-design/realization.md#R225@2e2f1d35b220 |
| R226 | holds | edges and tests pass: R226-E1 input-hashes E3 \| R226-E2 dependency-closure E4 | 2026-12-16 | 885aeb852 |  | skill-design/test/README.md#R226@fc5dec7e7214; skill-design/realization.md#R226@129b95e05dce |
| R227 | holds | edges and tests pass: R227-E1 dependency-closure E1, E2, E3 \| R227-E2 resolve-edges E2, E3 \| R227-E3 stale-cases E3 \| R227-E4 section-address E1, E2 \| R227-E5 dependency-closure E13, E15 | 2026-12-16 | 885aeb852 |  | skill-design/test/README.md#R227@b9161dd40008; skill-design/realization.md#R227@977398aa1731 |
| R228 | holds | edge R228-E1; test input-hashes E4 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R228@ff146539f1c9; skill-design/realization.md#R228@cfffd05fbe3f |
| R229 | holds | edges R229-E1..E3; tests closure E1, E5, E11, stale-cases E2, input-hashes E8 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R229@3fac8b8c9064; skill-design/realization.md#R229@9c0a85b3bccf |
| R232 | holds | edges R232-E1..E5; tests dependency-closure, stale-cases | 2026-12-14 | e02ca4086 |  | skill-design/test/README.md#R232@d7fc78d70704; skill-design/realization.md#R232@83d3037a502e |
| R233 | holds | edges R233-E1, E2; tests closure E9, input-hashes E7 | 2026-12-13 | 9b3be226d |  | skill-design/test/README.md#R233@bfe8da8641e7; skill-design/realization.md#R233@668f39f5e74c |
| R234 | holds | edges R234-E1, E2; tests dependency-closure E13, E16; section-address E1; stale-cases E3 | 2026-12-14 | e02ca4086 |  | skill-design/test/README.md#R234@fb92cffcf248; skill-design/realization.md#R234@719f97beed6a |
| R235 | holds | edges and tests pass: R235-E1 dependency-closure E18 \| R235-E2 input-hashes E11 | 2026-12-16 | 885aeb852 |  | skill-design/test/README.md#R235@877b4f2ccdb6; skill-design/realization.md#R235@3998ac8b8914 |
| R236 | holds | edges R236-E1 to E2; tests passed | 2026-12-15 | 81132d162 |  | skill-design/README.md#R236@missing; skill-design/realization.md#R236@34fd3b91a92e |
| R237 | holds | edges R237-E1 to E6; tests passed | 2026-12-15 | 81132d162 |  | skill-design/README.md#R237@missing; skill-design/realization.md#R237@30260f16e0aa |
| R238 | holds | edges R238-E1 to E2; tests passed | 2026-12-15 | 81132d162 |  | skill-design/README.md#R238@missing; skill-design/realization.md#R238@3b139f8d6cfb |
| R239 | holds | edges and tests pass: R239-E1 dependency-closure E20 | 2026-12-16 | 885aeb852 |  | skill-design/test/README.md#R239@b6194d3def8b; skill-design/realization.md#R239@5bbc751a329f |

## Readiness

| Spec | Sections | Date | Commit | Inputs |
| --- | --- | --- | --- | --- |
| skill-design/README.md | all | 2026-12-16 | fe3ce4fc0 | skill-design/README.md@ecdc81904b64 |
| skill-design/test/README.md | all | 2026-12-16 | 4a5f7ab25 | skill-design/test/README.md@59d10edb76a5 |
