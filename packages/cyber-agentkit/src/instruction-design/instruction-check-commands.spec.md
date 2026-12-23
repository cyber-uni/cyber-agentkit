---
implements:
  - ../../.agents/spec/instruction-check/README.md
tests:
  - instruction-check.command.test.ts
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
imports:
  instruction-check: ../../.agents/spec/instruction-check/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# The `instruction check` and `instruction find` commands

## Intent

Delivers the instruction-language library over two commands of the `instruction` group: `check <paths...>` reports the
problems of each file, and `find <file> <id>` prints one section. Both read the files named, for `check` also those of a
folder named, and nothing else but the files their edges name, resolved relative to each file's own folder.

- **E1** (induced) `check` fails, exit 1, on a file with a duplicate id under one parent,
  naming the problem and its line, and passes, with no `duplicate-id`, a file that repeats an id only under different
  parents.
  <!-- ail sdd.from: instruction-check#R1, instruction-check#R2, instruction-check#R24 -->
- **E2** (induced) `check` prints the warnings of a file with no failing problem, and passes.
  <!-- ail sdd.from: instruction-check#R3, instruction-check#R26 -->
- **E3** (induced) `check` says a file that does not opt in does not, and passes.
  <!-- ail sdd.from: instruction-check#R23 -->
- **E4** (induced) an edge to another file is resolved against that file, found relative to the
  checked file's folder; an edge to a missing file or section fails the check.
  <!-- ail sdd.from: instruction-check#R1, instruction-check#R2, instruction-check#R29 -->
- **E5** (induced) a file that cannot be read fails with the code `file-unreadable`, on stderr and
  with nothing printed as a report, apart from a problem of the file.
  <!-- ail sdd.from: instruction-check#R5, instruction-check#R9 -->
- **E6** (induced) `check` changes no file, its content is as it was after the check, and the
  same file gives the same report each time.
  <!-- ail sdd.from: instruction-check#R6, instruction-check#R9 -->
- **E7** (induced) `find` prints the text of the section that declares the id, the same after its
  heading is reworded.
  <!-- ail sdd.from: instruction-check#R7 -->
- **E8** (induced) for a duplicated id, `find` prints the first section.
  <!-- ail sdd.from: instruction-model#R19, instruction-check#R7, instruction-check#R28 -->
- **E9** (induced) `find` fails with `not-opted-in` for a file that does not opt in, and with
  `section-not-found` for an id no section declares, and prints no section in either.
  <!-- ail sdd.from: instruction-check#R8, instruction-check#R9 -->
- **E10** (induced) each problem is reported with its line and whether it is an `error` or a
  `warning`, in the format asked for, and a failing check gives that report too, in `--format json` as well as text, and
  exits 1. The failing report has the shape of the passing one (`file`, `optedIn`, `status`, `failing`, `warnings`).
  <!-- ail sdd.from: instruction-check#R10 -->
- **E11** (induced) a file that opts in through frontmatter, such as a `SKILL.md` with
  `metadata.ail`, is checked and its problems are reported.
  <!-- ail sdd.from: instruction-check#R1 -->
- **E12** (induced) an annotation key the reader does not know is printed as a warning and the check
  passes; a core key with no effect is printed as an `unplaced-key` warning, never as an unknown key.
  <!-- ail sdd.from: instruction-check#R11 -->
- **E13** (induced) `find` prints the file's own text of the section, with its line ends as the file
  holds them.
  <!-- ail sdd.from: instruction-check#R7 -->
- **E16** (induced) `find` takes an address, an id, an id path, or a trailing part; one
  that matches sections under different parents fails `section-ambiguous`, lists each full id path, and prints no
  section.
  <!-- ail sdd.from: instruction-check#R7, instruction-check#R8, instruction-check#UC2.3 -->
- **E17** (induced) `check` fails, exit 1, on an edge whose address matches sections under
  different parents, and the report lists each full id path.
  <!-- ail sdd.from: instruction-check#R14 -->
- **E18** (induced) `check` passes a file of the always-loaded profile
  with the same bare id under two namespaces and fails an `invalid-id` for a namespace in a `SKILL.md`; `find` takes an
  address with no namespace, prints the one section it matches, and, when more than one matches, fails
  `section-ambiguous` listing each full id path with its namespace and, when the matches differ by namespace, telling
  the author to add it.
  <!-- ail sdd.from: instruction-check#R15, instruction-check#R7, instruction-check#R27, instruction-model#R27, instruction-model#R28 -->
- **E20** (induced) `find` prints, before the section's text, a line
  `id path: <full id path>` (the namespace on the first id, as `plugin:parent/child`, the form `check` and `explain`
  print), then a blank line; the text has no separate namespace line. In JSON, `idPath`, `sectionId` (the bare id), and `namespace`
  (`null` when none) sit beside the section's text.
  <!-- ail sdd.from: instruction-model#R27, instruction-check#R7; sdd.decided-by: cyber-agentkit#693 -->
- **E19** (induced) `check` of an always-loaded file that ends in a managed
  region prints a line with severity `info` and the code `excluded-region`, lists it among the JSON `warnings` with
  `severity: "info"`, and exits 0.
  <!-- ail sdd.from: instruction-check#R16, instruction-model#R40 -->
