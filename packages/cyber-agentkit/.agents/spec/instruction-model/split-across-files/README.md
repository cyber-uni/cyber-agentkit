---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.split: ../split/README.md
  ail.imports.instruction-model: ../README.md
  ail.imports.trace-across-files: ../trace-across-files/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.split-instruction-section: ../../../../src/instruction-language/split-instruction-section.ts
---

# instruction-split-across-files — splitting a section remaps every `depends` edge, in named files, that named the original section

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Same-file split is [split](../split/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool splits a declared section into two sections of the same parent, and points every `depends` edge that named the original section at the part the author chose, in that file and in the other files the caller names, so no such edge is left pointing at the original id after the split.
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#705 -->

Today a same-file split remaps only the `depends` edges of that file. An edge in another file that named the original section still names that id, even when the text the edge needed now sits in the second part. An agent doing the split may miss that edge, and `instruction check` can only report the damage after the fact.

## Key terms

- **K1** (derived) **across-files split**: the same-file split of a section, plus a rewrite of every `depends` edge of each named other file whose path names the split file and whose address named the original section, so that edge names the part the author chose. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of the original section or a declaration in it counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, split in [split](../split/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, split, trace-across-files -->

## Non-goals

- **N1** (directed) Mentions. A mention of a split declaration is rewritten with the split. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Merge across files. That operation needs its own later slice.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N5** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites. In an override of the split file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->
- **N6** (induced) Splitting a section into another file. This slice splits a section inside one opted-in file and remaps named other files' edges.
  <!-- ail sdd.from: split#N3 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits opted-in instruction files | Split a section into two and keep every `depends` edge, in that file and in each named other file, pointing at the part the author chose |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool splits a section across named files (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to split a section address at a split point, with a new id for the second section, a chosen part for each `depends` edge and cited use that named the original section, and other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction split`.
- **Inputs:** the file text, its path, the address of the section to split, the split point, the new id, the part each such edge and cited use now names, and the text and path of each other file to update; and each cited key the caller names.
- **Success:** the original section keeps its id and the text before the split point, the second section holds the split-point heading and the text under it, every edge that named the original section names the chosen part, every edge that named a declaration in the second part names that declaration at its new id path, every mention and cited item the split rewrites names the chosen part or the declaration it named before, each override in the named files stands over the statements it stood over, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point.
    <!-- ail -->
  - **UC1.3** (assumed) A split point that is not a heading inside the original section is not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) A new id that is not valid, or that would duplicate an id under the same parent, is not rewritten.
    <!-- ail -->
  - **UC1.5** (assumed) A `depends` edge or cited use of that file or of a named other file that named the original section and has no chosen part is not rewritten, and no named file is rewritten.
    <!-- ail -->
  - **UC1.6** (assumed) No other file is named: the rewrite is the same-file split.
    <!-- ail -->
  - **UC1.7** (assumed) A named other file that does not opt in is left as written.
    <!-- ail -->
  - **UC1.8** (assumed) An override in a named file cannot be kept over the same statements: nothing is rewritten.
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** a named other file holds the original id in prose or inside a fenced code block, and no `depends` edge of that file names the original section.
- **Entry points:** library call, primary; command `instruction split`.
- **Inputs:** the same files and split as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the split headings' ids, the `depends` edges, mentions, and cited items that named the original section, and the `depends` edges, mentions, and cited items that named a declaration in the second part, and what a named override says of a statement of that section ([Overrides](#overrides)).

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Splitting a uniquely named section at a heading inside it leaves the original id on the first part and gives the second part the new id, as [split](../split/README.md) R1 says. (UC1)
  <!-- ail sdd.from: instruction-model#K8; sdd.decided-by: cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge that named the original section names the part the author chose after the rewrite, as [split](../split/README.md) R2 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the split file and whose address named the original section names the part the author chose after the rewrite. The rewritten edge is written as the chosen part's full id path. (UC1)
  <!-- ail sdd.from: split#R2; sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R4** (decided) Every character outside the split headings' ids, those edges, and the mentions and cited items the split rewrites, the seals it renews, and what it updates in an override, is unchanged, in the split file and in each named other file. Those aside, the wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R6** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the split point. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R7** (induced) A split point that is not a heading inside the original section is not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R8** (induced) A new id that is not valid for a section, or that would give two sections under the same parent the same id, is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model -->
- **R9** (approved) When a `depends` edge of that file or of a named other file that named the original section has no chosen part, no named file is rewritten. (UC1.5)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705 -->
  <!-- ail sdd.from: split#R8; sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R10** (induced) With no other file named, the rewrite is the same-file split. (UC1.6)
  <!-- ail sdd.from: split#R1 -->
- **R11** (approved) A named other file that does not opt in is left as written. It does not stop the split. (UC1.7)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: instruction-model#R1; sdd.decided-by: Council 2026-12-22 -->
- **R12** (induced) A `depends` edge that names the split file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent-instruction-language -->
- **R13** (derived) When the split is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4, UC1.5, UC1.8)
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R14** (induced) Characters that match the original id in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R15** (approved) The command `instruction split` with no other file named writes as the same-file split does. With other files named, it writes each rewritten named file, and writes none of them when the split is refused. The caller names each other file; neither the library nor the command walks a directory. (UC1, UC1.6)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->
- **R16** (induced) A `depends` edge of the split file or of a named other opted-in file that named a declaration in the second part names that declaration at its new id path after the rewrite, with no chosen part. The rewritten edge is written as that declaration's new full id path. (UC1)
  <!-- ail sdd.from: split#R10; sdd.decided-by: cyber-agentkit#705 -->
