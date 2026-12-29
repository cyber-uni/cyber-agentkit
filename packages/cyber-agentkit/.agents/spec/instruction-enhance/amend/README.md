---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.update: ../../prose-update/update/README.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.enhance: ../../../../skills/enhance/SKILL.md
  ail.imports.enhance-skill: ./enhance-skill.spec.md
  ail.imports.instruction-enhance: ../README.md
  ail.imports.plan-enhance: ../../../../src/section-enhance/plan-enhance.spec.md
  ail.imports.apply-enhancement: ../../../../src/section-enhance/apply-enhancement.spec.md
  ail.imports.enhance-command: ../../../../src/section-enhance/enhance-command.spec.md
  ail.imports.judge: ../judge/README.md
  ail.imports.instruction-format: ../../instruction-format/README.md
  ail.imports.imports: ../../instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# amend — an owner approves, one section at a time, the newer wording of a plugin's section in their AGENTS.md

Part of [instruction-enhance](../README.md); its terms (K1 to K8) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### **UC4** (induced) — Enhance the plugin sections of an AGENTS.md (A2)

<!-- ail sdd.from: enhance, plan-enhance -->

- **Trigger:** the owner asks to enhance their `AGENTS.md`.
- Entry points (approved) skill `enhance` of cyber-agentkit, primary; a standalone bare-verb skill under the naming rule in the [glossary](../../glossary.md).
  <!-- ail from: Council 2026-12-14 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 -->
