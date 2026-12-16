---
implements:
  - ../../.agents/spec/instruction-check/README.md
tests:
  - check-instruction-file.test.ts
---

# Check an instruction file: text and path in, problems out

## Intent

Reports the problems of an instruction file of any profile, split into failing problems and warnings. It is pure: other
files are seen only through a lookup the caller passes.

- E1 (induced, instruction-check#R1, R4): a file that does not opt in is answered as not opted in, with no problems.
- E2 (induced, instruction-check#R1, R2): the problems the model holds are reported, and a duplicate id, an invalid id,
  and an unresolved edge, to the file itself or through the lookup to another, are failing.
- E3 (induced, instruction-check#R3): an extra id, reserved syntax, and text after an annotation are warnings, and a file
  with only warnings has no failing problem.
- E4 (induced, instruction-check#R6): it changes nothing it is given and answers no model.
- E5 (induced, instruction-check#R10): each problem carries its line, its section when it sits in one, and whether it
  is an `error` or a `warning`.
- E6 (induced, instruction-check#R11): an annotation key the reader does not know is a warning `unknown-key` built from
  the model's kept entries, and does not fail the check; a reserved key stays the model's `reserved-syntax` warning only.
- E7 (induced, instruction-check#R11): a core key (`id`, `depends`, `instruction-lang`) is never reported as an unknown
  key: one that sits where it has no effect, such as an `id` in the opt-in comment or the preamble, or an
  `instruction-lang` inside a section, is a warning `unplaced-key` with its own message, and does not fail the check.
- E8 (induced, instruction-check#R4, instruction-model#R20): the same id under different parents is no problem; under one
  parent it is a failing `duplicate-id`.
- E9 (induced, instruction-check#R4, R14): an edge whose address matches sections under different parents is a failing
  `unresolved-edge` whose message lists each full id path.
- E10 (induced, instruction-check#R15, instruction-model#R27): in the always-loaded profile (`AGENTS.md` or `CLAUDE.md`), an id with a namespace is no
  problem, two sections are a failing `duplicate-id` only when they share the namespace and the bare id under one
  parent, and the same bare id under different namespaces passes.
- E11 (induced, instruction-check#R15, instruction-model#R29): an id with a namespace in a file that opts in through
  frontmatter, or in a comment-opted-in file that is not an `AGENTS.md` or `CLAUDE.md`, fails as an `invalid-id`.
- E12 (induced, instruction-model#R40): an `excluded-region` problem, a managed region at the end of an always-loaded
  file, is reported with severity `info` among the warnings and fails nothing.
- E13 (induced, instruction-check#R2): a failing `unresolved-edge` carries the edge's `reason`, such as `ambiguous` for an
  address that names more than one section and `missing-section` for one that names none, so a caller can tell the two apart.
