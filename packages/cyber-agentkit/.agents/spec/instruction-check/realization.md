---
metadata:
  ail: "0.1"
  ail.implements.instruction-check: ./README.md
  ail.imports.instruction-command: ../../../src/instruction-design/instruction.command.ts
  ail.imports.check-instruction-file: ../../../src/instruction-language/check-instruction-file.ts
  ail.imports.find-section: ../../../src/instruction-language/find-section.ts
  ail.imports.resolve-edges: ../../../src/instruction-language/resolve-edges.ts
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.missed-opt-in: ../../../src/instruction-language/missed-opt-in.ts
  ail.imports.laid-over: ../../../src/instruction-language/laid-over.ts
---

# Realization: instruction-check

The realization of the [instruction-check](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out: the checker and the finder in `src/instruction-language/`, and the two commands of the
`instruction` group in `src/instruction-design/`. The commands call the checker or the finder, which call the file reader.

## R1

- **R1.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->
- **R1.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`, `src/instruction-design/instruction-check.command.test.ts#E11`.
  <!-- ail sdd.from: instruction-command -->

## R2

- **R2.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: check-instruction-file -->
- **R2.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->

## R3

- **R3.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: check-instruction-file -->
- **R3.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->

## R5

- **R5.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E5`.
  <!-- ail sdd.from: instruction-command -->

## R6

- **R6.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E4`.
  <!-- ail sdd.from: check-instruction-file -->
- **R6.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E6`.
  <!-- ail sdd.from: instruction-command -->

## R7

- **R7.1** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->
- **R7.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E7`, `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E13`.
  <!-- ail sdd.from: instruction-command -->
- **R7.3** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->
- **R7.4** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.
  <!-- ail sdd.from: instruction-command -->

## R8

- **R8.1** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: find-section -->
- **R8.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->
- **R8.3** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->
- **R8.4** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.
  <!-- ail sdd.from: instruction-command -->
- **R8.5** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E23`.
  <!-- ail sdd.from: instruction-command -->

## R9

- **R9.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`, `src/instruction-design/instruction-check.command.test.ts#E5`, `src/instruction-design/instruction-check.command.test.ts#E6`, `src/instruction-design/instruction-check.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## R10

- **R10.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`.
  <!-- ail sdd.from: check-instruction-file -->
- **R10.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`.
  <!-- ail sdd.from: instruction-command -->

## R11

- **R11.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: check-instruction-file -->
- **R11.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->

## R12

- **R12.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: check-instruction-file -->
- **R12.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->

## R13

- **R13.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: check-instruction-file -->
- **R13.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->

## R14

- **R14.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: check-instruction-file -->
- **R14.2** (derived) checker -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: resolve-edges -->
- **R14.3** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E17`.
  <!-- ail sdd.from: instruction-command -->

## R15

- **R15.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E10`, `src/instruction-language/check-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: check-instruction-file -->
- **R15.2** (derived) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R15.3** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`.
  <!-- ail sdd.from: instruction-command -->

## R16

- **R16.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`, `src/instruction-language/check-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: check-instruction-file -->
- **R16.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E19`.
  <!-- ail sdd.from: instruction-command -->

## R17

- **R17.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: check-instruction-file -->
- **R17.2** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: check-instruction-file -->

## R18

- **R18.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E16`, `src/instruction-language/check-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: check-instruction-file -->

## R19

- **R19.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: check-instruction-file -->

## R20

- **R20.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E18`.
  <!-- ail sdd.from: check-instruction-file -->

## R21

- **R21.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.
  <!-- ail sdd.from: check-instruction-file -->
- **R21.2** (derived) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E58`.
  <!-- ail sdd.from: parse-instruction-file -->

## R22

- **R22.1** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
  <!-- ail sdd.from: find-section -->
- **R22.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E21`, `src/instruction-design/instruction-check.command.test.ts#E22`.
  <!-- ail sdd.from: instruction-command -->

## R23

- **R23.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: check-instruction-file -->
- **R23.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-command -->

## R24

- **R24.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: check-instruction-file -->
- **R24.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`.
  <!-- ail sdd.from: instruction-command -->

## R25

- **R25.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: check-instruction-file -->

## R26

- **R26.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: check-instruction-file -->
- **R26.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->

## R27

- **R27.1** (derived) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`.
  <!-- ail sdd.from: find-section -->
- **R27.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`, `src/instruction-design/instruction-check.command.test.ts#E25`, `src/instruction-design/instruction-check.command.test.ts#E26`.
  <!-- ail sdd.from: instruction-command -->

## R28

- **R28.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E24`.
  <!-- ail sdd.from: instruction-command -->

## R29

- **R29.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`, `src/instruction-language/check-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: check-instruction-file -->
- **R29.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->


## R30

- **R30.1** (derived) command -> checker: integration test `src/instruction-language/mentions.test.ts` `is no edge, and fails the check when it names nothing`.
  <!-- ail sdd.from: check-instruction-file -->
- **R30.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E36`.
  <!-- ail sdd.from: instruction-command -->

## R31

- **R31.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: check-instruction-file -->

## R36

- **R36.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->

## R37

- **R37.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E32`, `src/instruction-design/instruction-check.command.test.ts#E33`.
  <!-- ail sdd.from: instruction-command -->

## R38

- **R38.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`, `src/instruction-design/instruction-check.command.test.ts#E34`.
  <!-- ail sdd.from: instruction-command -->
- **R38.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->

## R39

- **R39.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
  <!-- ail sdd.from: check-instruction-file -->

## R40

- **R40.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: check-instruction-file -->

## R41

- **R41.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: check-instruction-file -->

## R42

- **R42.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/missed-opt-in.test.ts#E27`, `src/instruction-language/missed-opt-in.test.ts#E28`.
  <!-- ail sdd.from: missed-opt-in -->
- **R42.2** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E37`.
  <!-- ail sdd.from: instruction-command -->

## R43

- **R43.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`, `src/instruction-design/instruction-short-keys.command.test.ts#E40`.
  <!-- ail sdd.from: instruction-command -->

## R44

- **R44.1** (derived) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E39`.
  <!-- ail sdd.from: instruction-command -->

## R49

- **R49.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E32, R49: %s fails`.
  <!-- ail sdd.from: laid-over -->
- **R49.2** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E32, R49: two sections of one file do not`.
  <!-- ail sdd.from: laid-over -->

## R50

- **R50.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E32, R50: an id remove names is not looked for in the file`.
  <!-- ail sdd.from: laid-over -->

## R51

- **R51.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E32, R51, R68: a call with %s fails, and its targets stay`.
  <!-- ail sdd.from: laid-over -->

## R53

- **R53.1** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/language-version.test.ts#E22`.
  <!-- ail sdd.from: check-instruction-file -->
- **R53.2** (derived) caller -> commands: integration test `src/instruction-design/instruction-version.command.test.ts` `R53: a version the reader does not know fails the check, and the report says to write 0.1`.
  <!-- ail sdd.from: instruction-command -->

## Untraced

- R35
