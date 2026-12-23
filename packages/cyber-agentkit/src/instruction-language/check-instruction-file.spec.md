---
implements:
  - ../../.agents/spec/instruction-check/README.md
tests:
  - check-instruction-file.test.ts
  - missed-opt-in.test.ts
---

# Check an instruction file: text and path in, problems out

## Intent

Reports the problems of an instruction file of any profile, split into failing problems and warnings. It is pure: other
files are seen only through a lookup the caller passes.

- E1 (induced, .agents/spec/instruction-check/README.md R1, .agents/spec/instruction-check/README.md R23): a file that does not opt in is answered as not opted in, with no problems.
- E2 (induced, .agents/spec/instruction-check/README.md R1, .agents/spec/instruction-check/README.md R2, .agents/spec/instruction-check/README.md R29, .agents/spec/instruction-check/README.md R39): the problems the model holds are reported, and a duplicate id, an invalid id,
  and an unresolved edge, to the file itself or through the lookup to another, are failing.
- E3 (induced, .agents/spec/instruction-check/README.md R3, .agents/spec/instruction-check/README.md R26, .agents/spec/instruction-check/README.md R40; .agents/spec/instruction-model/README.md R65): an extra id, reserved syntax, and text after an annotation are warnings, and a file
  with only warnings has no failing problem.
- E4 (induced, .agents/spec/instruction-check/README.md R6): it changes nothing it is given and answers no model.
- E5 (induced, .agents/spec/instruction-check/README.md R10): each problem carries its line, its section when it sits in one, and whether it
  is an `error` or a `warning`.
- E6 (induced, .agents/spec/instruction-check/README.md R11): an annotation key the reader does not know is a warning `unknown-key` built from
  the model's kept keys, and does not fail the check; a reserved key stays the model's `reserved-syntax` warning only.
- E7 (induced, .agents/spec/instruction-check/README.md R11): a core key (`id`, `depends`) is never reported as an unknown key: one that sits
  where it has no effect, such as an `id` in the file annotation or the preamble, is a warning `unplaced-key` with its
  own message, and does not fail the check.
- E8 (induced, .agents/spec/instruction-check/README.md R24, .agents/spec/instruction-model/README.md R20): the same id under different parents is no problem; under one
  parent it is a failing `duplicate-id`.
- E9 (induced, .agents/spec/instruction-check/README.md R14): an edge whose address matches sections under different parents is a failing
  `unresolved-edge` whose message lists each full id path.
- E10 (induced, .agents/spec/instruction-check/README.md R15, .agents/spec/instruction-model/README.md R27): in the always-loaded profile (`AGENTS.md` or `CLAUDE.md`), an id with a namespace is no
  problem, two sections are a failing `duplicate-id` only when they share the namespace and the bare id under one
  parent, and the same bare id under different namespaces passes.
- E11 (induced, .agents/spec/instruction-check/README.md R15, .agents/spec/instruction-model/README.md R29): an id with a namespace in a file that opts in through
  frontmatter, or in a comment-opted-in file that is not an `AGENTS.md` or `CLAUDE.md`, fails as an `invalid-id`.
- E12 (induced, .agents/spec/instruction-model/README.md R40): an `excluded-region` problem, a managed region at the end of an always-loaded
  file, is reported with severity `info` among the warnings and fails nothing.
- E13 (induced, .agents/spec/instruction-check/README.md R2): a failing `unresolved-edge` carries the edge's `reason`, such as `ambiguous` for an
  address that names more than one section and `missing-section` for one that names none, so a caller can tell the two apart.
- E14 (induced, .agents/spec/instruction-check/README.md R11, .agents/spec/instruction-check/README.md R12; .agents/spec/instruction-model/README.md R50): a prefixed key (`sdd.state`) is another tool's and is
  never reported, on a section, on an entry, or in the file annotation; a bare key the reader does not know, an `x-` key
  included, is the `unknown-key` warning.
- E15 (induced, .agents/spec/instruction-check/README.md R17, .agents/spec/instruction-check/README.md R41; .agents/spec/instruction-model/README.md R46, .agents/spec/instruction-model/README.md R47, .agents/spec/instruction-model/README.md R56): the check fails two entries that would get the same
  address (in one section, or in a section with no id and the nearest ancestor with one), an entry id equal to the id of a section nested under the same parent, or carrying a namespace; the problem is the
  model's `duplicate-id` or `invalid-id`.
