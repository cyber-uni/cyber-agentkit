---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-mentions — a mention of a declared id is a reference the check can resolve

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739). Builds toward the syntax tree of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750).

## What

- **G1** (directed) An opted-in file can mark a mention of a declared id, in the same file or another, as a reference. `instruction check` reports a mention that resolves to nothing, without knowing what kind of thing the target is.
  <!-- ail sdd.from: #739 -->

Today the language can point at an id only with a `depends` edge or a Markdown link a check compares to those edges. Both mean "this section needs that content". A verdict row that names R4 after R4 is gone has no language form, so nothing reports it.

## Non-goals

- **N1** (directed) Criteria as a language construct. A mention targets a section or entry id; SDD decides that the id is a criterion.
  <!-- ail sdd.from: #731, #739 -->
- **N2** (induced) Implementing the syntax tree, rename, or delete operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). This spec only says what a mention is and when it resolves.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) Changing `depends`. An edge still means the source needs the target's content.
  <!-- ail sdd.from: #739 -->

## Key terms

- **K1** (proposed) **mention**: a marked use of a declared id that is not a `depends` edge. The check resolves it the same way it resolves an edge address: to one section or entry, or to nothing.
  <!-- ail sdd.from: #739 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, and Identifier in [identifier](../identifier/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that checks an opted-in file | Report a mention whose id is gone |
| A2 | A2 author of a ledger or spec (never invokes) | Mark a mention of an id without declaring a dependency |

## Use cases

### **UC1** (directed) — A mention of a removed id is reported (A1, A2)

- **Trigger:** an author marks a mention of an id, such as a verdict row for `R4`, and that id is later gone.
- **Entry points:** library call, primary; `instruction check` reports.
- **Inputs:** the opted-in file, and any other opted-in file the mention names.
- **Success:** the check reports the mention as resolving to nothing.
- **Extensions:**
  - **UC1.1** (directed) A mention of a section or entry that still exists resolves.
  - **UC1.2** (directed) A mention into another opted-in file (`path#address`) is checked the same way as one inside the file.

### **UC2** (induced) — A mention is not a dependency (A2)

- **Trigger:** an author refers to an id in prose or a table without needing that content for an eval hash.
- **Entry points:** the author writes the file.
- **Inputs:** the mention.
- **Success:** the mention is not a `depends` edge.
- **Extensions:** none until Q2 is settled; hashing of mentions is Q2.

## Criteria

**Resolution** (UC1)

- **R1** (directed) A mention names a section or entry by address (instruction-model K9, K13). When it matches none, the model reports it unresolved, and `instruction check` reports that. (UC1)
  <!-- ail sdd.from: #739 -->
- **R2** (directed) A mention into another opted-in file is resolved against that file's declared ids. A mention into a file that did not opt in is unresolved. (UC1.2)
  <!-- ail sdd.from: #739, instruction-model R6 -->
- **R3** (induced) A mention is not a `depends` edge. (UC2)
  <!-- ail sdd.from: #739 -->

## Open questions

- **Q1** (directed, #739) What surface form marks a mention (prose, table cell, list item, a new annotation key, a Markdown link)? Recommendation: do not invent a second comment form; prefer a marked Identifier in the text the parser already reads, once [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) has a tree.
- **Q2** (directed, #739) Does a mention count toward an eval case's input hash? Recommendation: no; hashing stays `depends` until a later issue.
- **Q3** (directed, #739) Where a mention may appear. Recommendation: list item, table cell, and paragraph; not fenced code.
- **Q4** (induced) Whether a mention may target a file with no `#address`. Recommendation: no; a file target is an edge, not a mention.

This spec is not ready until Q1 to Q3 are answered.

## References

- Issue [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Follow-on [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750).
- [instruction-model](../README.md), [identifier](../identifier/README.md), [instruction-check](../../instruction-check/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md).
- SDD ledger orphan: [cyber-sdd#296](https://github.com/cyberuni/cyber-sdd/issues/296).
