<!-- ail 1.0 -->

# Realization: instruction-compare

The realization of the [instruction-compare](README.md) design spec: two pieces. The wording reader in
`src/instruction-design/wording.ts` turns a name into a wording and the name its cases and results go under (the full id path for a section read by id, which the finder returns as `idPath`); it calls
the finder in `src/instruction-language/find-section.ts`, which resolves an address as `instruction find` does. The
`instruction compare` command calls the wording reader.

## instruction-compare#R1

- **R1-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E1`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
- **R1-E2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R2

- **R2-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R3

- **R3-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E3`, `src/instruction-design/wording.test.ts#E12`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
- **R3-E2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R4

- **R4-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R5

- **R5-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
- **R5-E2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R6

- **R6-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
- **R6-E2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R7

- **R7-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E7`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R8

- **R8-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E8`, `src/instruction-design/wording.test.ts#E11`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
- **R8-E2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E11`, `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-compare#R9

- **R9-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->

## instruction-compare#R10

- **R10-E1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-design/wording.ts -->
