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
- **Inputs:** the `AGENTS.md`, the global agent instructions file, and the verdict of each plugin section ([judge](../judge/README.md)); each section's destination (K6) and coverage test (K7) from its section file.
- **Success:** each section whose verdict calls for a change is offered, one at a time, as the section with the owner's own sentences kept, and only what the owner approves is written, to the section found by its id.
- **Extensions:**
  - UC4.1 (approved, #505 "Users who wrote their own should be left alone.") The verdict is `owner's own`: nothing is offered and nothing is written.
  - UC4.2 (induced, prose-update R28) The verdict is `can't tell`, or the edits collide: the owner is asked what to keep, and nothing is written until they choose.
  - UC4.3 (induced, instruction-model UC1.1; epic #656 non-goal on opting in; extended by the Council 2026-12-15, #691 Q22: "the rule that a file that does not opt in is never changed still holds, for the global file too. `enhance` tells the owner where the section belongs and writes nothing there.") The file does not opt in, the global agent instructions file included: nothing is written to it, the owner is told why and, for a section that belongs there, where it belongs.
  - UC4.4 (induced, enhance) The owner declines an offer: that section is left as it is.
  - UC4.5 (approved, the Council 2026-12-14, Q1: "`missing`: a plugin section the file does not hold. `enhance` offers it as an addition."; narrowed by the Council 2026-12-15, #691 Q16 and Q17: "A missing section is offered for the destination its front matter names." / "a section the owner already covers in their own words is not offered") The verdict is `missing`: the section is offered as an addition for its destination (K6), unless the owner already covers it by the plugin's coverage test (K7), and written only if the owner approves.
  - UC4.6 (approved, the Council 2026-12-15, #691 Q16: "`enhance` also reads the global file, so it can report a section that is already there rather than offer it again.") The section is already in the global agent instructions file: it is reported, and not offered again.
  - UC4.7 (approved, the Council 2026-12-15, #691 Q21: "when the merged text equals what the file already holds, nothing is offered. The verdict stays `edited`.") The merged text equals what the file already holds: nothing is offered.
  - UC4.8 (approved, the Council 2026-12-15, #691 Q24: "a section already in the global file ... an `outdated` or `edited` one is offered the newer wording there, under Q22's opt-in rule.") The section is in the global file with verdict `outdated` or `edited`: it is offered the newer wording there, and written only if the global file opts in (UC4.3).

## Criteria

**Amend** (UC4)

- R16 (retired, narrowed by the Council 2026-12-15, #691 Q21, replaced by R47) (approved, #505 "Users who adopted the old wording should be offered the new one, with their own added sentences kept.") An owner whose section has verdict `outdated`, or `edited` with edits that merge, is offered the newer wording with those sentences kept. (UC4)
- R17 (approved, #505 "Users who wrote their own should be left alone.") An `owner's own` section is not offered a change and is not changed. (UC4.1)
- R18 (approved, the Council 2026-12-14, #505 comment "amending can write to a section by id") A write goes to the section found by its id, so it reaches the section after its heading was reworded. (UC4)
- R19 (induced, the Council's proposal "`enhance` writes nothing without the owner's approval"; the buddy-agent-harness `enhance` skill) Nothing is written to the file that the owner did not approve, and a declined offer leaves its section as it was. (UC4, UC4.4)
- R22 (retired, narrowed by the Council 2026-12-15, #691 Q16 and Q17, replaced by R45) (approved, the Council 2026-12-14, Q1: "`enhance` offers it as an addition") A plugin section with verdict `missing` is offered as an addition, and is added to the file only when the owner approves. (UC4.5)
- R20 (induced, prose-update R28) A section whose verdict is `can't tell`, or whose edits collide, is not written until the owner has chosen what to keep. (UC4.2)
- R21 (induced, UC4.3; instruction-model R1; extended by the Council 2026-12-15, #691 Q22) A file that does not opt in, the global agent instructions file included, is not changed, and the owner is told it does not opt in. (UC4.3)
- R44 (approved, the Council 2026-12-15, #691 Q16: "`enhance` also reads the global file, so it can report a section that is already there rather than offer it again.") A plugin section already in the global agent instructions file is reported and is not offered again. (UC4.6)
- R45 (approved, the Council 2026-12-14, Q1: "`enhance` offers it as an addition"; narrowed by the Council 2026-12-15, #691 Q16 and Q17: "A missing section is offered for the destination its front matter names." / "a section the owner already covers in their own words is not offered"; replaces R22) A plugin section with verdict `missing` is offered as an addition for the destination its front matter names (K6), unless the owner already covers it in their own words (R46); it is added only when the owner approves. (UC4.5)
- R46 (approved, the Council 2026-12-15, #691 Q17: "Before offering a section, the skill's agent applies the plugin's coverage test to the owner's file. The verdicts still judge structure only.") Before a `missing` section is offered, the skill's agent applies the plugin's coverage test (K7) to the owner's file, and a section the owner already covers is not offered; the verdicts still judge structure only. Checked by eval of the skill, not by a deterministic test. (UC4.5)
- R47 (approved, the Council 2026-12-14, #505 "Users who adopted the old wording should be offered the new one, with their own added sentences kept."; narrowed by the Council 2026-12-15, #691 Q21: "when the merged text equals what the file already holds, nothing is offered. The verdict stays `edited`."; replaces R16) An owner whose section has verdict `outdated`, or `edited` with edits that merge, is offered the newer wording with those sentences kept, unless the merged text equals what the file already holds, when nothing is offered and the verdict stays `edited`. (UC4, UC4.7)
- R48 (approved, the Council 2026-12-15, #691 Q24: "an `outdated` or `edited` one is offered the newer wording there, under Q22's opt-in rule.") A plugin section in the global agent instructions file with verdict `outdated` or `edited` is offered the newer wording there, and written only when that file opts in (R21). (UC4.8)
- R51 (induced, K6, R45; `src/section-enhance/plan-enhance.spec.md` E5) A plugin section whose file names no destination belongs in the repository's `AGENTS.md`. (UC4.5)
- R52 (induced, R44, R47; `src/section-enhance/plan-enhance.spec.md` E1) A plugin section that both the repository's `AGENTS.md` and the global agent instructions file hold is handled where the repository's file holds it. (UC4)
- R53 (induced, R44, R21; `src/section-enhance/enhance-command.spec.md` Intent) `enhance` reads the global agent instructions file only when the owner names it; a section that belongs there while it is not named is not written, and the owner is told where it belongs (R21). (UC4.3, UC4.6)
- R54 (induced, R18, R47; `src/section-enhance/apply-enhancement.spec.md` E7) A rewrite keeps the section's heading and its id, and keeps the owner's own subsections that have no id of their own in the offered text. (UC4)

## Open questions

None.
