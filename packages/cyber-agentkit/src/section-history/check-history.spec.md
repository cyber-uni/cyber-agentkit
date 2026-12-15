---
implements:
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - check-history.test.ts
---

# Check that a changed section's wording was retired

## Intent

Compares a plugin's sections now with its sections at a baseline and names each changed section whose history's newest
entry is not its wording at the baseline. It is pure.

- E1 (induced, history#R6, R7, R25): a section whose text changed passes when the newest entry of its history now
  equals its text at the baseline.
- E2 (induced, history#R6): a changed section whose history gained no entry fails `history-entry-missing`, naming its
  history key.
- E3 (induced, history#R25): a changed section whose newest entry holds other text than its wording at the baseline
  fails `history-entry-differs`.
- E4 (induced, history#R7): a section that did not change passes, and a plugin with no changed section passes with
  nothing named.
- E5 (induced, history#UC2.1): a section with no counterpart at the baseline requires nothing.
- E6 (induced, history#UC2.2): a section removed since the baseline requires nothing.
- E7 (induced, history#R6): a difference in trailing whitespace alone is no change, and the entry holds the text
  without it.
- E8 (induced, history#R4, UC1.2): a renamed id is a removed section and a new one, so it requires nothing and its
  history starts empty.
