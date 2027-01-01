---
tests:
  - stale-cases.test.ts
  - declaration-inputs.test.ts
metadata:
  ail: "0.1"
  ail.implements.test: ../../.agents/spec/skill-design/test/README.md
---

# Stale cases: which cases run, and what the report says of the rest

## Intent

Selects the cases whose own definition or scope inputs changed since their entry was recorded, and words the report.

- **E1** (derived) an entry recorded under another basis, headings or edges, is stale, and the report
  names the change of basis.
  <!-- ail from: test#R181 -->
- **E2** (derived) a case that stays current although the text outside its scope's inputs changed, in
  `SKILL.md`, a reached file, or a reached reference, is listed as fresh by section, and is not counted among those current because nothing it could read changed.
  <!-- ail from: test#R229 -->
- **E3** (derived) each edge that did not resolve is a line of the report.
  <!-- ail from: test#R227 -->
- **E4** (derived) a case that stays current after an edit to declarations of short keys alone is listed as fresh by section, whether its scope is taken by edges or by headings. A scope taken by headings has a hash of the text outside its inputs only while a file it reads declares a short key, so one hash without the other is a change.
  <!-- ail from: test#{R181, R257} -->
- **E5** (derived) a case with an outside effect, which `test` never runs, is neither stale nor current: no count of stale, unrecorded, or current cases holds it, and neither does the number of cases an edit makes stale. `test` still names it as not run.
  <!-- ail from: test#{R34, R177} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a case that stays current] --> D{what holds}
  D -->|"E4: only declarations of short keys were edited"| O4([fresh by section])
```
