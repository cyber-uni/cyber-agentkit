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
