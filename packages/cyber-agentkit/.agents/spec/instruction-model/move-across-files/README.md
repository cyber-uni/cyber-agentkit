---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-move-across-files — moving a section updates every `depends` edge, in named files, that named a moved declaration

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Same-file move is [move](../move/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool moves a declared section, with the subsections under it, under another parent of the same opted-in file, and updates every `depends` edge that named a declaration in that moved text, in that file and in the other files the caller names, so the edge still names that declaration at its new id path.
  <!-- ail sdd.from: #750, #705 -->

Today a same-file move leaves a `depends` edge in another file pointing at the old id path. An agent doing the move may miss that edge, and `instruction check` can only report the damage after the fact.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Split and merge across files. Those operations need their own later slices.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent instruction language target grammar -->
- **N5** (induced) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites.
  <!-- ail sdd.from: agent instruction language D8 -->
- **N6** (induced) Moving a section into another file. This slice moves a section inside one opted-in file and rewrites named other files' edges.
  <!-- ail sdd.from: instruction-move N3 -->

## Key terms

- **K1** (induced) **across-files move**: the same-file move of a section, plus a rewrite of every `depends` edge of each named other file whose path names the moved file and whose address named a declaration in the moved text.
  <!-- ail sdd.from: #705, #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, move in [move](../move/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that edits opted-in instruction files | Move a section under another parent and keep every `depends` edge, in that file and in each named other file, pointing at the moved declarations |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool moves a section across named files (A1.1, A2)

- **Trigger:** a tool asks to move a section address under a destination address, or to the file root, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction move`.
- **Inputs:** the file text, its path, the address of the section to move, the destination address or the file root, and the text and path of each other file to update.
- **Success:** the section and its subsections sit under the destination, every same-file `depends` edge that named a declaration in the moved text still names that declaration, every `depends` edge of a named other file whose path and address named such a declaration names it at its new id path, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address.
  - **UC1.3** (induced) A destination that is the section itself, or a subsection under it, is not rewritten.
  - **UC1.4** (induced) A move that would duplicate an id under the new parent is not rewritten.
  - **UC1.5** (induced) No other file is named: the rewrite is the same-file move.
  - **UC1.6** (induced) A named other file that does not opt in is left as written.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** a named other file holds the old id path in prose or inside a fenced code block, and no `depends` edge of that file names a moved declaration.
- **Entry points:** library call, primary; command `instruction move`.
- **Inputs:** the same files and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the moved section text and the `depends` edges that name a moved declaration.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Moving a uniquely named section places that section and every subsection under it under the destination, as [move](../move/README.md) R1 says. (UC1)
  <!-- ail sdd.from: #705 -->
- **R2** (directed) Every same-file `depends` edge whose address named a declaration in the moved text names that declaration at its new id path after the rewrite, as [move](../move/README.md) R2 says. (UC1)
  <!-- ail sdd.from: #705, #750 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the moved file and whose address named a declaration in the moved text names that declaration at its new id path after the rewrite. The rewritten edge is written as the new full id path. (UC1)
  <!-- ail sdd.from: #705, instruction-move Q4 -->
- **R4** (directed) Every character outside the moved section text and those edges is unchanged, in the moved file and in each named other file. The wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail sdd.from: #705, #750 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R6** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R7** (induced) A destination that is the section itself, or a subsection under it, is not rewritten. (UC1.3)
  <!-- ail sdd.from: #705 -->
- **R8** (induced) A move that would give two sections under the new parent the same id is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model duplicate-id -->
- **R9** (induced) With no other file named, the rewrite is the same-file move. (UC1.5)
  <!-- ail sdd.from: instruction-move R1 -->
- **R10** (induced) A named other file that does not opt in is left as written. (UC1.6)
  <!-- ail sdd.from: instruction-model R1 -->
- **R11** (induced) A `depends` edge that names the moved file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent instruction language target grammar -->
- **R12** (induced) When the move is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4)
  <!-- ail sdd.from: #705 -->

**Look-alikes** (UC2)

- **R13** (induced) Characters that match an old id path in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

**Adapters** (UC1)

- **R14** (induced) The command `instruction move` with no other file named writes as the same-file move does. With other files named, it writes each rewritten named file, and writes none of them when the move is refused. (UC1, UC1.5)
  <!-- ail sdd.from: #705, #750 -->

## Open questions

- **Q1** (directed, #750) How the caller names the other files to update. Recommendation: the caller names each file; the library and the command do not walk a directory.
- **Q2** (directed, #750) Whether a named other file that does not opt in stops the move. Recommendation: it does not; that file is left as written, as the across-files trace adds no dependent for it.
- **Q3** (directed, #739) When a mention is rewritten with the id path. Recommendation: add that rewrite when the mentions spec settles its surface form.
- **Q4** (induced) Whether a rewritten edge of a named other file is written as the new full id path, or kept as a trailing address when that address still names only the moved declaration. Recommendation: write the new full id path, as the same-file move does.

This spec is not ready until Q1 to Q4 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [move](../move/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
