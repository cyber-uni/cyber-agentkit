---
implements:
  - ../../.agents/spec/instruction-format/README.md
tests:
  - instruction-format.command.test.ts
metadata:
  ail: "1.0"
---

# The `instruction format` command

## Intent

Delivers the formatter over the `format` command of the `instruction` group: `format <paths...>` takes files and
folders, rewrites each opted-in file in canonical form in place, and with `--check` writes nothing and fails when a file
is not canonical, so a CI job can fail a pull request. Every path is handled; each answer says what became of each file.

- **E1** (induced) `format <file>` rewrites an opted-in file in place in canonical form and
  reports it `formatted`; a file already canonical is reported `canonical` and its bytes stay.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R14, .agents/spec/instruction-format/README.md UC1 -->
- **E2** (induced) a file that does not opt in, one with only the untagged form
  included, is reported `skipped` and left unchanged.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R14, .agents/spec/instruction-format/README.md R8, .agents/spec/instruction-format/README.md UC1.1, .agents/spec/instruction-format/README.md UC1.5 -->
- **E3** (assumed) a folder is walked for `.md` files in name order, hidden folders and
  `node_modules` skipped, a hidden `.md` file included, a symbolic link not followed; each file found is handled as a file path is.
  Inside a git repository the walk also skips files git ignores and does not enter a folder git ignores whole (`-coi --directory`), so an ignored folder it cannot read does not fail the run, asking git itself (`git ls-files --cached --others
  --exclude-standard`) and never parsing ignore files; a tracked file that matches an ignore pattern is still read, a
  folder named directly that git ignores yields nothing, a file named directly is read whether ignored or not, and a
  nested repository or submodule is whatever git's listing gives (an untracked nested repository is listed as a folder, so
  its files are not walked). Outside a repository, or without git, nothing is ignored; hidden folders and `node_modules`
  are skipped in a repository or not.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R21, .agents/spec/instruction-format/README.md R34 -->
- **E4** (induced) `--check` writes nothing, reports each opted-in file that is not
  canonical as `not-canonical`, and exits 1 when it reports one; it exits 0 when every opted-in file is canonical.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R15, .agents/spec/instruction-format/README.md R16, .agents/spec/instruction-format/README.md UC2 -->
- **E5** (induced) a refused file is reported `refused` with its problems, each with
  its line, severity, and code as `instruction check` prints them, is left unchanged, and the run exits 1.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R17, .agents/spec/instruction-format/README.md UC1.3, .agents/spec/instruction-format/README.md UC2.2 -->
- **E6** (assumed) a path that does not exist is reported `not-found`,
  and one that cannot be read `unreadable`, with the reason (a folder that cannot be read is one `unreadable` entry, its siblings still walked); every other path is still formatted or checked, every
  non-canonical file among them is listed, and the run exits 1.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R24, .agents/spec/instruction-format/README.md UC1.4, .agents/spec/instruction-format/README.md UC1.6, .agents/spec/instruction-format/README.md UC2.3, .agents/spec/instruction-format/README.md UC2.4 -->
- **E7** (assumed) a file that cannot be written is reported `unwritable` with the reason,
  stays as it was, and the run exits 1.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R24, .agents/spec/instruction-format/README.md UC1.7 -->
- **E8** (induced) each file's status is one of `formatted`, `canonical`, `not-canonical`,
  `skipped`, `refused`, `not-found`, `unreadable`, `unwritable`, given one line per path in text, named there as in the counts (`not-canonical`), and as `files` in
  `--format json`, in the order the paths were given; a failing run gives the same report, and the same input gives the
  same answer each time.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R18 -->
- **E9** (assumed) a run given no path fails with a usage error (exit 2, not 0), with or
  without `--check`, and formats nothing.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md UC1.8, .agents/spec/instruction-format/README.md UC2.5 -->
- **E10** (induced) each example of the design document, written as a file (a fragment with no
  opt-in of its own after the opt-in comment) beside the files its edges name, formats through the command and the
  lookup it reads other files with: the run passes, the formatted file's model equals the input's, and a second run with
  `--check` reports it `canonical` and changes no byte. Without a file an edge names, the lookup finds nothing and the
  file is refused.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R13, .agents/spec/instruction-format/README.md R19 -->
- **E11** (induced) with `--check`, the `reason` of a `not-canonical` file names the first line format
  would change, in text after the status and in JSON.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R44 -->