- **E21** (induced) `find` takes an address that names an entry and prints, after the `id path:`
  line, the file's own lines of the entry (the paragraph, or the whole list item); in JSON it gives `kind`, `range`, and
  `text` as for a section.
  <!-- ail sdd.from: instruction-check#R22, instruction-check#UC2.5 -->
- **E22** (induced) an address that matches more than one section or entry fails
  `section-ambiguous`, as an edge to it is ambiguous, listing each full address, and prints nothing.
  <!-- ail sdd.from: instruction-check#R22, instruction-check#UC2.6 -->
- **E23** (induced) `find` of a file that cannot be read fails with the code
  `file-unreadable`, a code apart from `not-opted-in`, `section-not-found`, and `section-ambiguous`, and prints no section.
  <!-- ail sdd.from: instruction-check#R8, instruction-check#UC2.7 -->
- **E24** (induced) in a file whose check fails, `find` prints the section
  or the entry an address names and exits 0, as for a file with no problem; for an entry id declared twice it prints the
  first entry.
  <!-- ail sdd.from: instruction-check#R28, instruction-check#UC2.8, instruction-model#R66 -->
- **E25** (induced) `find` of an address that equals the full id path of a
  section prints that section, the owner's own, though namespaced sections share the bare id, and no other.
  <!-- ail sdd.from: instruction-check#R27, instruction-model#R28 -->
- **E26** (induced) the `find` help states that an address equal to a full id path wins over matches
  that differ only by namespace, and that a match under different parents, or beyond the namespace, stays ambiguous.
  <!-- ail sdd.from: instruction-check#R27 -->
- **E31** (induced) `check` takes several files and folders, and walks a folder with the walk of
  `format` (`instruction-paths.ts`), so hidden folders, `node_modules`, and files git ignores are left out. `--strict`
  applies to every file.
  <!-- ail sdd.from: instruction-check#R36 -->
- **E32** (induced) a run over several files or a folder prints each problem with its file and line, then
  one line per file, then the counts of each status, and exits 1 when a file fails; the files after it are still checked.
  <!-- ail sdd.from: instruction-check#R37 -->
- **E33** (induced) in such a run a path that does not exist is `not-found` and one that cannot be read is
  `unreadable`, each with its reason; the run exits 1 and still reports the others.
  <!-- ail sdd.from: instruction-check#R37 -->
- **E34** (induced) in `--format json` such a run gives `status`, `files` (`file`, `status`, and
  `reason`, `null` when none), `failing`, and `warnings` (each a problem with its `file`), the same shape when it fails,
  with the code `check-failed`. One file named alone keeps the shape of E10. A folder gives the list even when it holds
  one file, so the shape follows from what was named, not from what was found.
  <!-- ail sdd.from: instruction-check#R37, instruction-check#R38 -->
- **E35** (induced) a passing check of one file gives its report in `--format json`, each warning with its
  line and its section.
  <!-- ail sdd.from: instruction-check#R10 -->
- **E36** (induced) a mention that names nothing fails `check`, exit 1, and the report gives the
  mention's own line, not that of its section.
  <!-- ail sdd.from: instruction-check#R30, instruction-check#R10 -->
- **E37** (induced) `check` prints the `missed-opt-in` warning of a file that does not opt in, keeps
  its status `not-opted-in`, and passes; with `--strict` the file is `failed`, exit 1, alone or among several.
  <!-- ail sdd.from: instruction-check#R42, instruction-check#R35 -->
- **E38** (induced) `check` fails on each problem a short key brings, on its own line and with a code of its own: `duplicate-short-key`, `invalid-short-key`, `invalid-declaration`, `missing-declared-file`, `import-version`, and `unresolved-edge` for an address that a key for a URL does not take, in a dependency only. A run of one file reports them in the one-file form.
  <!-- ail sdd.from: instruction-check#{R43, R38} -->
- **E39** (induced) `check` warns `misplaced-tool-key` for a tool's key in the opt-in comment, saying it goes in a comment of its own, and says nothing of a declaration that names an asset that is there. It does not fail the check without `--strict`.
  <!-- ail sdd.from: instruction-check#R44 -->
- **E40** (induced) A file whose front matter writes a declaration twice fails `check` with `repeated-declaration`, also when it holds an opt-in comment, and every other `instruction` command that reads the file for its model, `--also` files included, stops with that code and line, writes nothing, and does not say that the file does not opt in.
  <!-- ail sdd.from: imports#R5, instruction-check#R43 -->
- **E41** (induced) `check`, for one path and for several, looks for each asset a declaration or an edge names where `asset load` does from the working folder, with the `assets/` folder of the nearest skill that holds the file as its default.
  <!-- ail sdd.from: 06318e45c -->
- **E42** (induced) `check` looks in the `assets/` folder of the plugin that holds a file, at the plugin tier and in place of an installed copy of that plugin, by the bare name and by `<plugin>/<name>`.
  <!-- ail sdd.from: 1ab2e6698 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file with short keys is given to a command] --> D{what holds}
  D -->|"E38: a short key brings a problem"| O38([the check fails with its code and line])
  D -->|"E39: a tool key is declared"| O39([a warning])
  D -->|"E40: front matter writes a declaration twice"| O40([each command says so])
  D -->|"E41: a checked edge names an asset"| O41([it is looked for])
  D -->|"E42: the file is in a plugin"| O42([its assets are read])
```
