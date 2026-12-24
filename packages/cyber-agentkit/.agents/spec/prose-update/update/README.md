---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.prose-update-skill: ../../../../skills/prose-update/SKILL.md
---

# update — a calling skill gets the recommended updated prose for text the owner may have edited

Part of [prose-update](../README.md); its terms (K1 to K10) and actors apply here.

## Use cases

### **UC5** (induced) — Recommend updated prose (A2.1, A2.2, A3.1, A3.2)

<!-- ail sdd.from: prose-update-skill -->

- **Trigger:** a skill writes prose the owner may have edited, and a newer wording is available.
- **Entry points:** Skill: `/prose-update` (the way to reuse this capability).
- **Inputs:** the offered prose, the found prose, the historic prose(s), as text (R17).
- **Success:** recommended prose (K8), the outcome of UC1 for each part, and for each sentence whether it was kept, taken,
  or decided.
- **Extensions:**
  - **UC5.1** (assumed) Outcome `up-to-date` or `owners`: the recommended prose is the found prose, unchanged.
    <!-- ail -->
  - **UC5.2** (assumed) Outcome `conflict` or `undetermined`: the skill resolves it by reading intent and marks the sentences it
    decided, or gives no recommendation for that part and says what the owner must choose.
    <!-- ail -->
  - **UC5.3** (assumed) The offered wording is empty: refused (R33).
    <!-- ail -->

### **UC1** (induced) — Get the mechanical facts and the merged text (A2.3, A1.2)

<!-- ail sdd.from: prose-update-skill -->

- **Trigger:** a skill's script, or a program using the library, needs the outcome for each part without judgment, or
  an author wants to know whether a revision was an append.
- **Entry points:** Script: the `prose-update` skill's script. Code: `classify`.
- **Inputs:** the found text, the offered wording, the history (as text).
- **Success:** one outcome per part (R1) with the facts it rests on, and the merged text where the outcome is `update`.
- **Extensions:**
  - **UC1.1** (assumed) The history is empty: `undetermined`, reason `no-history`.
    <!-- ail -->
  - **UC1.2** (assumed) The found text or a part is empty: `undetermined`, reason `empty-section`.
    <!-- ail -->
  - **UC1.3** (assumed) Two retired wordings share the most and the found text lacks as many sentences of each: `undetermined`,
    reason `tied-base`.
    <!-- ail -->
  - **UC1.4** (assumed) No retired wording shares a sentence with the found text, and a part shares sentences with the offered wording
    without being up to date: `undetermined`, reason `no-base`.
    <!-- ail -->
  - **UC1.5** (assumed) The offered wording is empty: refused (R33).
    <!-- ail -->
  - **UC1.6** (assumed) The edits collide: `conflict`, carrying the colliding sentences.
    <!-- ail -->

## Criteria

**Outcomes** (UC1)

- **R1** (assumed) `classify` returns, for each part, exactly one outcome of `up-to-date`, `update`, `conflict`, `owners`,
  `undetermined`. A part on one side only gets its outcome from R22 or R23.
  <!-- ail -->
- **R2** (assumed) `up-to-date`: the found part holds every sentence of the offered part, in order, and no sentence found only in a
  retired wording; or the part is one the owner deleted (R22). Sentences the owner added around or between them do not
  change this.
  <!-- ail -->
- **R3** (assumed) `owners`: the found part shares no sentence with the base or the offered wording. Nothing is offered.
  <!-- ail -->
- **R4** (assumed) The base is the retired wording with the largest shared count (K10) with the whole found text, at least 1. Among
  wordings with equal largest counts, the one with the fewest sentences the found text lacks is the base, so a found
  text that matches an older wording is not tied with a newer one that only adds sentences. Wordings still equal give
  `undetermined` with reason `tied-base`, naming them, for every part.
  <!-- ail -->
- **R10** (assumed) Every outcome except `owners` and `up-to-date` reports the base (when it has one), the shared count, the base's
  sentence count, and the revision kind (K6).
  <!-- ail -->

**Update** (UC1)

