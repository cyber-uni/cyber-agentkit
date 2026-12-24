---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.imports: ../imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-mentions — a mention of a declared id is a reference the check can resolve

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739). Builds toward the syntax tree of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750).

## What

- **G1** (directed) An opted-in file can mark a mention of a declared id, in the same file or another, as a reference. `instruction check` reports a mention that resolves to nothing, without knowing what kind of thing the target is.
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->

Today the language can point at an id only with a `depends` edge or a Markdown link a check compares to those edges. Both mean "this section needs that content". A verdict row that names R4 after R4 is gone has no language form, so nothing reports it.

## Key terms

- **K1** (approved) **mention**: a target with an address, in square brackets, in the text of an opted-in file, such as `[#R4]` or `[spec.md#auth]`. It refers to a declared id and is not a `depends` edge. The check resolves it as it resolves an edge: to one section or entry, or to nothing.
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, and Identifier in [identifier](../identifier/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier -->

## Non-goals

- **N1** (directed) Criteria as a language construct. A mention targets a section or entry id; SDD decides that the id is a criterion.
  <!-- ail sdd.decided-by: cyber-agentkit#731, cyber-agentkit#739 -->
- **N2** (approved) A mention of a whole file. A target with no address is a dependency or a link.
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->
- **N3** (induced) Changing `depends`. An edge still means the source needs the target's content.
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that checks an opted-in file | Report a mention whose id is gone |
| A2 | A2 author of a ledger or spec (never invokes) | Mark a mention of an id without declaring a dependency |

## Use cases

### **UC1** (directed) — A mention of a removed id is reported (A1, A2)
<!-- ail -->

- **Trigger:** an author marks a mention of an id, such as a verdict row for `R4`, and that id is later gone.
- **Entry points:** library call, primary; `instruction check` reports.
- **Inputs:** the opted-in file, and any other opted-in file the mention names.
- **Success:** the check reports the mention as resolving to nothing.
- **Extensions:**
  - **UC1.1** (directed) A mention of a section or entry that still exists resolves.
    <!-- ail -->
  - **UC1.2** (directed) A mention into another opted-in file (`path#address`) is checked the same way as one inside the file.
    <!-- ail -->

### **UC2** (assumed) — A mention is not a dependency (A2)
<!-- ail -->

- **Trigger:** an author refers to an id in prose or a table without needing that content for an eval hash.
- **Entry points:** the author writes the file.
- **Inputs:** the mention.
- **Success:** the mention is not a `depends` edge.
- **Extensions:** none, R3 holds for every mention.

### **UC3** (approved) — A mention follows the id it names (A2)
<!-- ail -->

- **Trigger:** an author renames, moves, splits, merges, or deletes a declaration that mentions name.
- **Entry points:** the `instruction` commands, and their library calls.
- **Inputs:** the file that declares the id, and each other file the author names.
- **Success:** each mention in those files names the same declaration afterwards.
- **Extensions:**
  - **UC3.1** (approved) The declaration is deleted while a mention of it is left. Nothing is written, and the author is told where the mention is.
    <!-- ail -->
  - **UC3.2** (approved) A mention names a section that is split. The author chooses the part it means, as for an edge.
    <!-- ail -->

## Criteria

**Resolution** (UC1)

- **R1** (directed) A mention names a section or entry by address (instruction-model K9, K13). When it matches none, the model reports it unresolved, and `instruction check` reports that. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->
- **R2** (directed) A mention into another opted-in file is resolved against that file's declared ids. A mention into a file that did not opt in is unresolved. (UC1.2)
  <!-- ail sdd.from: instruction-model#R6; sdd.decided-by: cyber-agentkit#739 -->
- **R3** (approved) A mention is not a `depends` edge, and what it names does not count toward an eval case's input hash. (UC2)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->
- **R4** (approved) A mention is read in a paragraph, a list item, and a table cell. A heading, a code block, inline code, a comment, and a Markdown link hold none. (UC1, UC2)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->
- **R5** (induced) Text that is written as a mention and that Markdown reads as a link or a link definition gets a warning that says so. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#739 -->

**Change** (UC3)

- **R6** (approved) A trace of a declaration lists each mention of it, in the file and in each named other file, and tells it from an edge. (UC3)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **R7** (approved) A delete is refused while a mention of the declaration is left in the file or in a named other file. (UC3.1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **R8** (approved) A rename, a move, a split, and a merge rewrite each mention wherever they rewrite an edge, and stop where they stop for an edge. (UC3, UC3.2)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **R9** (approved) The syntax tree holds each mention on the paragraph it sits in, and the model holds its source range. (UC3)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **R10** (induced) Opting a file in proposes no mention, and formatting a file leaves each one as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#739, cyber-agentkit#703 -->
- **R11** (induced) A mention through a short key for a URL names a part of that page. No declared id stands for it, so it is not resolved, and the check reports nothing for it, as [imports](../imports/spec.md) R7 says. (UC1)
  <!-- ail sdd.from: R1, imports#R7 -->

## Open questions

None.

## References

- Issue [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Follow-on [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750).
- [instruction-model](../README.md), [identifier](../identifier/README.md), [instruction-check](../../instruction-check/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md).
- SDD ledger orphan: [cyber-sdd#296](https://github.com/cyberuni/cyber-sdd/issues/296).
