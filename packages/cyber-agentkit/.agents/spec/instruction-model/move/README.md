---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-move — moving a section under another parent keeps every same-file `depends` edge pointing at it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool moves a declared section, with the subsections under it, under another parent in the same opted-in file, and updates every same-file `depends` edge that named a declaration in that moved text so the edge still names it.
  <!-- ail sdd.from: #705, #750 -->

Today moving a section is a hand edit. Its id path changes, because ids are scoped to their parent, and an edge that named the old path now points at nothing or at a different section.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Split and merge. Those operations of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) ask where each edge goes.
  <!-- ail sdd.from: #705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.from: #750 -->
- **N5** (induced) Moving an entry. This slice moves a section and the subsections under it.
  <!-- ail sdd.from: #705 -->

## Key terms

- **K1** (induced) **move**: take a section and every subsection under it, place that text under another parent of the same file, and rewrite every same-file `depends` address that named a declaration in the moved text so it names the same declaration at its new id path.
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Move a section under another parent and keep every same-file `depends` edge pointing at the moved declarations |
| A2 | A2 instruction file author (never invokes) | Have the wording of every section stay as written |

## Use cases

### **UC1** (directed) — A tool moves a section under another parent (A1, A2)

- **Trigger:** a tool asks to move a section address under a destination address, or to the file root.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to move, and the destination address or the file root.
- **Success:** the section and its subsections sit under the destination, every same-file `depends` edge that named a declaration in the moved text still names that declaration, and every section's wording is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten.
  - **UC1.3** (induced) A destination that is the section itself, or a subsection under it, is not rewritten.
  - **UC1.4** (induced) A move that would duplicate an id under the new parent is not rewritten.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** the file holds the old id path in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the moved section text and the `depends` edges that name a moved declaration.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Moving a uniquely named section places that section and every subsection under it under the destination. The moved section's id path is the destination's id path, then `/`, then its own id, or its own id when the destination is the file root. (UC1)
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **R2** (directed) Every same-file `depends` edge whose address named a declaration in the moved text names that declaration at its new id path after the rewrite. (UC1)
  <!-- ail sdd.from: #705 -->
- **R3** (directed) The wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail sdd.from: #705 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R6** (induced) A destination that is the section itself, or a subsection under it, is not rewritten. (UC1.3)
  <!-- ail sdd.from: #705 -->
- **R7** (induced) A move that would give two sections under the new parent the same id is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model duplicate-id -->

**Look-alikes** (UC2)

- **R8** (induced) Characters that match an old id path in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #705) Whether heading levels of the moved subtree are rewritten so the moved section sits one level under the destination. Recommendation: yes; keep relative depth, and leave heading wording as written.
- **Q2** (directed, #750) How a move that must update another file is applied together with this file. Recommendation: a later slice.
- **Q3** (directed, #739) When a mention is rewritten with the id path. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q4** (induced) Whether a rewritten edge is written as the new full id path, or kept as a trailing address when that address still names only the moved declaration. Recommendation: write the new full id path.

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [rename](../rename/README.md), [delete](../delete/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
