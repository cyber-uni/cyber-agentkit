---
metadata:
  ail: "1.0"
  ail.implements.explain: ./README.md
  ail.imports.instruction-command: ../../../src/instruction-design/instruction.command.ts
  ail.imports.instruction-explain: ../../../src/instruction-design/instruction-explain.ts
  ail.imports.skill-command: ../../../src/skill-design/skill.command.ts
  ail.imports.input-hashes: ../../../src/skill-design/input-hashes.ts
  ail.imports.instruction-explain-mutation-test: ../../../src/instruction-design/instruction-explain.mutation.test.ts
  ail.imports.composed-reference: ../../../src/instruction-design/composed-reference.ts
  ail.imports.stored-comparisons: ../../../src/instruction-design/stored-comparisons.ts
---

# Realization: instruction-explain

The realization of the [instruction-explain](README.md) design spec: for each design criterion, a collaboration graph
over the pieces that carry it out: the `explain` command of the `instruction` group in `src/instruction-design/`, the
section dependencies in `src/instruction-language/`, which tell from the models what each section reads, reaches, and
what depends on it, and the scope inputs in `src/skill-design/input-hashes.ts`, whose one walk both hashes a scope for
`skill test` and names what the scope reads for the command, with the text each input hashes, which the dependency
closure in `src/skill-design/dependency-closure.ts` gives for what the edges reach.

## R1

- **R1.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`, `src/instruction-design/instruction-explain.command.test.ts#E17`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E29`, `src/instruction-design/instruction-explain.command.test.ts#E30`, `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->
- **R1.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E1`, `src/instruction-language/section-dependencies.test.ts#E2`, `src/instruction-language/section-dependencies.test.ts#E4`, `src/instruction-language/section-dependencies.test.ts#E5`, `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R1.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R2

- **R2.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-command -->
- **R2.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E5`.
  <!-- ail sdd.from: instruction-explain -->

## R3

- **R3.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-command -->
- **R3.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E3`.
  <!-- ail sdd.from: instruction-explain -->

## R4

- **R4.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E4`.
  <!-- ail sdd.from: instruction-command -->
- **R4.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E4`.
  <!-- ail sdd.from: instruction-explain -->

## R5

- **R5.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E5`.
  <!-- ail sdd.from: instruction-command -->

## R6

- **R6.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E6`.
  <!-- ail sdd.from: instruction-command -->
