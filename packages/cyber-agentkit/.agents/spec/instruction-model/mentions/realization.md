---
metadata:
  ail: "1.0"
  ail.implements.mentions: ./README.md
  ail.imports.short-keys: ../../../../src/instruction-language/short-keys.ts
  ail.imports.parse-mentions: ../../../../src/instruction-language/parse-mentions.ts
---

# Realization: instruction-model mentions

The pieces: the reader of mentions (`parse-mentions.ts`), which finds them in the text, and the short keys
(`short-keys.ts`), which say what one written with a key names.

## R11

- **R11.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E7`.
  <!-- ail sdd.from: short-keys, parse-mentions -->

## Untraced

- R1
- R2
- R3
- R4
- R5
- R6
- R7
- R8
- R9
- R10
