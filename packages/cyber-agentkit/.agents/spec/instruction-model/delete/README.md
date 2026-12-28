---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-delete — deleting a declared id, alone or with its text, leaves the rest of the file as written

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool deletes a declared id in an opted-in file, leaving every other character of the file as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **G2** (directed) A tool removes a declared entry or section completely, its words included, only when nothing outside what goes still names an id in it.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

Today deleting an id is a text search. The same characters in prose or in a fenced code block change too, and a `depends` edge that still names the old id is easy to miss.

## Key terms

- **K1** (induced) **delete**: remove a declared id from its declaration so that address no longer names a section or an entry, leaving the rest of that section or entry as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K5, K9, K12, K13, K16, Identifier in [identifier](../identifier/README.md), and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#{K4, K5, K16}, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier, trace -->
- **K3** (induced) **removal with text**: taking out the whole section or entry an address names, its words included, where a delete takes out its id alone.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **K4** (induced) **removed text**: for an entry, its paragraph or list item with everything nested in it; for a section, its heading and everything up to the next heading at its level or above, or to where instruction-model R40 ends the last section before a managed region, except the comments R22 keeps; and for both, the comments that describe something in it.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

## Non-goals

- **N1** (directed) Mentions. A mention of the id counts for the delete. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Rename, move, and split. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) are other slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [delete-across-files](../delete-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Delete a declared id, alone or with its text, so that address no longer names a declaration |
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

### **UC3** (directed) — A tool removes a declaration with its text (A1, A2)

<!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

- Trigger (directed) a tool asks to remove the declaration an address names, its text included.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Entry points (directed) library call, primary.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Inputs (directed) the file text, its path, the address of the declaration, and each cited key the caller names.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Success (directed) the removed text is gone, the answer holds it, and the rest of the file is as R17 says.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Extensions:
  - **UC3.1** (directed) A file that does not opt in, or an address that names no declaration or more than one, removes nothing.
    <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
  - **UC3.2** (directed) A use outside the removed text that names an id in it removes nothing.
    <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
  - **UC3.3** (assumed) The text that stays would not read as it did: nothing is removed, and the answer says that is why.
    <!-- ail sdd.from: cyber-agentkit#750 -->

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

- **R10** (approved) A delete is refused while a cited use of the declaration ([trace](../trace/README.md) K3) that names it or goes through its id is left, with the same code as for an edge. The refusal names the key, and nothing is written. (UC1)
  <!-- ail from: cyber-agentkit#750, cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#865, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#750 -->

### UC3

- **R11** (directed) Removal with text takes the removed text of the address out of the file. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R13** (directed) While a depends edge, a mention, or a cited use outside the removed text names a declaration in it, or goes through its id, nothing is removed, and one answer lists every such use. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R14** (directed) A use inside the removed text does not count. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R15** (induced) A declaration is in the removed text when its own text lies there, whatever its address. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R17** (assumed) Every character outside the removed text stays as written, except that where two blank lines would meet, one is left. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750 -->
- **R18** (induced) The answer of a removal holds the removed text. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R19** (directed) A file that does not opt in, or an address that names no declaration or more than one, removes nothing. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R20** (induced) A section named by its heading anchor alone can be removed with its text. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R21** (assumed) Nothing is removed, and the answer tells this refusal apart from every other, when any of these would happen to the text that stays: a Markdown block or link changes kind or goes, or a section or entry changes its id, state, source (the `from` record), seal, edges, or keys, state and seal as decision D14 of the design defines them. Two exceptions: two lists left side by side may become one, and the items of an ordered list may be renumbered; and when two declarations repeat an id and one is removed, the other may take the id. (UC3.3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750 -->
- **R22** (assumed) Comments that are no annotation and sit right above the next heading stay when the section before them is removed, except those of a managed region that begins in that section and ends before that heading, its two markers included. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750 -->
- **R23** (assumed) When a removal would take one of a managed region's two marker comments (instruction-model R40) and leave the other, nothing is removed, with the same answer as in R21. A marker comment with no partner makes no region and refuses nothing. (UC3.3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750 -->
- **R24** (assumed) A delete renews no seal: the seal of a section it takes words out of or adds words to is left broken, because what was sealed changed. (UC1, UC3)
  <!-- ail sdd.from: cyber-agentkit#933 -->

## Open questions

None.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
