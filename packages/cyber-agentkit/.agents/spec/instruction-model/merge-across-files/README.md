---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.merge: ../merge/README.md
  ail.imports.instruction-model: ../README.md
  ail.imports.trace-across-files: ../trace-across-files/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-merge-across-files — merging two sections remaps every `depends` edge, in named files, that named a merged declaration

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Same-file merge is [merge](../merge/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool merges two declared sections of the same parent, and points every `depends` edge that named the dropped section, or a declaration under it, at the declaration that remains, in that file and in the other files the caller names, so no such edge is left pointing at the dropped id.
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#705 -->

Today a same-file merge remaps only the `depends` edges of that file. An edge in another file that named the dropped section still names that id, even when the text the edge needed now sits under the kept section. An agent doing the merge may miss that edge, and `instruction check` can only report the damage after the fact.

## Key terms

- **K1** (derived) **across-files merge**: the same-file merge of two sections, plus a rewrite of every `depends` edge of each named other file whose path names the merged file and whose address named the dropped section or a declaration under it, so that edge names the declaration that remains. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of the dropped section or a declaration under it counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, merge in [merge](../merge/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, merge, trace-across-files -->

## Non-goals

- **N1** (directed) Mentions. A mention of a merged declaration is rewritten with the merge. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N4** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites. In an override of the merged file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->
- **N5** (induced) Merging a section into another file. This slice merges two sections inside one opted-in file and remaps named other files' edges.
  <!-- ail sdd.from: merge#N3 -->
- **N6** (induced) Merging entries. This slice merges sections.
  <!-- ail sdd.from: merge#N5 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits opted-in instruction files | Merge two sections and keep every `depends` edge, in that file and in each named other file, pointing at the declaration that remains |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool merges two sections across named files (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to merge one section address into another of the same parent, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction merge`.
- **Inputs:** the file text, its path, the address of the section to keep, the address of the section to merge into it, and the text and path of each other file to update; and each cited key the caller names.
- **Success:** the kept section holds its own text and the merged section's text, every mention and cited item the merge rewrites names the declaration that remains, the dropped id is gone, every remapped edge of that file and of each named other file names the declaration that remains, each override in the named files stands over the statements it stood over, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address.
    <!-- ail -->
  - **UC1.3** (assumed) Two sections that do not share a parent are not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) An address that names the same section twice is not rewritten.
    <!-- ail -->
  - **UC1.5** (assumed) No other file is named: the rewrite is the same-file merge.
    <!-- ail -->
  - **UC1.6** (assumed) A named other file that does not opt in is left as written.
    <!-- ail -->
  - **UC1.7** (assumed) An override in a named file cannot be kept over the same statements: nothing is rewritten.
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** a named other file holds either old id in prose or inside a fenced code block, and no `depends` edge of that file names the dropped section or a declaration under it.
- **Entry points:** library call, primary; command `instruction merge`.
- **Inputs:** the same files and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the merged section text and the `depends` edges, mentions, and cited items that named the dropped section or a declaration under it, and what a named override says of those ([Overrides](#overrides)).

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Merging two uniquely named sections of the same parent keeps the first section's id and places the second section's text under the first, as [merge](../merge/README.md) R1 says. (UC1)
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge that named either section names the kept section after the rewrite, as [merge](../merge/README.md) R2 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the merged file and whose address named the dropped section names the kept section after the rewrite. An edge whose address named a declaration under the dropped section names that declaration at its new id path under the kept section. Each rewritten edge is written as that full id path. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R4** (decided) Every character outside the merged section text, those edges, and the mentions and cited items the merge rewrites, the seals it renews, and what it updates in an override, is unchanged, in the merged file and in each named other file. Apart from the mentions and cited items the merge rewrites, the wording of every remaining heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R6** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R7** (induced) Two sections that do not share a parent are not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R8** (induced) An address that names the same section twice is not rewritten. (UC1.4)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R9** (induced) With no other file named, the rewrite is the same-file merge. (UC1.5)
  <!-- ail sdd.from: merge#R1 -->
- **R10** (approved) A named other file that does not opt in is left as written. It does not stop the merge. (UC1.6)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: instruction-model#R1; sdd.decided-by: Council 2026-12-22 -->
- **R11** (induced) A `depends` edge that names the merged file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent-instruction-language -->
- **R12** (derived) When the merge is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4, UC1.7)
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R13** (induced) Characters that match either old id in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R14** (approved) The command `instruction merge` with no other file named writes as the same-file merge does. With other files named, it writes each rewritten named file, and writes none of them when the merge is refused. The caller names each other file; neither the library nor the command walks a directory. (UC1, UC1.5)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->

### Cited uses

- **R15** (approved) A merge follows the ids of the dropped section and of the declarations under it into each cited key ([trace](../trace/README.md) K3) of each named other opted-in file: after it, no cited use there is left naming the dropped id. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R16** (approved) The command `instruction merge` takes each cited key the caller names, and reads those keys in the changed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R17** (assumed) A cited use in a named other file whose range cannot be rewritten, or that would break, that is, name nothing, more than one declaration, or another declaration than the one the merge gives it: the kept section, or the same declaration at its new id path, refuses the merge with the same code as for an edge. The refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail -->
- **R18** (assumed) A cited use of the dropped section names the kept section, and one of a declaration under it names that declaration at its new id path. (UC1)
  <!-- ail -->
- **R19** (assumed) Seals in each named other file are renewed, or left broken, as those of the merged file are ([merge](../merge/README.md)). (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R20** (assumed) The answer names each seal renewed in any of these files, by file, address, and line, and the command `instruction merge` prints them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

### Overrides

- **R21** (assumed) Which named files are overrides of the merged file, and what in them is a use of a declaration, is as [trace-across-files](../trace-across-files/README.md) R15 and R17 say. The merged file may itself be an override; it is changed like any other file, so what it says may then stand over nothing. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R22** (decided) A merge also updates the overrides of the merged file. (UC1)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R23** (assumed) After a merge, each override replaces, adds, removes, and cites the same statements as before: its section for the dropped one becomes a subsection of its section for the kept one, text and marker included, under the heading the dropped one then has, without the id ([merge](../merge/README.md) R1). When the override has no section for the kept one, the merge adds its heading. An `over` value is updated as [rename-across-files](../rename-across-files/README.md) R21 says, and each citation of the override's own text that the change moves is updated in the named files. An item of its laid-over list ([statement-override](../../reference/statement-override/spec.md) K52) that takes a section under the dropped one names that section's new place. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R24** (assumed) When a merge cannot keep an override over the same statements, it is refused and names the override. That is so, for example, when its section replaces or removes the kept one with all under it, an item of its laid-over list takes the kept or the dropped one, or two of its statements would share an ID. (UC1.7)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q6: Is an override found only among the named files, kept over the same statements, and the merge refused when that cannot be done (R21, R23, R24, UC1.7)? It is assumed.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [merge](../merge/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
