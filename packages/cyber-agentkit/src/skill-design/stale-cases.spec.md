---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - stale-cases.test.ts
metadata:
  ail: "1.0"
---

# Stale cases: which cases run, and what the report says of the rest

## Intent

Selects the cases whose own definition or scope inputs changed since their entry was recorded, and words the report.

- **E1** (induced) an entry recorded under another basis, headings or edges, is stale, and the report
  names the change of basis.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R181 -->
- **E2** (induced) a case that stays current although the text outside its scope's inputs changed, in
  `SKILL.md`, a reached file, or a reached reference, is listed as fresh by section, and is not counted among those current because nothing it could read changed.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R229 -->
- **E3** (induced) each edge that did not resolve is a line of the report.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R227 -->
