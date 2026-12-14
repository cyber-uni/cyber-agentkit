# Realization: instruction-model

The realization of the [instruction-model](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The pieces are in `src/instruction-language/`: the annotation reader, the file reader, the
edge resolver, and the schema. R13 is carried by the file reader's tests, which read each slice-1 example from the design document itself.

## instruction-model#R1

- R1-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`.

## instruction-model#R2

- R2-E1 (induced, from parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
- R2-E2 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E2`, `src/instruction-language/parse-instruction-file.test.ts#E3`, `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E11`.
- R2-E3 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E13`, `src/instruction-language/parse-instruction-file.test.ts#E14`, `src/instruction-language/parse-instruction-file.test.ts#E15`.

## instruction-model#R3

- R3-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E4`.

## instruction-model#R4

- R4-E1 (induced, from parse-instruction-file.ts) reader -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E1`, `src/instruction-language/resolve-edges.test.ts#E3`, `src/instruction-language/resolve-edges.test.ts#E5`, `src/instruction-language/resolve-edges.test.ts#E6`.
- R4-E2 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E10`.

## instruction-model#R5

- R5-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`.
- R5-E2 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E12`.

## instruction-model#R6

- R6-E1 (induced, from resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E4`.

## instruction-model#R7

- R7-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E6`.

## instruction-model#R8

- R8-E1 (induced, from parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E2`.
- R8-E2 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E7`.

## instruction-model#R9

- R9-E1 (induced, from parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E3`.
- R9-E2 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E8`.

## instruction-model#R10

- R10-E1 (induced, from instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E1`, `src/instruction-language/instruction-model-schema.test.ts#E2`, `src/instruction-language/instruction-model-schema.test.ts#E3`, `src/instruction-language/instruction-model-schema.test.ts#E4`.

## instruction-model#R12

- R12-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E17`.

## instruction-model#R13

- R13-E1 (induced, from design-examples.fixture.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E16`, `src/instruction-language/instruction-model-schema.test.ts#E5`.

## instruction-model#R14

- R14-E1 (induced, from parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E22`.
- R14-E2 (induced, from resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
- R14-E3 (induced, from instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E6`.

## instruction-model#R15

- R15-E1 (induced, from find-section.ts) finder -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E3`.
- R15-E2 (induced, from find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E1`, `src/instruction-language/find-section.test.ts#E6`.

## instruction-model#R16

- R16-E1 (induced, from find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`, `src/instruction-language/find-section.test.ts#E7`.

## instruction-model#R17

- R17-E1 (induced, from find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.

## instruction-model#R18

- R18-E1 (induced, from find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.

## instruction-model#R19

- R19-E1 (induced, from find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`.
