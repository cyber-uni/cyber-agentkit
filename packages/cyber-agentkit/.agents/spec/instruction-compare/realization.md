---
metadata:
  ail: "1.0"
  ail.implements.instruction-compare: ./README.md
  ail.imports.wording: ../../../src/instruction-design/wording.ts
  ail.imports.find-section: ../../../src/instruction-language/find-section.ts
---

# Realization: instruction-compare

The realization of the [instruction-compare](README.md) design spec: two pieces. The wording reader in
`src/instruction-design/wording.ts` turns a name into a wording and the name its cases and results go under (the full id path for a section read by id, which the finder returns as `idPath`); it calls
the finder in `src/instruction-language/find-section.ts`, which resolves an address as `instruction find` does. The
`instruction compare` command calls the wording reader.

## R1

- **R1.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E1`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: wording -->
- **R1.2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.
  <!-- ail sdd.from: wording -->

## R2

- **R2.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E2`.
  <!-- ail sdd.from: wording -->

## R3

- **R3.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E3`, `src/instruction-design/wording.test.ts#E12`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: wording -->
- **R3.2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: wording -->

## R4

- **R4.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E4`.
  <!-- ail sdd.from: wording -->

## R5

- **R5.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E5`.
  <!-- ail sdd.from: wording -->
- **R5.2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: wording -->

## R6

- **R6.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E6`.
  <!-- ail sdd.from: wording -->
- **R6.2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.
  <!-- ail sdd.from: wording -->

## R7

- **R7.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E7`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: wording -->

## R8

- **R8.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E8`, `src/instruction-design/wording.test.ts#E11`, `src/instruction-design/instruction.command.test.ts#E10`.
  <!-- ail sdd.from: wording -->
- **R8.2** (induced) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E11`, `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: find-section -->

## R9

- **R9.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E9`.
  <!-- ail sdd.from: wording -->

## R10

- **R10.1** (induced) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E11`.
  <!-- ail sdd.from: wording -->
