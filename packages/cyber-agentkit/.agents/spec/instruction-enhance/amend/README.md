---
spec-type: behavioral
status: draft
---

# amend — an owner approves, one section at a time, the newer wording of a plugin's section in their AGENTS.md

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### UC4 — Enhance the plugin sections of an AGENTS.md (A2.1, A2.2)

- **Trigger:** the owner asks to enhance their `AGENTS.md`.
- **Entry points:** skill `enhance` of cyber-agentkit, primary (approved, the Council 2026-12-14, #505 answer 2: "Keeps the name buddy-agent-harness users know"); a standalone bare-verb skill under the naming rule in the [glossary](../../glossary.md).
- **Inputs:** the `AGENTS.md`, and the verdict of each plugin section ([judge](../judge/README.md)).
- **Success:** each section whose verdict calls for a change is offered, one at a time, as the section with the owner's own sentences kept, and only what the owner approves is written, to the section found by its id.
- **Extensions:**
  - UC4.1 (approved, #505 "Users who wrote their own should be left alone.") The verdict is `owner's own`: nothing is offered and nothing is written.
  - UC4.2 (induced, prose-update R28) The verdict is `can't tell`, or the edits collide: the owner is asked what to keep, and nothing is written until they choose.
  - UC4.3 (induced, instruction-model UC1.1; epic #656 non-goal on opting in) The file does not opt in: nothing is offered or written, and the owner is told why.
  - UC4.4 (induced, enhance) The owner declines an offer: that section is left as it is.
  - UC4.5 (approved, the Council 2026-12-14, Q1: "`missing`: a plugin section the file does not hold. `enhance` offers it as an addition.") The verdict is `missing`: the section is offered as an addition, and written only if the owner approves.

## Criteria

**Amend** (UC4)

- R16 (approved, #505 "Users who adopted the old wording should be offered the new one, with their own added sentences kept.") An owner whose section has verdict `outdated`, or `edited` with edits that merge, is offered the newer wording with those sentences kept. (UC4)
- R17 (approved, #505 "Users who wrote their own should be left alone.") An `owner's own` section is not offered a change and is not changed. (UC4.1)
- R18 (approved, the Council 2026-12-14, #505 comment "amending can write to a section by id") A write goes to the section found by its id, so it reaches the section after its heading was reworded. (UC4)
- R19 (induced, the Council's proposal "`enhance` writes nothing without the owner's approval"; the buddy-agent-harness `enhance` skill) Nothing is written to the file that the owner did not approve, and a declined offer leaves its section as it was. (UC4, UC4.4)
- R22 (approved, the Council 2026-12-14, Q1: "`enhance` offers it as an addition") A plugin section with verdict `missing` is offered as an addition, and is added to the file only when the owner approves. (UC4.5)
- R20 (induced, prose-update R28) A section whose verdict is `can't tell`, or whose edits collide, is not written until the owner has chosen what to keep. (UC4.2)
- R21 (induced, UC4.3; instruction-model R1) A file that does not opt in is not changed, and the owner is told it does not opt in. (UC4.3)

## Open questions

None.
