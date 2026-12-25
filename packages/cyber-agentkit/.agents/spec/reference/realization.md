---
metadata:
  ail: "1.0"
  ail.implements.reference: ./README.md
  ail.imports.reference-codes: ../../../src/references/reference-codes.ts
---

# Realization: reference

The realization of the [reference](README.md) design criteria that the parent spec declares. The child specs hold their
own: [annotations](annotations/realization.md), [resolve](resolve/realization.md), and [write](write/realization.md).

## R219

- **R219.1** (induced) resolver -> legacy: integration test `src/references/reference-legacy.test.ts` `R219: reads merge-sections as patch, warning reference-legacy-format with its 2.0 form and the fix`.
  <!-- ail sdd.from: reference-codes -->
- **R219.2** (induced) resolver -> aliases: integration test `src/references/reference-aliases.test.ts` `R219: resolves an older name as the name listing it, with reference-renamed, and names the alias in the trace (R96, R98)`.
  <!-- ail sdd.from: reference-codes -->
