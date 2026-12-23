# Realization: instruction-model

The realization of the [instruction-model](README.md) design spec: for each design criterion, a collaboration graph over
the pieces that carry it out. The pieces are in `src/instruction-language/`: the annotation reader, the file reader, the
front matter reader (`front-matter.ts`, the one reading of the opt-in's front matter that the file reader and the run's
`givenFront` share), the edge resolver, and the schema. The run's side of R33 to R37 is carried by integration tests that
compose real reference files on disk and compare with `instruction explain <file>`. R13 is carried by the file reader's tests, which read each slice-1 example from the design document itself.

## instruction-model#R1

- R1-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`.

## instruction-model#R2

- R2-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.
- R2-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E2`, `src/instruction-language/parse-instruction-file.test.ts#E3`, `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E11`.
- R2-E3 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E13`, `src/instruction-language/parse-instruction-file.test.ts#E14`, `src/instruction-language/parse-instruction-file.test.ts#E15`.

## instruction-model#R4

- R4-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E1`, `src/instruction-language/resolve-edges.test.ts#E3`, `src/instruction-language/resolve-edges.test.ts#E5`, `src/instruction-language/resolve-edges.test.ts#E6`.
- R4-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E10`.

## instruction-model#R5

- R5-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`.
- R5-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E12`.
- R5-E3 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E27`.
- R5-E4 (induced, from src/instruction-language/section-address.ts) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.

## instruction-model#R6

- R6-E1 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E2`, `src/instruction-language/resolve-edges.test.ts#E4`.
- R6-E2 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`.
- R6-E3 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`.

## instruction-model#R7

- R7-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E6`.

## instruction-model#R8

- R8-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E2`.
- R8-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E7`.

## instruction-model#R9

- R9-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E3`.
- R9-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E8`.

## instruction-model#R10

- R10-E1 (induced, from src/instruction-language/instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E1`, `src/instruction-language/instruction-model-schema.test.ts#E2`, `src/instruction-language/instruction-model-schema.test.ts#E3`, `src/instruction-language/instruction-model-schema.test.ts#E4`.

## instruction-model#R12

- R12-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E17`.

## instruction-model#R13

- R13-E1 (induced, from src/instruction-language/design-examples.fixture.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E16`, `src/instruction-language/instruction-model-schema.test.ts#E5`.

## instruction-model#R14

