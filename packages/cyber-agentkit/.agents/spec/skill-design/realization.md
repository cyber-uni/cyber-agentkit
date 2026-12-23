# Realization: skill-design

The realization of the [skill-design](README.md) design criteria for dependency-scoped hashing of a skill that opts in
(R178, R181, R224 to R229, R232 to R238). The pieces are in `src/skill-design/`: the hasher (`input-hashes.ts`), the closure
(`dependency-closure.ts`, new), the stale report (`stale-cases.ts`), and the entry writer (`expected-result.ts`); the
closure reads files through the instruction model of `src/instruction-language/`.

## skill-design#R178

- R178-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E6`.

## skill-design#R181

- R181-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E5`.
- R181-E2 (induced, from src/skill-design/stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E1`.

## skill-design#R224

- R224-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E1`.
- R224-E2 (induced, from src/skill-design/input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`.

## skill-design#R225

- R225-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E2`.
- R225-E2 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`, `src/skill-design/dependency-closure.test.ts#E6`.
- R225-E3 (induced, from src/skill-design/input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E6`.

## skill-design#R226

- R226-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E3`.
- R226-E2 (induced, from src/skill-design/input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`.

## skill-design#R227

- R227-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E2`, `src/skill-design/dependency-closure.test.ts#E3`.
- R227-E2 (induced, from src/skill-design/dependency-closure.ts) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E3`.
- R227-E3 (induced, from src/skill-design/stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
- R227-E4 (induced, from src/skill-design/dependency-closure.ts) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
- R227-E5 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E15`.

## skill-design#R228

- R228-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E4`.

## skill-design#R229

- R229-E1 (induced, from src/skill-design/input-hashes.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E5`.
- R229-E2 (induced, from src/skill-design/stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E2`.
- R229-E3 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E11`, `src/skill-design/input-hashes.test.ts#E8`.

## skill-design#R232

- R232-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E7`, `src/skill-design/dependency-closure.test.ts#E8`, `src/skill-design/dependency-closure.test.ts#E10`, `src/skill-design/dependency-closure.test.ts#E12`.
- R232-E2 (induced, from src/skill-design/dependency-closure.ts) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
- R232-E3 (induced, from src/skill-design/stale-cases.ts) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
- R232-E4 (induced, from src/skill-design/dependency-closure.ts) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
- R232-E5 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E14`.

## skill-design#R233

- R233-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E9`.
- R233-E2 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E7`.

## skill-design#R234

- R234-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E16`.
- R234-E2 (induced, from src/skill-design/dependency-closure.ts) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.

## skill-design#R235

- R235-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
- R235-E2 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.

## skill-design#R236

- R236-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
- R236-E2 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.

## skill-design#R237

- R237-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
- R237-E2 (induced, from src/references/reference-compose.ts) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only merge and extends adds no key to the composed front matter`.
- R237-E3 (induced, from src/instruction-language/parse-instruction-file.ts) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`.
- R237-E4 (induced, from src/instruction-language/record-keys.ts) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
- R237-E5 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only notice, aliases, or declined adds no key to the front matter a run reads`.
- R237-E6 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## skill-design#R238

- R238-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
- R238-E2 (induced, from src/skill-design/input-hashes.ts) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.

## skill-design#R239

- R239-E1 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E20`.
