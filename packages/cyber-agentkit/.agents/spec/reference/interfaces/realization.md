---
metadata:
  ail: "0.1"
  ail.implements.interfaces: ./README.md
  ail.imports.reference-check-warnings: ../../../../src/references/reference-check-warnings.ts
---

# Realization: reference interfaces

The realization of the [interfaces](README.md) design criteria. Only the ones a change since has touched are traced.

## R116

- **R116.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R116: a warning about a project section never fails it`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R116.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `fails a plain document whose composing raised a defect, in a sweep and when named (R116)`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R116.3** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `passes on a plain document's warnings that depend on what is installed, such as a stale one (R116)`.
  <!-- ail sdd.from: reference-check-warnings -->

## Untraced

- R64
- R34
- R35
- R36
- R37
- R86
- R87
- R112
- R117
- R129
- R118
- R130
- R131
- R132
- R133
- R134
- R135
- R136
