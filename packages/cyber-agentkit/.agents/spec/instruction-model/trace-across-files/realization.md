---
metadata:
  ail: "0.1"
  ail.implements.trace-across-files: ./README.md
  ail.imports.overrides: ../../../../src/instruction-language/overrides.ts
  ail.imports.reference-place: ../../../../src/references/reference-place.ts
  ail.imports.trace-instruction-id: ../../../../src/instruction-language/trace-instruction-id.ts
---

# Realization: trace-across-files

The realization of the [trace-across-files](README.md) spec: for each criterion, the collaboration that carries it out,
in `src/instruction-language/`: the uses of a declaration, and what an override says of it.

## R1

- **R1.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R1, R2, R6: a named other file adds the depends edges that name the declaration`.
  <!-- ail sdd.from: trace-instruction-id -->

## R2

- **R2.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R1, R2, R6: a named other file adds the depends edges that name the declaration`.
  <!-- ail sdd.from: trace-instruction-id -->

## R3

- **R3.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R3, R4, R5: the same-file refusals still hold when other files are named`.
  <!-- ail sdd.from: trace-instruction-id -->

## R4

- **R4.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R3, R4, R5: the same-file refusals still hold when other files are named`.
  <!-- ail sdd.from: trace-instruction-id -->

## R5

- **R5.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R3, R4, R5: the same-file refusals still hold when other files are named`.
  <!-- ail sdd.from: trace-instruction-id -->

## R6

- **R6.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R1, R2, R6: a named other file adds the depends edges that name the declaration`.
  <!-- ail sdd.from: trace-instruction-id -->

## R7

- **R7.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R7: with no other file named, the trace lists only the same-file dependents`.
  <!-- ail sdd.from: trace-instruction-id -->

## R8

- **R8.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R8: a named other file that does not opt in adds no dependent`.
  <!-- ail sdd.from: trace-instruction-id -->

## R9

- **R9.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R9: a whole-file depends edge is not a dependent of a section id`.
  <!-- ail sdd.from: trace-instruction-id -->

## R10

- **R10.1** (induced) caller -> trace: integration test `src/instruction-language/trace-instruction-id-across.test.ts` `R10: look-alike text in a named other file is not a dependent`.
  <!-- ail sdd.from: trace-instruction-id -->

## R15

- **R15.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R15: the command says which file it could not tell of`.
  <!-- ail sdd.from: reference-place -->
- **R15.2** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R15: a file that lists the traced one is an override, through a third named file too`.
  <!-- ail sdd.from: overrides -->
- **R15.3** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R15: two files that do not show which applies above the other are no override, and the answer says so`.
  <!-- ail sdd.from: overrides -->
- **R15.4** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R15: the file below, and one that does not opt in, are no override`.
  <!-- ail sdd.from: overrides -->
- **R15.5** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R15, rename R20, delete R26: a user or a local file is an override with no list to say so`.
  <!-- ail sdd.from: reference-place -->

## R16

- **R16.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R16, R17: the command tells from the folders which file is the override`.
  <!-- ail sdd.from: reference-place -->
- **R16.2** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R16, R17: lists where an override replaces, removes, and cites a statement, each with its file and line`.
  <!-- ail sdd.from: overrides -->

## R17

- **R17.1** (induced) command -> place: integration test `src/instruction-design/instruction-override.command.test.ts` `trace R16, R17: the command tells from the folders which file is the override`.
  <!-- ail sdd.from: reference-place -->
- **R17.2** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R16, R17: lists where an override replaces, removes, and cites a statement, each with its file and line`.
  <!-- ail sdd.from: overrides -->
- **R17.3** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R17: a section that matches is a replacement, and an item of the list that names it a citation`.
  <!-- ail sdd.from: overrides -->
- **R17.4** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R17: under a section that replaces the whole one, a statement stands in for none`.
  <!-- ail sdd.from: overrides -->
- **R17.5** (induced) trace -> overrides: integration test `src/instruction-language/override-uses.test.ts` `R17: a citation by a short key is one too`.
  <!-- ail sdd.from: overrides -->

## Untraced

- R11
- R12
- R13
- R14
