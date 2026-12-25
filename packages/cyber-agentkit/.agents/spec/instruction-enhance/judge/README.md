---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-enhance: ../README.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.update: ../../prose-update/update/README.md
  ail.imports.heading-annotation-run: ../../../../src/instruction-language/heading-annotation-run.spec.md
  ail.imports.judge-sections: ../../../../src/section-judge/judge-sections.spec.md
  ail.imports.glossary: ../../glossary.md
  ail.imports.imports: ../../instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# judge — a check or doctor learns what each plugin section in a user's AGENTS.md is, against its history

Part of [instruction-enhance](../README.md); its terms (K1 to K5) and actors apply here. IDs are shared across the
parent and its children.

## Use cases

### **UC3** (induced) — Judge each plugin section (A3.1, A2.1)

<!-- ail sdd.from: judge-sections -->

- **Trigger:** a check, `doctor`, or `enhance` asks for the verdict of each plugin section in an `AGENTS.md`.
- **UC3.20** (approved) **Entry points:** library function, and command subcommand; `enhance` and `doctor` use the library function.
  <!-- ail from: Council 2026-12-14 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 -->
- **Inputs:** the `AGENTS.md`, the global agent instructions file, and each plugin's section text and history from its declared location (K5).
- **Success:** each plugin section of the file comes back with its verdict (K3).
- **Extensions:**
  - **UC3.1** (induced) The file does not opt in: no model, so no verdicts, and the answer says so.
    <!-- ail sdd.from: instruction-model#UC1.1 -->
  - **UC3.2** (induced) A plugin section the file holds twice, or holds where the model does not accept a plugin section (under the owner's own section, or in a file the profile does not select): no verdict for it, and the answer reports it apart from the verdicts, naming which case. It is not judged `missing`, and no copy is dropped without a word.
    <!-- ail sdd.from: instruction-model#UC6.4; sdd.why: a namespaced address cannot be ambiguous, so the cases left are the two the model reports and the judge dropped; sdd.decided-by: cyber-agentkit#690 -->
  - **UC3.3** (approved) A plugin's section the file does not hold: instruction-model finds no section at its address, and its verdict is `missing`.
    <!-- ail from: Council 2026-12-14 Q1 -->
    <!-- ail sdd.from: instruction-model#UC6.2; sdd.decided-by: Council 2026-12-14 Q1 -->

## Criteria

**Verdicts** (UC3)

- **R10** (approved) A present plugin section is judged against the history kept under its history key. (UC3)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505 -->
- **R11** (approved) The library function and the subcommand each return, for every plugin section, one verdict of K3. (UC3)
  <!-- ail from: Council 2026-12-14, cyber-agentkit#505, Council 2026-12-14 Q1 -->
  <!-- ail sdd.decided-by: Council 2026-12-14, cyber-agentkit#505, Council 2026-12-14 Q1 -->
- **R12** (induced) A present plugin section whose found text has sentences, none of them a sentence of the current wording or of any retired wording, is `owner's own`, decided before the class is read. Otherwise its verdict follows `prose-update`'s class: `up-to-date` is `current`; `update` from a found part equal to its base is `outdated`; `update` with owner sentences, and `conflict`, are `edited`; `owners` is `owner's own`; `undetermined` is `can't tell`. When the history holds no retired wording, the current wording stands as its only entry. A plugin section the file does not hold is `missing`, which instruction-model finding no section at its address gives. (UC3, UC3.3)
  <!-- ail sdd.from: instruction-enhance#K3, update#R1; sdd.why: a section with no history has no retired wording, so the current wording alone stands as its history and `undetermined` no longer comes from missing history; sdd.decided-by: cyber-agentkit#691 Q18, Council 2026-12-14 Q1 -->
- **R13** (induced) A plugin section is found by its id, so its verdict is the same after the owner rewords its heading. (UC3)
  <!-- ail sdd.from: instruction-model#R17 -->
- **R36** (induced) The comparison of a present section with a wording leaves out the heading line and the section's annotation comments, on the first non-blank line after the heading and the comments of the run that holds it (instruction-model R42, R61), and uses the section's own text together with its subsections that declare no id; a subsection that declares its own id is left out. A comment without the tag stands with the heading and is left out of the compared text when it is in a run of comments that holds an annotation, or stands right under the heading; a comment without the tag after a blank line, with no annotation after it, is section text and is compared with it. (UC3)
  <!-- ail sdd.from: R13, instruction-enhance#R31, instruction-enhance#R34, 2ab455252, f209ed88b, 7d9da682d, heading-annotation-run, judge-sections#E21; sdd.why: .agents/spec/instruction-enhance/amend/README.md R88 and .agents/spec/instruction-model/README.md R42 read a heading's annotation on the first non-blank line after it, and the judge's found text left out an id comment only when no blank line stood before it, so a section in the canonical form of .agents/spec/instruction-format/README.md R5 compared unequal to its own wording -->
- **R14** (induced) A file that does not opt in, a plugin section the file holds twice, and a plugin section the file holds where a plugin section is not accepted are each reported, told apart from each verdict and from one another. A section so reported is not `missing`. (UC3.1, UC3.2)
  <!-- ail sdd.from: UC3.1, UC3.2; sdd.why: the ambiguous address cannot occur for a plugin section, while a duplicated or misplaced one went unreported; sdd.decided-by: cyber-agentkit#690 -->
- **R50** (approved) A plugin section in the global agent instructions file is judged with the same six verdicts (K3) as one in the repository's `AGENTS.md`. (UC3)
  <!-- ail from: cyber-agentkit#691 Q24 -->
  <!-- ail sdd.decided-by: cyber-agentkit#691 Q24 -->
- **R15** (induced) Judging changes no file. (UC3)
  <!-- ail sdd.from: glossary; sdd.why: examines and changes nothing -->
- **R51** (induced) A file whose front matter writes a declaration of a short key twice (imports R5) is reported as one that cannot be read, with the line of the second declaration, and told apart from a file that does not opt in. It gets no verdict, and no plugin section of it is `missing`. (UC3)
  <!-- ail sdd.from: imports#R5, e233e62a0 -->

## Open questions

None.
