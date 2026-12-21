---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-merge — merging two sections keeps every same-file `depends` edge pointing at the merged section

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)). Move is [move](../move/README.md). Split is [split](../split/README.md).

## What

- **G1** (directed) A tool merges two declared sections of the same parent into one section, and points every same-file `depends` edge that named either section at the merged section, so no edge is left pointing at nothing.
  <!-- ail sdd.from: #705, #750 -->

Today merging two sections is a hand edit. An edge that named the dropped id now points at nothing, or still resolves to a section that no longer holds the text the edge needed.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Split. That operation of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) is [split](../split/README.md).
  <!-- ail sdd.from: #705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.from: #750 -->
- **N5** (induced) Merging entries. This slice merges sections.
  <!-- ail sdd.from: #705 -->
- **N6** (induced) Moving a section. That is [move](../move/README.md).
  <!-- ail sdd.from: #705 -->

## Key terms

- **K1** (induced) **merge**: take two declared sections of the same parent, keep the first section's id, place the second section's text under the first, drop the second section's id, and rewrite every same-file `depends` edge that named either section so it names the merged section.
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Merge two sections and keep every same-file `depends` edge pointing at the merged section |
| A2 | A2 instruction file author (never invokes) | Have the wording of every remaining heading and of every section body stay as written |

## Use cases

### **UC1** (directed) — A tool merges two sections into one (A1, A2)

- **Trigger:** a tool asks to merge one section address into another of the same parent.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to keep, and the address of the section to merge into it.
- **Success:** the kept section holds its own text and the merged section's text, every same-file `depends` edge that named either section names the kept section, the dropped id is gone, and every remaining heading's wording and every section body is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address.
  - **UC1.3** (induced) Two sections that do not share a parent are not rewritten.
  - **UC1.4** (induced) An address that names the same section twice is not rewritten.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** the file holds either old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the merged section text and the `depends` edges that named either section.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Merging two uniquely named sections of the same parent keeps the first section's id and places the second section's text under the first. (UC1)
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **R2** (directed) Every same-file `depends` edge that named either section names the kept section after the rewrite. (UC1)
  <!-- ail sdd.from: #705 -->
- **R3** (directed) The wording of every remaining heading and of every section body is unchanged. (UC1)
  <!-- ail sdd.from: #705 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R6** (induced) Two sections that do not share a parent are not rewritten. (UC1.3)
  <!-- ail sdd.from: #705 -->
- **R7** (induced) An address that names the same section twice is not rewritten. (UC1.4)
  <!-- ail sdd.from: #705 -->

**Look-alikes** (UC2)

- **R8** (induced) Characters that match either old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #705) Whether the second heading stays as a subsection of the first, or is dropped so the two bodies join. Recommendation: keep the second heading as a subsection, so no heading wording is lost.
- **Q2** (directed, #705) Which id the merged section keeps. Recommendation: the first address's id; the second id is dropped.
- **Q3** (directed, #750) How a merge that must update another file is applied together with this file. Recommendation: a later slice.
- **Q4** (directed, #739) When a mention is rewritten with the merge. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q5** (induced) Whether heading levels of the second subtree are rewritten so the second heading sits one level under the first. Recommendation: yes; keep relative depth.

This spec is not ready until Q1 to Q5 are answered.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [move](../move/README.md), [split](../split/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
