---
'cyber-agentkit': minor
---

An interface can describe more of an implementation's shape. A section in its `sections` can list its own `sections`, one heading level down, with the same `required` and order rules, and the interface can list `frontmatter` fields every implementation carries, each optionally with a type (`string`, `number`, `boolean`, `list`, or `mapping`). `reference check` runs them on the document a load composes across tiers, so a customization that drops a nested section or a field fails, as the new checks `nested-required`, `nested-order`, `frontmatter-required`, and `frontmatter-type`. `reference create --implements` stubs a nested section as a `###` heading under its section.
