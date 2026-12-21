---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-split — splitting a section into two keeps every same-file `depends` edge pointing at the part the author chose

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)). Move is [move](../move/README.md).

## What

- **G1** (directed) A tool splits a declared section into two sections of the same parent, and points every same-file `depends` edge that named the original section at the part the author chose, so no edge is left pointing at nothing.
  <!-- ail sdd.from: #705, #750 -->

Today splitting a section is a hand edit. Edges that named the original id still resolve, but they may now reach different text, or they resolve to nothing when the original id is gone.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Merge. That operation of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) asks where the merged id comes from.
  <!-- ail sdd.from: #705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.from: #750 -->
- **N5** (induced) Splitting an entry. This slice splits a section.
  <!-- ail sdd.from: #705 -->
- **N6** (induced) Moving a section. That is [move](../move/README.md).
  <!-- ail sdd.from: #705 -->

## Key terms

- **K1** (induced) **split**: take a declared section, start a second section at a heading that already sits inside it, give that second section a new id, and rewrite every same-file `depends` edge that named the original section so it names the part the author chose.
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **K2** (induced) **split point**: the heading inside the original section at which the second section starts. That heading and every subsection under it become the second section. A heading with no id has no address, so the split point is named by that heading's text when it is unique in the original section, or by its address when it already has an id.
  <!-- ail sdd.from: #705 -->
- **K3** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Split a section into two and keep every same-file `depends` edge pointing at the part the author chose |
| A2 | A2 instruction file author (never invokes) | Have the wording of every section stay as written |

## Use cases

### **UC1** (directed) — A tool splits a section into two (A1, A2)

- **Trigger:** a tool asks to split a section address at a split point, with a new id for the second section and a chosen part for each same-file `depends` edge that named the original.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to split, the split point (K2), the new id, and the part each such edge now names.
- **Success:** the original section keeps its id and the text before the split point, the second section holds the split-point heading and the text under it, every edge that named the original section names the chosen part, every edge that named a declaration in the second part names that declaration at its new id path, and every section's wording is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point.
  - **UC1.3** (induced) A split point that is not a heading inside the original section is not rewritten.
  - **UC1.4** (induced) A new id that is not valid, or that would duplicate an id under the same parent, is not rewritten.
  - **UC1.5** (induced) A same-file `depends` edge that named the original section and has no chosen part is not rewritten, and the file is left as it was.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** the file holds the original id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and split as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the split headings' ids, the `depends` edges that named the original section, and the `depends` edges that named a declaration in the second part.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Splitting a uniquely named section at a heading inside it leaves the original id on the first part and gives the second part the new id. The second part starts at that heading. (UC1)
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **R2** (directed) Every same-file `depends` edge that named the original section names the part the author chose after the rewrite. (UC1)
  <!-- ail sdd.from: #705 -->
- **R3** (directed) The wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail sdd.from: #705 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R6** (induced) A split point that is not a heading inside the original section is not rewritten. (UC1.3)
  <!-- ail sdd.from: #705 -->
- **R7** (induced) A new id that is not valid for a section, or that would give two sections under the same parent the same id, is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model duplicate-id -->
- **R8** (induced) When a same-file `depends` edge that named the original section has no chosen part, the file is not rewritten. (UC1.5)
  <!-- ail sdd.from: #705 -->
- **R10** (induced) A same-file `depends` edge that named a declaration in the second part names that declaration at its new id path after the rewrite, with no chosen part. A declaration in the first part keeps its id path. (UC1)
  <!-- ail sdd.from: #705, instruction-split K2 -->

**Look-alikes** (UC2)

- **R9** (induced) Characters that match the original id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #705) How the split point is named. Recommendation: the heading text when that heading has no id and the text is unique in the original section, or the heading's address when it already has an id; that heading becomes the second section.
- **Q2** (directed, #705) Whether the original id stays on the first part. Recommendation: yes; the second part takes the new id.
- **Q3** (directed, #705) Whether an edge with no chosen part stays on the first part. Recommendation: no; refuse the rewrite until every such edge has a chosen part.
- **Q4** (directed, #750) How a split that must update another file is applied together with this file. Recommendation: a later slice.
- **Q5** (directed, #739) When a mention is rewritten with the split. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q6** (induced) Whether the second heading's level is rewritten so both parts sit at the original section's level. Recommendation: yes; keep relative depth of subsections under the second part.

This spec is not ready until Q1 to Q6 are answered.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [move](../move/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
