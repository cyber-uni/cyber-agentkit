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
- **Inputs:** the `AGENTS.md`, the global agent instructions file, and each plugin's section text and history from its declared location (K5).
- **Success:** each plugin section of the file comes back with its verdict (K3).
- **Extensions:**
  - UC3.1 (induced, .agents/spec/instruction-model/README.md UC1.1) The file does not opt in: no model, so no verdicts, and the answer says so.
  - UC3.2 (induced, .agents/spec/instruction-model/README.md UC6.4; rewritten 2026-12-15, cyber-agentkit#690 "Oracle F2": a namespaced address cannot be ambiguous, so the cases left are the two the model reports and the judge dropped) A plugin section the file holds twice, or holds where the model does not accept a plugin section (under the owner's own section, or in a file the profile does not select): no verdict for it, and the answer reports it apart from the verdicts, naming which case. It is not judged `missing`, and no copy is dropped without a word.
  - UC3.3 (approved, the Council 2026-12-14, Q1: "`missing`: a plugin section the file does not hold. `enhance` offers it as an addition."; .agents/spec/instruction-model/README.md UC6.2) A plugin's section the file does not hold: instruction-model finds no section at its address, and its verdict is `missing`.

## Criteria

**Verdicts** (UC3)

- R10 (approved, the Council 2026-12-14, cyber-agentkit#505 comment "a present section can be judged against that history") A present plugin section is judged against the history kept under its history key. (UC3)
- R11 (approved, the Council 2026-12-14, cyber-agentkit#505 answer 4: "Both return each section's verdict"; the six verdicts revised by the Council 2026-12-14, Q1: "use doctor's names for the six verdicts") The library function and the subcommand each return, for every plugin section, one verdict of K3. (UC3)
- R12 (induced, the Council's proposal "The verdicts ... map to `prose-update`'s classes"; .agents/spec/prose-update/update/README.md R1; re-derived for the six verdicts of the Council 2026-12-14, Q1; revised 2026-12-15 for K3 as the Council changed it, cyber-agentkit#691 Q18: a section with no history has no retired wording, so the current wording alone stands as its history and `undetermined` no longer comes from missing history; revised again 2026-12-15, cyber-agentkit#690 second Oracle G1 — with no base, `prose-update` reports `update` for a section the owner wrote entirely themselves, which would read `edited` and contradict K3 `owner's own`) A present plugin section whose found text has sentences, none of them a sentence of the current wording or of any retired wording, is `owner's own`, decided before the class is read. Otherwise its verdict follows `prose-update`'s class: `up-to-date` is `current`; `update` from a found part equal to its base is `outdated`; `update` with owner sentences, and `conflict`, are `edited`; `owners` is `owner's own`; `undetermined` is `can't tell`. When the history holds no retired wording, the current wording stands as its only entry. A plugin section the file does not hold is `missing`, which instruction-model finding no section at its address gives. (UC3, UC3.3)
- R13 (induced, .agents/spec/instruction-model/README.md R17) A plugin section is found by its id, so its verdict is the same after the owner rewords its heading. (UC3)
- R36 (induced, R13; R31; R34; revised 2026-12-17 by the code of commit 2ab455252, evidence: .agents/spec/instruction-enhance/amend/README.md R88 and .agents/spec/instruction-model/README.md R42 read a heading's annotation on the first non-blank line after it, and the judge's found text left out an id comment only when no blank line stood before it, so a section in the canonical form of .agents/spec/instruction-format/README.md R5 compared unequal to its own wording; revised 2026-12-17 by the shared reader of commit f209ed88b and the code of commit 7d9da682d, evidence — `src/instruction-language/heading-annotation-run.spec.md` and `src/section-judge/judge-sections.spec.md` E21, and their tests — a comment without the tag inside a run that holds an annotation, or right under the heading, stays with the heading, and a section with one is judged as the same section without it; revised 2026-12-15, cyber-agentkit#690 "Oracle F1" — R34 lets a section body hold deeper subsections, so leaving them all out would break a wording that has some; the earlier citation of G3 and G4 named goals this spec does not have) The comparison of a present section with a wording leaves out the heading line and the section's annotation comments, on the first non-blank line after the heading and the comments of the run that holds it (instruction-model R42, R61), and uses the section's own text together with its subsections that declare no id; a subsection that declares its own id is left out. A comment without the tag stands with the heading and is left out of the compared text when it is in a run of comments that holds an annotation, or stands right under the heading; a comment without the tag after a blank line, with no annotation after it, is section text and is compared with it. (UC3)
- R14 (induced, UC3.1, UC3.2; revised 2026-12-15, cyber-agentkit#690 "Oracle F2" and code-controller: the ambiguous address cannot occur for a plugin section, while a duplicated or misplaced one went unreported) A file that does not opt in, a plugin section the file holds twice, and a plugin section the file holds where a plugin section is not accepted are each reported, told apart from each verdict and from one another. A section so reported is not `missing`. (UC3.1, UC3.2)
- R50 (approved, the Council 2026-12-15, cyber-agentkit#691 Q24: "It is judged with the same six verdicts") A plugin section in the global agent instructions file is judged with the same six verdicts (K3) as one in the repository's `AGENTS.md`. (UC3)
- R15 (induced, .agents/spec/glossary.md, "doctor": examines and changes nothing) Judging changes no file. (UC3)

## Open questions

None.