- **R6.2** (induced) caller -> check-commands: [commands intent](../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-check.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-command -->

## R7

- **R7.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`, `src/instruction-design/instruction-explain.command.test.ts#E25`.
  <!-- ail sdd.from: instruction-command -->
- **R7.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E10`.
  <!-- ail sdd.from: instruction-explain -->

## R8

- **R8.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`, `src/instruction-design/instruction-explain.command.test.ts#E24`.
  <!-- ail sdd.from: instruction-command -->
- **R8.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->
- **R8.3** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E6`.
  <!-- ail sdd.from: instruction-explain -->

## R9

- **R9.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E8`.
  <!-- ail sdd.from: instruction-command -->

## R10

- **R10.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## R11

- **R11.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E10`.
  <!-- ail sdd.from: instruction-command -->

## R12

- **R12.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E11`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->
- **R12.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R12.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R13

- **R13.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->
- **R13.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## R14

- **R14.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E13`.
  <!-- ail sdd.from: instruction-command -->

## R15

- **R15.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E14`.
  <!-- ail sdd.from: instruction-command -->
- **R15.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E7`.
  <!-- ail sdd.from: instruction-explain -->

## R17

- **R17.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E16`.
  <!-- ail sdd.from: instruction-command -->
- **R17.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E7`.
  <!-- ail sdd.from: instruction-explain -->

## R18

- **R18.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E18`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->
- **R18.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E1`.
  <!-- ail sdd.from: instruction-explain -->
- **R18.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R19

- **R19.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`.
  <!-- ail sdd.from: instruction-command -->
- **R19.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E2`, `src/instruction-language/section-dependencies.test.ts#E3`.
  <!-- ail sdd.from: instruction-explain -->

## R20

- **R20.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E19`.
  <!-- ail sdd.from: instruction-command -->
- **R20.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E4`.
  <!-- ail sdd.from: instruction-explain -->

## R21

- **R21.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E20`, `src/instruction-design/instruction-explain.command.test.ts#E9`.
  <!-- ail sdd.from: instruction-command -->

## R22

- **R22.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E7`.
  <!-- ail sdd.from: instruction-command -->
- **R22.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: instruction-explain -->
- **R22.3** (induced) caller -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: skill-command -->

## R23

- **R23.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E21`.
  <!-- ail sdd.from: instruction-command -->
- **R23.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## R24

- **R24.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E12`.
  <!-- ail sdd.from: instruction-command -->

## R25

- **R25.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E20`.
  <!-- ail sdd.from: instruction-command -->

## R26

- **R26.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E25`, `src/instruction-design/instruction-explain.command.test.ts#E30`.
  <!-- ail sdd.from: instruction-command -->
- **R26.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E10`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R27

- **R27.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E17`.
  <!-- ail sdd.from: instruction-command -->

## R28

- **R28.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E1`, `src/instruction-design/instruction-explain.command.test.ts#E17`, `src/instruction-design/instruction-explain.command.test.ts#E18`, `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.mutation.test.ts#E26`, `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E31`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E29`, `src/instruction-design/instruction-explain.command.test.ts#E30`, `src/instruction-design/instruction-explain.command.test.ts#E32`, `src/instruction-design/instruction-explain.command.test.ts#E24`.
  <!-- ail sdd.from: instruction-command -->
- **R28.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E5`, `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R28.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->
- **R28.4** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->

## R29

- **R29.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E24`, `src/instruction-design/instruction-explain.command.test.ts#E28`.
  <!-- ail sdd.from: instruction-command -->
- **R29.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R30

- **R30.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E22`, `src/instruction-design/instruction-explain.command.test.ts#E28`, `src/instruction-design/instruction-explain.command.test.ts#E32`.
  <!-- ail sdd.from: instruction-command -->
- **R30.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E8`.
  <!-- ail sdd.from: instruction-explain -->
- **R30.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`, `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R31

- **R31.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E23`, `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->
- **R31.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->

## R32

- **R32.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E31`, `src/instruction-design/instruction-explain.command.test.ts#E4`, `src/instruction-design/instruction-explain.command.test.ts#E17`.
  <!-- ail sdd.from: instruction-command -->

## R33

- **R33.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E27`.
  <!-- ail sdd.from: instruction-command -->
- **R33.2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.mutation.test.ts#E26`.
  <!-- ail sdd.from: instruction-explain-mutation-test -->
- **R33.3** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->
- **R33.4** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->

## R34

- **R34.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E30`.
  <!-- ail sdd.from: instruction-command -->
- **R34.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E12`.
  <!-- ail sdd.from: instruction-explain -->

## R35

- **R35.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E27`, `src/instruction-design/instruction-explain.command.test.ts#E32`.
  <!-- ail sdd.from: instruction-command -->
- **R35.2** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E41`.
  <!-- ail sdd.from: instruction-explain -->

## R36

- **R36.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E31`.
  <!-- ail sdd.from: instruction-command -->

## R37

- **R37.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E29`.
  <!-- ail sdd.from: instruction-command -->

## R38

- **R38.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E33`.
  <!-- ail sdd.from: instruction-command -->
- **R38.2** (induced) caller -> commands: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: instruction-command -->
- **R38.3** (induced) caller -> commands: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: instruction-command -->

## R39

- **R39.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E33`.
  <!-- ail sdd.from: instruction-explain -->
- **R39.2** (induced) commands -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: input-hashes -->

## R40

- **R40.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E35`.
  <!-- ail sdd.from: instruction-explain -->
- **R40.2** (induced) commands -> dependencies: [dependencies intent](../../../src/instruction-language/section-dependencies.spec.md#intent). Tests: vitest tests `src/instruction-language/section-dependencies.test.ts#E9`.
  <!-- ail sdd.from: instruction-explain -->
- **R40.3** (induced) inputs -> closure: [dependency closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E21`.
  <!-- ail sdd.from: input-hashes -->

## R41

- **R41.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.layers.test.ts#E36`.
  <!-- ail sdd.from: composed-reference -->

## R42

- **R42.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.shared.test.ts#E37`.
  <!-- ail sdd.from: instruction-explain -->

## R43

- **R43.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E15`.
  <!-- ail sdd.from: instruction-explain -->

## R44

- **R44.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-explain -->

## R45

- **R45.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/stored-comparisons.test.ts#E39`.
  <!-- ail sdd.from: stored-comparisons -->

## R46

- **R46.1** (induced) caller -> commands: [commands intent](../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E40`.
  <!-- ail sdd.from: instruction-explain -->
