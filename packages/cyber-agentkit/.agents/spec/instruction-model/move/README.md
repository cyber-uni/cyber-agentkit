---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-move — moving a section under another parent keeps every same-file `depends` edge pointing at it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool moves a declared section, with the subsections under it, under another parent in the same opted-in file, and updates every same-file `depends` edge that named a declaration in that moved text so the edge still names it.
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->

Today moving a section is a hand edit. Its id path changes, because ids are scoped to their parent, and an edge that named the old path now points at nothing or at a different section.

## Key terms

- **K1** (induced) **move**: take a section and every subsection under it, place that text under another parent of the same file, and rewrite every same-file `depends` address that named a declaration in the moved text so it names the same declaration at its new id path.
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, trace -->

## Non-goals

- **N1** (directed) Mentions. A mention of a moved declaration is rewritten with its id path. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Split and merge. Those operations of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) ask where each edge goes.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [move-across-files](../move-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N5** (induced) Moving an entry. This slice moves a section and the subsections under it.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Move a section under another parent and keep every same-file `depends` edge pointing at the moved declarations |
| A2 | A2 instruction file author (never invokes) | Have the wording of every section stay as written |

## Use cases

### **UC1** (directed) — A tool moves a section under another parent (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to move a section address under a destination address, or to the file root.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to move, and the destination address or the file root; and each cited key the caller names.
- **Success:** the section and its subsections sit under the destination, every same-file `depends` edge that named a declaration in the moved text still names that declaration, every mention and cited item of a moved declaration still names it, and every section's wording is otherwise unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.3** (assumed) A destination that is the section itself, or a subsection under it, is not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) A move that would duplicate an id under the new parent is not rewritten.
    <!-- ail -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** the file holds the old id path in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the moved section text and the `depends` edges, mentions, and cited items that name a moved declaration.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Moving a uniquely named section places that section and every subsection under it under the destination. The moved section's id path is the destination's id path, then `/`, then its own id, or its own id when the destination is the file root. (UC1)
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge whose address named a declaration in the moved text names that declaration at its new id path after the rewrite. Each rewritten edge is written as the new full id path. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R3** (approved) Apart from the mentions and cited items the move rewrites, the wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#865; sdd.decided-by: cyber-agentkit#705, Council 2026-12-24, cyber-agentkit#865 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R6** (induced) A destination that is the section itself, or a subsection under it, is not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R7** (induced) A move that would give two sections under the new parent the same id is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model -->
- **R9** (approved) When the destination is a section, the moved subtree's heading levels are rewritten so the moved section sits one level under it, with relative depth kept. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R10** (induced) At the file root, the moved section sits under no section with an id. Its heading level is raised when its own level would put it under one. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R8** (induced) Characters that match an old id path in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R11** (induced) The change is refused, and nothing is written, when any edge or mention would name nothing, more than one declaration, or another declaration than it names now. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R12** (approved) A move follows the ids in the moved text into each cited key ([trace](../trace/README.md) K3): after it, each cited use names the declaration it named before. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R13** (assumed) A cited item is rewritten as an edge is. A bare item stays bare while it still names the same declaration, and is otherwise written with `#` and the new id path. The move is refused, with nothing written, when a range cannot be rewritten or a cited use would break, that is, name nothing, more than one declaration, or another declaration than it names now, with the same code as for an edge, and the refusal names the key. (UC1)
  <!-- ail -->
- **R14** (assumed) When the move changes words that a valid seal covers, by rewriting a mention or by changing a heading level inside the moved section, it writes that seal again for the new words. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R15** (assumed) A seal that was broken before the move is left as written. So is the seal of a section the move takes words out of or adds words to: what was sealed changed, and it is left broken. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R16** (assumed) The answer names each seal the move renewed, by file, address, and line. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

## Open questions

None.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [rename](../rename/README.md), [delete](../delete/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
