---
metadata:
  ail: "1.0"
  ail.implements.asset: ./README.md
  ail.imports.asset-name: ../../../src/assets/asset-name.ts
  ail.imports.link-location: ../../../src/assets/link-location.ts
  ail.imports.skill-assets: ../../../src/assets/skill-assets.ts
  ail.imports.resolve-asset: ../../../src/assets/resolve-asset.ts
  ail.imports.asset-catalog: ../../../src/assets/asset-catalog.ts
  ail.imports.asset-where: ../../../src/assets/asset-where.ts
  ail.imports.select-asset: ../../../src/assets/select-asset.ts
  ail.imports.copy-asset: ../../../src/assets/copy-asset.ts
  ail.imports.asset-resolve-command: ../../../src/assets/asset-resolve.command.ts
  ail.imports.asset-command: ../../../src/assets/asset.command.ts
---

# Realization: asset

The realization of the [asset](README.md) design criteria that #798 and the fix for writes through links touch. The pieces are in `src/assets/`. `resolve-asset` alone decides whether a name is a full file name or a bare one; the other by-name pieces read its answer.

## R2

- **R2.1** (induced) cli -> by-path: [skill-assets intent](../../../src/assets/skill-assets.spec.md#intent). Tests: vitest tests `src/assets/skill-assets.test.ts#E1`, `src/assets/skill-assets.test.ts#E2`, `src/assets/skill-assets.test.ts#E3`, `src/assets/skill-assets.test.ts#E4`, `src/assets/skill-assets.test.ts#E5`, `src/assets/skill-assets.test.ts#E6`, `src/assets/skill-assets.test.ts#E7`, `src/assets/skill-assets.test.ts#E8`, `src/assets/skill-assets.test.ts#E9`, `src/assets/skill-assets.test.ts#E10`, `src/assets/skill-assets.test.ts#E11`, `src/assets/skill-assets.test.ts#E12`, `src/assets/skill-assets.test.ts#E13`, `src/assets/skill-assets.test.ts#E14`, `src/assets/skill-assets.test.ts#E15`, `src/assets/skill-assets.test.ts#E16`.
  <!-- ail sdd.from: skill-assets -->
- **R2.2** (induced) by-path -> links: [link-location intent](../../../src/assets/link-location.spec.md#intent). Tests: vitest tests `src/assets/link-location.test.ts#E1`, `src/assets/link-location.test.ts#E2`, `src/assets/link-location.test.ts#E3`, `src/assets/link-location.test.ts#E4`.
  <!-- ail sdd.from: link-location -->

## R6

- **R6.1** (induced) cli -> write-command: [asset-command intent](../../../src/assets/asset-command.spec.md#intent). Tests: vitest tests `src/assets/asset.command.test.ts#E1`.
  <!-- ail sdd.from: asset-command -->

## R79

- **R79.1** (induced) cli -> selection: [select-asset intent](../../../src/assets/select-asset.spec.md#intent). Tests: vitest tests `src/assets/select-asset.test.ts#E1`, `src/assets/select-asset.test.ts#E2`, `src/assets/select-asset.test.ts#E3`, `src/assets/select-asset.test.ts#E4`, `src/assets/select-asset.test.ts#E5`, `src/assets/select-asset.test.ts#E7`, `src/assets/select-asset.test.ts#E9`, `src/assets/select-asset.test.ts#E10`.
  <!-- ail sdd.from: select-asset -->
- **R79.2** (induced) selection -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E4`, `src/assets/resolve-asset.test.ts#E10`.
  <!-- ail sdd.from: resolve-asset -->
- **R79.3** (induced) selection -> links: [link-location intent](../../../src/assets/link-location.spec.md#intent). Tests: vitest tests `src/assets/link-location.test.ts#E1`, `src/assets/link-location.test.ts#E2`, `src/assets/link-location.test.ts#E3`, `src/assets/link-location.test.ts#E4`.
  <!-- ail sdd.from: link-location -->

## R80

- **R80.1** (induced) cli -> copier: [copy-asset intent](../../../src/assets/copy-asset.spec.md#intent). Tests: vitest tests `src/assets/copy-asset.test.ts#E1`, `src/assets/copy-asset.test.ts#E2`, `src/assets/copy-asset.test.ts#E3`, `src/assets/copy-asset.test.ts#E4`, `src/assets/copy-asset.test.ts#E5`, `src/assets/copy-asset.test.ts#E6`, `src/assets/copy-asset.test.ts#E7`.
  <!-- ail sdd.from: copy-asset -->
- **R80.2** (induced) copier -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E1`.
  <!-- ail sdd.from: resolve-asset -->
- **R80.3** (induced) copier -> links: [link-location intent](../../../src/assets/link-location.spec.md#intent). Tests: vitest tests `src/assets/link-location.test.ts#E1`, `src/assets/link-location.test.ts#E2`, `src/assets/link-location.test.ts#E3`, `src/assets/link-location.test.ts#E4`.
  <!-- ail sdd.from: link-location -->

## R81

- **R81.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E1`.
  <!-- ail sdd.from: resolve-asset -->
- **R81.2** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E1`, `src/assets/asset-name.test.ts#E5`.
  <!-- ail sdd.from: asset-name -->

## R82

- **R82.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E3`.
  <!-- ail sdd.from: resolve-asset -->
- **R82.2** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E3`.
  <!-- ail sdd.from: asset-name -->

## R83

- **R83.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E2`.
  <!-- ail sdd.from: resolve-asset -->
- **R83.2** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E2`.
  <!-- ail sdd.from: asset-name -->

## R84

- **R84.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E2`.
  <!-- ail sdd.from: resolve-asset -->

## R85

- **R85.1** (induced) cli -> load-command: [asset-resolve-command intent](../../../src/assets/asset-resolve-command.spec.md#intent). Tests: vitest tests `src/assets/asset-resolve.command.test.ts#E1`, `src/assets/asset-resolve.command.test.ts#E2`, `src/assets/asset-resolve.command.test.ts#E3`, `src/assets/asset-resolve.command.test.ts#E6`.
  <!-- ail sdd.from: asset-resolve-command -->
- **R85.2** (induced) load-command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E5`.
  <!-- ail sdd.from: resolve-asset -->
- **R85.3** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E5`.
  <!-- ail sdd.from: asset-name -->

## R86

- **R86.1** (induced) command -> catalog: [asset-catalog intent](../../../src/assets/asset-catalog.spec.md#intent). Tests: vitest tests `src/assets/asset-catalog.test.ts#E1`, `src/assets/asset-catalog.test.ts#E2`, `src/assets/asset-catalog.test.ts#E3`.
  <!-- ail sdd.from: asset-catalog -->
- **R86.2** (induced) catalog -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E2`.
  <!-- ail sdd.from: resolve-asset -->
- **R86.3** (induced) cli -> names-command: [asset-resolve-command intent](../../../src/assets/asset-resolve-command.spec.md#intent). Tests: vitest tests `src/assets/asset-resolve.command.test.ts#E4`.
  <!-- ail sdd.from: asset-resolve-command -->

## R87

- **R87.1** (induced) command -> where: [asset-where intent](../../../src/assets/asset-where.spec.md#intent). Tests: vitest tests `src/assets/asset-where.test.ts#E1`.
  <!-- ail sdd.from: asset-where -->
- **R87.2** (induced) where -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E1`.
  <!-- ail sdd.from: resolve-asset -->

## R88

- **R88.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E4`.
  <!-- ail sdd.from: resolve-asset -->

## R89

- **R89.1** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E3`.
  <!-- ail sdd.from: asset-name -->

## R90

- **R90.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E6`.
  <!-- ail sdd.from: resolve-asset -->
- **R90.2** (induced) resolver -> name: [asset-name intent](../../../src/assets/asset-name.spec.md#intent). Tests: vitest tests `src/assets/asset-name.test.ts#E4`.
  <!-- ail sdd.from: asset-name -->

## R92

- **R92.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E3`, `src/assets/resolve-asset.test.ts#E7`, `src/assets/resolve-asset.test.ts#E8`, `src/assets/resolve-asset.test.ts#E11`.
  <!-- ail sdd.from: resolve-asset -->

## R93

- **R93.1** (induced) cli -> write-command: [asset-command intent](../../../src/assets/asset-command.spec.md#intent). Tests: vitest tests `src/assets/asset.command.test.ts#E2`.
  <!-- ail sdd.from: asset-command -->

## R94

- **R94.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E1`.
  <!-- ail sdd.from: resolve-asset -->
- **R94.2** (induced) cli -> load-command: [asset-resolve-command intent](../../../src/assets/asset-resolve-command.spec.md#intent). Tests: vitest tests `src/assets/asset-resolve.command.test.ts#E5`.
  <!-- ail sdd.from: asset-resolve-command -->

## R95

- **R95.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E9`.
  <!-- ail sdd.from: resolve-asset -->

## R96

- **R96.1** (induced) cli -> by-path: [skill-assets intent](../../../src/assets/skill-assets.spec.md#intent). Tests: vitest tests `src/assets/skill-assets.test.ts#E6`, `src/assets/skill-assets.test.ts#E7`.
  <!-- ail sdd.from: skill-assets -->

## R97

- **R97.1** (induced) cli -> by-path: [skill-assets intent](../../../src/assets/skill-assets.spec.md#intent). Tests: vitest tests `src/assets/skill-assets.test.ts#E5`, `src/assets/skill-assets.test.ts#E6`, `src/assets/skill-assets.test.ts#E8`, `src/assets/skill-assets.test.ts#E9`, `src/assets/skill-assets.test.ts#E10`, `src/assets/skill-assets.test.ts#E13`, `src/assets/skill-assets.test.ts#E14`, `src/assets/skill-assets.test.ts#E15`, `src/assets/skill-assets.test.ts#E16`.
  <!-- ail sdd.from: skill-assets -->
- **R97.2** (induced) cli -> selection: [select-asset intent](../../../src/assets/select-asset.spec.md#intent). Tests: vitest tests `src/assets/select-asset.test.ts#E4`, `src/assets/select-asset.test.ts#E6`, `src/assets/select-asset.test.ts#E11`.
  <!-- ail sdd.from: select-asset -->
- **R97.3** (induced) cli -> copier: [copy-asset intent](../../../src/assets/copy-asset.spec.md#intent). Tests: vitest tests `src/assets/copy-asset.test.ts#E7`.
  <!-- ail sdd.from: copy-asset -->
- **R97.4** (induced) by-path -> links: [link-location intent](../../../src/assets/link-location.spec.md#intent). Tests: vitest tests `src/assets/link-location.test.ts#E4`.
  <!-- ail sdd.from: link-location -->

## R98

- **R98.2** (induced) cli -> by-path: [skill-assets intent](../../../src/assets/skill-assets.spec.md#intent). Tests: vitest tests `src/assets/skill-assets.test.ts#E12`.
  <!-- ail sdd.from: skill-assets -->
- **R98.1** (induced) cli -> selection: [select-asset intent](../../../src/assets/select-asset.spec.md#intent). Tests: vitest tests `src/assets/select-asset.test.ts#E5`, `src/assets/select-asset.test.ts#E12`.
  <!-- ail sdd.from: select-asset -->

## R99

- **R99.1** (induced) cli -> selection: [select-asset intent](../../../src/assets/select-asset.spec.md#intent). Tests: vitest tests `src/assets/select-asset.test.ts#E8`.
  <!-- ail sdd.from: select-asset -->
- **R99.2** (induced) cli -> copier: [copy-asset intent](../../../src/assets/copy-asset.spec.md#intent). Tests: vitest tests `src/assets/copy-asset.test.ts#E8`.
  <!-- ail sdd.from: copy-asset -->

## R100

- **R100.1** (induced) cli -> selection: [select-asset intent](../../../src/assets/select-asset.spec.md#intent). Tests: vitest tests `src/assets/select-asset.test.ts#E13`.
  <!-- ail sdd.from: select-asset -->
- **R100.2** (induced) selection -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E7`, `src/assets/resolve-asset.test.ts#E11`, `src/assets/resolve-asset.test.ts#E15`.
  <!-- ail sdd.from: resolve-asset -->
- **R100.3** (induced) command -> catalog: [asset-catalog intent](../../../src/assets/asset-catalog.spec.md#intent). Tests: vitest tests `src/assets/asset-catalog.test.ts#E4`.
  <!-- ail sdd.from: asset-catalog -->
- **R100.4** (induced) cli -> commands: [asset-resolve-command intent](../../../src/assets/asset-resolve-command.spec.md#intent). Tests: vitest tests `src/assets/asset-resolve.command.test.ts#E8`.
  <!-- ail sdd.from: asset-resolve-command -->
- **R100.5** (induced) names-command -> catalog: [asset-catalog intent](../../../src/assets/asset-catalog.spec.md#intent). Tests: vitest tests `src/assets/asset-catalog.test.ts#E5`.
  <!-- ail sdd.from: asset-catalog -->

## R101

- **R101.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E12`.
  <!-- ail sdd.from: resolve-asset -->

## R102

- **R102.1** (induced) cli -> load-command: [asset-resolve-command intent](../../../src/assets/asset-resolve-command.spec.md#intent). Tests: vitest tests `src/assets/asset-resolve.command.test.ts#E7`.
  <!-- ail sdd.from: asset-resolve-command -->
- **R102.2** (induced) load-command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E13`.
  <!-- ail sdd.from: resolve-asset -->

## R103

- **R103.1** (induced) cli -> select-command: [asset-command intent](../../../src/assets/asset-command.spec.md#intent). Tests: vitest tests `src/assets/asset.command.test.ts#E3`, `src/assets/asset.command.test.ts#E4`.
  <!-- ail sdd.from: asset-command -->

## R104

- **R104.1** (induced) command -> resolver: [resolve-asset intent](../../../src/assets/resolve-asset.spec.md#intent). Tests: vitest tests `src/assets/resolve-asset.test.ts#E14`.
  <!-- ail sdd.from: resolve-asset -->

## Untraced

- R1
- R3
- R4
- R5
- R8
- R9
- R10
- R11
- R78
- R91