- **Inputs:** the `AGENTS.md`, the global agent instructions file (loaded by the skill's agent itself and always passed on, R55), and the verdict of each plugin section ([judge](../judge/README.md)); each section's destination (K6) and coverage test (K7) from its section file.
- **Success:** each section whose verdict calls for a change is offered, one at a time, as the section with the owner's own sentences kept, and only what the owner approves is written, to the section found by its id.
- **Extensions:**
  - **UC4.1** (approved) The verdict is `owner's own`: nothing is offered and nothing is written.
    <!-- ail from: cyber-agentkit#505 -->
    <!-- ail sdd.decided-by: cyber-agentkit#505 -->
  - **UC4.2** (induced) The verdict is `can't tell`, or the edits collide: the owner is asked what to keep, and nothing is written until they choose.
    <!-- ail sdd.from: update#R28 -->
  - **UC4.3** (induced) The file does not opt in, the global agent instructions file included: the owner is told it does not opt in and is offered the opt-in (UC4.13); nothing is written to it unless the owner approves.
    <!-- ail sdd.from: instruction-model#UC1.1; sdd.why: “Both files.”; sdd.decided-by: cyber-agentkit#691 Q22, Council 2026-12-15, cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q26, cyber-agentkit#656 Q15 -->
  - **UC4.4** (induced) The owner declines an offer: that section is left as it is.
    <!-- ail sdd.from: enhance -->
  - **UC4.5** (approved) The verdict is `missing`: the section is offered as an addition for its destination (K6), unless the owner already covers it by the plugin's coverage test (K7), and written only if the owner approves.
    <!-- ail from: cyber-agentkit#691 Q16, Council 2026-12-14 Q1, cyber-agentkit#691 Q17 -->
    <!-- ail sdd.decided-by: cyber-agentkit#691 Q16, Council 2026-12-14 Q1, cyber-agentkit#691 Q17 -->
  - **UC4.6** (approved) The section is already in the global agent instructions file: it is reported, and not offered again.
    <!-- ail from: cyber-agentkit#691 Q16 -->
    <!-- ail sdd.decided-by: cyber-agentkit#691 Q16 -->
  - **UC4.7** (approved) The merged text equals what the file already holds: nothing is offered.
    <!-- ail from: cyber-agentkit#691 Q21 -->
    <!-- ail sdd.decided-by: cyber-agentkit#691 Q21 -->
  - **UC4.8** (approved) The section is in the global file with verdict `outdated` or `edited`: it is offered the newer wording there, and written only if the global file opts in or the owner approves opting it in (UC4.3, UC4.13; the parts of Q22 that said the global file is never written overridden by the Council 2026-12-16, #696 Q30 O23: "Both files.").
    <!-- ail from: cyber-agentkit#691 Q24 -->
    <!-- ail sdd.decided-by: cyber-agentkit#691 Q24 -->
  - **UC4.9** (approved) The section's destination is the global agent instructions file, which does not opt in: the owner is told the section belongs there, with the destination's reason when its front matter gives one (Q27), and is offered the opt-in of that file with the section added (UC4.13) and the repository's `AGENTS.md` as the alternative; it is written only to the one the owner approves or picks.
    <!-- ail from: cyber-agentkit#691 Q26, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q22 -->
    <!-- ail sdd.decided-by: cyber-agentkit#691 Q26, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q22 -->
  - **UC4.10** (approved) The section is one the plugin wrote (verdict `current`, `outdated`, `edited`, or already in the global file, never `owner's own`) and its "Stale when" test (R43) is met: the skill's agent may offer the plugin's newer wording, whatever the verdict among those.
    <!-- ail from: Council 2026-12-15, cyber-agentkit#691 {Q28, Q29} -->
    <!-- ail sdd.decided-by: Council 2026-12-15, cyber-agentkit#691 {Q28, Q29} -->
  - **UC4.11** (induced) The harness loaded no global agent instructions file, or the file cannot be read: the skill runs without it and tells the owner that a section already in their global file may be offered again.
    <!-- ail sdd.from: R55, enhance, enhance-skill#E4 -->
  - **UC4.12** (induced) A `missing` section's destination is neither the global agent instructions file nor the repository: it is reported as such and not offered.
    <!-- ail sdd.from: instruction-enhance#R42, instruction-enhance#K6, plan-enhance#E13 -->
  - **UC4.13** (approved) The `AGENTS.md` (the repository's or the global agent instructions file) has not opted in: `enhance` offers to opt it in; on the owner's approval it adds the opt-in marker and gives an id to each section it recognises as a plugin's (K8).
    <!-- ail from: cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#656 Q15 -->
    <!-- ail sdd.decided-by: cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#656 Q15 -->
  - **UC4.14** (approved) The owner declines the opt-in: the file is exactly as it was.
    <!-- ail from: cyber-agentkit#696 -->
    <!-- ail sdd.decided-by: cyber-agentkit#696 -->
  - **UC4.15** (approved) A section's heading matches a plugin section but its text equals no wording: it is tagged only after the owner confirms it is the plugin's section.
    <!-- ail from: cyber-agentkit#696 -->
    <!-- ail sdd.decided-by: cyber-agentkit#696 -->
  - **UC4.16** (approved) A section is not recognised as a plugin's: it is left untouched.
    <!-- ail from: cyber-agentkit#696 -->
    <!-- ail sdd.decided-by: cyber-agentkit#696 -->
  - **UC4.17** (approved) The file has already opted in, by hand or otherwise, and holds sections that `enhance` recognises as a plugin's but that carry no id: `enhance` makes the same tagging offer, so those sections are not offered again as missing and the file does not end up with two copies.
    <!-- ail from: cyber-agentkit#696 {Q31, O24} -->
    <!-- ail sdd.decided-by: cyber-agentkit#696 {Q31, O24} -->
  - **UC4.18** (induced) No section of the file is recognised as a plugin's: the opt-in is still offered, so the file's sections the plugin adds later are judged.
    <!-- ail sdd.decided-by: cyber-agentkit#696, cyber-agentkit#696 P4 -->
  - **UC4.20** (approved) The file has not opted in and opens with front matter: `enhance` offers the opt-in as it does for any file (UC4.13); on approval it adds the opt-in key to the file's front matter and tags the recognised sections as usual.
    <!-- ail from: cyber-agentkit#696 {Q33, O32} -->
    <!-- ail sdd.decided-by: cyber-agentkit#696 {Q33, O32} -->

## Criteria

**Amend** (UC4)

- **R17** (approved) An `owner's own` section is not offered a change and is not changed. (UC4.1)
  <!-- ail from: cyber-agentkit#505, cyber-agentkit#691 Q29 -->
  <!-- ail sdd.decided-by: cyber-agentkit#505, cyber-agentkit#691 Q29 -->
- **R18** (approved) A write goes to the section found by its id, so it reaches the section after its heading was reworded. (UC4)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R19** (induced) Nothing is written to the file that the owner did not approve, and a declined offer leaves its section as it was. (UC4, UC4.4)
  <!-- ail sdd.from: enhance -->
- **R20** (induced) A section whose verdict is `can't tell`, or whose edits collide, is not written until the owner has chosen what to keep. (UC4.2)
  <!-- ail sdd.from: update#R28 -->
- **R21** (induced) A file that does not opt in, the global agent instructions file included, is not changed unless the owner approves its opt-in (R64), and the owner is told it does not opt in. (UC4.3)
  <!-- ail sdd.from: UC4.3, instruction-model#R1; sdd.why: “Both files.”; sdd.decided-by: cyber-agentkit#691 Q22, Council 2026-12-15, cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q26, cyber-agentkit#656 Q15 -->
- **R44** (approved) A plugin section already in the global agent instructions file is reported and is not offered again. (UC4.6)
  <!-- ail from: cyber-agentkit#691 Q16 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q16 -->
- **R45** (approved) A plugin section with verdict `missing` is offered as an addition for the destination its front matter names (K6), unless the owner already covers it in their own words (R46); it is added only when the owner approves; when that destination is the global agent instructions file and it does not opt in, R56 applies instead of a write there. (UC4.5)
  <!-- ail from: cyber-agentkit#691 Q16, Council 2026-12-14 Q1, cyber-agentkit#691 Q17 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q16, Council 2026-12-14 Q1, cyber-agentkit#691 Q17 -->
- **R46** (approved) Before a `missing` section is offered, the skill's agent applies the plugin's coverage test (K7) to the owner's file, and a section the owner already covers is not offered; the verdicts still judge structure only. Checked by eval of the skill, not by a deterministic test. (UC4.5)
  <!-- ail from: cyber-agentkit#691 Q17 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q17 -->
- **R47** (approved) An owner whose section has verdict `outdated`, or `edited` with edits that merge, is offered the newer wording with those sentences kept, unless the merged text equals what the file already holds, when nothing is offered and the verdict stays `edited`. (UC4, UC4.7)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#691 Q21 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505, cyber-agentkit#691 Q21 -->
- **R48** (approved) A plugin section in the global agent instructions file with verdict `outdated` or `edited` is offered the newer wording there, and written only when that file opts in or the owner approves opting it in (R21, R64). (UC4.8)
  <!-- ail from: cyber-agentkit#691 Q24, cyber-agentkit#696 {Q30, O23} -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q24, cyber-agentkit#696 {Q30, O23} -->
- **R51** (induced) A plugin section whose file names no destination belongs in the repository's `AGENTS.md`. (UC4.5)
  <!-- ail sdd.from: instruction-enhance#K6, R45, plan-enhance#E5 -->
- **R52** (induced) A plugin section that both the repository's `AGENTS.md` and the global agent instructions file hold is handled where the repository's file holds it. (UC4)
  <!-- ail sdd.from: R44, R47, plan-enhance#E1 -->
- **R54** (induced) A rewrite keeps the section's heading and its id, and keeps the owner's own subsections that have no id of their own in the offered text. (UC4)
  <!-- ail sdd.from: R18, R47, apply-enhancement#E7 -->
- **R55** (approved) The `enhance` skill's agent always passes the global agent instructions file it has loaded itself, so a section already there is reported and not offered again (R44); the library takes the file's path and names no harness. (UC4.6)
  <!-- ail from: cyber-agentkit#691 Q25 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q25 -->
- **R56** (approved) A `missing` section whose destination is the global agent instructions file, while that file does not opt in, is reported as belonging there, with the destination's reason when its front matter gives one, and the owner is offered the opt-in of that file with the section added (R64) and the repository's `AGENTS.md` as the alternative; it is written only to the one the owner approves or picks, and the global file is not written without the owner's approval of its opt-in (R21). (UC4.9)
  <!-- ail from: cyber-agentkit#691 Q26, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q26, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#691 Q27 -->
- **R57** (approved) The skill's agent applies "Stale when" (R43) only to a section the plugin wrote (verdict `current`, `outdated`, `edited`, or already in the global file), never to an `owner's own` section (R17), and may offer the plugin's newer wording when it is met; the verdicts still judge structure only. Checked by eval of the skill, not by a deterministic test. (UC4.10)
  <!-- ail from: Council 2026-12-15, cyber-agentkit#691 {Q28, Q29} -->
  <!-- ail sdd.decided-by: Council 2026-12-15, cyber-agentkit#691 {Q28, Q29} -->
- **R58** (induced) What the owner is shown for a section that belongs in a global file that does not opt in lets them choose: the reason for its destination when its front matter gives one, the opt-in of the global file with the section added, the repository's `AGENTS.md` as the alternative, and the section's text. (UC4.9)
  <!-- ail sdd.from: R56, plan-enhance#E12, plan-enhance#E5; sdd.why: “Both files.”; sdd.decided-by: cyber-agentkit#696 {Q30, O23} -->
- **R59** (induced) A `missing` section whose destination is neither the global agent instructions file nor the repository is reported as unresolved, saying so, and is not offered; it does not fall back to the repository, which only a section naming no destination does (R51). (UC4.12)
  <!-- ail sdd.from: instruction-enhance#R42, instruction-enhance#K6, R51, plan-enhance#E13 -->
- **R60** (induced) The newer wording the owner chose under R57 is written to a section the plan otherwise leaves as it is (verdict `current`, `edited`, or `outdated`, or already in the global file, never `owner's own`), in the file that holds it, whatever of those verdicts it has, since the verdicts stay structural and whether the section is stale is the agent's decision; an approval without chosen text writes nothing, and a section the plan could not resolve is never written. (UC4.10)
  <!-- ail sdd.from: R57, R19, enhance-command#E12; sdd.why: “The skill's agent applies a section's ‘Stale when’ test only to sections the plugin wrote (current, outdated, edited, or already in the global file), never to the owner's own. Q28 is read that way.”; sdd.decided-by: cyber-agentkit#691 Q29 -->
- **R61** (induced) When the harness loaded no global agent instructions file, or it cannot be read, the skill runs without one and tells the owner that a section already in their global file may be offered again. Checked by eval of the skill, not by a deterministic test. (UC4.11)
  <!-- ail sdd.from: R55, enhance -->
- **R63** (induced) A global agent instructions file that does not opt in is read, and written only through an opt-in the owner approves (R64), to look for a plugin section's id: a section found there by id is reported as already in the global file and is not offered again, and is not judged, since the file does not opt in; a section the file holds without an id is left, unless recognised by its text (R82), to the skill's agent's coverage test (K7), applied to the repository file and the global file whether or not it opts in, before the repository alternative (R56) is offered or a choice made beforehand is acted on. Checked by eval of the skill, not by a deterministic test for the coverage part. (UC4.6)
  <!-- ail sdd.from: R44, R46, R21, 8b8f3d5e8, plan-enhance#E15, enhance-skill#E1, enhance-skill#E6; sdd.why: “Both files.”; sdd.decided-by: cyber-agentkit#696, cyber-agentkit#696 {Q30, O23} -->
- **R64** (approved) When an `AGENTS.md`, the repository's or the global agent instructions file, has not opted in, `enhance` offers to opt it in; with the owner's approval it adds the opt-in marker and gives an id to each section it recognises as a plugin's (K8), and it changes nothing without that approval. (UC4.3, UC4.13)
  <!-- ail from: cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#656 Q15 -->
  <!-- ail sdd.decided-by: cyber-agentkit#696, cyber-agentkit#656, cyber-agentkit#696 {Q30, O23}, cyber-agentkit#656 Q15 -->
- **R65** (approved) An owner who declines the opt-in offer keeps the file exactly as it was, byte for byte. (UC4.14)
  <!-- ail from: cyber-agentkit#696 -->
  <!-- ail sdd.decided-by: cyber-agentkit#696 -->
- **R66** (approved) A section that is not recognised as a plugin's (K8) is left untouched by the opt-in. (UC4.16)
  <!-- ail from: cyber-agentkit#696 -->
  <!-- ail sdd.decided-by: cyber-agentkit#696 -->
- **R67** (approved) A section whose heading matches a plugin section but whose text equals no wording is tagged only after the owner confirms it is the plugin's section. (UC4.15)
  <!-- ail from: cyber-agentkit#696 -->
  <!-- ail sdd.decided-by: cyber-agentkit#696 -->
- **R68** (approved) A file that has already opted in but holds sections `enhance` recognises as a plugin's without an id is offered the same tagging; a section so tagged is judged by its history, and is not offered again as `missing`. (UC4.17)
  <!-- ail from: cyber-agentkit#696 {Q31, O24} -->
  <!-- ail sdd.decided-by: cyber-agentkit#696 {Q31, O24} -->
- **R69** (induced) The opt-in and the tagging are made by the library, through a planned offer the owner approves, as the other offers are; the skill's agent never edits the file by hand. (UC4.13)
  <!-- ail sdd.from: R19; sdd.decided-by: cyber-agentkit#696, cyber-agentkit#696 P1 -->
- **R70** (induced) The opt-in marker added is the form the instruction language gives that file: the key in its front matter when it opens with front matter (R81), the comment otherwise (revised 2026-12-16 by the Council 2026-12-16, #696 Q33 O32: "Widen D10 in #696"; its option text: "Treat an AGENTS.md/CLAUDE.md that opts in with the front-matter key as always-loaded too, so it takes plugin ids. enhance adds the key to its front matter. This changes the language design and parser in this PR."), and a tagged section gets the language's section id annotation with the plugin's namespace on the first id (K1), so it is judged by its history key (K2). (UC4.13)
  <!-- ail sdd.from: instruction-enhance#R32; sdd.decided-by: cyber-agentkit#726 {Q55, O105}, cyber-agentkit#696, cyber-agentkit#696 P2, cyber-agentkit#696 P3 -->
- **R71** (induced) The opt-in is offered even when no section of the file is recognised. (UC4.18)
  <!-- ail sdd.decided-by: cyber-agentkit#696, cyber-agentkit#696 P4 -->
- **R72** (induced) One approval covers the opt-in and the sections recognised by text; each section recognised by heading only needs its own confirmation (R67), one for each such section; UC4.13 and UC4.15 keep only the Council's words, and this agent decision is held here (Oracle M5, 2026-12-16). (UC4.13, UC4.15)
  <!-- ail sdd.from: R67; sdd.decided-by: cyber-agentkit#696, cyber-agentkit#696 P5 -->
- **R73** (induced) A section recognised by its text (K8) that the file holds without an id is offered for tagging and not as `missing`; a section matched by heading only is still offered as `missing`, and its tagging waits for the owner's confirmation (R67). (UC4.13, UC4.15, UC4.17)
  <!-- ail sdd.from: R68, R67, UC4.5; sdd.decided-by: cyber-agentkit#696 -->
- **R75** (induced) A heading matches a plugin section when it equals the section's current heading or a heading in its history, ignoring case and whitespace; a heading shared by two sections, and a section that already holds an id, are not recognised. (UC4.13, UC4.16)
  <!-- ail sdd.from: instruction-enhance#K8, R66; sdd.decided-by: cyber-agentkit#696 -->
- **R76** (induced) A nested section is tagged only under a parent that is tagged in the same approval or already holds its id. (UC4.13)
  <!-- ail sdd.from: R64; sdd.decided-by: cyber-agentkit#696 -->
- **R77** (induced) A section's text is compared as its own text, or as its text with its subsections, when recognising it. (UC4.13)
  <!-- ail sdd.from: instruction-enhance#K8, judge#R36; sdd.decided-by: cyber-agentkit#696 -->
- **R78** (induced) After an approved opt-in the remaining offers are judged against the opted-in file; confirming a heading-only match without approving the opt-in is refused. (UC4.13, UC4.15)
  <!-- ail sdd.from: R64, R67; sdd.decided-by: cyber-agentkit#696 -->
- **R79** (induced) For a section whose destination is the global agent instructions file, the owner is always shown the section's text. (UC4.9)
  <!-- ail sdd.from: R58; sdd.decided-by: cyber-agentkit#696 -->
- **R80** (induced) The owner is told that a file that does not opt in is not changed unless the owner approves its opt-in. (UC4.3, UC4.13)
  <!-- ail sdd.from: R21, R64; sdd.decided-by: cyber-agentkit#696 -->
- **R81** (approved) A non-opted `AGENTS.md` that opens with front matter is offered the opt-in; on the owner's approval `enhance` adds the opt-in key to its front matter and tags the recognised sections as usual. (UC4.20)
  <!-- ail from: cyber-agentkit#696 {Q33, O32} -->
  <!-- ail sdd.decided-by: cyber-agentkit#696 {Q33, O32} -->
- **R82** (induced) A section recognised by its text (K8) and held without an id is tagged in the file where it is held, whatever its destination (K6), by the opt-in offer of that file (R64) whether or not the file has opted in; it is never offered as `missing` or as belonging elsewhere; when both the repository file and the global agent instructions file hold it, the repository file's copy is tagged. Refines R73. (UC4.13, UC4.17)
  <!-- ail sdd.from: R73, R64, enhance; sdd.decided-by: cyber-agentkit#696 -->
- **R83** (induced) A front-matter opt-in adds the opt-in key under the front matter's `metadata` and leaves every other byte of the file alone, only when `metadata` is a block map or is empty. The opt-in is reported as blocked, with the reason, and the file is not changed, when the front matter is not a map or does not parse; when `metadata` is not a map, or is written in flow style, with a quoted key, as an alias, or as a null marker, and the reason says which; or when the opt-in key is already among the parsed keys without a valid opt-in (prose that merely mentions it does not block). Front matter is found and read as the instruction-model parser reads it (instruction-model R35 and R37): an empty front-matter block is accepted and takes the key inside it, so the file opts in through front matter, and a block closed by `...` takes the key before the closer, which is kept. Refines R81 and R70; these blocked cases are the only exceptions to R81's offer. (UC4.20)
  <!-- ail sdd.from: R81, R70, 9ce35bb83; sdd.why: the opt-in key is `ail`; sdd.decided-by: cyber-agentkit#726 {Q55, O105}, cyber-agentkit#696 -->
- **R84** (induced) Before the global agent instructions file's opt-in is offered with a section added, the skill's agent applies the plugin's coverage test (K7) to the owner's files, and a section the owner already covers is not offered. Refines R56 and R63. Checked by eval of the skill, not by a deterministic test. (UC4.9)
  <!-- ail sdd.from: R56, R63, instruction-enhance#K7, enhance; sdd.decided-by: cyber-agentkit#696 -->
- **R85** (induced) A top-level section that `enhance` adds to a file goes before a trailing managed region (instruction-model R40), so the region stays last and the section before it keeps its range. (UC4.5, UC4.13)
  <!-- ail sdd.from: R64, R82, enhance; sdd.decided-by: cyber-agentkit#696 -->
- **R86** (induced) The plan reports each tag and each confirmation at the line of the file as it is, before any opt-in. (UC4.13, UC4.15)
  <!-- ail sdd.from: R64, R67, enhance; sdd.decided-by: cyber-agentkit#696 -->
- **R87** (directed) When `enhance` adds the opt-in marker or an annotation, it writes the tagged forms: `<!-- ail 0.1 -->` before the first heading of a file with no front matter, `metadata.ail` under the front matter of one that has it, and `<!-- ail plugin: ... -->` after a section's heading; it never writes the untagged comment or `metadata.instruction-lang`. (UC4.13, UC4.20)
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q55, O105}, Council 2026-12-28 -->
- **R88** (induced) `enhance` reads a section's annotation on the first non-blank line after its heading, as instruction-model R42 says, so a section in the canonical form of [instruction-format](../../instruction-format/README.md) R5 is accepted, not refused; and when it writes a section's id comment (adopt or add), it writes that canonical form of R5. (UC4.13, UC4.20)
  <!-- ail sdd.from: R87; sdd.why: .agents/spec/instruction-model/README.md R42 reads a heading's annotation on the first non-blank line after it, .agents/spec/instruction-format/README.md R5 writes one blank line between a heading and its annotation and one after it, and enhance refused a section in that form while its adopt and add wrote the id comment with no blank line, so `format --check` failed after each enhance write; sdd.decided-by: cyber-agentkit#660 {Q70, O143}, cyber-agentkit#660 {Q71, O146} -->
- **R89** (induced) When `enhance` adopts a section's id, it writes the id first in the section's annotation, so a tagged comment already there stays read: when the run of comments under the heading already holds an `ail` annotation, the id goes into it as one `ail` comment with `id` first, then `depends`, then the other keys in the order written (instruction-format R1), never as a second comment beside it, except as R92 says; it leaves one blank line between the run and the body. The result passes `instruction format --check`. A write that would leave a tagged comment of the run unread is refused, with the code `not-accepted`, and nothing is written. (UC4.13)
  <!-- ail sdd.from: R88, 7d9da682d; sdd.why: `src/section-enhance/adopt-sections.spec.md` E13 and `src/section-enhance/adopt-sections.unread.test.ts`, `src/instruction-language/heading-annotation-run.spec.md` -->
- **R90** (induced) When `enhance` adds a section, it writes the section's id first in the section's annotation: when the section's own run of comments under its heading already holds an `ail` annotation, the id goes into it as one `ail` comment with `id` first, then `depends`, then the other keys in the order written (instruction-format R1), never as a second comment beside it, except as R92 says; it changes no run of blank lines in the section's body after the annotation run. The result passes `instruction format --check`. (UC4.5)
  <!-- ail sdd.from: R88, 7d9da682d; sdd.why: `src/section-enhance/apply-enhancement.spec.md` E14 and `src/section-enhance/apply-enhancement.test.ts` -->
- **R91** (induced) When `enhance` rewrites a section, it leaves the section's annotation placement as the section had it and the rest in the canonical form of instruction-format R5, so a section that was canonical before stays canonical (a section whose annotation sits directly under the heading with no blank line keeps that): one blank line between the section's annotation and the new text, and one newline at the end of the file, whether or not the offered text opens or closes with blank lines or the section is the last of the file and holds only its annotation (the new text still follows one blank line after the annotation, and the file does not end in two newlines), and it turns several blank lines immediately after the section's annotation into one, while the blank lines before a later section stay as written, so a rewrite of a canonical file passes `instruction format --check`. (UC4)
  <!-- ail sdd.from: R88, instruction-format#R5; sdd.why: `src/section-enhance/apply-enhancement.spec.md` E13; sdd.decided-by: cyber-agentkit#660 -->
- **R92** (induced) When adopt or add merges an id into the `ail` annotations already under a heading, it leaves what `instruction format` would leave, by instruction-format R1 and R27: one `ail` comment holds the id and the keys of every annotation of the run that is the language's, written where the first of them stood (a comment without the tag before it stays before it), and a comment that holds only a tool's prefixed keys stays as written (design D16). When any annotation of the run has text after its `-->`, instruction-format R26 keeps every annotation of the run as written, so enhance does not merge: it writes the id as its own `ail` comment, first in the run, and leaves the rest of the run as written. (UC4.5, UC4.13)
  <!-- ail sdd.from: R89, R90, def0c4c8c, e1ac051d6, instruction-format#R1, instruction-format#R26, instruction-format#R27; sdd.why: `src/instruction-language/heading-annotation-run.spec.md`, `src/section-enhance/apply-enhancement.spec.md` -->
- **R93** (induced) When `enhance` is given section text to add whose own annotation already carries an `id`, it refuses that section with `not-accepted` and writes nothing for it, rather than write a second `id` beside the one it merges in. (UC4.5)
  <!-- ail sdd.from: R92, R90, instruction-format#R5; sdd.why: `src/section-enhance/apply-enhancement.spec.md`; sdd.decided-by: cyber-agentkit#660 -->
- **R94** (induced) A file whose front matter writes a declaration of a short key twice (imports R5) is offered no opt-in and no tagging, and nothing is written to it. The plan and the adoption say that it cannot be read, with the line of the second declaration, and not that it does not opt in. The `enhance` command refuses its whole run on such a file, so it writes to no file. (UC4)
  <!-- ail sdd.from: imports#R5, e233e62a0 -->

## Open questions

None.
