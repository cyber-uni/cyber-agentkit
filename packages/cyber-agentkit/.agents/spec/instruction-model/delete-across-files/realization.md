---
metadata:
  ail: "0.1"
  ail.implements.delete-across-files: ./README.md
  ail.imports.delete-instruction-text: ../../../../src/instruction-language/delete-instruction-text.ts
  ail.imports.overrides: ../../../../src/instruction-language/overrides.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
---

# Realization: delete-across-files

The realization of the [instruction-delete-across-files](README.md) spec: for each criterion on removing an entry or a section with its text, a
collaboration graph over the pieces that carry it out. The rest are not traced yet.

## R10

- **R10.1** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R10, R24, R25, R26: a statement an override replaces, removes, or cites is not deleted, and each place is named`.
  <!-- ail sdd.from: overrides -->

## R16

- **R16.1** (derived) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E3`.
  <!-- ail sdd.from: delete-instruction-text -->

## R17

- **R17.1** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `shows the text and writes nothing without --yes`.
  <!-- ail sdd.from: delete-instruction-text -->

## R18

- **R18.1** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `writes the file without the text with --yes`.
  <!-- ail sdd.from: delete-instruction-text -->
- **R18.2** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `a use in a named file refuses it, with no text shown, confirmed or not`.
  <!-- ail sdd.from: delete-instruction-text -->

## R20

- **R20.1** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `a use in a named file refuses it, with no text shown, confirmed or not`.
  <!-- ail sdd.from: delete-instruction-text -->

## R21

- **R21.1** (derived) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E5`.
  <!-- ail sdd.from: delete-instruction-text -->

## R22

- **R22.1** (derived) caller -> removal: [delete-with-text intent](../../../../src/instruction-language/delete-instruction-text.spec.md#intent). Tests: vitest tests `src/instruction-language/delete-instruction-text.test.ts#E6`.
  <!-- ail sdd.from: delete-instruction-text -->
- **R22.2** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `writes the file without the text with --yes`.
  <!-- ail sdd.from: delete-instruction-text -->

## R23

- **R23.1** (derived) caller -> command: integration test `src/instruction-design/instruction-delete.command.test.ts` `without --with-text, --yes changes nothing about the delete of the id`.
  <!-- ail sdd.from: delete-instruction-text -->

## R24

- **R24.1** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R10, R24, R25, R26: a statement an override replaces, removes, or cites is not deleted, and each place is named`.
  <!-- ail sdd.from: overrides -->
- **R24.2** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R24: with its text, what an override says of anything under it counts too`.
  <!-- ail sdd.from: overrides -->
- **R24.3** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R24: a deleted file that is an override itself is changed like any other`.
  <!-- ail sdd.from: overrides -->

## R25

- **R25.1** (derived) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `delete R25, R26: the command refuses and names the place in the override`.
  <!-- ail sdd.from: reference-place -->
- **R25.2** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R10, R24, R25, R26: a statement an override replaces, removes, or cites is not deleted, and each place is named`.
  <!-- ail sdd.from: overrides -->

## R26

- **R26.1** (derived) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `delete R25, R26: the command refuses and names the place in the override`.
  <!-- ail sdd.from: reference-place -->
- **R26.2** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R10, R24, R25, R26: a statement an override replaces, removes, or cites is not deleted, and each place is named`.
  <!-- ail sdd.from: overrides -->
- **R26.3** (derived) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R26: with its text, a citation of anything under it refuses too`.
  <!-- ail sdd.from: overrides -->
- **R26.4** (derived) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R15, rename R20, delete R26: a user or a local file is an override with no list to say so`.
  <!-- ail sdd.from: reference-place -->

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
- R11
- R12
- R14
- R15
