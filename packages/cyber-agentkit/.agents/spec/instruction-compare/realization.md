# Realization: instruction-compare

The realization of the [instruction-compare](README.md) design spec: two pieces. The wording reader in
`src/instruction-design/wording.ts` turns a name into a wording and the name its cases and results go under (the full id path for a section read by id, which the finder returns as `idPath`); it calls
the finder in `src/instruction-language/find-section.ts`, which resolves an address as `instruction find` does. The
`instruction compare` command calls the wording reader.

## instruction-compare#R1

- R1-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E1`, `src/instruction-design/instruction.command.test.ts#E10`.
- R1-E2 (induced, from src/instruction-design/wording.ts) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.

## instruction-compare#R2

- R2-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E2`.

## instruction-compare#R3

- R3-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E3`, `src/instruction-design/wording.test.ts#E12`, `src/instruction-design/instruction.command.test.ts#E10`.
- R3-E2 (induced, from src/instruction-design/wording.ts) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.

## instruction-compare#R4

- R4-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E4`.

## instruction-compare#R5

- R5-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E5`.
- R5-E2 (induced, from src/instruction-design/wording.ts) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.

## instruction-compare#R6

- R6-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E6`.
- R6-E2 (induced, from src/instruction-design/wording.ts) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`.

## instruction-compare#R7

- R7-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E7`, `src/instruction-design/instruction.command.test.ts#E10`.

## instruction-compare#R8

- R8-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E8`, `src/instruction-design/wording.test.ts#E11`, `src/instruction-design/instruction.command.test.ts#E10`.
- R8-E2 (induced, from src/instruction-language/find-section.ts) reader -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E11`, `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.

## instruction-compare#R9

- R9-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E9`.

## instruction-compare#R10

- R10-E1 (induced, from src/instruction-design/wording.ts) command -> reader: [wording intent](../../../src/instruction-design/wording.spec.md#intent). Tests: vitest tests `src/instruction-design/wording.test.ts#E11`.
