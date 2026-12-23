---
implements:
  - ../../.agents/spec/instruction-check/README.md
tests:
  - instruction-check.command.test.ts
---

# The `instruction check` and `instruction find` commands

## Intent

Delivers the instruction-language library over two commands of the `instruction` group: `check <paths...>` reports the
problems of each file, and `find <file> <id>` prints one section. Both read the files named, for `check` also those of a
folder named, and nothing else but the files their edges name, resolved relative to each file's own folder.

- E1 (induced, .agents/spec/instruction-check/README.md R1, .agents/spec/instruction-check/README.md R2, .agents/spec/instruction-check/README.md R24): `check` fails, exit 1, on a file with a duplicate id under one parent,
  naming the problem and its line, and passes, with no `duplicate-id`, a file that repeats an id only under different
  parents.
- E2 (induced, .agents/spec/instruction-check/README.md R3, .agents/spec/instruction-check/README.md R26): `check` prints the warnings of a file with no failing problem, and passes.
- E3 (induced, .agents/spec/instruction-check/README.md R23): `check` says a file that does not opt in does not, and passes.
- E4 (induced, .agents/spec/instruction-check/README.md R1, .agents/spec/instruction-check/README.md R2, .agents/spec/instruction-check/README.md R29): an edge to another file is resolved against that file, found relative to the
  checked file's folder; an edge to a missing file or section fails the check.
- E5 (induced, .agents/spec/instruction-check/README.md R5, .agents/spec/instruction-check/README.md R9): a file that cannot be read fails with the code `file-unreadable`, on stderr and
  with nothing printed as a report, apart from a problem of the file.
- E6 (induced, .agents/spec/instruction-check/README.md R6, .agents/spec/instruction-check/README.md R9): `check` changes no file, its content is as it was after the check, and the
  same file gives the same report each time.
- E7 (induced, .agents/spec/instruction-check/README.md R7): `find` prints the text of the section that declares the id, the same after its
  heading is reworded.
- E8 (induced, .agents/spec/instruction-model/README.md R19, .agents/spec/instruction-check/README.md R7, .agents/spec/instruction-check/README.md R28): for a duplicated id, `find` prints the first section.
- E9 (induced, .agents/spec/instruction-check/README.md R8, .agents/spec/instruction-check/README.md R9): `find` fails with `not-opted-in` for a file that does not opt in, and with
  `section-not-found` for an id no section declares, and prints no section in either.
- E10 (induced, .agents/spec/instruction-check/README.md R10): each problem is reported with its line and whether it is an `error` or a
  `warning`, in the format asked for, and a failing check gives that report too, in `--format json` as well as text, and
  exits 1. The failing report has the shape of the passing one (`file`, `optedIn`, `status`, `failing`, `warnings`).
- E11 (induced, .agents/spec/instruction-check/README.md R1): a file that opts in through frontmatter, such as a `SKILL.md` with
  `metadata.ail`, is checked and its problems are reported.
- E12 (induced, .agents/spec/instruction-check/README.md R11): an annotation key the reader does not know is printed as a warning and the check
  passes; a core key with no effect is printed as an `unplaced-key` warning, never as an unknown key.
- E13 (induced, .agents/spec/instruction-check/README.md R7): `find` prints the file's own text of the section, with its line ends as the file
  holds them.
- E16 (induced, .agents/spec/instruction-check/README.md R7, .agents/spec/instruction-check/README.md R8, .agents/spec/instruction-check/README.md UC2.3): `find` takes an address, an id, an id path, or a trailing part; one
  that matches sections under different parents fails `section-ambiguous`, lists each full id path, and prints no
  section.
- E17 (induced, .agents/spec/instruction-check/README.md R14): `check` fails, exit 1, on an edge whose address matches sections under
  different parents, and the report lists each full id path.
- E18 (induced, .agents/spec/instruction-check/README.md R15, .agents/spec/instruction-check/README.md R7, .agents/spec/instruction-check/README.md R27, .agents/spec/instruction-model/README.md R27, .agents/spec/instruction-model/README.md R28): `check` passes a file of the always-loaded profile
  with the same bare id under two namespaces and fails an `invalid-id` for a namespace in a `SKILL.md`; `find` takes an
  address with no namespace, prints the one section it matches, and, when more than one matches, fails
  `section-ambiguous` listing each full id path with its namespace and, when the matches differ by namespace, telling
  the author to add it.
