---
metadata:
  ail: "0.1"
  ail.implements.reference: ./README.md
  ail.imports.reference-codes: ../../../src/references/reference-codes.ts
  ail.imports.reference-statements: ../../../src/references/reference-statements.ts
---

# Realization: reference

The realization of the [reference](README.md) design criteria that the parent spec declares. The child specs hold their
own: [annotations](annotations/realization.md), [resolve](resolve/realization.md), and [write](write/realization.md).

## R2

- **R2.1** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `reference R2: a load pinned to a plugin takes its version, with the override of one statement over it`.
  <!-- ail sdd.from: reference-statements -->
- **R2.2** (induced) document -> statements: integration test `src/references/reference-project-sections.test.ts` `reference R2: a load pinned to a plugin still has the project section and the managed file over it`.
  <!-- ail sdd.from: reference-statements -->
- **R2.3** (induced) document -> statements: integration test `src/references/resolve-reference.test.ts` `builds that plugin's own stack; a written extends is not used`.
  <!-- ail sdd.from: reference-statements -->

## R219

- **R219.1** (induced) resolver -> legacy: integration test `src/references/reference-legacy.test.ts` `R219: reads merge-sections as patch, warning reference-legacy-format with its 2.0 form and the fix`.
  <!-- ail sdd.from: reference-codes -->
- **R219.2** (induced) resolver -> aliases: integration test `src/references/reference-aliases.test.ts` `R219: resolves an older name as the name listing it, with reference-renamed, and names the alias in the trace (R96, R98)`.
  <!-- ail sdd.from: reference-codes -->
