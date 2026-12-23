<!-- ail 1.0 -->

# Realization: instruction-format

The realization of the [instruction-format](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The `instruction format` command and its path runner in `src/instruction-design/` take
paths, walk folders, and write files; they call the formatter in `src/instruction-language/`, which is pure text in, text
out, and renders through the file reader's layout of the annotation comments and the model.

## instruction-format#R1

- **R1-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R1-E2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R1-E3** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R2

- **R2-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R2-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R3

- **R3-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R4

- **R4-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R5

- **R5-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R5-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R6

- **R6-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R7

- **R7-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R7-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R8

- **R8-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R8-E2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R9

- **R9-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R10

- **R10-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R11

- **R11-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R11-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E59`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R12

- **R12-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R13

- **R13-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R13-E2** (induced) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-design/lookup-instruction-file.ts -->
- **R13-E3** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R14

- **R14-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E1`, `src/instruction-design/instruction-format.command.test.ts#E2`, `src/instruction-design/instruction-format.command.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-format#R15

- **R15-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-format#R16

- **R16-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-format#R17

- **R17-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R17-E2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E12`, `src/instruction-language/format-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R17-E3** (induced) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-design/lookup-instruction-file.ts -->
- **R17-E4** (induced) formatter -> check: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E21`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R18

- **R18-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R18-E2** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R19

- **R19-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E10`, `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R20

- **R20-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`, `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R21

- **R21-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R22

- **R22-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R23

- **R23-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R24

- **R24-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E6`, `src/instruction-design/instruction-format.command.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-format#R25

- **R25-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R26

- **R26-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R27

- **R27-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R27-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R28

- **R28-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R29

- **R29-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R30

- **R30-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E8`, `src/instruction-language/format-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R31

- **R31-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R32

- **R32-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R34

- **R34-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R35

- **R35-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R36

- **R36-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R37

- **R37-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R38

- **R38-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R39

- **R39-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->

## instruction-format#R40

- **R40-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-format#R41

- **R41-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E16`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R41-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R42

- **R42-E1** (induced) command -> formatter: [format intent](../../../src/instruction-language/format-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/format-instruction-file.test.ts#E1`, `src/instruction-language/format-instruction-file.test.ts#E5`, `src/instruction-language/format-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/format-instruction-file.ts -->
- **R42-E2** (induced) formatter -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-format#R43

- **R43-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->

## instruction-format#R44

- **R44-E1** (induced) caller -> command: [format command intent](../../../src/instruction-design/instruction-format-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-format.command.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-design/instruction-format.ts -->
