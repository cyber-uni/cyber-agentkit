---
spec-type: behavioral
status: draft
---

# history — a plugin retires a section's wording, and a check requires an entry whenever a section's wording changes

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### UC1 — Retire a section's wording (A1.1)

- **Trigger:** a plugin author changes a plugin section's wording.
- **Entry points:** library call, primary: `retire` of [prose-update](../../prose-update/history/README.md), unchanged.
- **Inputs:** the section's history, the outgoing wording, a date, and a reason.
- **Success:** the section's history, kept under its history key, holds the outgoing wording at the top and every other entry unchanged.
- **Extensions:**
  - UC1.1 (induced, prose-update UC3.2) The outgoing wording equals the newest retired one: nothing is added.
  - UC1.2 (approved, the Council 2026-12-14, #505 answer 5) The id was renamed: the history of the old key is not read for the new one, and the new one starts empty.

### UC2 — Require a history entry when a section's wording changes (A1.2)

- **Trigger:** a CI job or an author checks a change against a baseline.
- **Entry points:** command, primary, for CI.
- **Inputs:** the plugin's sections and histories now, and the baseline.
- **Success:** each plugin section whose wording changed since the baseline has a new history entry, and the check passes; otherwise it fails and names each section that has none.
- **Extensions:**
  - UC2.1 (assumed, nothing behind it) A section with no counterpart in the baseline, a new one: nothing is required.
  - UC2.2 (assumed, nothing behind it) A section removed since the baseline: nothing is required.
  - UC2.3 (induced, instruction-check UC1.3) The baseline cannot be read: the check fails and says why, told apart from a missing entry.

## Criteria

**History** (UC1)

- R3 (approved, the Council 2026-12-14, #505 comment "the wording history can be keyed by id"; answer 5: "One history file per full id path, beside the plugin's section text, like today's layout"; answer 6: "the history key becomes namespace plus id path") Each plugin section has one history, kept beside the plugin's section text and keyed by its history key. (UC1)
- R4 (approved, the Council 2026-12-14, #505 answer 5: "Renaming an id is not supported: it starts a new history.") A renamed id starts a new history; the old one is neither read nor moved for it. (UC1.2)
- R5 (induced, the Council's proposal "Retiring reuses `retire` unchanged"; prose-update R12) Retiring a wording is `retire` of `prose-update`, unchanged, so the entry keeps `prose-update`'s history text shape. (UC1)

**Check** (UC2)

- R6 (approved, the Council 2026-12-14, #505 answer 3: "The check compares with a baseline, such as the base branch in CI, and fails when an id's wording changed with no new history entry.") The check compares the plugin's sections with a baseline and fails when a section's wording changed with no new history entry for it. (UC2)
- R7 (induced, R6) The check passes when every changed section has a new entry, and when no section changed. (UC2)
- R8 (induced, UC2.3; instruction-check R5) A baseline that cannot be read fails the check with a reason told apart from a missing entry. (UC2.3)
- R9 (induced, glossary "check": it examines and changes nothing) The check changes no file. (UC2)

## Open questions

None.