- R14-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E22`.
- R14-E2 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E7`.
- R14-E3 (induced, from src/instruction-language/instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E6`.
- R14-E4 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
- R14-E5 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E9`.
- R14-E6 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.

## instruction-model#R15

- R15-E1 (induced, from src/instruction-language/find-section.ts) finder -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E3`.
- R15-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E1`, `src/instruction-language/find-section.test.ts#E6`.

## instruction-model#R16

- R16-E1 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E2`, `src/instruction-language/find-section.test.ts#E7`.

## instruction-model#R17

- R17-E1 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E3`.

## instruction-model#R18

- R18-E1 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E4`.
- R18-E2 (induced, from src/instruction-language/find-section.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`.

## instruction-model#R19

- R19-E1 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`.
- R19-E2 (induced, from src/instruction-language/find-section.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E3`.
- R19-E3 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E10`.
- R19-E4 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E24`.

## instruction-model#R20

- R20-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`.
- R20-E2 (induced, from src/instruction-language/check-instruction-file.ts) caller -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E8`.

## instruction-model#R21

- R21-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E23`, `src/instruction-language/parse-instruction-file.test.ts#E25`.
- R21-E2 (induced, from src/instruction-language/instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.

## instruction-model#R22

- R22-E1 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E4`.
- R22-E2 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`.
- R22-E3 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E26`.

## instruction-model#R23

- R23-E1 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
- R23-E2 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E8`, `src/instruction-language/resolve-edges.test.ts#E9`, `src/instruction-language/resolve-edges.test.ts#E10`.
- R23-E3 (induced, from src/instruction-language/instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E7`.

## instruction-model#R24

- R24-E1 (induced, from src/instruction-language/find-section.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E2`.
- R24-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E9`.

## instruction-model#R27

- R27-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E30`, `src/instruction-language/parse-instruction-file.test.ts#E33`.
- R27-E2 (induced, from src/instruction-language/section-address.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E9`.

## instruction-model#R28

- R28-E1 (induced, from src/instruction-language/find-section.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
- R28-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E12`, `src/instruction-language/find-section.test.ts#E13`.
- R28-E3 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E5`, `src/instruction-language/section-address.test.ts#E7`.
- R28-E4 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E13`.
- R28-E5 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E6`.
- R28-E6 (induced, from src/instruction-language/resolve-edges.ts) resolver -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E8`.

## instruction-model#R29

- R29-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
- R29-E2 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E13`.

## instruction-model#R30

- R30-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E32`, `src/instruction-language/parse-instruction-file.test.ts#E28`.
- R30-E4 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E8`, `src/instruction-language/find-section.test.ts#E14`.
- R30-E5 (induced, from src/instruction-language/find-section.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E1`, `src/instruction-language/section-address.test.ts#E2`, `src/instruction-language/section-address.test.ts#E3`, `src/instruction-language/section-address.test.ts#E4`.
- R30-E2 (induced, from src/instruction-language/instruction-model-schema.ts) caller -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E8`.
- R30-E3 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E12`, `src/instruction-language/resolve-edges.test.ts#E11`.

## instruction-model#R31

- R31-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E29`, `src/instruction-language/parse-instruction-file.test.ts#E32`.
- R31-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E13`.

## instruction-model#R32

- R32-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E4`, `src/instruction-language/parse-instruction-file.test.ts#E34`.

## instruction-model#R33

- R33-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E1`, `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E35`, `src/instruction-language/parse-instruction-file.test.ts#E36`.
- R33-E2 (induced, from src/skill-design/dependency-closure.ts) closure -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
- R33-E3 (induced, from src/instruction-language/front-matter.ts) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E4`.
- R33-E4 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
- R33-E5 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## instruction-model#R34

- R34-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E35`.
- R34-E2 (induced, from src/skill-design/dependency-closure.ts) hasher -> closure: [closure intent](../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/dependency-closure.test.ts#E18`.
- R34-E3 (induced, from src/references/reference-compose.ts) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a description-only plugin layer over a comment-form default makes the run read the reference whole`.
- R34-E4 (induced, from src/references/reference-compose.ts) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: with metadata.ail in the composed front matter, the run reads the reference by its sections`.
- R34-E5 (induced, from src/references/reference-compose.ts) hasher -> closure: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R34: a notice-only plugin layer adds no front matter, so the comment form still opts the reference in`.
- R34-E6 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## instruction-model#R35

- R35-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E36`.
- R35-E2 (induced, from src/instruction-language/front-matter.ts) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`, `src/instruction-language/front-matter.test.ts#E4`.
- R35-E3 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.

## instruction-model#R36

- R36-E1 (induced, from src/instruction-language/front-matter.ts) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E2`, `src/instruction-language/front-matter.test.ts#E3`.
- R36-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E34`, `src/instruction-language/parse-instruction-file.test.ts#E37`.
- R36-E3 (induced, from src/skill-design/dependency-closure.ts) closure -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
- R36-E4 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
- R36-E5 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## instruction-model#R37

- R37-E1 (induced, from src/instruction-language/front-matter.ts) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E1`.
- R37-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E38`.
- R37-E3 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
- R37-E4 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## instruction-model#R38

- R38-E1 (induced, from src/instruction-language/front-matter.ts) reader -> frontmatter: [front matter intent](../../../src/instruction-language/front-matter.spec.md#intent). Tests: vitest tests `src/instruction-language/front-matter.test.ts#E3`.
- R38-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E37`.
- R38-E3 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R36, R37, R38, only layer`.
- R38-E4 (induced, from src/skill-design/input-hashes.ts) hasher -> reader: integration test `src/instruction-design/instruction-explain.layers.test.ts` `R33, R34, R36, R37, R38, top layer`.

## instruction-model#R39

- R39-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
- R39-E2 (induced, from src/section-judge/judge-sections.ts) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E7a`.

## instruction-model#R40

- R40-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E39`.
- R40-E2 (induced, from src/section-judge/judge-sections.ts) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E7a`.
- R40-E3 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E39a`, `src/instruction-language/parse-instruction-file.test.ts#E39c`.
- R40-E4 (induced, from src/instruction-language/check-instruction-file.ts) caller -> check: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E12`.
- R40-E5 (induced, from src/section-enhance/apply-enhancement.ts) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
- R40-E6 (induced, from src/section-enhance/enhance-files.ts) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
- R40-E7 (induced, from src/section-enhance/recognise-sections.ts) caller -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E9`.
- R40-E8 (induced, from src/section-enhance/apply-enhancement.ts) writer -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E11`.

## instruction-model#R41

- R41-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E4`.
- R41-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E40`.

## instruction-model#R42

- R42-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E42`.
- R42-E2 (induced, from src/instruction-language/heading-annotation-run.ts) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E5`.

## instruction-model#R43

- R43-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E42`, `src/instruction-language/parse-instruction-file.test.ts#E58`.
- R43-E2 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E19`, `src/instruction-language/check-instruction-file.test.ts#E20`.

## instruction-model#R44

- R44-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.

## instruction-model#R56

- R56-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`, `src/instruction-language/parse-instruction-file.test.ts#E43`, `src/instruction-language/parse-instruction-file.test.ts#E55`.
- R56-E2 (induced, from src/instruction-language/section-address.ts) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.
- R56-E3 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E23`.

## instruction-model#R46

- R46-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E44`.

## instruction-model#R47

- R47-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`.

## instruction-model#R48

- R48-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E46`.
- R48-E2 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.

## instruction-model#R49

- R49-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E47`, `src/instruction-language/parse-instruction-file.test.ts#E55`.

## instruction-model#R50

- R50-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E6`.
- R50-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E48`.

## instruction-model#R51

- R51-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E5`.
- R51-E2 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E49`.

## instruction-model#R52

- R52-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E50`.

## instruction-model#R53

- R53-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E51`.

## instruction-model#R55

- R55-E1 (induced, from src/instruction-language/instruction-model-schema.ts) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.

## instruction-model#R57

- R57-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E41`.
- R57-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E15`, `src/instruction-language/find-section.test.ts#E16`.
- R57-E3 (induced, from src/instruction-language/section-address.ts) finder -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E11`.
- R57-E4 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E14`.

## instruction-model#R58

- R58-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E53`, `src/instruction-language/parse-instruction-file.test.ts#E57`.
- R58-E2 (induced, from src/instruction-language/heading-annotation-run.ts) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`.

## instruction-model#R59

- R59-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E45`, `src/instruction-language/parse-instruction-file.test.ts#E54`.
- R59-E2 (induced, from src/instruction-language/section-address.ts) reader -> address: [address intent](../../../src/instruction-language/section-address.spec.md#intent). Tests: vitest tests `src/instruction-language/section-address.test.ts#E10`.

## instruction-model#R60

- R60-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E56`.
- R60-E2 (induced, from src/instruction-language/instruction-model-schema.ts) reader -> schema: [schema intent](../../../src/instruction-language/instruction-model-schema.spec.md#intent). Tests: vitest tests `src/instruction-language/instruction-model-schema.test.ts#E9`.
- R60-E3 (induced, from src/instruction-language/annotations.ts) reader -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E1`.

## instruction-model#R61

- R61-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E5`, `src/instruction-language/parse-instruction-file.test.ts#E60`.
- R61-E2 (induced, from src/instruction-language/heading-annotation-run.ts) tool -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E1`, `src/instruction-language/heading-annotation-run.test.ts#E2`.

## instruction-model#R62

- R62-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E61`.
- R62-E2 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E22`.

## instruction-model#R63

- R63-E1 (induced, from src/instruction-language/resolve-edges.ts) caller -> resolver: [resolve intent](../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/resolve-edges.test.ts#E3`.
- R63-E2 (induced, from src/instruction-design/lookup-instruction-file.ts) command -> lookup: [lookup intent](../../../src/instruction-design/lookup-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-design/lookup-instruction-file.test.ts#E1`.

## instruction-model#R64

- R64-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E67`.

## instruction-model#R65

- R65-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E19`.
- R65-E2 (induced, from src/instruction-language/check-instruction-file.ts) command -> checker: [check intent](../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E3`.

## instruction-model#R66

- R66-E1 (induced, from src/instruction-language/parse-instruction-file.ts) reader -> reader: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E9`, `src/instruction-language/parse-instruction-file.test.ts#E24`, `src/instruction-language/parse-instruction-file.test.ts#E43`.
- R66-E2 (induced, from src/instruction-language/find-section.ts) caller -> finder: [find intent](../../../src/instruction-language/find-section.spec.md#intent). Tests: vitest tests `src/instruction-language/find-section.test.ts#E5`, `src/instruction-language/find-section.test.ts#E10`.

## Untraced

- instruction-model#R26
