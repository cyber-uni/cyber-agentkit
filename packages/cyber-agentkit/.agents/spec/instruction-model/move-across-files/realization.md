---
metadata:
  ail: "0.1"
  ail.implements.move-across-files: ./README.md
  ail.imports.follow-overrides: ../../../../src/instruction-language/follow-overrides.ts
  ail.imports.move-instruction-section: ../../../../src/instruction-language/move-instruction-section.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
---

# Realization: move-across-files

The realization of the [move-across-files](README.md) spec: for each criterion, the collaboration that carries it out,
in `src/instruction-language/`: the change of the file itself, and of each file laid over it.

## R1

- **R1.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R1, R2, R3, R4: moving updates the section and the depends edges in named files`.
  <!-- ail sdd.from: move-instruction-section -->

## R2

- **R2.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R1, R2, R3, R4: moving updates the section and the depends edges in named files`.
  <!-- ail sdd.from: move-instruction-section -->

## R3

- **R3.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R1, R2, R3, R4: moving updates the section and the depends edges in named files`.
  <!-- ail sdd.from: move-instruction-section -->
- **R3.2** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R3: an edge that named a subsection or an entry of the moved text follows the new id path`.
  <!-- ail sdd.from: move-instruction-section -->

## R4

- **R4.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R20, R21, R22: moves its section too, adds the heading of the new parent, and drops one left empty`.
  <!-- ail sdd.from: follow-overrides -->
- **R4.2** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R1, R2, R3, R4: moving updates the section and the depends edges in named files`.
  <!-- ail sdd.from: move-instruction-section -->

## R5

- **R5.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: move-instruction-section -->

## R6

- **R6.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: move-instruction-section -->

## R7

- **R7.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: move-instruction-section -->

## R8

- **R8.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: move-instruction-section -->

## R9

- **R9.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R9: with no other file named, the rewrite is the same-file move`.
  <!-- ail sdd.from: move-instruction-section -->

## R10

- **R10.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R10: a named other file that does not opt in is left as written`.
  <!-- ail sdd.from: move-instruction-section -->

## R11

- **R11.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R11: a whole-file depends edge is left as written`.
  <!-- ail sdd.from: move-instruction-section -->

## R12

- **R12.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R12, R23: refuses when a section it replaces or takes would gain or lose the moved one`.
  <!-- ail sdd.from: follow-overrides -->
- **R12.2** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R5, R6, R7, R8, R12: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: move-instruction-section -->

## R13

- **R13.1** (induced) caller -> move: integration test `src/instruction-language/move-instruction-section-across.test.ts` `R13: look-alike text in a named other file stays as written`.
  <!-- ail sdd.from: move-instruction-section -->

## R20

- **R20.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R20.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R20, R21, R22: moves its section too, adds the heading of the new parent, and drops one left empty`.
  <!-- ail sdd.from: follow-overrides -->

## R21

- **R21.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R21.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R20, R21, R22: moves its section too, adds the heading of the new parent, and drops one left empty`.
  <!-- ail sdd.from: follow-overrides -->

## R22

- **R22.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R22.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R20, R21, R22: moves its section too, adds the heading of the new parent, and drops one left empty`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: a section that keeps other text stays, and an item of its list names the new place`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.4** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: an emptied heading that a named file cites stays`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.5** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: an override with nothing for the moved section is left as written`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.6** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: the override still cites the statements it cited, in full, by a short key, or of its own`.
  <!-- ail sdd.from: follow-overrides -->

## R23

- **R23.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R23.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R12, R23: refuses when a section it replaces or takes would gain or lose the moved one`.
  <!-- ail sdd.from: follow-overrides -->

## Untraced

- R14
- R15
- R16
- R17
- R18
- R19
