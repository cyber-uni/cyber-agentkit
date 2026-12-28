---
metadata:
  ail: "0.1"
  ail.implements.merge-across-files: ./README.md
  ail.imports.follow-overrides: ../../../../src/instruction-language/follow-overrides.ts
  ail.imports.merge-instruction-section: ../../../../src/instruction-language/merge-instruction-section.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
---

# Realization: merge-across-files

The realization of the [merge-across-files](README.md) spec: for each criterion, the collaboration that carries it out,
in `src/instruction-language/`: the change of the file itself, and of each file laid over it.

## R1

- **R1.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R1, R2, R3, R4: merging remaps the depends edges in named files`.
  <!-- ail sdd.from: merge-instruction-section -->

## R2

- **R2.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R1, R2, R3, R4: merging remaps the depends edges in named files`.
  <!-- ail sdd.from: merge-instruction-section -->

## R3

- **R3.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R1, R2, R3, R4: merging remaps the depends edges in named files`.
  <!-- ail sdd.from: merge-instruction-section -->

## R4

- **R4.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R21, R22, R23: its section for the dropped one goes under its section for the kept one`.
  <!-- ail sdd.from: follow-overrides -->
- **R4.2** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R1, R2, R3, R4: merging remaps the depends edges in named files`.
  <!-- ail sdd.from: merge-instruction-section -->
- **R4.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R23: it becomes a subsection of the one it has for the kept one, with every citation of what moves`.
  <!-- ail sdd.from: follow-overrides -->

## R5

- **R5.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R5: a file that does not opt in is not rewritten`.
  <!-- ail sdd.from: merge-instruction-section -->

## R6

- **R6.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R6, R7, R8, R12: a refused merge rewrites no named file`.
  <!-- ail sdd.from: merge-instruction-section -->

## R7

- **R7.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R6, R7, R8, R12: a refused merge rewrites no named file`.
  <!-- ail sdd.from: merge-instruction-section -->

## R8

- **R8.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R6, R7, R8, R12: a refused merge rewrites no named file`.
  <!-- ail sdd.from: merge-instruction-section -->

## R9

- **R9.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R9: with no other file named, the rewrite is the same-file merge`.
  <!-- ail sdd.from: merge-instruction-section -->

## R10

- **R10.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R10: a named other file that does not opt in is left as written`.
  <!-- ail sdd.from: merge-instruction-section -->

## R11

- **R11.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R11: a whole-file depends edge is left as written`.
  <!-- ail sdd.from: merge-instruction-section -->

## R12

- **R12.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R12, R24: refuses when it replaces the kept one with all under it, or its list takes the kept or the dropped one`.
  <!-- ail sdd.from: follow-overrides -->
- **R12.2** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R6, R7, R8, R12: a refused merge rewrites no named file`.
  <!-- ail sdd.from: merge-instruction-section -->

## R13

- **R13.1** (induced) caller -> merge: integration test `src/instruction-language/merge-instruction-section-across.test.ts` `R13: look-alike text in a named other file stays as written`.
  <!-- ail sdd.from: merge-instruction-section -->

## R21

- **R21.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R21.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R21, R22, R23: its section for the dropped one goes under its section for the kept one`.
  <!-- ail sdd.from: follow-overrides -->

## R22

- **R22.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R22.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R21, R22, R23: its section for the dropped one goes under its section for the kept one`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22, R23: what it removes and was written over goes along, and an over that matched still does`.
  <!-- ail sdd.from: follow-overrides -->

## R23

- **R23.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `move, split, merge R19 to R29: each command changes the override`.
  <!-- ail sdd.from: reference-place -->
- **R23.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R21, R22, R23: its section for the dropped one goes under its section for the kept one`.
  <!-- ail sdd.from: follow-overrides -->
- **R23.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R23: it becomes a subsection of the one it has for the kept one, with every citation of what moves`.
  <!-- ail sdd.from: follow-overrides -->
- **R23.4** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22, R23: what it removes and was written over goes along, and an over that matched still does`.
  <!-- ail sdd.from: follow-overrides -->

## R24

- **R24.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R12, R24: refuses when it replaces the kept one with all under it, or its list takes the kept or the dropped one`.
  <!-- ail sdd.from: follow-overrides -->

## Untraced

- R14
- R15
- R16
- R17
- R18
- R19
- R20
