---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - stale-cases.test.ts
  - declaration-inputs.test.ts
imports:
  test: ../../.agents/spec/skill-design/test/README.md
metadata:
  ail: "1.0"
---

# Stale cases: which cases run, and what the report says of the rest

## Intent

Selects the cases whose own definition or scope inputs changed since their entry was recorded, and words the report.

- **E1** (induced) an entry recorded under another basis, headings or edges, is stale, and the report
  names the change of basis.
  <!-- ail sdd.from: test#R181 -->
- **E2** (induced) a case that stays current although the text outside its scope's inputs changed, in
  `SKILL.md`, a reached file, or a reached reference, is listed as fresh by section, and is not counted among those current because nothing it could read changed.
  <!-- ail sdd.from: test#R229 -->
- **E3** (induced) each edge that did not resolve is a line of the report.
  <!-- ail sdd.from: test#R227 -->
- **E4** (induced) a case that stays current after an edit to declarations of short keys alone is listed as fresh by section, whether its scope is taken by edges or by headings. A scope taken by headings has a hash of the text outside its inputs only while a file it reads declares a short key, so one hash without the other is a change.
  <!-- ail sdd.from: test#{R181, R257} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a case that stays current] --> D{what holds}
  D -->|"E4: only declarations of short keys were edited"| O4([fresh by section])
```
