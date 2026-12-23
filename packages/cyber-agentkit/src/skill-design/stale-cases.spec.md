---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - stale-cases.test.ts
---

# Stale cases: which cases run, and what the report says of the rest

## Intent

Selects the cases whose own definition or scope inputs changed since their entry was recorded, and words the report.

- E1 (induced, .agents/spec/skill-design/test/README.md R181): an entry recorded under another basis, headings or edges, is stale, and the report
  names the change of basis.
- E2 (induced, .agents/spec/skill-design/test/README.md R229): a case that stays current although the text outside its scope's inputs changed, in
  `SKILL.md`, a reached file, or a reached reference, is listed as fresh by section, and is not counted among those current because nothing it could read changed.
- E3 (induced, .agents/spec/skill-design/test/README.md R227): each edge that did not resolve is a line of the report.
