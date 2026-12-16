# Verdicts: reference

| Criterion | Verdict | Judged | Date | Commit | Reason | Inputs |
| --- | --- | --- | --- | --- | --- | --- |
| R170 | holds | edges R170-E1, E2; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R170@819b6f5c1046; reference/realization.md#R170@e5b280de364d |
| R171 | holds | edges R171-E1, E2; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R171@5c77518eda1a; reference/realization.md#R171@9f5218b104dd |
| R172 | holds | edges R172-E1, E2; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R172@61327b2e708b; reference/realization.md#R172@9eebbc373233 |
| R173 | holds | edges R173-E1, E2, E3; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R173@6194982c4c74; reference/realization.md#R173@4d749187b957 |
| R174 | holds | edges R174-E1, E2; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R174@0bf357c85ffb; reference/realization.md#R174@fd29de0090cc |
| R175 | holds | edge R175-E1; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R175@eb3b24dc0d47; reference/realization.md#R175@f1dc798ab5a1 |
| R176 | holds | edges R176-E1, E2; reference-composed-front integration tests | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R176@73f29efe031d; reference/realization.md#R176@ccf3d4010383 |
| R178 | holds | edges R178-E1 (R178 replace marker takes only the id of its own layer), R178-E2 (R170 section only a higher layer holds, and a replaced one, carry their own id) | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R178@0858c6c0491c; reference/realization.md#R178@35391d0e4361 |
| R179 | holds | edge R179-E1 (R179 comment that spans lines is plain text) | 2026-12-15 | 25882e4d4 |  | reference/resolve/README.md#R179@6ef08b8faf8c; reference/realization.md#R179@70bb34c92bbe |

## Coverage marks

| Criterion | Mark | Found | Date | Commit | Inputs |
| --- | --- | --- | --- | --- | --- |
| R170 | thin | A section nested under a matched parent (e.g. '# Front guide' / '## Tone' / '<!-- id: tone -->' in the lower layer, and a 'merge: patch' override repeating '# Front guide' / '## Tone' / text with no id comment) loses its id: under a matched parent the children take the inherited operation replace (R6), so the child keeps only the upper layer's own id. Every R170-R173/R178 integration test uses top-level sections only. | 2026-12-15 | 4cfecb6d5 | reference/resolve/README.md#R170@819b6f5c1046; reference/realization.md#R170@e5b280de364d |
| R173 | thin | A section nested under a matched parent (e.g. '# Front guide' / '## Tone' / '<!-- id: tone -->' in the lower layer, and a 'merge: patch' override repeating '# Front guide' / '## Tone' / text with no id comment) loses its id: under a matched parent the children take the inherited operation replace (R6), so the child keeps only the upper layer's own id. Every R170-R173/R178 integration test uses top-level sections only. | 2026-12-15 | 4cfecb6d5 | reference/resolve/README.md#R173@e4614b3108b4; reference/realization.md#R173@4d749187b957 |
