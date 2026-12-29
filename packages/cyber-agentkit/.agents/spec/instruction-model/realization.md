---
metadata:
  ail: "0.1"
  ail.implements.instruction-model: ./README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.section-address: ../../../src/instruction-language/section-address.ts
  ail.imports.resolve-edges: ../../../src/instruction-language/resolve-edges.ts
  ail.imports.instruction-model-schema: ../../../src/instruction-language/instruction-model-schema.ts
  ail.imports.design-examples-fixture: ../../../src/instruction-language/design-examples.fixture.ts
  ail.imports.find-section: ../../../src/instruction-language/find-section.ts
  ail.imports.check-instruction-file: ../../../src/instruction-language/check-instruction-file.ts
  ail.imports.dependency-closure: ../../../src/skill-design/dependency-closure.ts
  ail.imports.front-matter: ../../../src/instruction-language/front-matter.ts
  ail.imports.input-hashes: ../../../src/skill-design/input-hashes.ts
  ail.imports.reference-compose: ../../../src/references/reference-compose.ts
  ail.imports.judge-sections: ../../../src/section-judge/judge-sections.ts
  ail.imports.apply-enhancement: ../../../src/section-enhance/apply-enhancement.ts
  ail.imports.enhance-files: ../../../src/section-enhance/enhance-files.ts
  ail.imports.recognise-sections: ../../../src/section-enhance/recognise-sections.ts
  ail.imports.heading-annotation-run: ../../../src/instruction-language/heading-annotation-run.ts
  ail.imports.annotations: ../../../src/instruction-language/annotations.ts
  ail.imports.lookup-instruction-file: ../../../src/instruction-design/lookup-instruction-file.ts
  ail.imports.short-keys: ../../../src/instruction-language/short-keys.ts
  ail.imports.laid-over: ../../../src/instruction-language/laid-over.ts
---

# Realization: instruction-model

