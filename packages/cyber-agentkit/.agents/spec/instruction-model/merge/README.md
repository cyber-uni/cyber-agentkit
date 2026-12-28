---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.rewrite-uses: ../../../../src/instruction-language/rewrite-uses.ts
---

# instruction-merge — merging two sections keeps every same-file `depends` edge pointing at the merged section

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) and [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)). Move is [move](../move/README.md). Split is [split](../split/README.md).

## What

- **G1** (directed) A tool merges two declared sections of the same parent into one section, and points every same-file `depends` edge that named either section at the merged section, so no edge is left pointing at nothing.
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->

Today merging two sections is a hand edit. An edge that named the dropped id now points at nothing, or still resolves to a section that no longer holds the text the edge needed.

## Key terms

- **K1** (induced) **merge**: take two declared sections of the same parent, keep the first section's id, place the second section's text under the first, drop the second section's id, and rewrite every same-file `depends` edge that named either section so it names the merged section.
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, trace -->

## Non-goals

- **N1** (directed) Mentions. A mention of a merged declaration is rewritten with the merge. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Split. That operation of [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705) is [split](../split/README.md).
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [merge-across-files](../merge-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N5** (induced) Merging entries. This slice merges sections.
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **N6** (induced) Moving a section. That is [move](../move/README.md).
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Merge two sections and keep every same-file `depends` edge pointing at the merged section |
| A2 | A2 instruction file author (never invokes) | Have the wording of every remaining heading and of every section body stay as written |

## Use cases

### **UC1** (directed) — A tool merges two sections into one (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to merge one section address into another of the same parent.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the section to keep, and the address of the section to merge into it; and each cited key the caller names.
- **Success:** the kept section holds its own text and the merged section's text, every same-file `depends` edge that named either section names the kept section, every mention and cited item the merge rewrites names the declaration that remains, the dropped id is gone, and every remaining heading's wording and every section body is otherwise unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address.
    <!-- ail -->
  - **UC1.3** (assumed) Two sections that do not share a parent are not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) An address that names the same section twice is not rewritten.
    <!-- ail -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** the file holds either old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the merged section text and the `depends` edges, mentions, and cited items that named either section or a declaration under the dropped section.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Merging two uniquely named sections of the same parent keeps the first section's id and places the second section's text under the first. The second heading stays, as a subsection of the first, and its id is dropped. (UC1)
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge that named either section names the kept section after the rewrite, and one that named a declaration under the dropped section names that declaration by its new id path. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R3** (approved) Apart from the mentions and cited items the merge rewrites, the wording of every remaining heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#865; sdd.decided-by: cyber-agentkit#705, Council 2026-12-24, cyber-agentkit#865 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R5** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R6** (induced) Two sections that do not share a parent are not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R7** (induced) An address that names the same section twice is not rewritten. (UC1.4)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R9** (approved) The second subtree's heading levels are rewritten so the second heading sits one level under the first, with relative depth kept. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R8** (induced) Characters that match either old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R10** (induced) The change is refused, and nothing is written, when any edge or mention would name nothing, more than one declaration, or another declaration than the one the merge gives it: the kept section, or the same declaration at its new id path. (UC1)
  <!-- ail sdd.from: rewrite-uses; sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R11** (approved) A merge follows the ids of both sections and of the declarations under them into each cited key ([trace](../trace/README.md) K3): after it, no cited use is left naming the dropped id. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R12** (assumed) A cited item is rewritten as an edge is, and an item one list would then hold twice is written once, as for `depends`. A bare item stays bare while it still names the same declaration, and is otherwise written with `#` and the new id path. The merge is refused, with nothing written, when a range cannot be rewritten or a cited use would break, that is, name nothing, more than one declaration, or another declaration than the one the merge gives it: the kept section, or the same declaration at its new id path, with the same code as for an edge, and the refusal names the key. (UC1)
  <!-- ail -->
- **R13** (assumed) When the merge changes words that a valid seal covers by rewriting a mention, it writes that seal again for the new words. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R14** (assumed) A seal that was broken before the merge is left as written. So is the seal of a section the merge takes words out of or adds words to: what was sealed changed, and it is left broken. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R15** (assumed) The answer names each seal the merge renewed, by file, address, and line. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

## Open questions

None.

## References

- Issue [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705), [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [move](../move/README.md), [split](../split/README.md), [rename](../rename/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D7, D9.
