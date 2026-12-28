---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.rewrite-uses: ../../../../src/instruction-language/rewrite-uses.ts
  ail.imports.split-instruction-section: ../../../../src/instruction-language/split-instruction-section.ts
---

# instruction-split — splitting a section into two keeps every same-file `depends` edge pointing at the part the author chose

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)). Move is [move](../move/README.md).

## What

- **G1** (directed) A tool splits a declared section into two sections of the same parent, and points every same-file `depends` edge that named the original section at the part the author chose, so no edge is left pointing at nothing.
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->

Today splitting a section is a hand edit. Edges that named the original id still resolve, but they may now reach different text, or they resolve to nothing when the original id is gone.

## Key terms

- **K1** (induced) **split**: take a declared section, start a second section at a heading that already sits inside it, give that second section a new id, and rewrite every same-file `depends` edge that named the original section so it names the part the author chose.
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **K2** (induced) **split point**: the heading inside the original section at which the second section starts. That heading and every subsection under it become the second section. A heading with no id has no address, so the split point is named by that heading's text when it is unique in the original section, or by its address when it already has an id.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **K3** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, trace -->

## Non-goals

- **N1** (directed) Mentions. A mention of a split declaration is rewritten with the split. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Merge. That operation of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) asks where the merged id comes from.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [split-across-files](../split-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N5** (induced) Splitting an entry. This slice splits a section.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **N6** (induced) Moving a section. That is [move](../move/README.md).
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Split a section into two and keep every same-file `depends` edge pointing at the part the author chose |
| A2 | A2 instruction file author (never invokes) | Have the wording of every section stay as written |

## Use cases

### **UC1** (directed) — A tool splits a section into two (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to split a section address at a split point, with a new id for the second section and a chosen part for each same-file `depends` edge and cited use that named the original.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to split, the split point (K2), the new id, and the part each such edge and cited use now names; and each cited key the caller names.
- **Success:** the original section keeps its id and the text before the split point, the second section holds the split-point heading and the text under it, every edge that named the original section names the chosen part, every edge that named a declaration in the second part names that declaration at its new id path, every mention and cited item the split rewrites names the chosen part or the declaration it named before, and every section's wording is otherwise unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point.
    <!-- ail -->
  - **UC1.3** (assumed) A split point that is not a heading inside the original section is not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) A new id that is not valid, or that would duplicate an id under the same parent, is not rewritten.
    <!-- ail -->
  - **UC1.5** (assumed) A same-file `depends` edge or cited use that named the original section and has no chosen part is not rewritten, and the file is left as it was.
    <!-- ail -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** the file holds the original id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and split as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the split headings' ids, the `depends` edges, mentions, and cited items that named the original section, and the `depends` edges, mentions, and cited items that named a declaration in the second part.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Splitting a uniquely named section at a heading inside it leaves the original id on the first part and gives the second part the new id. The second part starts at that heading. (UC1)
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge that named the original section names the part the author chose after the rewrite. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R3** (approved) Apart from the mentions and cited items the split rewrites, the wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#865; sdd.decided-by: cyber-agentkit#705, Council 2026-12-24, cyber-agentkit#865 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R6** (induced) A split point that is not a heading inside the original section is not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R7** (induced) A new id that is not valid for a section, or that would give two sections under the same parent the same id, is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model -->
- **R8** (approved) When a same-file `depends` edge that named the original section has no chosen part, the file is not rewritten. (UC1.5)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R10** (induced) A same-file `depends` edge that named a declaration in the second part names that declaration at its new id path after the rewrite, with no chosen part. A declaration in the first part keeps its id path. (UC1)
  <!-- ail sdd.from: K2; sdd.decided-by: cyber-agentkit#705 -->
- **R11** (approved) The split point is named by its heading's text when that heading has no id and the text is unique in the original section, or by the heading's address when it already has an id. That heading starts the second section. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R12** (approved) The second part's heading levels are rewritten so the second heading sits at the original section's level, with the relative depth of its subsections kept. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R9** (induced) Characters that match the original id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R13** (induced) The change is refused, and nothing is written, when any edge or mention would name nothing, more than one declaration, or another declaration than the one the split gives it: the chosen part, or the declaration it named before. (UC1)
  <!-- ail sdd.from: rewrite-uses; sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R14** (approved) A split follows the ids of the split section and of the declarations in it into each cited key ([trace](../trace/README.md) K3): after it, each of those cited uses names the part the author chose, or the declaration it named before. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R15** (assumed) A cited use that names the split section needs a chosen part, as an edge does; without one the split is refused, the refusal names the key, and nothing is written. A cited use of a declaration in the second part names it at its new id path, with no chosen part. A bare item stays bare while it still names the same declaration, and is otherwise written with `#` and the new id path. A range that cannot be rewritten, or a use that would break, that is, name nothing, more than one declaration, or another declaration than the one the split gives it: the chosen part, or the declaration it named before, refuses the split with the same code as for an edge, the refusal names the key, and nothing is written. (UC1)
  <!-- ail -->
- **R16** (induced) The caller chooses the part for a cited use as for a `depends` edge: by the id of the section or entry that holds it, or, when neither holds it, by the line its comment starts on, or in front matter the line of the first item of the key. (UC1)
  <!-- ail sdd.from: split-instruction-section -->
- **R17** (assumed) When the split changes words that a valid seal covers by rewriting a mention, it writes that seal again for the new words. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R18** (assumed) A seal that was broken before the split is left as written. So is the seal of a section the split takes words out of or adds words to: what was sealed changed, and it is left broken. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R19** (assumed) The answer names each seal the split renewed, by file, address, and line. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

## Open questions

None.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [move](../move/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
