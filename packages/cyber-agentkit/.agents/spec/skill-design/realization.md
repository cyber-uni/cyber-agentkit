---
metadata:
  ail: "1.0"
  ail.implements.skill-design: ./README.md
  ail.imports.input-hashes: ../../../src/skill-design/input-hashes.ts
  ail.imports.stale-cases: ../../../src/skill-design/stale-cases.ts
  ail.imports.dependency-closure: ../../../src/skill-design/dependency-closure.ts
  ail.imports.reference-compose: ../../../src/references/reference-compose.ts
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.record-keys: ../../../src/instruction-language/record-keys.ts
---

# Realization: skill-design

The realization of the [skill-design](README.md) design criteria for dependency-scoped hashing of a skill that opts in
(R178, R181, R224 to R229, R232 to R238). The pieces are in `src/skill-design/`: the hasher (`input-hashes.ts`), the closure
(`dependency-closure.ts`, new), the stale report (`stale-cases.ts`), and the entry writer (`expected-result.ts`); the
closure reads files through the instruction model of `src/instruction-language/`.

## R178

- **R178.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E6`.
  <!-- ail sdd.from: input-hashes -->

## R181

- **R181.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E5`.
  <!-- ail sdd.from: input-hashes -->
- **R181.2** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E1`.
  <!-- ail sdd.from: stale-cases -->

## R224

- **R224.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E1`.
  <!-- ail sdd.from: input-hashes -->
- **R224.2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`.
  <!-- ail sdd.from: input-hashes -->

## R225

- **R225.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E2`.
  <!-- ail sdd.from: input-hashes -->
- **R225.2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`, `src/skill-design/dependency-closure.test.ts#E6`.
  <!-- ail sdd.from: dependency-closure -->
- **R225.3** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E6`.
  <!-- ail sdd.from: input-hashes -->

## R226

- **R226.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E3`.
  <!-- ail sdd.from: input-hashes -->
- **R226.2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E4`.
  <!-- ail sdd.from: input-hashes -->

## R227

- **R227.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E2`, `src/skill-design/dependency-closure.test.ts#E3`.
  <!-- ail sdd.from: dependency-closure -->
- **R227.2** (induced) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E3`.
  <!-- ail sdd.from: dependency-closure -->
- **R227.3** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
  <!-- ail sdd.from: stale-cases -->
- **R227.4** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: dependency-closure -->
- **R227.5** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E15`.
  <!-- ail sdd.from: dependency-closure -->

## R228

- **R228.1** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E4`.
  <!-- ail sdd.from: input-hashes -->

## R229

- **R229.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E1`, `src/skill-design/dependency-closure.test.ts#E5`.
  <!-- ail sdd.from: input-hashes -->
- **R229.2** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E2`.
  <!-- ail sdd.from: stale-cases -->
- **R229.3** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E11`, `src/skill-design/input-hashes.test.ts#E8`.
  <!-- ail sdd.from: dependency-closure -->

## R232

- **R232.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E7`, `src/skill-design/dependency-closure.test.ts#E8`, `src/skill-design/dependency-closure.test.ts#E10`, `src/skill-design/dependency-closure.test.ts#E12`.
  <!-- ail sdd.from: dependency-closure -->
- **R232.2** (induced) closure -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
  <!-- ail sdd.from: dependency-closure -->
- **R232.3** (induced) report -> report: [report intent](../../../src/skill-design/stale-cases.spec.md#intent). Tests: vitest tests `src/skill-design/stale-cases.test.ts#E3`.
  <!-- ail sdd.from: stale-cases -->
- **R232.4** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: dependency-closure -->
- **R232.5** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E14`.
  <!-- ail sdd.from: dependency-closure -->

## R233

- **R233.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E9`.
  <!-- ail sdd.from: dependency-closure -->
- **R233.2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E7`.
  <!-- ail sdd.from: input-hashes -->

## R234

- **R234.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E13`, `src/skill-design/dependency-closure.test.ts#E16`.
  <!-- ail sdd.from: dependency-closure -->
- **R234.2** (induced) closure -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.
  <!-- ail sdd.from: dependency-closure -->

## R235

- **R235.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: dependency-closure -->
- **R235.2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: input-hashes -->

## R236

- **R236.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
  <!-- ail sdd.from: dependency-closure -->
- **R236.2** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.
  <!-- ail sdd.from: dependency-closure -->

## R237

- **R237.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: dependency-closure -->
- **R237.2** (induced) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only merge and extends adds no key to the composed front matter`.
  <!-- ail sdd.from: reference-compose -->
- **R237.3** (induced) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R237.4** (induced) closure -> parser: [parser intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
  <!-- ail sdd.from: record-keys -->
- **R237.5** (induced) hasher -> closure: integration test `src/references/reference-composed-front.test.ts` `R237: a layer whose front matter holds only notice, aliases, or declined adds no key to the front matter a run reads`.
  <!-- ail sdd.from: dependency-closure -->
- **R237.6** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: dependency-closure -->

## R238

- **R238.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E19`.
  <!-- ail sdd.from: dependency-closure -->
- **R238.2** (induced) hasher -> hasher: [hasher intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/input-hashes.test.ts#E11`.
  <!-- ail sdd.from: input-hashes -->

## R239

- **R239.1** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E20`.
  <!-- ail sdd.from: dependency-closure -->
