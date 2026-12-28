---
metadata:
  ail: "1.0"
  ail.implements.imports: ./spec.md
  ail.imports.short-keys: ../../../../src/instruction-language/short-keys.ts
  ail.imports.asset-target: ../../../../src/assets/asset-target.ts
  ail.imports.resolve-edges: ../../../../src/instruction-language/resolve-edges.ts
  ail.imports.layout-checks: ../../../../src/skill-design/layout-checks.ts
  ail.imports.instruction-command: ../../../../src/instruction-design/instruction.command.ts
  ail.imports.instruction-checks: ../../../../src/skill-design/instruction-checks.ts
  ail.imports.merge-declarations: ../../../../src/instruction-language/merge-declarations.ts
  ail.imports.input-hashes: ../../../../src/skill-design/input-hashes.ts
  ail.imports.repeated-declaration: ../../../../src/instruction-language/repeated-declaration.ts
  ail.imports.check-instruction-file: ../../../../src/instruction-language/check-instruction-file.ts
  ail.imports.dependency-closure: ../../../../src/skill-design/dependency-closure.ts
  ail.imports.instruction-explain: ../../../../src/instruction-design/instruction-explain.ts
  ail.imports.parse-instruction-file: ../../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.parse-instruction-tree: ../../../../src/instruction-language/parse-instruction-tree.ts
  ail.imports.init-instruction-file: ../../../../src/instruction-language/init-instruction-file.ts
  ail.imports.format-instruction-file: ../../../../src/instruction-language/format-instruction-file.ts
  ail.imports.judge-sections: ../../../../src/section-judge/judge-sections.ts
  ail.imports.plan-enhance: ../../../../src/section-enhance/plan-enhance.ts
  ail.imports.adopt-sections: ../../../../src/section-enhance/adopt-sections.ts
  ail.imports.reference-statements: ../../../../src/references/reference-statements.ts
---

# Realization: instruction-model imports

The pieces: the short keys (`short-keys.ts`), which read the declarations of a file and say what each dependency and
mention written with a key names, and which the file reader and the syntax tree call; the layers of a composed reference
(`merge-declarations.ts`); the answer for a file whose front matter writes a declaration twice
(`repeated-declaration.ts`); the check of a file (`check-instruction-file.ts`); the commands of the `instruction` group;
in `src/skill-design/`, the checks and the inputs of a skill; and, in `src/section-judge/` and `src/section-enhance/`, the
verdicts and the plan of a file's plugin sections.

## R1

- **R1.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E1`.
  <!-- ail sdd.from: short-keys -->
- **R1.2** (induced) skill-check -> layout-checks: [layout checks intent](../../../../src/skill-design/layout-checks.spec.md#intent). Tests: vitest tests `src/skill-design/layout-checks.test.ts#E3`.
  <!-- ail sdd.from: layout-checks -->

## R2

- **R2.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E2`.
  <!-- ail sdd.from: short-keys -->

## R3

- **R3.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E4`.
  <!-- ail sdd.from: short-keys -->
- **R3.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R3.3** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`.
  <!-- ail sdd.from: instruction-checks -->

## R4

- **R4.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E5`.
  <!-- ail sdd.from: short-keys -->
- **R4.2** (induced) composer -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/references/reference-short-keys.test.ts#E16`, `src/references/reference-short-keys.test.ts#E29`.
  <!-- ail sdd.from: merge-declarations -->
- **R4.3** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R4.4** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`.
  <!-- ail sdd.from: instruction-checks -->

## R5

- **R5.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E14`, `src/instruction-language/short-keys.test.ts#E15`.
  <!-- ail sdd.from: short-keys -->
- **R5.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E40`.
  <!-- ail sdd.from: instruction-command -->
- **R5.3** (induced) runner -> inputs: [scope inputs intent](../../../../src/skill-design/input-hashes.spec.md#intent). Tests: vitest tests `src/skill-design/declaration-inputs.test.ts#E17`.
  <!-- ail sdd.from: input-hashes -->
- **R5.4** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`, `src/skill-design/instruction-checks.test.ts#E14`.
  <!-- ail sdd.from: instruction-checks -->
- **R5.5** (induced) commands -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/repeated-declaration.test.ts#E27`, `src/instruction-language/repeated-declaration.test.ts#E28`.
  <!-- ail sdd.from: repeated-declaration -->