- **R17** (approved) The caller names the chosen part of a `depends` edge in a named other file by that file and the id of the section or entry that holds the edge. (UC1)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->

### Cited uses

- **R18** (approved) A split follows the ids of the split section and of the declarations in it into each cited key ([trace](../trace/README.md) K3) of each named other opted-in file: after it, each of those cited uses names the part the author chose, or the declaration it named before. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R19** (assumed) A cited use in a named other file that names the split section needs a chosen part as one in the split file does; without one the split is refused, the refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail -->
- **R20** (approved) The command `instruction split` takes each cited key the caller names, and reads those keys in the changed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R21** (assumed) A cited use in a named other file whose range cannot be rewritten, or that would break, that is, name nothing, more than one declaration, or another declaration than the one the split gives it: the chosen part, or the declaration it named before, refuses the split with the same code as for an edge. The refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail -->
- **R22** (assumed) A cited use of the split section names the chosen part, and one of a declaration in the second part names that declaration at its new id path. (UC1)
  <!-- ail -->
- **R23** (induced) The caller names the chosen part of a cited use in a named other file by that file and, within it, as [split](../split/README.md) R16 says. (UC1)
  <!-- ail sdd.from: split-instruction-section -->
- **R24** (assumed) Seals in each named other file are renewed, or left broken, as those of the split file are ([split](../split/README.md)). (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R25** (assumed) The answer names each seal renewed in any of these files, by file, address, and line, and the command `instruction split` prints them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

### Overrides

- **R26** (assumed) Which named files are overrides of the split file, and what in them is a use of a declaration, is as [trace-across-files](../trace-across-files/README.md) R15 and R17 say. The split file may itself be an override; it is changed like any other file, so what it says may then stand over nothing. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R27** (decided) A split also updates the overrides of the split file. (UC1)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R28** (assumed) After a split, each override replaces, removes, and cites the same statements as before, in its section for the part that holds each. What it writes under the split heading, or under a heading the second part holds, goes with the second part, heading, text, and marker included, under the label the second part then has. All else it writes stays in its section for the part that keeps the id. When the override has no section for that place, the split adds its heading. An `over` value is updated as [rename-across-files](../rename-across-files/README.md) R21 says, and each citation of the override's own text that the change moves is updated in the named files. An item of its laid-over list ([statement-override](../../reference/statement-override/spec.md) K52) that takes a section the split only moves names that section's new place. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R29** (assumed) When a split cannot keep an override over the same statements, it is refused and names the override. That is so, for example, when its section replaces or removes the original one with all under it, or an item of its laid-over list takes the original section. (UC1.8)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q7: Is an override found only among the named files, kept over the same statements, and the split refused when that cannot be done (R26, R28, R29, UC1.8)? It is assumed.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [split](../split/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
