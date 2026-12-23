---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - find-section.test.ts
metadata:
  ail: "1.0"
---

# Find a section by id: text, path, and id in, the section out

## Intent

Finds the section of an instruction file that declares a given id, and answers its heading, its range, and its text, or
why there is none. It is pure: it reads no file.

- **E1** (induced) a file with no frontmatter that opts in with the comment before its first
  heading gets sections with ids, so a section of it is found by id.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R15 -->
- **E2** (induced) the answer holds the heading, the range, and the text of the section's reach:
  its own text and its subsections, which is what an edge to it reaches.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R16 -->
- **E3** (induced) the same id finds the same section after its heading is reworded.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R17 -->
- **E4** (induced) an id no section declares answers `not-found`, a status apart from a found
  section with empty text; a file that does not opt in answers `not-opted-in`.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R18 -->
- **E5** (induced) an id declared twice under one parent is on the first section only, so the
  address finds the first, and the model still reports the duplicate.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R19 -->
- **E6** (induced) a `CLAUDE.md` with no frontmatter that opts in with the comment before its first
  heading gets a model, and the sections that declare ids are found.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R15 -->
- **E7** (induced) the range and the text are of the file as it is: a file with
  a BOM or `\r\n` line ends answers its own text, with its line ends, and offsets in its own characters. The model's
  own ranges stay on the normalized text.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R16, .agents/spec/instruction-check/README.md R7 -->
- **E8** (induced) an address is an id, an id path, or a trailing part of one, and finds the one
  section it names.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R18, .agents/spec/instruction-model/README.md K9 -->
- **E9** (induced) an address that matches sections under different
  parents answers `ambiguous` with the full id path of each match, and finds no section.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R24, .agents/spec/instruction-check/README.md R7 -->
- **E10** (induced) a duplicate under one parent is not a second match: the first section is
  found, and so is the first of two entries that would get the same address.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R19, .agents/spec/instruction-model/README.md R5, .agents/spec/instruction-model/README.md R66 -->
- **E11** (induced) a found section also answers the id it declares and its full id path;
  `instruction compare` names a comparison's cases and results by that full id path.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R8 -->
- **E12** (induced) an address with no namespace finds the one section that matches among
  sections with and without namespaces, and answers `ambiguous` with each full id path, namespace included, when more
  than one matches; an address with the namespace finds that section alone. An address equal to one section's full id
  path finds that section when the other matches differ from it only by namespace, so `delegation` finds the owner's
  own `delegation` and not `plugin:delegation`.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R28, .agents/spec/instruction-model/README.md UC6 -->
- **E13** (induced) a found section also answers the namespace it declares, when it declares one.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R27 -->
- **E14** (induced) a file with no namespaces is found exactly as before namespaces: each
  address finds the same section, with the same id path and no namespace, and an address under different parents stays
  ambiguous.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R30 -->
- **E15** (induced) an address that names an entry finds it like a section: its range (the
  paragraph's lines to its annotation, or the whole list item) and its text, as the file holds them, with `kind`
  `entry`, the heading of the section it sits in, and its id and full address.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R57, .agents/spec/instruction-model/README.md UC9.6 -->
- **E16** (induced) the address matches among the sections and the entries together, by the
  matcher an edge uses, so an address ambiguous for an edge answers `ambiguous` with each full address, and one nothing
  matches answers `not-found`.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R57, .agents/spec/instruction-model/README.md UC9.7 -->
