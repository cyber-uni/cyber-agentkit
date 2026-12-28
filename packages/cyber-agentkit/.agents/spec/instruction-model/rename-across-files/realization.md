---
metadata:
  ail: "0.1"
  ail.implements.rename-across-files: ./README.md
  ail.imports.follow-overrides: ../../../../src/instruction-language/follow-overrides.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
  ail.imports.rename-instruction-id: ../../../../src/instruction-language/rename-instruction-id.ts
---

# Realization: rename-across-files

The realization of the [rename-across-files](README.md) spec: for each criterion, the collaboration that carries it out,
in `src/instruction-language/`: the change of the file itself, and of each file laid over it.

## R1

- **R1.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R1, R2, R3, R4: renaming updates the declaration and the depends edges in named files`.
  <!-- ail sdd.from: rename-instruction-id -->

## R2

- **R2.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R1, R2, R3, R4: renaming updates the declaration and the depends edges in named files`.
  <!-- ail sdd.from: rename-instruction-id -->

## R3

- **R3.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R1, R2, R3, R4: renaming updates the declaration and the depends edges in named files`.
  <!-- ail sdd.from: rename-instruction-id -->
- **R3.2** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R3: an address that used an id path keeps the rest of that path`.
  <!-- ail sdd.from: rename-instruction-id -->

## R4

- **R4.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R19, R20, R22: renames the label of the statement that replaces it, with every citation of either`.
  <!-- ail sdd.from: follow-overrides -->
- **R4.2** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R1, R2, R3, R4: renaming updates the declaration and the depends edges in named files`.
  <!-- ail sdd.from: rename-instruction-id -->

## R5

- **R5.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R5, R6, R7, R11: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: rename-instruction-id -->

## R6

- **R6.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R5, R6, R7, R11: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: rename-instruction-id -->

## R7

- **R7.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R5, R6, R7, R11: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: rename-instruction-id -->

## R8

- **R8.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R8: with no other file named, the rewrite is the same-file rename`.
  <!-- ail sdd.from: rename-instruction-id -->

## R9

- **R9.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R9: a named other file that does not opt in is left as written`.
  <!-- ail sdd.from: rename-instruction-id -->

## R10

- **R10.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R10: a whole-file depends edge is left as written`.
  <!-- ail sdd.from: rename-instruction-id -->

## R11

- **R11.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R11, R23: refuses, and names the override, when it already has the new ID or a remove range takes in the old one`.
  <!-- ail sdd.from: follow-overrides -->
- **R11.2** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R5, R6, R7, R11: the same-file refusals still hold and rewrite no named file`.
  <!-- ail sdd.from: rename-instruction-id -->

## R12

- **R12.1** (induced) caller -> rename: integration test `src/instruction-language/rename-instruction-id-across.test.ts` `R12: look-alike text in a named other file stays as written`.
  <!-- ail sdd.from: rename-instruction-id -->

## R19

- **R19.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `rename R19: the command warns of a file it could not tell of`.
  <!-- ail sdd.from: reference-place -->
- **R19.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R19, R20, R22: renames the label of the statement that replaces it, with every citation of either`.
  <!-- ail sdd.from: follow-overrides -->
- **R19.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R19: the renamed file may be an override itself, whose replacement then is an added statement`.
  <!-- ail sdd.from: follow-overrides -->
- **R19.4** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R19: names a file it could not tell of, and leaves it`.
  <!-- ail sdd.from: follow-overrides -->

## R20

- **R20.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `rename R20, R23: the command changes the override with the guide, or refuses and changes neither`.
  <!-- ail sdd.from: reference-place -->
- **R20.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R19, R20, R22: renames the label of the statement that replaces it, with every citation of either`.
  <!-- ail sdd.from: follow-overrides -->
- **R20.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R20, R21: renames an ID of remove, and updates an over only when it matched`.
  <!-- ail sdd.from: follow-overrides -->
- **R20.4** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R15, rename R20, delete R26: a user or a local file is an override with no list to say so`.
  <!-- ail sdd.from: reference-place -->

## R21

- **R21.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R20, R21: renames an ID of remove, and updates an over only when it matched`.
  <!-- ail sdd.from: follow-overrides -->
- **R21.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R21: updates the over of a statement written over one that mentions the renamed ID`.
  <!-- ail sdd.from: follow-overrides -->

## R22

- **R22.1** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R4, R19, R20, R22: renames the label of the statement that replaces it, with every citation of either`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: renames the section that matches the renamed one by that id, by its heading or its bold ID`.
  <!-- ail sdd.from: follow-overrides -->
- **R22.3** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R22: a citation by a short key, an edge, and an item of the list follow the rename`.
  <!-- ail sdd.from: follow-overrides -->

## R23

- **R23.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `rename R20, R23: the command changes the override with the guide, or refuses and changes neither`.
  <!-- ail sdd.from: reference-place -->
- **R23.2** (induced) change -> overrides: integration test `src/instruction-language/override-changes.test.ts` `R11, R23: refuses, and names the override, when it already has the new ID or a remove range takes in the old one`.
  <!-- ail sdd.from: follow-overrides -->

## Untraced

- R13
- R14
- R15
- R16
- R17
- R18
