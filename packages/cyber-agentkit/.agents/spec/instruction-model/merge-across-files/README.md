---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-merge-across-files — merging two sections remaps every `depends` edge, in named files, that named a merged declaration

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Same-file merge is [merge](../merge/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool merges two declared sections of the same parent, and points every `depends` edge that named the dropped section, or a declaration under it, at the declaration that remains, in that file and in the other files the caller names, so no such edge is left pointing at the dropped id.
  <!-- ail sdd.from: #750, #705 -->

Today a same-file merge remaps only the `depends` edges of that file. An edge in another file that named the dropped section still names that id, even when the text the edge needed now sits under the kept section. An agent doing the merge may miss that edge, and `instruction check` can only report the damage after the fact.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N3** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent instruction language target grammar -->
- **N4** (induced) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites.
  <!-- ail sdd.from: agent instruction language D8 -->
- **N5** (induced) Merging a section into another file. This slice merges two sections inside one opted-in file and remaps named other files' edges.
  <!-- ail sdd.from: instruction-merge N3 -->
- **N6** (induced) Merging entries. This slice merges sections.
  <!-- ail sdd.from: instruction-merge N5 -->

## Key terms

- **K1** (induced) **across-files merge**: the same-file merge of two sections, plus a rewrite of every `depends` edge of each named other file whose path names the merged file and whose address named the dropped section or a declaration under it, so that edge names the declaration that remains.
  <!-- ail sdd.from: #705, #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, merge in [merge](../merge/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that edits opted-in instruction files | Merge two sections and keep every `depends` edge, in that file and in each named other file, pointing at the declaration that remains |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool merges two sections across named files (A1.1, A2)

- **Trigger:** a tool asks to merge one section address into another of the same parent, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction merge`.
- **Inputs:** the file text, its path, the address of the section to keep, the address of the section to merge into it, and the text and path of each other file to update.
- **Success:** the kept section holds its own text and the merged section's text, the dropped id is gone, every remapped edge of that file and of each named other file names the declaration that remains, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address.
  - **UC1.3** (induced) Two sections that do not share a parent are not rewritten.
  - **UC1.4** (induced) An address that names the same section twice is not rewritten.
  - **UC1.5** (induced) No other file is named: the rewrite is the same-file merge.
  - **UC1.6** (induced) A named other file that does not opt in is left as written.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** a named other file holds either old id in prose or inside a fenced code block, and no `depends` edge of that file names the dropped section or a declaration under it.
- **Entry points:** library call, primary; command `instruction merge`.
- **Inputs:** the same files and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the merged section text and the `depends` edges that named the dropped section or a declaration under it.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Merging two uniquely named sections of the same parent keeps the first section's id and places the second section's text under the first, as [merge](../merge/README.md) R1 says. (UC1)
  <!-- ail sdd.from: #705, instruction-model K8 -->
- **R2** (directed) Every same-file `depends` edge that named either section names the kept section after the rewrite, as [merge](../merge/README.md) R2 says. (UC1)
  <!-- ail sdd.from: #705 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the merged file and whose address named the dropped section names the kept section after the rewrite. An edge whose address named a declaration under the dropped section names that declaration at its new id path under the kept section. Each rewritten edge is written as that full id path. (UC1)
  <!-- ail sdd.from: #705, instruction-merge Q3 -->
- **R4** (directed) Every character outside the merged section text and those edges is unchanged, in the merged file and in each named other file. The wording of every remaining heading and of every section body is unchanged. (UC1)
  <!-- ail sdd.from: #705, #750 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R6** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the second address. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R7** (induced) Two sections that do not share a parent are not rewritten. (UC1.3)
  <!-- ail sdd.from: #705 -->
- **R8** (induced) An address that names the same section twice is not rewritten. (UC1.4)
  <!-- ail sdd.from: #705 -->
- **R9** (induced) With no other file named, the rewrite is the same-file merge. (UC1.5)
  <!-- ail sdd.from: instruction-merge R1 -->
- **R10** (induced) A named other file that does not opt in is left as written. (UC1.6)
  <!-- ail sdd.from: instruction-model R1 -->
- **R11** (induced) A `depends` edge that names the merged file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent instruction language target grammar -->
- **R12** (induced) When the merge is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4)
  <!-- ail sdd.from: #705 -->

**Look-alikes** (UC2)

- **R13** (induced) Characters that match either old id in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

**Adapters** (UC1)

- **R14** (induced) The command `instruction merge` with no other file named writes as the same-file merge does. With other files named, it writes each rewritten named file, and writes none of them when the merge is refused. (UC1, UC1.5)
  <!-- ail sdd.from: #705, #750 -->

## Open questions

- **Q1** (directed, #750) How the caller names the other files to update. Recommendation: the caller names each file; the library and the command do not walk a directory.
- **Q2** (directed, #750) Whether a named other file that does not opt in stops the merge. Recommendation: it does not; that file is left as written, as the across-files trace adds no dependent for it.
- **Q3** (directed, #739) When a mention is rewritten with the merge. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q4** (induced) Whether a rewritten edge of a named other file is written as the remaining declaration's full id path, or kept as a trailing address when that address still names only that declaration. Recommendation: write the full id path, as the same-file merge does.
- **Q5** (induced) Whether an edge that named the dropped section names the kept section, rather than the dropped section's temporary path under the kept section. Recommendation: it names the kept section, as the same-file merge does.

This spec is not ready until Q1 to Q5 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [merge](../merge/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
