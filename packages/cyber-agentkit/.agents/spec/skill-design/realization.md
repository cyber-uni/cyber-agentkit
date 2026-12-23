<!-- ail 1.0 -->

# Realization: skill-design

The realization of the [skill-design](README.md) design criteria for dependency-scoped hashing of a skill that opts in
(R178, R181, R224 to R229, R232 to R238). The pieces are in `src/skill-design/`: the hasher (`input-hashes.ts`), the closure
(`dependency-closure.ts`, new), the stale report (`stale-cases.ts`), and the entry writer (`expected-result.ts`); the
closure reads files through the instruction model of `src/instruction-language/`.

## skill-design#R178

- **R178-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E6`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R181

- **R181-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E5`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R181-E2** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E1`.
  <!-- ail sdd.from: src/skill-design/stale-cases.ts -->

## skill-design#R224

- **R224-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E1`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R224-E2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R225

- **R225-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E2`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R225-E2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`, `src/skill-design/dependency-closure.test.ts#E6`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R225-E3** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E6`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R226

- **R226-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R226-E2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R227

- **R227-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E2`, `src/skill-design/dependency-closure.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R227-E2** (induced) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R227-E3** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/stale-cases.ts -->
- **R227-E4** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R227-E5** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E15`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R228

- **R228-E1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E4`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R229

- **R229-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E5`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R229-E2** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E2`.
  <!-- ail sdd.from: src/skill-design/stale-cases.ts -->
- **R229-E3** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E11`, `src/skill-design/input-hashes.test.ts#E8`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R232

- **R232-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E7`, `src/skill-design/dependency-closure.test.ts#E8`, `src/skill-design/dependency-closure.test.ts#E10`, `src/skill-design/dependency-closure.test.ts#E12`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R232-E2** (induced) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R232-E3** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/stale-cases.ts -->
- **R232-E4** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R232-E5** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E14`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R233

- **R233-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E9`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R233-E2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E7`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R234

- **R234-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E16`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R234-E2** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R235

- **R235-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R235-E2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R236

- **R236-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R236-E2** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R237

- **R237-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R237-E2** (induced) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only merge and extends adds no key to the composed front matter`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R237-E3** (induced) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R237-E4** (induced) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
  <!-- ail sdd.from: src/instruction-language/record-keys.ts -->
- **R237-E5** (induced) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only notice, aliases, or declined adds no key to the front matter a run reads`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R237-E6** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->

## skill-design#R238

- **R238-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R238-E2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## skill-design#R239

- **R239-E1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E20`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
