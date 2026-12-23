---
implements:
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - check-history.test.ts
metadata:
  ail: "1.0"
---

# Check that a changed section's wording was retired

## Intent

Compares a plugin's sections now with its sections at a baseline and names each changed section whose history's newest
entry is not its wording at the baseline. A section's wording is its body with leading blank lines and trailing
whitespace removed (history#R26); the front matter is not part of it. It is pure.

- **E1** (induced) a section whose wording changed passes when the newest entry of its history
  now equals its wording at the baseline, even when that entry was added before the baseline.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R7, .agents/spec/instruction-enhance/history/README.md R25, .agents/spec/instruction-enhance/history/README.md R37 -->
- **E2** (induced) a changed section whose history gained no entry fails `history-entry-missing`, naming its
  history key.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6 -->
- **E3** (induced) a changed section whose newest entry holds other text than its wording at the baseline
  fails `history-entry-differs`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R25 -->
- **E4** (induced) a section that did not change passes, and a plugin with no changed section passes with
  nothing named.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R7 -->
- **E5** (induced) a section with no counterpart at the baseline requires nothing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md UC2.1 -->
- **E6** (induced) a section removed since the baseline requires nothing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md UC2.2 -->
- **E7** (induced) a difference in trailing whitespace alone is no change, and the entry holds the
  wording without it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R26 -->
- **E8** (induced) a renamed id is a removed section and a new one, so it requires nothing and its
  history starts empty.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R4, .agents/spec/instruction-enhance/history/README.md UC1.2 -->
- **E9** (induced) a changed section whose newest entry equals its wording at the baseline passes even
  when the entry predates the baseline.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R37, .agents/spec/instruction-enhance/history/README.md R25 -->
- **E10** (induced) leading blank lines are not part of the wording.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E11** (induced) a history file beside an `<id>.md` that lost the marker fails `section-marker-lost`,
  naming its history key, told apart from a missing entry; it is not counted as changed and changes no file. It fails
  the check, since otherwise the section would be silently dropped (R27) and its changes go unrequired.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R35, .agents/spec/instruction-enhance/history/README.md R9 -->
- **E12** (induced) when a failing section's history holds an entry that does not parse, the message says how
  many, where the first is, and what an entry looks like.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R6 -->
- **E13** (induced) the same inputs give the same verdicts and text.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2 -->
- **E14** (induced) each malformed section of the current tree fails
  `section-body-malformed`, naming its history key and the rule it broke (no leading heading line, a later heading at the first heading's level or higher, or an id comment),
  told apart from a history failure; a malformed section of the baseline fails nothing.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R34, .agents/spec/instruction-enhance/history/README.md R9 -->
- **E15** (induced) a marked file whose id path is not one `retire` accepts fails
  `section-id-invalid`, naming its history key, told apart from a history failure.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R39, .agents/spec/instruction-enhance/history/README.md R9 -->
- **E16** (induced) the newest entry's wording, trimmed as a section's is, is compared with the wording
  at the baseline; when the newest entry differs but a lower entry equals the baseline wording, the message says so.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R25, .agents/spec/instruction-enhance/history/README.md R26 -->
- **E17** (induced) each section of the current tree whose `destination` is neither
  `global` nor `repository` fails `section-destination-invalid`, naming the value, apart from a missing entry; a
  baseline's invalid destination does not fail.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6 -->
