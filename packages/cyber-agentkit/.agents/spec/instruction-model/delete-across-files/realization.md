---
metadata:
  ail: "1.0"
  ail.implements.delete-across-files: ./README.md
  ail.imports.delete-instruction-text: ../../../../src/instruction-language/delete-instruction-text.ts
---

# Realization: delete-across-files

The realization of the [instruction-delete-across-files](README.md) spec: for each criterion on removing an entry or a section with its text, a
collaboration graph over the pieces that carry it out. The rest are not traced yet.

## R16

- **R16.1** (induced) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E3`.
  <!-- ail sdd.from: delete-instruction-text -->

## R17

- **R17.1** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `shows the text and writes nothing without --yes`.
  <!-- ail sdd.from: delete-instruction-text -->

## R18

- **R18.1** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `writes the file without the text with --yes`.
  <!-- ail sdd.from: delete-instruction-text -->
- **R18.2** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `a use in a named file refuses it, with no text shown, confirmed or not`.
  <!-- ail sdd.from: delete-instruction-text -->

## R20

- **R20.1** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `a use in a named file refuses it, with no text shown, confirmed or not`.
  <!-- ail sdd.from: delete-instruction-text -->

## R21

- **R21.1** (induced) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E5`.
  <!-- ail sdd.from: delete-instruction-text -->

## R22

- **R22.1** (induced) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E6`.
  <!-- ail sdd.from: delete-instruction-text -->
- **R22.2** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `writes the file without the text with --yes`.
  <!-- ail sdd.from: delete-instruction-text -->

## R23

- **R23.1** (induced) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `without --with-text, --yes changes nothing about the delete of the id`.
  <!-- ail sdd.from: delete-instruction-text -->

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
- R11
- R12
- R14
- R15
