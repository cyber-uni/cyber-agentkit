---
implements:
  - ../../.agents/spec/instruction-compare/README.md
tests:
  - wording.test.ts
  - instruction.command.test.ts
metadata:
  ail: "1.0"
---

# Reading a wording by name: a file, a section address, or a heading

## Intent

Turns the name an author gives `instruction compare` into the wording it runs: a whole file, or one section of a file,
and the name the comparison's cases and results go under. In a file that opts in, the part after `#` is first an
address, as `instruction find` reads it (the finder in `src/instruction-language/find-section.ts`); only when it
names no section is it a heading, as before.

- **E1** (induced) in an opted-in file, `<file>#<id>` reads the section that declares the id, and
  reads the same section after its heading is reworded.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R1 -->
- **E2** (induced) a part that matches no address but matches a heading reads that heading's
  section; a part that matches both reads the address's section.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R2 -->
- **E3** (induced) an address that matches sections under different parents gives the problem
  `section-ambiguous`, lists each full id path, and gives no wording; when the matches differ by namespace, it also tells
  the author to add the namespace.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R3 -->
- **E4** (induced) a name that is itself an existing file reads that whole file, even when its path
  holds `#`.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R4 -->
- **E5** (induced) in a file that does not opt in, the part after `#` is a heading, by its text or
  its anchor, ignoring case.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R5 -->
- **E6** (induced) a wording read by id holds the section and every subsection under it.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R6 -->
- **E7** (induced) a part that matches no address and no heading gives the problem
  `section-missing`, a code apart from `section-ambiguous`.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R7 -->
- **E8** (induced) a wording read by id is named by the section's full id path (the file's own
  `idPath`): the default cases file and the results go under it as nested folders (`commits/refs.yaml`,
  `results/commits/refs/`), so equal ids under different parents get different names, and a reworded heading keeps
  them. `--name` still overrides it. When the id path begins with a namespace (instruction-model K10), the name puts
  it first as a top folder `@<plugin>` ahead of the bare path (`@buddy-agent-harness/delegation`, so the cases file is
  `cases/@buddy-agent-harness/delegation.yaml` and the results `results/@buddy-agent-harness/delegation/`), so no
  segment of the name holds a `:`.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R8 -->
- **E9** (induced) a wording read by heading is named by the heading's anchor, as before; a whole
  file by its file name.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R9 -->
- **E10** (induced) `instruction compare` takes the same names, and with `--plan` resolves
  by id, fails on an ambiguous or missing section, and makes no model call.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R1, .agents/spec/instruction-compare/README.md R3, .agents/spec/instruction-compare/README.md R7 -->
- **E11** (induced) a section read by id has the text a heading read of it has (trimmed, one
  trailing newline), so the same section hashes the same by either name.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R6, .agents/spec/instruction-compare/README.md R8 -->
- **E12** (induced) the `section-ambiguous` problem names the address as trimmed.
  <!-- ail sdd.from: .agents/spec/instruction-compare/README.md R3 -->
