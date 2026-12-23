---
implements:
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - check-history.test.ts
---

# Check that a changed section's wording was retired

## Intent

Compares a plugin's sections now with its sections at a baseline and names each changed section whose history's newest
entry is not its wording at the baseline. A section's wording is its body with leading blank lines and trailing
whitespace removed (history#R26); the front matter is not part of it. It is pure.

- E1 (induced, .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R7, .agents/spec/instruction-enhance/history/README.md R25, .agents/spec/instruction-enhance/history/README.md R37): a section whose wording changed passes when the newest entry of its history
  now equals its wording at the baseline, even when that entry was added before the baseline.
- E2 (induced, .agents/spec/instruction-enhance/history/README.md R6): a changed section whose history gained no entry fails `history-entry-missing`, naming its
  history key.
- E3 (induced, .agents/spec/instruction-enhance/history/README.md R25): a changed section whose newest entry holds other text than its wording at the baseline
  fails `history-entry-differs`.
- E4 (induced, .agents/spec/instruction-enhance/history/README.md R7): a section that did not change passes, and a plugin with no changed section passes with
  nothing named.
- E5 (induced, .agents/spec/instruction-enhance/history/README.md UC2.1): a section with no counterpart at the baseline requires nothing.
- E6 (induced, .agents/spec/instruction-enhance/history/README.md UC2.2): a section removed since the baseline requires nothing.
- E7 (induced, .agents/spec/instruction-enhance/history/README.md R6, .agents/spec/instruction-enhance/history/README.md R26): a difference in trailing whitespace alone is no change, and the entry holds the
  wording without it.
- E8 (induced, .agents/spec/instruction-enhance/history/README.md R4, .agents/spec/instruction-enhance/history/README.md UC1.2): a renamed id is a removed section and a new one, so it requires nothing and its
  history starts empty.
- E9 (induced, .agents/spec/instruction-enhance/history/README.md R37, .agents/spec/instruction-enhance/history/README.md R25): a changed section whose newest entry equals its wording at the baseline passes even
  when the entry predates the baseline.
- E10 (induced, .agents/spec/instruction-enhance/history/README.md R26): leading blank lines are not part of the wording.
- E11 (induced, .agents/spec/instruction-enhance/history/README.md R35, .agents/spec/instruction-enhance/history/README.md R9): a history file beside an `<id>.md` that lost the marker fails `section-marker-lost`,
  naming its history key, told apart from a missing entry; it is not counted as changed and changes no file. It fails
  the check, since otherwise the section would be silently dropped (R27) and its changes go unrequired.
- E12 (induced, .agents/spec/instruction-enhance/history/README.md R6): when a failing section's history holds an entry that does not parse, the message says how
  many, where the first is, and what an entry looks like.
- E13 (induced, .agents/spec/instruction-enhance/README.md R2): the same inputs give the same verdicts and text.
- E14 (induced, .agents/spec/instruction-enhance/README.md R34, .agents/spec/instruction-enhance/history/README.md R9): each malformed section of the current tree fails
  `section-body-malformed`, naming its history key and the rule it broke (no leading heading line, a later heading at the first heading's level or higher, or an id comment),
  told apart from a history failure; a malformed section of the baseline fails nothing.
- E15 (induced, .agents/spec/instruction-enhance/README.md R39, .agents/spec/instruction-enhance/history/README.md R9): a marked file whose id path is not one `retire` accepts fails
  `section-id-invalid`, naming its history key, told apart from a history failure.
- E16 (induced, .agents/spec/instruction-enhance/history/README.md R25, .agents/spec/instruction-enhance/history/README.md R26): the newest entry's wording, trimmed as a section's is, is compared with the wording
  at the baseline; when the newest entry differs but a lower entry equals the baseline wording, the message says so.
- E17 (induced, .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6): each section of the current tree whose `destination` is neither
  `global` nor `repository` fails `section-destination-invalid`, naming the value, apart from a missing entry; a
  baseline's invalid destination does not fail.
