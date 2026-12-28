---
tests:
  - check-instruction-file.test.ts
  - language-version.test.ts
  - missed-opt-in.test.ts
metadata:
  ail: "1.0"
  ail.implements.instruction-check: ../../.agents/spec/instruction-check/README.md
  ail.imports.instruction-model: ../../.agents/spec/instruction-model/README.md
  ail.imports.instruction-format: ../../.agents/spec/instruction-format/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.imports: ../../.agents/spec/instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# Check an instruction file: text and path in, problems out

## Intent

Reports the problems of an instruction file of any profile, split into failing problems and warnings. It is pure: other
files are seen only through a lookup the caller passes.

- **E1** (induced) a file that does not opt in is answered as not opted in, with no problems.
  <!-- ail sdd.from: instruction-check#R1, instruction-check#R23 -->
- **E2** (induced) the problems the model holds are reported, and a duplicate id, an invalid id,
  and an unresolved edge, to the file itself or through the lookup to another, are failing.
  <!-- ail sdd.from: instruction-check#R1, instruction-check#R2, instruction-check#R29, instruction-check#R39 -->
- **E3** (induced) an extra id, reserved syntax, and text after an annotation are warnings, and a file
  with only warnings has no failing problem.
  <!-- ail sdd.from: instruction-check#R3, instruction-check#R26, instruction-check#R40, instruction-model#R65 -->
- **E4** (induced) it changes nothing it is given and answers no model.
  <!-- ail sdd.from: instruction-check#R6 -->
- **E5** (induced) each problem carries its line, its section when it sits in one, and whether it
  is an `error` or a `warning`.
  <!-- ail sdd.from: instruction-check#R10 -->
- **E6** (induced) an annotation key the reader does not know is a warning `unknown-key` built from
  the model's kept keys, and does not fail the check; a reserved key stays the model's `reserved-syntax` warning only.
  <!-- ail sdd.from: instruction-check#R11 -->
- **E7** (induced) a core key (`id`, `depends`) is never reported as an unknown key: one that sits
  where it has no effect, such as an `id` in the file annotation or the preamble, is a warning `unplaced-key` with its
  own message, and does not fail the check.
  <!-- ail sdd.from: instruction-check#R11 -->
- **E8** (induced) the same id under different parents is no problem; under one
  parent it is a failing `duplicate-id`.
  <!-- ail sdd.from: instruction-check#R24, instruction-model#R20 -->
- **E9** (induced) an edge whose address matches sections under different parents is a failing
  `unresolved-edge` whose message lists each full id path.
  <!-- ail sdd.from: instruction-check#R14 -->
- **E10** (induced) in the always-loaded profile (`AGENTS.md` or `CLAUDE.md`), an id with a namespace is no
  problem, two sections are a failing `duplicate-id` only when they share the namespace and the bare id under one
  parent, and the same bare id under different namespaces passes.
  <!-- ail sdd.from: instruction-check#R15, instruction-model#R27 -->
- **E11** (induced) an id with a namespace in a file that opts in through
  frontmatter, or in a comment-opted-in file that is not an `AGENTS.md` or `CLAUDE.md`, fails as an `invalid-id`.
  <!-- ail sdd.from: instruction-check#R15, instruction-model#R29 -->
- **E12** (induced) an `excluded-region` problem, a managed region at the end of an always-loaded
  file, is reported with severity `info` among the warnings and fails nothing.
  <!-- ail sdd.from: instruction-model#R40 -->
- **E13** (induced) a failing `unresolved-edge` carries the edge's `reason`, such as `ambiguous` for an
  address that names more than one section and `missing-section` for one that names none, so a caller can tell the two apart.
  <!-- ail sdd.from: instruction-check#R2 -->
- **E14** (induced) a prefixed key (`sdd.state`) is another tool's and is never reported as unknown, on a section, on an entry, or in a comment of its own before the first heading; a bare key the reader does not know, an `x-` key included, is the `unknown-key` warning.
  <!-- ail sdd.from: instruction-check#R11, instruction-check#R12, instruction-model#R50 -->
- **E15** (induced) the check fails two entries that would get the same
  address (in one section, or in a section with no id and the nearest ancestor with one), an entry id equal to the id of a section nested under the same parent, or carrying a namespace; the problem is the
  model's `duplicate-id` or `invalid-id`.
  <!-- ail sdd.from: instruction-check#R17, instruction-check#R41, instruction-model#R46, instruction-model#R47, instruction-model#R56 -->
- **E16** (induced) an edge from an entry that names nothing is a failing
  `unresolved-edge`, and one that names more than one section or entry is `ambiguous`, as for a section's edge; an edge
  to a declared entry resolves.
  <!-- ail sdd.from: instruction-check#R18, instruction-model#R48 -->
- **E17** (induced) a file that declares only the untagged comment or
  `metadata.instruction-lang` is answered as not opted in, with no problem and no warning about the old forms.
  <!-- ail sdd.from: instruction-check#R19, instruction-model#R53 -->
- **E18** (induced) a bare version after a heading or an entry, where the
  language reads none, is an `unplaced-version` warning that does not fail the check.
  <!-- ail sdd.from: instruction-check#R20, instruction-model#R51 -->
