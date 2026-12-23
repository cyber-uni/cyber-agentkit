---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - section-history.command.test.ts
metadata:
  ail: "1.0"
---

# The `instruction history check` and `instruction history retire` commands

## Intent

Delivers the wording history over two commands of the `instruction` group. Both act on the plugin whose root is the
working folder, or the folder `--root` names, and read its sections where its manifest declares them. A section is a
file marked by front matter `instruction-section: 1`; its wording is its body.

- **E1** (induced) `history check --base <ref>` passes, exit 0, when no section changed since the ref or
  every changed section's newest entry equals its text at the ref, and says how many changed.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R7, .agents/spec/instruction-enhance/history/README.md R25 -->
- **E2** (induced) it fails, exit 1, when a changed section has no such entry, naming each such
  section by its history key and why (`history-entry-missing` or `history-entry-differs`), in the format asked for,
  with the shape of the passing report (`plugin`, `base`, `status`, `changed`, `failing`).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R25, .agents/spec/instruction-enhance/history/README.md UC2 -->
- **E3** (induced) a section new or removed since the ref fails nothing, and a ref that holds no manifest, no sections declaration, or not the declared folder makes every section new, so it passes.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md UC2.1, .agents/spec/instruction-enhance/history/README.md UC2.2, .agents/spec/instruction-enhance/history/README.md UC2.4, .agents/spec/instruction-enhance/history/README.md R28 -->
- **E4** (induced) a ref git cannot resolve, a git read that fails after it resolves, or a manifest at
  the ref that does not parse, fails `baseline-unreadable` on stderr, naming the cause (git's reason when git gave
  one) and giving no report of sections, apart from a missing entry. A baseline that merely lacks the manifest, the
  declaration, or the folder is not unreadable (E3).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R8, .agents/spec/instruction-enhance/history/README.md UC2.3 -->
- **E5** (induced) `history check` changes no file.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R9 -->
- **E6** (induced) both commands read the folder the plugin's manifest declares; a plugin with
  no manifest or no declaration in the working folder fails with the code of the problem, on stderr (the baseline's own absence is E3).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R1, .agents/spec/instruction-enhance/README.md R23 -->
- **E7** (induced) `history retire <id> --reason <text>` reads the section's current wording (its
  body, not its front matter), retires it with `retire` of `prose-update`, unchanged, into the section's history file,
  and writes that file, creating it when there is none. The entry holds the wording without leading blank lines or
  trailing whitespace, the date (by default today's date in the local time zone), and the reason.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R24, .agents/spec/instruction-enhance/history/README.md R5, .agents/spec/instruction-enhance/history/README.md R26 -->
- **E8** (induced) a text equal to the newest entry adds nothing and the file is not written; the reply says
  `unchanged`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md UC1.1 -->
- **E9** (induced) the section's own file is not touched.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R24 -->
- **E10** (induced) an id that names no section fails `section-not-found`, an id whose file lost the
  marker fails `section-marker-lost`, an id that is not a plain id path fails `bad-id`, a blank reason fails
  `bad-reason` (usage), and a history holding an entry that does not parse fails `history-unparseable` with a hint at
  the entry, writing nothing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R24, .agents/spec/instruction-enhance/history/README.md R35 -->
- **E11** (induced) after `retire` and an edit, `history check` against the ref before the edit passes.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R24 -->
- **E12** (induced) each reply names the section by its history key.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R3 -->
- **E13** (induced) `history check` fails `section-marker-lost` for a history beside a file that lost the
  marker, apart from a missing entry, and changes no file.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R35, .agents/spec/instruction-enhance/history/README.md R9 -->
- **E14** (induced) a change to a section's front matter alone is no change to the
  check.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R31, .agents/spec/instruction-enhance/history/README.md R26 -->
- **E15** (induced) a section renamed through the commands (the section file moved, the old history
  left where it is) starts a new history: retiring the new id holds only its own wordings, and the old history is
  neither read nor changed.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R4, .agents/spec/instruction-enhance/history/README.md UC1.2 -->
- **E16** (induced) the same inputs give the same report on every call.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2 -->
- **E17** (induced) `history check` fails `section-body-malformed` for each malformed section of
  the current tree, saying which rule it broke, apart from a missing entry, and changes no file.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R34 -->
- **E18** (induced) `history retire <id>` on a malformed section fails `section-body-malformed`
  and writes nothing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R34 -->
- **E19** (induced) both commands work when the plugin root is a subfolder of the git repository
  (`--root pkg/p`) and a section has a nested id.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E20** (induced) CRLF line endings (such as a checkout with `core.autocrlf=true` of
  LF-committed files) and a leading BOM are no change to a section.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E21** (induced) `history check --base <ref>` compares at the merge base of HEAD and the ref
  (the ref itself when there is none), so a branch is not charged for what the ref gained since; the help says so.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R38 -->
- **E22** (induced) `history check` fails `section-id-invalid` for a marked file whose id path
  `retire` refuses, and `retire` refuses it with `bad-id`, by the one shared predicate.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R39 -->
- **E23** (induced) a file without the marker at the baseline is no section there, so a change that adds the marker to it makes it a new section, changed or not, and `history check` requires nothing of it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R41, .agents/spec/instruction-enhance/history/README.md UC2.4 -->
- **E24** (induced) `history check` fails `section-destination-invalid` for a section whose
  front matter names a destination that is neither `global` nor `repository`, so a misspelt destination is reported
  instead of read as the repository's.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6 -->
