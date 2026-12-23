---
imports:
  instruction-command: ../../../src/instruction-design/instruction.command.ts
  instruction-explain: ../../../src/instruction-design/instruction-explain.ts
  skill-command: ../../../src/skill-design/skill.command.ts
  input-hashes: ../../../src/skill-design/input-hashes.ts
  instruction-explain-mutation-test: ../../../src/instruction-design/instruction-explain.mutation.test.ts
  composed-reference: ../../../src/instruction-design/composed-reference.ts
  stored-comparisons: ../../../src/instruction-design/stored-comparisons.ts
metadata:
  ail: "1.0"
---

# Realization: instruction-explain

The realization of the [instruction-explain](README.md) design spec: for each design criterion, a collaboration graph
over the pieces that carry it out: the `explain` command of the `instruction` group in `src/instruction-design/`, the
section dependencies in `src/instruction-language/`, which tell from the models what each section reads, reaches, and
what depends on it, and the scope inputs in `src/skill-design/input-hashes.ts`, whose one walk both hashes a scope for
`skill test` and names what the scope reads for the command, with the text each input hashes, which the dependency
closure in `src/skill-design/dependency-closure.ts` gives for what the edges reach.

## instruction-explain#R1

- **R1-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`, `src/instruction-design/instruction-explain.command.test.ts#E17`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E29`, `src/instruction-design/instruction-explain.command.test.ts#E30`, `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->
- **R1-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E1`, `src/instruction-language/section-dependencies.test.ts#E2`, `src/instruction-language/section-dependencies.test.ts#E4`, `src/instruction-language/section-dependencies.test.ts#E5`, `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R1-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R2

- **R2-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->
- **R2-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E5`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R3

- **R3-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-command -->
- **R3-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E3`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R4

- **R4-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->
- **R4-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E4`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R5

- **R5-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E5`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R6

- **R6-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E6`.
  <!-- ail sdd.from: instruction-command -->
- **R6-E2** (induced) caller -> check-commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R7

- **R7-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`, `src/instruction-design/instruction-explain.command.test.ts#E25`.
  <!-- ail sdd.from: instruction-command -->
- **R7-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E10`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R8

- **R8-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`, `src/instruction-design/instruction-explain.command.test.ts#E24`.
  <!-- ail sdd.from: instruction-command -->
- **R8-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->
- **R8-E3** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E6`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R9

- **R9-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E8`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R10

- **R10-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R11

- **R11-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E10`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R12

- **R12-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E11`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->
- **R12-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R12-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R13

- **R13-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->
- **R13-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R14

- **R14-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E13`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R15

- **R15-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E14`.
  <!-- ail sdd.from: instruction-command -->
- **R15-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E7`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R17

- **R17-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E16`.
  <!-- ail sdd.from: instruction-command -->
- **R17-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E7`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R18

- **R18-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E18`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->
- **R18-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E1`.
  <!-- ail sdd.from: instruction-explain -->
- **R18-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R19

- **R19-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`.
  <!-- ail sdd.from: instruction-command -->
- **R19-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E2`, `src/instruction-language/section-dependencies.test.ts#E3`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R20

- **R20-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E19`.
  <!-- ail sdd.from: instruction-command -->
- **R20-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E4`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R21

- **R21-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E20`, `src/instruction-design/instruction-explain.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R22

- **R22-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`.
  <!-- ail sdd.from: instruction-command -->
- **R22-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: instruction-explain -->
- **R22-E3** (induced) caller -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: skill-command -->

## instruction-explain#R23

- **R23-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E21`.
  <!-- ail sdd.from: instruction-command -->
- **R23-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R24

- **R24-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R25

- **R25-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E20`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R26

- **R26-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E25`, `src/instruction-design/instruction-explain.command.test.ts#E30`.
  <!-- ail sdd.from: instruction-command -->
- **R26-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E10`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R27

- **R27-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E17`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R28

- **R28-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`, `src/instruction-design/instruction-explain.command.test.ts#E17`, `src/instruction-design/instruction-explain.command.test.ts#E18`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.mutation.test.ts#E26`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E31`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E29`, `src/instruction-design/instruction-explain.command.test.ts#E30`, `src/instruction-design/instruction-explain.command.test.ts#E32`, `src/instruction-design/instruction-explain.command.test.ts#E24`.
  <!-- ail sdd.from: instruction-command -->
- **R28-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E5`, `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R28-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->
- **R28-E4** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->

## instruction-explain#R29

- **R29-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E24`, `src/instruction-design/instruction-explain.command.test.ts#E28`.
  <!-- ail sdd.from: instruction-command -->
- **R29-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R30

- **R30-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E32`.
  <!-- ail sdd.from: instruction-command -->
- **R30-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R30-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R31

- **R31-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->
- **R31-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R32

- **R32-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E31`, `src/instruction-design/instruction-explain.command.test.ts#E4`, `src/instruction-design/instruction-explain.command.test.ts#E17`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R33

- **R33-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E27`.
  <!-- ail sdd.from: instruction-command -->
- **R33-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.mutation.test.ts#E26`.
  <!-- ail sdd.from: instruction-explain-mutation-test -->
- **R33-E3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->
- **R33-E4** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->

## instruction-explain#R34

- **R34-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E30`.
  <!-- ail sdd.from: instruction-command -->
- **R34-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R35

- **R35-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E32`.
  <!-- ail sdd.from: instruction-command -->
- **R35-E2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E41`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R36

- **R36-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R37

- **R37-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R38

- **R38-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E33`.
  <!-- ail sdd.from: instruction-command -->
- **R38-E2** (induced) caller -> commands: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: instruction-command -->
- **R38-E3** (induced) caller -> commands: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: instruction-command -->

## instruction-explain#R39

- **R39-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E33`.
  <!-- ail sdd.from: instruction-explain -->
- **R39-E2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: input-hashes -->

## instruction-explain#R40

- **R40-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E35`.
  <!-- ail sdd.from: instruction-explain -->
- **R40-E2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->
- **R40-E3** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E21`.
  <!-- ail sdd.from: input-hashes -->

## instruction-explain#R41

- **R41-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.layers.test.ts#E36`.
  <!-- ail sdd.from: composed-reference -->

## instruction-explain#R42

- **R42-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.shared.test.ts#E37`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R43

- **R43-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E15`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R44

- **R44-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-explain -->

## instruction-explain#R45

- **R45-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/stored-comparisons.test.ts#E39`.
  <!-- ail sdd.from: stored-comparisons -->

## instruction-explain#R46

- **R46-E1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E40`.
  <!-- ail sdd.from: instruction-explain -->
