---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-delete — deleting a declared id removes that declaration and leaves every other character as written

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool deletes a declared id in an opted-in file, leaving every other character of the file as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

Today deleting an id is a text search. The same characters in prose or in a fenced code block change too, and a `depends` edge that still names the old id is easy to miss.

## Key terms

- **K1** (induced) **delete**: remove a declared id from its declaration so that address no longer names a section or an entry, leaving the rest of that section or entry as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier, trace -->

## Non-goals

- **N1** (directed) Mentions. A mention of the id counts for the delete. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Rename, move, and split. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) are other slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [delete-across-files](../delete-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N5** (induced) Removing the whole section or entry. This slice unassigns the id and leaves the heading or the list item.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Delete a declared id so that address no longer names a declaration |
| A2 | A2 instruction file author (never invokes) | Have the rest of the file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool deletes a declared id in one file (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to delete an address.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, and the address of the declaration; and each cited key the caller names.
- **Success:** that declaration no longer holds the id, and every other character is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.3** (assumed) A same-file `depends` edge that still names the declaration is not rewritten, and the file is left as it was.
    <!-- ail -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** the file holds the old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and address as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Deleting a uniquely named declaration leaves that declaration without the id, so the address no longer names a section or an entry. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R2** (directed) Every character outside the rewritten declaration is unchanged. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R3** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R4** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R5** (induced) When a same-file `depends` edge still names the declaration, the file is not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R7** (approved) When the removed `id` was the only key of its annotation, the comment is removed, not left as an empty tagged comment. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->

**Look-alikes** (UC2)

- **R6** (induced) Characters that match the old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R8** (induced) An edge or a mention whose address goes through the deleted id, such as `#a/b` for `a`, counts as naming it. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R9** (approved) A delete counts each cited use of the declaration ([trace](../trace/README.md) K3), one that goes through its id included, as a use that still names it. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R10** (assumed) A delete is refused while a cited use that names the declaration or goes through its id is left, with the same code as for an edge. The refusal names the key, and nothing is written. (UC1)
  <!-- ail -->

## Open questions

- Q5: R9 says only that a cited use counts, and R10 says the outcome. May R9 be folded into R10? Recommended: yes, with no change of behavior.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