- **E19** (induced) a tagged comment that follows nothing it can describe is an
  `unplaced-annotation` warning with its line, which does not fail the check; a comment without the tag says nothing.
  <!-- ail sdd.from: instruction-check#R21, instruction-model#R43 -->
- **E29** (induced) a `;` inside an annotation value leaves a part that cannot be
  read; the check warns `malformed-annotation` with its line, keeps the entry and its keys, and fails nothing.
  <!-- ail sdd.from: instruction-check#R21, instruction-model#R7 -->
- **E20** (induced) a tagged comment before the first heading of a file that opts in
  through front matter is reported as a warning with its line, and fails nothing.
  <!-- ail sdd.from: instruction-check#R21, instruction-model#R43 -->
- **E21** (induced) `checkInstructionModel` checks a model already read,
  as `checkInstructionFile` checks text, and answers the same problems in the same split for the text that gave the
  model, so a caller that has read the text does not read it twice.
  <!-- ail sdd.from: instruction-format#R17, instruction-check#R1, instruction-check#R2 -->
- **E22** (derived) `metadata.ail` that is not one of the strings `"0.1"` and `"1.0"`, such as `"2.0"` or the number `0.1`, is a failing `unknown-version` problem, and so is another version in the opt-in comment. Its message names `0.1` as the version to write.
  <!-- ail from: instruction-check#R25, instruction-model#R62, cyber-agentkit#950 -->
  <!-- ail sdd.from: instruction-check#R25, instruction-model#R62, cyber-agentkit#950; sdd.decided-by: cyber-agentkit#755 -->
- **E23** (induced) two entries that would get the same address fail the check
  however the section is addressed, including an entry in a nested section that has no id of its own, which takes the
  address of its nearest ancestor with one; the problem is the `duplicate-id`, with the line of the later entry.
  <!-- ail sdd.from: instruction-check#R17, instruction-model#R56 -->
- **E24** (induced) a reference edge (`ref:<name>`), from a section or from an entry, goes
  unchecked: it is no problem, though no such reference exists.
  <!-- ail sdd.from: instruction-check#R29, instruction-check#R18, instruction-check#N4 -->
- **E25** (induced) a tagged comment with no part the reader can read
  (`<!-- ail a.b.c: x -->`, `<!-- ail id -->`) is an `unreadable-annotation` warning with its line and fails nothing; an empty
  tagged comment and a comment without the tag say nothing.
  <!-- ail sdd.from: instruction-check#R21, agent-instruction-language -->
- **E26** (induced) an `ail.depends` edge in the front matter that resolves to nothing is a failing
  `unresolved-edge` with the line of the key; an edge there that resolves is no problem.
  <!-- ail sdd.from: instruction-check#R31 -->
- **E27** (induced) a file that does not opt in and has a comment that starts with `ail`, such as
  `<!-- ail1.0 -->`, `<!-- ail: 1.0 -->`, `<!-- ail -->`, or `<!-- ail id: a -->`, is answered as not opted in, with a
  `missed-opt-in` warning at the first such comment. The message says how the file opts in: by the comment, or, in a file
  with front matter, by its key there.
  <!-- ail sdd.from: instruction-check#R42 -->
- **E28** (induced) a comment in a code block or a code span, one that starts with another word, such as
  `ail-tool`, and the untagged forms from before the tag give no such warning.
  <!-- ail sdd.from: instruction-check#R42, instruction-check#R19 -->
- **E30** (induced) An `unresolved-edge` or an `unresolved-mention` carries the reason of its own edge or mention, whether the target is written out or with a short key, and with several on one line. The reason is on the problem of the model, never read from its message.
  <!-- ail sdd.from: instruction-check#R1, instruction-model#R26, imports#R19 -->
- **E31** (induced) An edge to a section of a file that is there and whose front matter writes a declaration of a short key twice has the reason `repeated-declaration`, and its message says that the file cannot be read, not that it did not opt in.
  <!-- ail sdd.from: instruction-check#R1, imports#R5 -->
- **E33** (derived) a file that declares the deprecated version `1.0`, in front matter or in the comment, is checked as one that declares `0.1`, with one more warning: a `deprecated-version` on the line that declares it, whose message says to write `0.1`. It stays a warning under `strict`, where any other warning fails.
  <!-- ail from: instruction-check#R52 -->
  <!-- ail sdd.from: instruction-check#R52 -->
- **E34** (derived) two comments before the first heading that declare `1.0` and `0.1` do not disagree, since both are read under the same rules: the file has the `multiple-comments` warning and no `conflicting-annotation`. Its version is the one the first comment declares, so E33 warns only when that one is `1.0`. This is what combining two layers of a reference can give. A version the reader does not know beside another still disagrees.
  <!-- ail from: instruction-model#R70 -->
  <!-- ail sdd.from: instruction-model#R70 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a checked file] --> D{what holds}
  D -->|"E30: an edge or a mention does not resolve"| O30([its own reason is carried])
  D -->|"E31: the other file writes a declaration twice"| O31([reason repeated-declaration])
  D -->|"E33: the file declares the version 1.0"| O33([a warning, under strict too])
  D -->|"E34: two comments of the file declare 1.0 and 0.1"| O34([no disagreement])
```
