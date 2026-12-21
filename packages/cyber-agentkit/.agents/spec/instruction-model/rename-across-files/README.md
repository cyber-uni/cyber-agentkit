---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-rename-across-files — renaming a declared id updates every `depends` edge, in named files, that names it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Same-file rename is [rename](../rename/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool renames a declared id in an opted-in file and updates every `depends` edge that names it, in that file and in the other files the caller names, leaving every other character of those files as written.
  <!-- ail sdd.from: #750, #704 -->

Today a same-file rename leaves a `depends` edge in another file pointing at the old id. An agent doing the rename may miss that edge, and `instruction check` can only report the damage after the fact.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Delete, move, split, and merge across files. Those operations need their own later slices.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent instruction language target grammar -->
- **N5** (induced) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites.
  <!-- ail sdd.from: agent instruction language D8 -->

## Key terms

- **K1** (induced) **across-files rename**: the same-file rename of a declaration, plus a rewrite of every `depends` edge of each named other file whose path and address name that same declaration.
  <!-- ail sdd.from: #704, #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), rename in [rename](../rename/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that edits opted-in instruction files | Rename a declared id and keep every `depends` edge, in that file and in each named other file, pointing at it |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool renames a declared id across named files (A1.1, A2)

- **Trigger:** a tool asks to rename an address to a new id, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction rename`.
- **Inputs:** the file text, its path, the address of the declaration, the new id, and the text and path of each other file to update.
- **Success:** the declaration holds the new id, every same-file `depends` edge that named it names the new id, every `depends` edge of a named other file whose path and address named that declaration names the new id, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
  - **UC1.3** (induced) A new id that is not valid for that declaration, or that would duplicate another id, is not rewritten.
  - **UC1.4** (induced) No other file is named: the rewrite is the same-file rename.
  - **UC1.5** (induced) A named other file that does not opt in is left as written.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** a named other file holds the old id in prose or inside a fenced code block, and no `depends` edge of that file names that id.
- **Entry points:** library call, primary; command `instruction rename`.
- **Inputs:** the same files, address, and new id as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration and the `depends` edges that name it.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Renaming a uniquely named declaration writes the new id at that declaration, as [rename](../rename/README.md) R1 says. (UC1)
  <!-- ail sdd.from: #704 -->
- **R2** (directed) Every same-file `depends` edge whose address named that declaration names the new id after the rewrite, as [rename](../rename/README.md) R2 says. (UC1)
  <!-- ail sdd.from: #704, #750 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the renamed file and whose address named that declaration names the new id after the rewrite. An address that used an id path keeps the rest of that path. (UC1)
  <!-- ail sdd.from: #704 -->
- **R4** (directed) Every character outside the rewritten declaration and those edges is unchanged, in the renamed file and in each named other file. (UC1)
  <!-- ail sdd.from: #750 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R6** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R7** (induced) A new id that is not valid for that declaration, or that would duplicate another id of the same kind, is not rewritten. (UC1.3)
  <!-- ail sdd.from: instruction-model id grammars -->
- **R8** (induced) With no other file named, the rewrite is the same-file rename. (UC1.4)
  <!-- ail sdd.from: instruction-rename R1 -->
- **R9** (induced) A named other file that does not opt in is left as written. (UC1.5)
  <!-- ail sdd.from: instruction-model R1 -->
- **R10** (induced) A `depends` edge that names the renamed file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent instruction language target grammar -->
- **R11** (induced) When the rename is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3)
  <!-- ail sdd.from: #704 -->

**Look-alikes** (UC2)

- **R12** (induced) Characters that match the old id in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

**Adapters** (UC1)

- **R13** (induced) The command `instruction rename` with no other file named writes as the same-file rename does. With other files named, it writes each rewritten named file, and writes none of them when the rename is refused. (UC1, UC1.4)
  <!-- ail sdd.from: #704, #750 -->

## Open questions

- **Q1** (directed, #750) How the caller names the other files to update. Recommendation: the caller names each file; the library and the command do not walk a directory.
- **Q2** (directed, #750) Whether a named other file that does not opt in stops the rename. Recommendation: it does not; that file is left as written, as the across-files trace adds no dependent for it.
- **Q3** (directed, #739) When a mention is rewritten with the id. Recommendation: add that rewrite when the mentions spec settles its surface form.

This spec is not ready until Q1 to Q3 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [rename](../rename/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
