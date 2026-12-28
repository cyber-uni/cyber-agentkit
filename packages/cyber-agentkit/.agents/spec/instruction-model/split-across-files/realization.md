---
metadata:
  ail: "0.1"
  ail.implements.split-across-files: ./README.md
  ail.imports.follow-overrides: ../../../../src/instruction-language/follow-overrides.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
  ail.imports.split-instruction-section: ../../../../src/instruction-language/split-instruction-section.ts
---

# Realization: split-across-files

The realization of the [split-across-files](README.md) spec: for each criterion, the collaboration that carries it out,
in `src/instruction-language/`: the change of the file itself, and of each file laid over it.

## R1

- **R1.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R1, R2, R3, R4: splitting remaps the depends edges in named files`.
  <!-- ail sdd.from: split-instruction-section -->

## R2

- **R2.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R1, R2, R3, R4: splitting remaps the depends edges in named files`.
  <!-- ail sdd.from: split-instruction-section -->

## R3

- **R3.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R1, R2, R3, R4: splitting remaps the depends edges in named files`.
  <!-- ail sdd.from: split-instruction-section -->
- **R3.2** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R3: a rewritten other-file edge is the chosen part full id path`.
  <!-- ail sdd.from: split-instruction-section -->

## R4

- **R4.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R26, R27, R28: what it writes under a heading of the second part goes with that part`.
  <!-- ail sdd.from: follow-overrides -->
- **R4.2** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R1, R2, R3, R4: splitting remaps the depends edges in named files`.
  <!-- ail sdd.from: split-instruction-section -->
- **R4.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R28: every citation of what the split moves follows it, in the override and the other named files`.
  <!-- ail sdd.from: follow-overrides -->

## R5

- **R5.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R5: a file that does not opt in is not rewritten`.
  <!-- ail sdd.from: split-instruction-section -->

## R6

- **R6.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R6, R7, R8, R13: a refused split rewrites no named file`.
  <!-- ail sdd.from: split-instruction-section -->

## R7

- **R7.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R6, R7, R8, R13: a refused split rewrites no named file`.
  <!-- ail sdd.from: split-instruction-section -->

## R8

- **R8.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R6, R7, R8, R13: a refused split rewrites no named file`.
  <!-- ail sdd.from: split-instruction-section -->

## R9

- **R9.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R9: an other-file edge with no chosen part rewrites no named file`.
  <!-- ail sdd.from: split-instruction-section -->

## R10

- **R10.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R10: with no other file named, the rewrite is the same-file split`.
  <!-- ail sdd.from: split-instruction-section -->

## R11

- **R11.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R11: a named other file that does not opt in is left as written`.
  <!-- ail sdd.from: split-instruction-section -->

## R12

- **R12.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R12: a whole-file depends edge is left as written`.
  <!-- ail sdd.from: split-instruction-section -->

## R13

- **R13.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R13, R29: refuses when it replaces the original with all under it, or takes it`.
  <!-- ail sdd.from: follow-overrides -->
- **R13.2** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R6, R7, R8, R13: a refused split rewrites no named file`.
  <!-- ail sdd.from: split-instruction-section -->

## R14

- **R14.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R14: look-alike text in a named other file stays as written`.
  <!-- ail sdd.from: split-instruction-section -->

## R16

- **R16.1** (induced) caller -> split: integration test `src/instruction-language/split-instruction-section-across.test.ts` `R16: an other-file edge that named a declaration in the second part follows its new id path`.
  <!-- ail sdd.from: split-instruction-section -->

## R26

- **R26.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R26.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R26, R27, R28: what it writes under a heading of the second part goes with that part`.
  <!-- ail sdd.from: follow-overrides -->

## R27

- **R27.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R27.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R26, R27, R28: what it writes under a heading of the second part goes with that part`.
  <!-- ail sdd.from: follow-overrides -->

## R28

- **R28.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R28.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R26, R27, R28: what it writes under a heading of the second part goes with that part`.
  <!-- ail sdd.from: follow-overrides -->
- **R28.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R28: its heading takes the label the second part then has`.
  <!-- ail sdd.from: follow-overrides -->
- **R28.4** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R28: an item that takes a section the split only moves names its new place`.
  <!-- ail sdd.from: follow-overrides -->
- **R28.5** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R28: every citation of what the split moves follows it, in the override and the other named files`.
  <!-- ail sdd.from: follow-overrides -->

## R29

- **R29.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R13, R29: refuses when it replaces the original with all under it, or takes it`.
  <!-- ail sdd.from: follow-overrides -->

## Untraced

- R15
- R17
- R18
- R19
- R20
- R21
- R22
- R23
- R24
- R25