The realization of the [instruction-model](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The pieces are in `src/instruction-language/`: the annotation reader, the file reader, the
front matter reader (`front-matter.ts`, the one reading of the opt-in's front matter that the file reader and the run's
`givenFront` share), the edge resolver, and the schema. The run's side of R33 to R37 is carried by integration tests that
compose real reference files on disk and compare with `instruction explain <file>`. R13 is carried by the file reader's tests, which read each slice-1 example from the design document itself.

## R1

- **R1.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: parse-instruction-file -->

## R2

- **R2.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R2.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E2`, `src/instruction-language/parse-instruction-file.test.ts#E3`, `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R2.3** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E13`, `src/instruction-language/parse-instruction-file.test.ts#E14`, `src/instruction-language/parse-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: parse-instruction-file -->

## R4

- **R4.1** (derived) reader -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E1`, `src/instruction-language/resolve-edges.test.ts#E3`, `src/instruction-language/resolve-edges.test.ts#E5`, `src/instruction-language/resolve-edges.test.ts#E6`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R4.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E10`.
  <!-- ail sdd.from: parse-instruction-file -->

## R5

- **R5.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R5.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R5.3** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E27`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R5.4** (derived) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.
  <!-- ail sdd.from: section-address -->

## R6

- **R6.1** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E4`.
  <!-- ail sdd.from: resolve-edges -->
- **R6.2** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.
  <!-- ail sdd.from: resolve-edges -->
- **R6.3** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: resolve-edges -->

## R7

- **R7.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: parse-instruction-file -->

## R8

- **R8.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E2`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R8.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: parse-instruction-file -->

## R9

- **R9.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E3`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R9.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: parse-instruction-file -->

## R10

- **R10.1** (derived) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E1`, `src/instruction-language/instruction-model-schema.test.ts#E2`, `src/instruction-language/instruction-model-schema.test.ts#E3`, `src/instruction-language/instruction-model-schema.test.ts#E4`.
  <!-- ail sdd.from: instruction-model-schema -->

## R12

- **R12.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: parse-instruction-file -->

## R13

- **R13.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E16`, `src/instruction-language/instruction-model-schema.test.ts#E5`.
  <!-- ail sdd.from: agent-instruction-language -->

## R14

- **R14.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R14.2** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
  <!-- ail sdd.from: resolve-edges -->
- **R14.3** (derived) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E6`.
  <!-- ail sdd.from: instruction-model-schema -->
- **R14.4** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: resolve-edges -->
- **R14.5** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: resolve-edges -->
- **R14.6** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-file -->

## R15

- **R15.1** (derived) finder -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: find-section -->
- **R15.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E1`, `src/instruction-language/find-section.test.ts#E6`.
  <!-- ail sdd.from: find-section -->

## R16

- **R16.1** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`, `src/instruction-language/find-section.test.ts#E7`.
  <!-- ail sdd.from: find-section -->

## R17

- **R17.1** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.
  <!-- ail sdd.from: find-section -->

## R18

- **R18.1** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: find-section -->
- **R18.2** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: find-section -->

## R19

- **R19.1** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`.
  <!-- ail sdd.from: find-section -->
- **R19.2** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.
  <!-- ail sdd.from: find-section -->
- **R19.3** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E10`.
  <!-- ail sdd.from: find-section -->
- **R19.4** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: parse-instruction-file -->

## R20

- **R20.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R20.2** (derived) caller -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: check-instruction-file -->

## R21

- **R21.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`, `src/instruction-language/parse-instruction-file.test.ts#E25`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R21.2** (derived) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.
  <!-- ail sdd.from: instruction-model-schema -->

## R22

- **R22.1** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: resolve-edges -->
- **R22.2** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`.
  <!-- ail sdd.from: resolve-edges -->
- **R22.3** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-file -->

## R23

- **R23.1** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: resolve-edges -->
- **R23.2** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`, `src/instruction-language/resolve-edges.test.ts#E10`.
  <!-- ail sdd.from: resolve-edges -->
- **R23.3** (derived) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.
  <!-- ail sdd.from: instruction-model-schema -->

## R24

- **R24.1** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: find-section -->
- **R24.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: find-section -->

## R27

- **R27.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E33`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R27.2** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E9`.
  <!-- ail sdd.from: section-address -->

## R28

- **R28.1** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
  <!-- ail sdd.from: find-section -->
- **R28.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: find-section -->
- **R28.3** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
  <!-- ail sdd.from: resolve-edges -->
- **R28.4** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E13`.
  <!-- ail sdd.from: resolve-edges -->
- **R28.5** (derived) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E6`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R28.6** (derived) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E8`.
  <!-- ail sdd.from: resolve-edges -->

## R29

- **R29.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R29.2** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E13`.
  <!-- ail sdd.from: resolve-edges -->

## R30

- **R30.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E32`, `src/instruction-language/parse-instruction-file.test.ts#E28`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R30.4** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E14`.
  <!-- ail sdd.from: find-section -->
- **R30.5** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`, `src/instruction-language/section-address.test.ts#E3`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: find-section -->
- **R30.2** (derived) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E8`.
  <!-- ail sdd.from: instruction-model-schema -->
- **R30.3** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E11`.
  <!-- ail sdd.from: resolve-edges -->

## R31

- **R31.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E32`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R31.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: find-section -->

## R32

- **R32.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E4`, `src/instruction-language/parse-instruction-file.test.ts#E34`.
  <!-- ail sdd.from: parse-instruction-file -->

## R33

- **R33.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`, `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E35`, `src/instruction-language/parse-instruction-file.test.ts#E36`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R33.2** (derived) closure -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: dependency-closure -->
- **R33.3** (derived) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E4`.
  <!-- ail sdd.from: front-matter -->
- **R33.4** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: input-hashes -->
- **R33.5** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: input-hashes -->

## R34

- **R34.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R34.2** (derived) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: dependency-closure -->
- **R34.3** (derived) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a description-only plugin layer over a comment-form default makes the run read the reference whole`.
  <!-- ail sdd.from: reference-compose -->
- **R34.4** (derived) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.
  <!-- ail sdd.from: reference-compose -->
- **R34.5** (derived) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a notice-only plugin layer adds no front matter, so the comment form still opts the reference in`.
  <!-- ail sdd.from: reference-compose -->
- **R34.6** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: input-hashes -->

## R35

- **R35.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E36`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R35.2** (derived) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`, `src/instruction-language/front-matter.test.ts#E4`.
  <!-- ail sdd.from: front-matter -->
- **R35.3** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: input-hashes -->

## R36

- **R36.1** (derived) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E2`, `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: front-matter -->
- **R36.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E37`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R36.3** (derived) closure -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: dependency-closure -->
- **R36.4** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: input-hashes -->
- **R36.5** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: input-hashes -->
- **R36.6** (derived) reader -> short-keys: [short keys intent](../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E14`.
  <!-- ail sdd.from: short-keys -->
- **R36.7** (derived) runner -> inputs: [scope inputs intent](../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->

## R37

- **R37.1** (derived) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`.
  <!-- ail sdd.from: front-matter -->
- **R37.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E38`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R37.3** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: input-hashes -->
- **R37.4** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: input-hashes -->

## R38

- **R38.1** (derived) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: front-matter -->
- **R38.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E37`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R38.3** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: input-hashes -->
- **R38.4** (derived) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: input-hashes -->

## R39

- **R39.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R39.2** (derived) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E22`.
  <!-- ail sdd.from: judge-sections -->

## R40

- **R40.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E39`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R40.2** (derived) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E22`.
  <!-- ail sdd.from: judge-sections -->
- **R40.3** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E69`, `src/instruction-language/parse-instruction-file.test.ts#E70`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R40.4** (derived) caller -> check: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: check-instruction-file -->
- **R40.5** (derived) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: apply-enhancement -->
- **R40.6** (derived) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: enhance-files -->
- **R40.7** (derived) caller -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: recognise-sections -->
- **R40.8** (derived) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E11`.
  <!-- ail sdd.from: apply-enhancement -->

## R41

- **R41.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E4`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R41.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E40`.
  <!-- ail sdd.from: parse-instruction-file -->

## R42

- **R42.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E42`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R42.2** (derived) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E5`.
  <!-- ail sdd.from: heading-annotation-run -->

## R43

- **R43.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E58`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R43.2** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.
  <!-- ail sdd.from: check-instruction-file -->

## R44

- **R44.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.
  <!-- ail sdd.from: parse-instruction-file -->

## R56

- **R56.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E43`, `src/instruction-language/parse-instruction-file.test.ts#E55`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R56.2** (derived) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.
  <!-- ail sdd.from: section-address -->
- **R56.3** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: check-instruction-file -->

## R46

- **R46.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E44`.
  <!-- ail sdd.from: parse-instruction-file -->

## R47

- **R47.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`.
  <!-- ail sdd.from: parse-instruction-file -->

## R48

- **R48.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E46`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R48.2** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.
  <!-- ail sdd.from: resolve-edges -->

## R49

- **R49.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E47`, `src/instruction-language/parse-instruction-file.test.ts#E55`.
  <!-- ail sdd.from: parse-instruction-file -->

## R50

- **R50.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E6`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R50.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E48`.
  <!-- ail sdd.from: parse-instruction-file -->

## R51

- **R51.1** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E5`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R51.2** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E49`.
  <!-- ail sdd.from: parse-instruction-file -->

## R52

- **R52.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E50`.
  <!-- ail sdd.from: parse-instruction-file -->

## R53

- **R53.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E51`.
  <!-- ail sdd.from: parse-instruction-file -->

## R55

- **R55.1** (derived) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.
  <!-- ail sdd.from: instruction-model-schema -->

## R57

- **R57.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R57.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
  <!-- ail sdd.from: find-section -->
- **R57.3** (derived) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E11`.
  <!-- ail sdd.from: section-address -->
- **R57.4** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.
  <!-- ail sdd.from: resolve-edges -->

## R58

- **R58.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E57`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R58.2** (derived) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: heading-annotation-run -->

## R59

- **R59.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`, `src/instruction-language/parse-instruction-file.test.ts#E54`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R59.2** (derived) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.
  <!-- ail sdd.from: section-address -->

## R60

- **R60.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E56`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R60.2** (derived) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.
  <!-- ail sdd.from: instruction-model-schema -->
- **R60.3** (derived) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
  <!-- ail sdd.from: annotations -->

## R61

- **R61.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E60`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R61.2** (derived) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: heading-annotation-run -->

## R62

- **R62.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E61`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R62.2** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: check-instruction-file -->

## R63

- **R63.1** (derived) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E3`.
  <!-- ail sdd.from: resolve-edges -->
- **R63.2** (derived) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: lookup-instruction-file -->

## R64

- **R64.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E67`.
  <!-- ail sdd.from: parse-instruction-file -->

## R65

- **R65.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E19`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R65.2** (derived) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: check-instruction-file -->

## R66

- **R66.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`, `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E43`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R66.2** (derived) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`, `src/instruction-language/find-section.test.ts#E10`.
  <!-- ail sdd.from: find-section -->

## R67

- **R67.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E71, R67, R69: %s gives the items in order, each an edge of the whole file`.
  <!-- ail sdd.from: laid-over -->
- **R67.2** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E71, R67: an import alone lays the file over nothing`.
  <!-- ail sdd.from: laid-over -->

## R68

- **R68.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E32, R51, R68: a call with %s fails, and its targets stay`.
  <!-- ail sdd.from: laid-over -->
- **R68.2** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E72, R68: the model gives what a section removes and what each was written over, and no edge or key`.
  <!-- ail sdd.from: laid-over -->
- **R68.3** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E72, R68: an address through the section it stands in is the same id`.
  <!-- ail sdd.from: laid-over -->
- **R68.4** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E72, R68: %s is a problem, a warning of the check`.
  <!-- ail sdd.from: laid-over -->
- **R68.5** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E72, R68: each in the opt-in comment is a problem too`.
  <!-- ail sdd.from: laid-over -->

## R69

- **R69.1** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E71, R67, R69: %s gives the items in order, each an edge of the whole file`.
  <!-- ail sdd.from: laid-over -->
- **R69.2** (derived) reader -> list: integration test `src/instruction-language/laid-over.test.ts` `E71, R69: front matter given from outside the text gives the same list, with no place`.
  <!-- ail sdd.from: laid-over -->

## R70

- **R70.1** (derived) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E61`.
  <!-- ail sdd.from: parse-instruction-file -->

## Untraced

- R26