- **R5.6** (induced) caller -> check: [check intent](../../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: check-instruction-file -->
- **R5.7** (induced) inputs -> closure: [closure intent](../../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/short-key-inputs.test.ts#E25`.
  <!-- ail sdd.from: dependency-closure -->
- **R5.8** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E42`.
  <!-- ail sdd.from: instruction-explain -->
- **R5.9** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E23`.
  <!-- ail sdd.from: judge-sections -->
- **R5.10** (induced) caller -> plan: [plan intent](../../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E20`.
  <!-- ail sdd.from: plan-enhance -->
- **R5.11** (induced) caller -> adopt: [adopt intent](../../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E14`.
  <!-- ail sdd.from: adopt-sections -->

## R6

- **R6.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E6`.
  <!-- ail sdd.from: short-keys -->
- **R6.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R6.3** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`.
  <!-- ail sdd.from: instruction-checks -->

## R7

- **R7.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E7`.
  <!-- ail sdd.from: short-keys -->
- **R7.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R7.3** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`, `src/skill-design/instruction-checks.test.ts#E11`.
  <!-- ail sdd.from: instruction-checks -->
- **R7.4** (induced) tree -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-tree -->
- **R7.5** (induced) explain -> commands: [explain intent](../../../../src/instruction-design/instruction-explain-command.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-explain.short-keys.test.ts#E40`.
  <!-- ail sdd.from: instruction-explain -->

## R8

- **R8.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E8`.
  <!-- ail sdd.from: short-keys -->
- **R8.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R8.3** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`.
  <!-- ail sdd.from: instruction-checks -->

## R9

- **R9.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E9`.
  <!-- ail sdd.from: short-keys -->
- **R9.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E39`.
  <!-- ail sdd.from: instruction-command -->
- **R9.3** (induced) reader -> resolve-edges: [resolve edges intent](../../../../src/instruction-language/resolve-edges.spec.md#intent). Tests: vitest tests `src/instruction-language/asset-targets.test.ts#E7`.
  <!-- ail sdd.from: resolve-edges; sdd.why: the reader resolves an asset edge and declaration -->
- **R9.4** (induced) inputs -> dependency-closure: [dependency closure intent](../../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/asset-inputs.test.ts#E27`.
  <!-- ail sdd.from: dependency-closure -->
- **R9.5** (induced) caller -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E16`.
  <!-- ail sdd.from: instruction-checks -->
- **R9.6** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E41`.
  <!-- ail sdd.from: instruction-command -->
- **R9.7** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/asset-targets.test.ts#E8`.
  <!-- ail sdd.from: short-keys; sdd.why: the reader looks for a declared asset -->

## R10

- **R10.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E1`.
  <!-- ail sdd.from: short-keys -->

## R11

- **R11.1** (induced) composer -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/references/reference-short-keys.test.ts#E16`, `src/references/reference-short-keys.test.ts#E17`, `src/references/reference-short-keys.test.ts#E18`, `src/references/reference-short-keys.test.ts#E19`, `src/references/reference-short-keys.test.ts#E29`.
  <!-- ail sdd.from: merge-declarations -->
- **R11.2** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R11, R28: a key for a listed file neither replaces the same key below nor counts for its uses`.
  <!-- ail sdd.from: reference-statements -->
- **R11.3** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R11: any other key of the top layer counts for the uses below`.
  <!-- ail sdd.from: reference-statements -->

## R12

- **R12.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E3`.
  <!-- ail sdd.from: short-keys -->
- **R12.2** (induced) skill-check -> layout-checks: [layout checks intent](../../../../src/skill-design/layout-checks.spec.md#intent). Tests: vitest tests `src/skill-design/layout-checks.test.ts#E1`.
  <!-- ail sdd.from: layout-checks -->

## R13

- **R13.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E10`.
  <!-- ail sdd.from: short-keys -->
- **R13.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->
- **R13.3** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E10`.
  <!-- ail sdd.from: instruction-checks -->

## R14

- **R14.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E11`.
  <!-- ail sdd.from: short-keys -->

## R15

- **R15.1** (induced) commands -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E22`, `src/instruction-language/short-key-changes.test.ts#E23`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R15.2** (induced) commands -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/repeated-declaration.test.ts#E28`.
  <!-- ail sdd.from: repeated-declaration -->

## R16

- **R16.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E12`.
  <!-- ail sdd.from: short-keys -->
- **R16.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E39`.
  <!-- ail sdd.from: instruction-command -->

## R17

- **R17.1** (induced) skill-check -> layout-checks: [layout checks intent](../../../../src/skill-design/layout-checks.spec.md#intent). Tests: vitest tests `src/skill-design/layout-checks.test.ts#E1`, `src/skill-design/layout-checks.test.ts#E2`, `src/skill-design/layout-checks.test.ts#E3`.
  <!-- ail sdd.from: layout-checks -->
- **R17.2** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E11`.
  <!-- ail sdd.from: instruction-checks -->

## R18

- **R18.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E3`.
  <!-- ail sdd.from: short-keys -->
- **R18.2** (induced) tree -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-tree -->

## R19

- **R19.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E1`.
  <!-- ail sdd.from: short-keys -->
- **R19.2** (induced) tree -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-tree -->
- **R19.3** (induced) caller -> check: [check intent](../../../../src/instruction-language/check-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/check-instruction-file.test.ts#E30`.
  <!-- ail sdd.from: check-instruction-file -->
- **R19.4** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E13`.
  <!-- ail sdd.from: instruction-checks -->

## R20

- **R20.1** (induced) init -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E25`.
  <!-- ail sdd.from: init-instruction-file -->

## R21

- **R21.1** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E12`.
  <!-- ail sdd.from: instruction-checks -->

## R22

- **R22.1** (induced) format -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E24`.
  <!-- ail sdd.from: format-instruction-file -->

## R23

- **R23.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E1`, `src/instruction-language/short-keys.test.ts#E13`.
  <!-- ail sdd.from: short-keys -->
- **R23.2** (induced) composer -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/references/reference-short-keys.test.ts#E20`.
  <!-- ail sdd.from: merge-declarations -->

## R24

- **R24.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E1`.
  <!-- ail sdd.from: short-keys -->
- **R24.2** (induced) composer -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/references/reference-short-keys.test.ts#E21`.
  <!-- ail sdd.from: merge-declarations -->

## R25

- **R25.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E11`.
  <!-- ail sdd.from: short-keys -->

## R26

- **R26.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E6`, `src/instruction-language/short-keys.test.ts#E31`.
  <!-- ail sdd.from: short-keys -->

## R27

- **R27.1** (induced) skill-check -> instruction-checks: [instruction checks intent](../../../../src/skill-design/instruction-checks.spec.md#intent). Tests: vitest tests `src/skill-design/instruction-checks.test.ts#E15`.
  <!-- ail sdd.from: instruction-checks -->
- **R27.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E39`.
  <!-- ail sdd.from: instruction-command -->

## R28

- **R28.1** (induced) composer -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/references/reference-short-keys.test.ts#E30`.
  <!-- ail sdd.from: merge-declarations -->
- **R28.2** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R11, R28: a key for a listed file neither replaces the same key below nor counts for its uses`.
  <!-- ail sdd.from: reference-statements -->

## R29

- **R29.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E32`.
  <!-- ail sdd.from: short-keys -->
- **R29.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E38`.
  <!-- ail sdd.from: instruction-command -->

## R30

- **R30.1** (induced) commands -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/repeated-declaration.test.ts#E28`.
  <!-- ail sdd.from: repeated-declaration -->
- **R30.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E40`.
  <!-- ail sdd.from: instruction-command -->

## R31

- **R31.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E6`.
  <!-- ail sdd.from: short-keys -->
- **R31.2** (induced) format -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E24`.
  <!-- ail sdd.from: format-instruction-file -->
- **R31.3** (induced) tree -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-tree -->

## R32

- **R32.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E7`.
  <!-- ail sdd.from: short-keys -->
- **R32.2** (induced) tree -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-key-changes.test.ts#E26`.
  <!-- ail sdd.from: parse-instruction-tree -->

## R33

- **R33.1** (induced) reader -> short-keys: [short keys intent](../../../../src/instruction-language/short-keys.spec.md#intent). Tests: vitest tests `src/instruction-language/short-keys.test.ts#E33`.
  <!-- ail sdd.from: short-keys -->

## R34

- **R34.1** (induced) caller -> resolve-asset: [asset resolution intent](../../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E16`.
  <!-- ail sdd.from: asset-target -->

## R35

- **R35.1** (induced) inputs -> dependency-closure: [dependency closure intent](../../../../src/skill-design/dependency-closure.spec.md#intent). Tests: vitest tests `src/skill-design/asset-inputs.test.ts#E27`.
  <!-- ail sdd.from: dependency-closure -->
- **R35.2** (induced) caller -> commands: [commands intent](../../../../src/instruction-design/instruction-check-commands.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-short-keys.command.test.ts#E41`.
  <!-- ail sdd.from: instruction-command -->
