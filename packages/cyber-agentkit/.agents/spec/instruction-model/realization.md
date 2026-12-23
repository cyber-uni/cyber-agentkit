<!-- ail 1.0 -->

# Realization: instruction-model

The realization of the [instruction-model](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The pieces are in `src/instruction-language/`: the annotation reader, the file reader, the
front matter reader (`front-matter.ts`, the one reading of the opt-in's front matter that the file reader and the run's
`givenFront` share), the edge resolver, and the schema. The run's side of R33 to R37 is carried by integration tests that
compose real reference files on disk and compare with `instruction explain <file>`. R13 is carried by the file reader's tests, which read each slice-1 example from the design document itself.

## instruction-model#R1

- **R1-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R2

- **R2-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R2-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E2`, `src/instruction-language/parse-instruction-file.test.ts#E3`, `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R2-E3** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E13`, `src/instruction-language/parse-instruction-file.test.ts#E14`, `src/instruction-language/parse-instruction-file.test.ts#E15`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R4

- **R4-E1** (induced) reader -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E1`, `src/instruction-language/resolve-edges.test.ts#E3`, `src/instruction-language/resolve-edges.test.ts#E5`, `src/instruction-language/resolve-edges.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R4-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R5

- **R5-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R5-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R5-E3** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E27`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R5-E4** (induced) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/section-address.ts -->

## instruction-model#R6

- **R6-E1** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R6-E2** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R6-E3** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R7

- **R7-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R8

- **R8-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R8-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R9

- **R9-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R9-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R10

- **R10-E1** (induced) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E1`, `src/instruction-language/instruction-model-schema.test.ts#E2`, `src/instruction-language/instruction-model-schema.test.ts#E3`, `src/instruction-language/instruction-model-schema.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->

## instruction-model#R12

- **R12-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E17`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R13

- **R13-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E16`, `src/instruction-language/instruction-model-schema.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/design-examples.fixture.ts -->

## instruction-model#R14

- **R14-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R14-E2** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R14-E3** (induced) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->
- **R14-E4** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R14-E5** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R14-E6** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R15

- **R15-E1** (induced) finder -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R15-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E1`, `src/instruction-language/find-section.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R16

- **R16-E1** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`, `src/instruction-language/find-section.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R17

- **R17-E1** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R18

- **R18-E1** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R18-E2** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R19

- **R19-E1** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R19-E2** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R19-E3** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R19-E4** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R20

- **R20-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R20-E2** (induced) caller -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-model#R21

- **R21-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`, `src/instruction-language/parse-instruction-file.test.ts#E25`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R21-E2** (induced) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->

## instruction-model#R22

- **R22-E1** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R22-E2** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R22-E3** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R23

- **R23-E1** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R23-E2** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`, `src/instruction-language/resolve-edges.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R23-E3** (induced) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->

## instruction-model#R24

- **R24-E1** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R24-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R27

- **R27-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E33`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R27-E2** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/section-address.ts -->

## instruction-model#R28

- **R28-E1** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R28-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R28-E3** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R28-E4** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R28-E5** (induced) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R28-E6** (induced) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R29

- **R29-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R29-E2** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R30

- **R30-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E32`, `src/instruction-language/parse-instruction-file.test.ts#E28`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R30-E4** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R30-E5** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`, `src/instruction-language/section-address.test.ts#E3`, `src/instruction-language/section-address.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R30-E2** (induced) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E8`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->
- **R30-E3** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R31

- **R31-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E32`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R31-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E13`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## instruction-model#R32

- **R32-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E4`, `src/instruction-language/parse-instruction-file.test.ts#E34`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R33

- **R33-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`, `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E35`, `src/instruction-language/parse-instruction-file.test.ts#E36`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R33-E2** (induced) closure -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R33-E3** (induced) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/front-matter.ts -->
- **R33-E4** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R33-E5** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R34

- **R34-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R34-E2** (induced) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R34-E3** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a description-only plugin layer over a comment-form default makes the run read the reference whole`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R34-E4** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R34-E5** (induced) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a notice-only plugin layer adds no front matter, so the comment form still opts the reference in`.
  <!-- ail sdd.from: src/references/reference-compose.ts -->
- **R34-E6** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R35

- **R35-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E36`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R35-E2** (induced) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`, `src/instruction-language/front-matter.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/front-matter.ts -->
- **R35-E3** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R36

- **R36-E1** (induced) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E2`, `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/front-matter.ts -->
- **R36-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E37`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R36-E3** (induced) closure -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: src/skill-design/dependency-closure.ts -->
- **R36-E4** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R36-E5** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R37

- **R37-E1** (induced) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/front-matter.ts -->
- **R37-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E38`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R37-E3** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R37-E4** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R38

- **R38-E1** (induced) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/front-matter.ts -->
- **R38-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E37`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R38-E3** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->
- **R38-E4** (induced) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.
  <!-- ail sdd.from: src/skill-design/input-hashes.ts -->

## instruction-model#R39

- **R39-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R39-E2** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E7a`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-model#R40

- **R40-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E39`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R40-E2** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E7a`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R40-E3** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E39a`, `src/instruction-language/parse-instruction-file.test.ts#E39c`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R40-E4** (induced) caller -> check: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E12`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->
- **R40-E5** (induced) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R40-E6** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R40-E7** (induced) caller -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R40-E8** (induced) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E11`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->

## instruction-model#R41

- **R41-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E4`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R41-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E40`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R42

- **R42-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E42`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R42-E2** (induced) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-model#R43

- **R43-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E58`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R43-E2** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-model#R44

- **R44-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R56

- **R56-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E43`, `src/instruction-language/parse-instruction-file.test.ts#E55`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R56-E2** (induced) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/section-address.ts -->
- **R56-E3** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-model#R46

- **R46-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E44`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R47

- **R47-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R48

- **R48-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E46`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R48-E2** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R49

- **R49-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E47`, `src/instruction-language/parse-instruction-file.test.ts#E55`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R50

- **R50-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E6`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R50-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E48`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R51

- **R51-E1** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E5`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R51-E2** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E49`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R52

- **R52-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E50`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R53

- **R53-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E51`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R55

- **R55-E1** (induced) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->

## instruction-model#R57

- **R57-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R57-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->
- **R57-E3** (induced) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E11`.
  <!-- ail sdd.from: src/instruction-language/section-address.ts -->
- **R57-E4** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->

## instruction-model#R58

- **R58-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E57`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R58-E2** (induced) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-model#R59

- **R59-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`, `src/instruction-language/parse-instruction-file.test.ts#E54`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R59-E2** (induced) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/section-address.ts -->

## instruction-model#R60

- **R60-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E56`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R60-E2** (induced) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.
  <!-- ail sdd.from: src/instruction-language/instruction-model-schema.ts -->
- **R60-E3** (induced) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-language/annotations.ts -->

## instruction-model#R61

- **R61-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E60`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R61-E2** (induced) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-model#R62

- **R62-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E61`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R62-E2** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-model#R63

- **R63-E1** (induced) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/resolve-edges.ts -->
- **R63-E2** (induced) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.
  <!-- ail sdd.from: src/instruction-design/lookup-instruction-file.ts -->

## instruction-model#R64

- **R64-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E67`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->

## instruction-model#R65

- **R65-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E19`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R65-E2** (induced) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.
  <!-- ail sdd.from: src/instruction-language/check-instruction-file.ts -->

## instruction-model#R66

- **R66-E1** (induced) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`, `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E43`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R66-E2** (induced) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`, `src/instruction-language/find-section.test.ts#E10`.
  <!-- ail sdd.from: src/instruction-language/find-section.ts -->

## Untraced

- instruction-model#R26
