---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.instruction-compare: ../../../src/instruction-design/instruction-compare.ts
  ail.imports.instruction-model: ../instruction-model/README.md
  ail.imports.wording: ../../../src/instruction-design/wording.ts
---

# instruction-compare — an author names a wording of an instruction by a section id, so a comparison survives a reworded heading

Reads the model of [instruction-model](../instruction-model/README.md); the way to find a section by address is the one `instruction find` of [instruction-check](../instruction-check/README.md) UC2 uses. Issue [#669](https://github.com/cyber-uni/cyber-agentkit/issues/669). The Council gave this capability its own node (P-b: Q19 O20, Q23 O29).

## What

- **G1** (approved) Purpose: an author compares two wordings of an always-loaded instruction by running the same outcome cases with each wording, several runs per case, and saving each criterion's pass rate per wording and the winner. **This node specifies only how a wording is named.** The rest of compare (the cases, the runs, the threshold, the winner) is not yet specified here.
  <!-- ail from: Council 2026-12-14 Q24 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 Q24 -->

Today a wording is a whole file or `<file>#<heading>`. A heading is how a section is rendered, not its identity: when it is reworded, the name no longer finds the section, and the cases and results saved under it no longer belong to it.

This capability lets the author name a section of an opted-in file by its id, so the comparison, its cases, and its results stay with the section when the heading is reworded.

## Non-goals

- **N1** (approved) The cases, the runs per case, the threshold, the winner, and reusing a measured result. They are not specified here yet.
  <!-- ail from: Council 2026-12-14 Q24 -->
  <!-- ail sdd.from: G1; sdd.decided-by: Council 2026-12-14 Q24 -->

## Key terms

Shared terms: [glossary](../glossary.md); opted in, section id, id path, and address are [instruction-model](../instruction-model/README.md) K2, K4, K8, and K9.

- **K1** (approved) **wording**: the text of an instruction that a comparison runs: a whole file, or one section of a file.
  <!-- ail from: Council 2026-12-14 Q24 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 Q24 -->
- **K2** (approved) **name**: what the author gives to say which wording: a file path, or a file path, `#`, and a part after it.
  <!-- ail from: Council 2026-12-14 Q24 -->
  <!-- ail sdd.decided-by: Council 2026-12-14 Q24 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 instruction author | Name a wording by a section id, so the comparison survives a reworded heading |
| A1.2 | A1 | Keep the same cases and results for a section whose heading is reworded |

Actors are assumed: the Council named the change, not the actors.

## Use cases

### **UC1** (induced) — Name a wording (A1.1)

<!-- ail sdd.from: instruction-compare -->

- **Trigger:** an author names a wording to compare.
- **Entry points:** command `instruction compare`, primary; each wording is a name (K2).
- **Inputs:** the name.
- **Success:** the wording is the whole file, or the section the name picks out, and the comparison runs on its text.
- **Extensions:**
  - **UC1.1** (approved) The file opts in and the part after `#` is a section address: the wording is that section.
    <!-- ail from: Council P-a -->
    <!-- ail -->
  - **UC1.2** (approved) The file opts in, the part after `#` matches no address but matches a heading: the wording is the section of that heading.
    <!-- ail from: Council P-c -->
    <!-- ail -->
  - **UC1.3** (approved) The address matches sections under different parents: naming fails and lists the full id path of each match.
    <!-- ail from: Council P-d -->
    <!-- ail -->
  - **UC1.4** (assumed) The name is itself an existing file: the wording is that whole file, even when its path holds `#`.
    <!-- ail -->
  - **UC1.5** (assumed) The file does not opt in: the part after `#` is looked up as a heading, by its text or its GitHub anchor, ignoring case, as today.
    <!-- ail -->
  - **UC1.6** (assumed) Nothing matches the part after `#`, as an address or a heading: naming fails and says no section was found, told apart from an ambiguous address.
    <!-- ail -->

### **UC2** (induced) — Keep cases and results with the section (A1.2)

<!-- ail sdd.from: instruction-compare -->

- **Trigger:** an author compares a wording and the cases and results are kept for it.
- **Entry points:** command `instruction compare`, primary.
- **Inputs:** the name, and no cases file named.
- **Success:** the default cases file and the saved results belong to the wording, and are found again for it.
- **Extensions:**
  - **UC2.1** (approved) The wording is named by heading: the cases and results go under the heading anchor, as today.
    <!-- ail from: Council P-e -->
    <!-- ail -->
  - **UC2.2** (assumed) A top-level id and a heading anchor on another section give the same name: the two wordings share one cases file and one results folder. This is accepted and documented, not prevented.
    <!-- ail -->
  - **UC2.3** (assumed) An existing comparison is switched from its heading name to its id: the earlier cases and results stay under the heading anchor, and the id path starts with none.
    <!-- ail -->
  - **UC2.4** (induced) The author gives an explicit name for the comparison (the `--name` option): that name is used in place of the default name taken from the id path or the heading.
    <!-- ail sdd.from: instruction-compare -->

## Criteria

**Naming** (UC1)

- **R1** (approved) In an opted-in file, a name with `#` and a section id gives the section that declares the id as the wording, and the same name gives the same section after its heading is reworded. (UC1.1)
  <!-- ail from: Council P-a -->
  <!-- ail -->
- **R2** (approved) In an opted-in file the part after `#` is first matched as an address (an id, a full id path, or a trailing part of one); only when it matches no address and matches a heading is the heading's section the wording, and when it matches both, the address's section is. (UC1.1, UC1.2)
  <!-- ail from: Council P-c -->
  <!-- ail -->
- **R3** (approved) An address that matches sections under different parents fails naming, lists the full id path of each match, and gives no wording, the same as `instruction find` does. (UC1.3)
  <!-- ail from: Council P-d -->
  <!-- ail -->
- **R4** (assumed) A name that is itself an existing file gives that whole file as the wording, and a path holding `#` still works. (UC1.4)
  <!-- ail -->
- **R5** (assumed) In a file that does not opt in, the part after `#` is looked up as a heading, by its text or its GitHub anchor, ignoring case, as before. (UC1.5)
  <!-- ail -->
- **R6** (assumed) A wording named by id is the section and every subsection under it. (UC1.1)
  <!-- ail sdd.from: instruction-model#R12 -->
- **R7** (assumed) A name that matches nothing fails naming and says so, told apart from an ambiguous address. (UC1.6)
  <!-- ail -->
- **R10** (induced) A section named by id gives the same wording text as the same section named by heading, so one section has the same text, and the same hash, under either name. (UC1.1, UC1.2)
  <!-- ail sdd.from: wording; sdd.serves: R6, R8 -->

**Cases and results** (UC2)

- **R8** (approved) When a wording is named by id, the default cases file and the saved results go under the section's full id path as nested folders (for example `commits/refs.yaml` and `results/commits/refs/`), so the place is unique within the file and a reworded heading keeps the same cases and results. When the section's id carries a namespace (instruction-model K10), the folder name holds the bare id and the namespace becomes a top folder `@<plugin>` ahead of the path (for example `cases/@buddy-agent-harness/delegation.yaml` and `results/@buddy-agent-harness/delegation/`), so no folder name holds a `:`, and the place never collides with a section of the owner named after the plugin. (UC2)
  <!-- ail from: Council 2026-12-14 {Q25, O31} -->
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q25, O31} -->
- **R9** (approved) A wording named by heading keeps its cases and results under the heading anchor. (UC2.1)
  <!-- ail from: Council P-e -->
  <!-- ail -->

## Open questions

None.

## References

- [instruction-model](../instruction-model/README.md): the model, section ids, and addresses (G2, K8, K9, UC6, R16 to R19, R24, R25).
- [instruction-check](../instruction-check/README.md): the find command (R7 to R9, UC2.1 to UC2.3) whose answers naming mirrors.
- Issue [#669](https://github.com/cyber-uni/cyber-agentkit/issues/669), and the Council's words (P-a to P-e; Q19 O20, Q20 O23, Q21 O25, Q22 O27, Q23 O29).
- Research: skipped, the design document of epic #654 holds the prior art; this adds a way to name a wording over the existing compare.