- E16 (induced, .agents/spec/instruction-check/README.md R18; .agents/spec/instruction-model/README.md R48): an edge from an entry that names nothing is a failing
  `unresolved-edge`, and one that names more than one section or entry is `ambiguous`, as for a section's edge; an edge
  to a declared entry resolves.
- E17 (induced, .agents/spec/instruction-check/README.md R19; .agents/spec/instruction-model/README.md R53): a file that declares only the untagged comment or
  `metadata.instruction-lang` is answered as not opted in, with no problem and no warning about the old forms.
- E18 (induced, .agents/spec/instruction-check/README.md R20; .agents/spec/instruction-model/README.md R51): a bare version after a heading or an entry, where the
  language reads none, is an `unplaced-version` warning that does not fail the check.
- E19 (induced, .agents/spec/instruction-check/README.md R21; .agents/spec/instruction-model/README.md R43): a tagged comment that follows nothing it can describe is an
  `unplaced-annotation` warning with its line, which does not fail the check; a comment without the tag says nothing.
- E19a (induced, .agents/spec/instruction-check/README.md R21, .agents/spec/instruction-model/README.md R7): a `;` inside an annotation value leaves a part that cannot be
  read; the check warns `malformed-annotation` with its line, keeps the entry and its keys, and fails nothing.
- E20 (induced, .agents/spec/instruction-check/README.md R21; .agents/spec/instruction-model/README.md R43): a tagged comment before the first heading of a file that opts in
  through front matter is reported as a warning with its line, and fails nothing.
- E21 (induced, .agents/spec/instruction-format/README.md R17; .agents/spec/instruction-check/README.md R1, .agents/spec/instruction-check/README.md R2): `checkInstructionModel` checks a model already read,
  as `checkInstructionFile` checks text, and answers the same problems in the same split for the text that gave the
  model, so a caller that has read the text does not read it twice.
- E22 (induced, .agents/spec/instruction-check/README.md R25; .agents/spec/instruction-model/README.md R62; issue cyber-agentkit#755): `metadata.ail` that is not the string `"1.0"`
  is a failing `unknown-version` problem.
- E23 (induced, .agents/spec/instruction-check/README.md R17; .agents/spec/instruction-model/README.md R56): two entries that would get the same address fail the check
  however the section is addressed, including an entry in a nested section that has no id of its own, which takes the
  address of its nearest ancestor with one; the problem is the `duplicate-id`, with the line of the later entry.
- E24 (induced, .agents/spec/instruction-check/README.md R29, .agents/spec/instruction-check/README.md R18, .agents/spec/instruction-check/README.md N4): a reference edge (`ref:<name>`), from a section or from an entry, goes
  unchecked: it is no problem, though no such reference exists.
- E25 (induced, .agents/spec/instruction-check/README.md R21; ../../docs/agent-instruction-language.md Leniency): a tagged comment with no part the reader can read
  (`<!-- ail a.b.c: x -->`, `<!-- ail id -->`) is an `unreadable-annotation` warning with its line and fails nothing; an empty
  tagged comment and a comment without the tag say nothing.
- E26 (induced, .agents/spec/instruction-check/README.md R31): an `ail.depends` edge in the front matter that resolves to nothing is a failing
  `unresolved-edge` with the line of the key; an edge there that resolves is no problem.
- E27 (induced, .agents/spec/instruction-check/README.md R42): a file that does not opt in and has a comment that starts with `ail`, such as
  `<!-- ail1.0 -->`, `<!-- ail: 1.0 -->`, `<!-- ail -->`, or `<!-- ail id: a -->`, is answered as not opted in, with a
  `missed-opt-in` warning at the first such comment. The message says how the file opts in: by the comment, or, in a file
  with front matter, by its key there.
- E28 (induced, .agents/spec/instruction-check/README.md R42, .agents/spec/instruction-check/README.md R19): a comment in a code block or a code span, one that starts with another word, such as
  `ail-tool`, and the untagged forms from before the tag give no such warning.
