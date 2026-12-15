---
spec-type: behavioral
status: draft
---

# judge — a check or doctor learns what each plugin section in a user's AGENTS.md is, against its history

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### UC3 — Judge each plugin section (A3.1, A2.1)

- **Trigger:** a check, `doctor`, or `enhance` asks for the verdict of each plugin section in an `AGENTS.md`.
- **Entry points:** library function, and command subcommand (approved, the Council 2026-12-14, #505 answer 4: "One capability with two entry points: a library function and a CLI subcommand"); `enhance` and `doctor` use the library function.
- **Inputs:** the `AGENTS.md`, and each plugin's section text and history from its declared location (K5).
- **Success:** each plugin section of the file comes back with its verdict (K3).
- **Extensions:**
  - UC3.1 (induced, instruction-model UC1.1) The file does not opt in: no model, so no verdicts, and the answer says so.
  - UC3.2 (induced, instruction-model UC6.4) An address matches more than one section: no verdict for it, and the answer says it is ambiguous.
  - UC3.3 (approved, the Council 2026-12-14, Q1: "`missing`: a plugin section the file does not hold. `enhance` offers it as an addition."; instruction-model UC6.2) A plugin's section the file does not hold: instruction-model finds no section at its address, and its verdict is `missing`.

## Criteria

**Verdicts** (UC3)

- R10 (approved, the Council 2026-12-14, #505 comment "a present section can be judged against that history") A present plugin section is judged against the history kept under its history key. (UC3)
- R11 (approved, the Council 2026-12-14, #505 answer 4: "Both return each section's verdict"; the six verdicts revised by the Council 2026-12-14, Q1: "use doctor's names for the six verdicts") The library function and the subcommand each return, for every plugin section, one verdict of K3. (UC3)
- R12 (induced, the Council's proposal "The verdicts ... map to `prose-update`'s classes"; prose-update R1; re-derived for the six verdicts of the Council 2026-12-14, Q1; revised 2026-12-15 for K3 as the Council changed it, #691 Q18: a section with no history has no retired wording, so the current wording alone stands as its history and `undetermined` no longer comes from missing history) A present plugin section's verdict follows `prose-update`'s class: `up-to-date` is `current`; `update` from a found part equal to its base is `outdated`; `update` with owner sentences, and `conflict`, are `edited`; `owners` is `owner's own`; `undetermined` is `can't tell`. When the history holds no retired wording, the current wording stands as its only entry. A plugin section the file does not hold is `missing`, which instruction-model finding no section at its address gives. (UC3, UC3.3)
- R13 (induced, instruction-model R17) A plugin section is found by its id, so its verdict is the same after the owner rewords its heading. (UC3)
- R36 (induced, R13; R31; G3, G4) The comparison of a present section with a wording leaves out the heading line and the id comment, and uses only the section's own text, without its subsections. (UC3)
- R14 (induced, UC3.1, UC3.2) A file that does not opt in and an ambiguous address are each reported, told apart from each verdict. (UC3.1, UC3.2)
- R15 (induced, glossary "doctor": examines and changes nothing) Judging changes no file. (UC3)

## Open questions

None.