- **R6** (assumed) `update`: a found part equal to its base part sentence for sentence takes the offered part with no owner
  sentences. Otherwise base, found part and offered part merge three-way at sentence level with no collision. A collision is two
  changes touching the same base sentence, two changes with no unchanged base sentence between them, or two insertions in
  the same gap; two identical changes are one change and do not collide. The result keeps every owner sentence and takes every sentence the offered part changed or added.
  <!-- ail -->
- **R8** (assumed) When the revision is an append revision, the new sentences go immediately after the found sentence that is the
  base's last sentence; when the owner replaced it, after the last sentence of the run of found sentences between the
  nearest shared sentences on either side of it; when the owner deleted it, after the nearest earlier shared sentence; if
  there is none, at the end of the part. Owner sentences already after that point stay after the new ones. An append revision
  never gives `conflict`.
  <!-- ail -->
- **R9** (assumed) `conflict` (rewrites only) carries each collision as base, found and offered sentences. Nothing is merged in a
  conflicting collision, and the non-colliding sentences of the part are returned as merged.
  <!-- ail -->
- **R30** (assumed) For `up-to-date` and `owners`, the returned text is the found text unchanged; for `update` it is the merged text.
  <!-- ail -->

**Several sections** (UC1)

- **R21** (assumed) Text is divided into parts (K9) and each part is classified and merged by R1–R9. Parts are matched across the
  base, the found text, and the offered wording by heading path.
  <!-- ail -->
- **R22** (assumed) A part only in the offered wording is added (outcome `update`) after the nearest preceding part the found text
  holds, or first if none; a part only in the found text is the owner's and stays (outcome `owners`); a part in the base and the offered wording but absent from the
  found text stays absent (outcome `up-to-date`) unless the offered part differs from the base's, which is a `conflict`.
  <!-- ail -->
- **R23** (assumed) A part in the base and the found text but absent from the offered wording is removed if the found part equals the
  base's; otherwise it is a `conflict`.
  <!-- ail -->
- **R24** (assumed) The base is chosen once for the whole found text by R4; parts are then aligned within it. The document's outcome is
  the first that any part has, in the order `conflict`, `undetermined`, `update`, `owners`, `up-to-date`.
  <!-- ail -->
- **R31** (assumed) When R4 finds no base, a found part that shares sentences with the offered wording and is not `up-to-date` is
  `undetermined` with reason `no-base`, and one that shares none is `owners`. (UC1.4)
  <!-- ail -->
- **R33** (assumed) An empty offered wording is refused with an error; nothing is classified. (UC1.5)
  <!-- ail -->
- **R32** (assumed) When one heading path occurs more than once in a text, its occurrences are matched across texts by their order; an
  occurrence without a match is an added or removed part.
  <!-- ail -->
- **R25** (assumed) A heading renamed by either side is a removed part and an added part; no outcome depends on guessing a rename.
  <!-- ail -->

**Script and skill inputs** (UC1, UC5)

- **R26** (assumed) The skill script prints, for each part: path, outcome, reason when `undetermined`, base, shared count and the base's sentence count,
  revision kind, the text for `up-to-date`, `owners` and `update`, and the collisions for `conflict`. It uses the same
  `--format` option as the reference and asset commands.
  <!-- ail -->
- **R17** (assumed) The `prose-update` skill takes exactly three inputs, as text: offered prose, found prose, and historic prose(s), which
  is either a history text (parsed by R11) or one or more retired wordings. It reads no file the caller did not name.
  <!-- ail -->

**Skill behavior** (UC5; judged by an agent scenario, because no deterministic test reaches it)

- **R18** (assumed) For outcomes `up-to-date`, `owners` and `update`, the recommended prose is the library's text, with no sentence
  marked `decided`.
  <!-- ail -->
- **R19** (assumed) Every sentence of the recommended prose that is not from the found text, the offered wording, or an owner sentence
  is marked `decided` with the reason.
  <!-- ail -->
- **R20** (assumed) No owner sentence is dropped from the recommended prose unless it is marked `decided` with the reason.
  <!-- ail -->
- **R28** (assumed) The skill raises a question for the owner only for a part whose outcome is `conflict` or `undetermined`, or whose
  recommended prose carries a `decided` sentence.
  <!-- ail -->
- **R29** (assumed) For a part it does not recommend, the skill names the part and the choice the owner must make.
  <!-- ail -->

## Open questions

None.
