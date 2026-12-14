# Realization: skill-design

The realization of the [skill-design](README.md) design criteria for dependency-scoped hashing of a skill that opts in
(R178, R181, R224 to R229). The pieces are in `src/skill-design/`: the hasher (`input-hashes.ts`), the closure
(`dependency-closure.ts`, new), the stale report (`stale-cases.ts`), and the entry writer (`expected-result.ts`); the
closure reads files through the instruction model of `src/instruction-language/`.

## skill-design#R178

- R178-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E6`.

## skill-design#R181

- R181-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E5`.
- R181-E2 (induced, from stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E1`.

## skill-design#R224

- R224-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E1`.
- R224-E2 (induced, from input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`.

## skill-design#R225

- R225-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E2`.
- R225-E2 (induced, from dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`.

## skill-design#R226

- R226-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E3`.
- R226-E2 (induced, from input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`.

## skill-design#R227

- R227-E1 (induced, from dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E2`, `src/skill-design/dependency-closure.test.ts#E3`.
- R227-E2 (induced, from dependency-closure.ts) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E3`.
- R227-E3 (induced, from stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.

## skill-design#R228

- R228-E1 (induced, from input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E4`.

## skill-design#R229

- R229-E1 (induced, from input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E5`.
- R229-E2 (induced, from stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E2`.
