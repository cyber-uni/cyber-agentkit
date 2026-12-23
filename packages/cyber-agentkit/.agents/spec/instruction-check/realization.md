<!-- ail 1.0 -->

# Realization: instruction-check

The realization of the [instruction-check](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out: the checker and the finder in `src/instruction-language/`, and the two commands of the
`instruction` group in `src/instruction-design/`. The commands call the checker or the finder, which call the file reader.

## instruction-check#R1

- **R1-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R1-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`, `src/instruction-design/instruction-check.command.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R2

- **R2-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R2-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R3

- **R3-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R3-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R5

- **R5-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R6

- **R6-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R6-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R7

- **R7-E1** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R7-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E7`, `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R7-E3** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R7-E4** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R8

- **R8-E1** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R8-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R8-E3** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R8-E4** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
- **R8-E5** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E23`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R9

- **R9-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`, `src/instruction-design/instruction-check.command.test.ts#E5`, `src/instruction-design/instruction-check.command.test.ts#E6`, `src/instruction-design/instruction-check.command.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R10

- **R10-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R10-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R11

- **R11-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R11-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R12

- **R12-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R12-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R13

- **R13-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R13-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R14

- **R14-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R14-E2** (induced) checker -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R14-E3** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R15

- **R15-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E10`, `src/instruction-language/check-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R15-E2** (induced) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R15-E3** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R16

- **R16-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`, `src/instruction-language/check-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R16-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E19`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R17

- **R17-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R17-E2** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R18

- **R18-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E16`, `src/instruction-language/check-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R19

- **R19-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R20

- **R20-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E18`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R21

- **R21-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R21-E2** (induced) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E58`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-check#R22

- **R22-E1** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R22-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E21`, `src/instruction-design/instruction-check.command.test.ts#E22`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R23

- **R23-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R23-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R24

- **R24-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R24-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R25

- **R25-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R26

- **R26-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R26-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R27

- **R27-E1** (induced) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R27-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`, `src/instruction-design/instruction-check.command.test.ts#E25`, `src/instruction-design/instruction-check.command.test.ts#E26`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R28

- **R28-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E24`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R29

- **R29-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`, `src/instruction-language/check-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R29-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->


## instruction-check#R30

- **R30-E1** (induced) command -> checker: integration test `src/instruction-language/mentions.test.ts` `is no edge, and fails the check when it names nothing`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R30-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E36`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R31

- **R31-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R36

- **R36-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E31`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R37

- **R37-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E32`, `src/instruction-design/instruction-check.command.test.ts#E33`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R38

- **R38-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`, `src/instruction-design/instruction-check.command.test.ts#E34`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->

## instruction-check#R39

- **R39-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R40

- **R40-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R41

- **R41-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-check#R42

- **R42-E1** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/missed-opt-in.test.ts#E27`, `src/instruction-language/missed-opt-in.test.ts#E28`.
  <!-- ail sdd.from: src/instruction-language/missed-opt-in.ts -->
- **R42-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E37`.
  <!-- ail sdd.from: src/instruction-design/instruction.command.ts -->
