---
metadata:
  ail: "1.0"
  ail.implements.instruction-format-spec: ./README.md
  ail.imports.instruction-command: ../../../src/instruction-design/instruction.command.ts
  ail.imports.format-instruction-file: ../../../src/instruction-language/format-instruction-file.ts
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.lookup-instruction-file: ../../../src/instruction-design/lookup-instruction-file.ts
  ail.imports.instruction-format: ../../../src/instruction-design/instruction-format.ts
---

# Realization: instruction-format

The realization of the [instruction-format](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The `instruction format` command and its path runner in `src/instruction-design/` take
paths, walk folders, and write files; they call the formatter in `src/instruction-language/`, which is pure text in, text
out, and renders through the file reader's layout of the annotation comments and the model.

## R1

- **R1.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E1`.
  <!-- ail sdd.from: instruction-command -->
- **R1.2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: format-instruction-file -->
- **R1.3** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: parse-instruction-file -->

## R2

- **R2.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: format-instruction-file -->
- **R2.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: parse-instruction-file -->

## R3

- **R3.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: format-instruction-file -->

## R4

- **R4.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E4`.
  <!-- ail sdd.from: format-instruction-file -->

## R5

- **R5.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: format-instruction-file -->
- **R5.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: parse-instruction-file -->

## R6

- **R6.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: format-instruction-file -->

## R7

- **R7.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: format-instruction-file -->
- **R7.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: parse-instruction-file -->

## R8

- **R8.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->
- **R8.2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: format-instruction-file -->

## R9

- **R9.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: format-instruction-file -->

## R10

- **R10.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: format-instruction-file -->

## R11

- **R11.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: format-instruction-file -->
- **R11.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: parse-instruction-file -->

## R12

- **R12.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: format-instruction-file -->

## R13

- **R13.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E10`.
  <!-- ail sdd.from: instruction-command -->
- **R13.2** (induced) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: lookup-instruction-file -->
- **R13.3** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E10`.
  <!-- ail sdd.from: format-instruction-file -->

## R14

- **R14.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E1`, `src/instruction-design/instruction-format.command.test.ts#E2`, `src/instruction-design/instruction-format.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## R15

- **R15.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->

## R16

- **R16.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->

## R17

- **R17.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E5`.
  <!-- ail sdd.from: instruction-command -->
- **R17.2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E12`, `src/instruction-language/format-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: format-instruction-file -->
- **R17.3** (induced) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: lookup-instruction-file -->
- **R17.4** (induced) formatter -> check: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E21`.
  <!-- ail sdd.from: format-instruction-file -->

## R18

- **R18.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E8`.
  <!-- ail sdd.from: instruction-command -->
- **R18.2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E13`.
  <!-- ail sdd.from: format-instruction-file -->

## R19

- **R19.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E10`, `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: format-instruction-file -->

## R20

- **R20.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`, `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: format-instruction-file -->

## R21

- **R21.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R22

- **R22.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: format-instruction-file -->

## R23

- **R23.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: format-instruction-file -->

## R24

- **R24.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E6`, `src/instruction-design/instruction-format.command.test.ts#E7`.
  <!-- ail sdd.from: instruction-command -->

## R25

- **R25.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: format-instruction-file -->

## R26

- **R26.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: format-instruction-file -->

## R27

- **R27.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: format-instruction-file -->
- **R27.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: parse-instruction-file -->

## R28

- **R28.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: format-instruction-file -->

## R29

- **R29.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: format-instruction-file -->

## R30

- **R30.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`, `src/instruction-language/format-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: format-instruction-file -->

## R31

- **R31.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: format-instruction-file -->

## R32

- **R32.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: format-instruction-file -->

## R34

- **R34.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R35

- **R35.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R36

- **R36.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R37

- **R37.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R38

- **R38.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R39

- **R39.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: format-instruction-file -->

## R40

- **R40.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## R41

- **R41.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E16`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: format-instruction-file -->
- **R41.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: parse-instruction-file -->

## R42

- **R42.1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: format-instruction-file -->
- **R42.2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: parse-instruction-file -->

## R43

- **R43.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-format -->

## R44

- **R44.1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E11`.
  <!-- ail sdd.from: instruction-format -->
