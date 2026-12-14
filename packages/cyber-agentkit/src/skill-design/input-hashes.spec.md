---
implements:
  - ../../.agents/spec/skill-design/test/README.md
tests:
  - input-hashes.test.ts
---

# Input hashes: each scope's inputs by name, taken by headings or by edges

## Intent

Hashes the inputs of each scope of a skill's evals, by name, and each case's own definition. A skill that opts in to
the instruction language (K19) has its scopes taken by edges; any other skill, by the headings its text names, exactly
as before.

- E1 (induced, skill-design#R224): for a skill that opts in, the root scope's inputs are the front matter but the
  description and the argument hint, the text before the first `##` section, the text no section with an id owns, and
  what the edges declared there reach; a section with an id that nothing reaches is no input. An id on the `#` title owns only the text before the first `##`.
- E2 (induced, skill-design#R225): for a skill that opts in, a Markdown link stays an input as a whole file.
- E3 (induced, skill-design#R226): for a skill that opts in, an instructions file's scope reads the whole file, its
  eval folder, the shared part of `SKILL.md` (its front matter and the text before the first `##`) with the edges declared there, its router row, and what the file's edges reach; a heading the scope's text names
  decides nothing.
- E4 (induced, skill-design#R228): the trigger scope and every case's hash are the same as for a skill that does not
  opt in.
- E5 (induced, skill-design#R181, skill-design#R229): for a skill that opts in, each scope reports its basis, `edges`,
  and a hash of the skill's text outside its inputs; a skill that does not opt in reports neither.
- E6 (induced, skill-design#R178): a skill that does not opt in reports no basis, and a scope that names a section
  reads it by its heading.
