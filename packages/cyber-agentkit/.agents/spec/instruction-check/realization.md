# Realization: instruction-check

The realization of the [instruction-check](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out: the checker and the finder in `src/instruction-language/`, and the two commands of the
`instruction` group in `src/instruction-design/`. The commands call the checker or the finder, which call the file reader.

## instruction-check#R1

- R1-E1 (induced, from src/instruction-design/instruction.command.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
- R1-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`, `src/instruction-design/instruction-check.command.test.ts#E11`.

## instruction-check#R2

- R2-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.
- R2-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`, `src/instruction-design/instruction-check.command.test.ts#E4`.

## instruction-check#R3

- R3-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
- R3-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.

## instruction-check#R5

- R5-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E5`.

## instruction-check#R6

- R6-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E4`.
- R6-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E6`.

## instruction-check#R7

- R7-E1 (induced, from src/instruction-design/instruction.command.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.
- R7-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E7`, `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E13`.
- R7-E3 (induced, from src/instruction-design/instruction.command.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E9`.
- R7-E4 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.

## instruction-check#R8

- R8-E1 (induced, from src/instruction-language/find-section.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
- R8-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E9`.
- R8-E3 (induced, from src/instruction-design/instruction.command.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
- R8-E4 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E16`.
- R8-E5 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E23`.

## instruction-check#R9

- R9-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`, `src/instruction-design/instruction-check.command.test.ts#E5`, `src/instruction-design/instruction-check.command.test.ts#E6`, `src/instruction-design/instruction-check.command.test.ts#E9`.

## instruction-check#R10

- R10-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`.
- R10-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`.

## instruction-check#R11

- R11-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
- R11-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.

## instruction-check#R12

- R12-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E6`, `src/instruction-language/check-instruction-file.test.ts#E7`.
- R12-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.

## instruction-check#R13

- R13-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E7`.
- R13-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E12`.

## instruction-check#R14

- R14-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E9`.
- R14-E2 (induced, from src/instruction-language/resolve-edges.ts) checker -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.
- R14-E3 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E17`.

## instruction-check#R15

- R15-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E10`, `src/instruction-language/check-instruction-file.test.ts#E11`.
- R15-E2 (induced, from src/instruction-language/parse-instruction-file.ts) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E31`.
- R15-E3 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`.

## instruction-check#R16

- R16-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E5`, `src/instruction-language/check-instruction-file.test.ts#E12`.
- R16-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E19`.

## instruction-check#R17

- R17-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.
- R17-E2 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.

## instruction-check#R18

- R18-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E16`, `src/instruction-language/check-instruction-file.test.ts#E24`.

## instruction-check#R19

- R19-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E17`.

## instruction-check#R20

- R20-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E18`.

## instruction-check#R21

- R21-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.
- R21-E2 (induced, from src/instruction-language/parse-instruction-file.ts) checker -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E58`.

## instruction-check#R22

- R22-E1 (induced, from src/instruction-language/find-section.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
- R22-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E21`, `src/instruction-design/instruction-check.command.test.ts#E22`.

## instruction-check#R23

- R23-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E1`.
- R23-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`.

## instruction-check#R24

- R24-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.
- R24-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E1`.

## instruction-check#R25

- R25-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.

## instruction-check#R26

- R26-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
- R26-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E2`.

## instruction-check#R27

- R27-E1 (induced, from src/instruction-language/find-section.ts) command -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`.
- R27-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E18`, `src/instruction-design/instruction-check.command.test.ts#E25`, `src/instruction-design/instruction-check.command.test.ts#E26`.

## instruction-check#R28

- R28-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E8`, `src/instruction-design/instruction-check.command.test.ts#E24`.

## instruction-check#R29

- R29-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`, `src/instruction-language/check-instruction-file.test.ts#E24`.
- R29-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E4`.


## instruction-check#R30

- R30-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: integration test `src/instruction-language/mentions.test.ts` `is no edge, and fails the check when it names nothing`.
- R30-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E36`.

## instruction-check#R31

- R31-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E26`.

## instruction-check#R36

- R36-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E31`.

## instruction-check#R37

- R37-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E32`, `src/instruction-design/instruction-check.command.test.ts#E33`.

## instruction-check#R38

- R38-E1 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E10`, `src/instruction-design/instruction-check.command.test.ts#E35`, `src/instruction-design/instruction-check.command.test.ts#E34`.

## instruction-check#R39

- R39-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E2`.

## instruction-check#R40

- R40-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.

## instruction-check#R41

- R41-E1 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E15`.

## instruction-check#R42

- R42-E1 (induced, from src/instruction-language/missed-opt-in.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/missed-opt-in.test.ts#E27`, `src/instruction-language/missed-opt-in.test.ts#E28`.
- R42-E2 (induced, from src/instruction-design/instruction.command.ts) caller -> commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E37`.
