---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-delete — deleting a declared id removes that declaration and leaves every other character as written

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool deletes a declared id in an opted-in file, leaving every other character of the file as written.
  <!-- ail sdd.from: #750 -->

Today deleting an id is a text search. The same characters in prose or in a fenced code block change too, and a `depends` edge that still names the old id is easy to miss.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Rename, move, and split. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) are other slices.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.from: #750 -->
- **N5** (induced) Removing the whole section or entry. This slice unassigns the id and leaves the heading or the list item.
  <!-- ail sdd.from: #750 -->

## Key terms

- **K1** (induced) **delete**: remove a declared id from its declaration so that address no longer names a section or an entry, leaving the rest of that section or entry as written.
  <!-- ail sdd.from: #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), and trace in [trace](../trace/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Delete a declared id so that address no longer names a declaration |
| A2 | A2 instruction file author (never invokes) | Have the rest of the file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool deletes a declared id in one file (A1, A2)

- **Trigger:** a tool asks to delete an address.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, and the address of the declaration.
- **Success:** that declaration no longer holds the id, and every other character is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
  - **UC1.3** (induced) A same-file `depends` edge that still names the declaration is not rewritten, and the file is left as it was.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** the file holds the old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and address as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Deleting a uniquely named declaration leaves that declaration without the id, so the address no longer names a section or an entry. (UC1)
  <!-- ail sdd.from: #750 -->
- **R2** (directed) Every character outside the rewritten declaration is unchanged. (UC1)
  <!-- ail sdd.from: #750 -->
- **R3** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R4** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R5** (induced) When a same-file `depends` edge still names the declaration, the file is not rewritten. (UC1.3)
  <!-- ail sdd.from: #750 -->

**Look-alikes** (UC2)

- **R6** (induced) Characters that match the old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #750) Whether a later slice removes the whole section or entry, as SDD does when it drops a criterion. Recommendation: a later slice; this one unassigns the id.
- **Q2** (directed, #750) How a delete that must update another file is applied together with this file. Recommendation: a later slice.
- **Q3** (directed, #739) When a mention is rewritten with the id. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q4** (induced) Whether an annotation that held only `id` is removed, or left as an empty tagged comment. Recommendation: remove the comment when `id` was its only key.

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