- E20 (induced, .agents/spec/instruction-model/README.md R27, .agents/spec/instruction-check/README.md R7, cyber-agentkit#693): `find` prints, before the section's text, a line
  `id path: <full id path>` (the namespace on the first id, as `plugin:parent/child`, the form `check` and `explain`
  print), then a blank line; the text has no separate namespace line. In JSON, `idPath`, `sectionId` (the bare id), and `namespace`
  (`null` when none) sit beside the section's text.
- E19 (induced, .agents/spec/instruction-check/README.md R16, .agents/spec/instruction-model/README.md R40): `check` of an always-loaded file that ends in a managed
  region prints a line with severity `info` and the code `excluded-region`, lists it among the JSON `warnings` with
  `severity: "info"`, and exits 0.
- E21 (induced, .agents/spec/instruction-check/README.md R22, .agents/spec/instruction-check/README.md UC2.5): `find` takes an address that names an entry and prints, after the `id path:`
  line, the file's own lines of the entry (the paragraph, or the whole list item); in JSON it gives `kind`, `range`, and
  `text` as for a section.
- E22 (induced, .agents/spec/instruction-check/README.md R22, .agents/spec/instruction-check/README.md UC2.6): an address that matches more than one section or entry fails
  `section-ambiguous`, as an edge to it is ambiguous, listing each full address, and prints nothing.
- E23 (induced, .agents/spec/instruction-check/README.md R8, .agents/spec/instruction-check/README.md UC2.7): `find` of a file that cannot be read fails with the code
  `file-unreadable`, a code apart from `not-opted-in`, `section-not-found`, and `section-ambiguous`, and prints no section.
- E24 (induced, .agents/spec/instruction-check/README.md R28, .agents/spec/instruction-check/README.md UC2.8; .agents/spec/instruction-model/README.md R66): in a file whose check fails, `find` prints the section
  or the entry an address names and exits 0, as for a file with no problem; for an entry id declared twice it prints the
  first entry.
- E25 (induced, .agents/spec/instruction-check/README.md R27, .agents/spec/instruction-model/README.md R28): `find` of an address that equals the full id path of a
  section prints that section, the owner's own, though namespaced sections share the bare id, and no other.
- E26 (induced, .agents/spec/instruction-check/README.md R27): the `find` help states that an address equal to a full id path wins over matches
  that differ only by namespace, and that a match under different parents, or beyond the namespace, stays ambiguous.
- E31 (induced, .agents/spec/instruction-check/README.md R36): `check` takes several files and folders, and walks a folder with the walk of
  `format` (`instruction-paths.ts`), so hidden folders, `node_modules`, and files git ignores are left out. `--strict`
  applies to every file.
- E32 (induced, .agents/spec/instruction-check/README.md R37): a run over several files or a folder prints each problem with its file and line, then
  one line per file, then the counts of each status, and exits 1 when a file fails; the files after it are still checked.
- E33 (induced, .agents/spec/instruction-check/README.md R37): in such a run a path that does not exist is `not-found` and one that cannot be read is
  `unreadable`, each with its reason; the run exits 1 and still reports the others.
- E34 (induced, .agents/spec/instruction-check/README.md R37, .agents/spec/instruction-check/README.md R38): in `--format json` such a run gives `status`, `files` (`file`, `status`, and
  `reason`, `null` when none), `failing`, and `warnings` (each a problem with its `file`), the same shape when it fails,
  with the code `check-failed`. One file named alone keeps the shape of E10. A folder gives the list even when it holds
  one file, so the shape follows from what was named, not from what was found.
- E35 (induced, .agents/spec/instruction-check/README.md R10): a passing check of one file gives its report in `--format json`, each warning with its
  line and its section.
- E36 (induced, .agents/spec/instruction-check/README.md R30, .agents/spec/instruction-check/README.md R10): a mention that names nothing fails `check`, exit 1, and the report gives the
  mention's own line, not that of its section.
- E37 (induced, .agents/spec/instruction-check/README.md R42, .agents/spec/instruction-check/README.md R35): `check` prints the `missed-opt-in` warning of a file that does not opt in, keeps
  its status `not-opted-in`, and passes; with `--strict` the file is `failed`, exit 1, alone or among several.
