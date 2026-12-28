---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.move: ../move/README.md
  ail.imports.instruction-model: ../README.md
  ail.imports.trace-across-files: ../trace-across-files/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-move-across-files — moving a section updates every `depends` edge, in named files, that named a moved declaration

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Same-file move is [move](../move/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool moves a declared section, with the subsections under it, under another parent of the same opted-in file, and updates every `depends` edge that named a declaration in that moved text, in that file and in the other files the caller names, so the edge still names that declaration at its new id path.
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#705 -->

Today a same-file move leaves a `depends` edge in another file pointing at the old id path. An agent doing the move may miss that edge, and `instruction check` can only report the damage after the fact.

## Key terms

- **K1** (derived) **across-files move**: the same-file move of a section, plus a rewrite of every `depends` edge of each named other file whose path names the moved file and whose address named a declaration in the moved text. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of that declaration counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K8, K9, K12, K13, move in [move](../move/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K8, instruction-model#K9, instruction-model#K12, instruction-model#K13, move, trace-across-files -->

## Non-goals

- **N1** (directed) Mentions. A mention of a moved declaration is rewritten with its id path. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Split and merge across files. Those operations need their own later slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N5** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites. In an override of the moved file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->
- **N6** (induced) Moving a section into another file. This slice moves a section inside one opted-in file and rewrites named other files' edges.
  <!-- ail sdd.from: move#N3 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits opted-in instruction files | Move a section under another parent and keep every `depends` edge, in that file and in each named other file, pointing at the moved declarations |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool moves a section across named files (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to move a section address under a destination address, or to the file root, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction move`.
- **Inputs:** the file text, its path, the address of the section to move, the destination address or the file root, and the text and path of each other file to update; and each cited key the caller names.
- **Success:** the section and its subsections sit under the destination, every same-file `depends` edge that named a declaration in the moved text still names that declaration, every `depends` edge of a named other file whose path and address named such a declaration names it at its new id path, every mention and cited item of a moved declaration still names it, each override in the named files stands over the statements it stood over, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address.
    <!-- ail -->
  - **UC1.3** (assumed) A destination that is the section itself, or a subsection under it, is not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) A move that would duplicate an id under the new parent is not rewritten.
    <!-- ail -->
  - **UC1.5** (assumed) No other file is named: the rewrite is the same-file move.
    <!-- ail -->
  - **UC1.6** (assumed) A named other file that does not opt in is left as written.
    <!-- ail -->
  - **UC1.7** (assumed) An override in a named file cannot be kept over the same statements: nothing is rewritten.
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** a named other file holds the old id path in prose or inside a fenced code block, and no `depends` edge of that file names a moved declaration.
- **Entry points:** library call, primary; command `instruction move`.
- **Inputs:** the same files and addresses as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the moved section text and the `depends` edges, mentions, and cited items that name a moved declaration, and what a named override says of the declaration ([Overrides](#overrides)).

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Moving a uniquely named section places that section and every subsection under it under the destination, as [move](../move/README.md) R1 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R2** (directed) Every same-file `depends` edge whose address named a declaration in the moved text names that declaration at its new id path after the rewrite, as [move](../move/README.md) R2 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the moved file and whose address named a declaration in the moved text names that declaration at its new id path after the rewrite. The rewritten edge is written as the new full id path. (UC1)
  <!-- ail sdd.from: move#R2; sdd.decided-by: Council 2026-12-22, cyber-agentkit#705 -->
- **R4** (decided) Every character outside the moved section text, those edges, and the mentions and cited items the move rewrites, the seals it renews, and what it updates in an override, is unchanged, in the moved file and in each named other file. Apart from the mentions and cited items the move rewrites, the wording of every heading and of every section body is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#705, cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R6** (directed) An address that names no section, or more than one, is not rewritten. The same holds for the destination address. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R7** (induced) A destination that is the section itself, or a subsection under it, is not rewritten. (UC1.3)
  <!-- ail sdd.decided-by: cyber-agentkit#705 -->
- **R8** (induced) A move that would give two sections under the new parent the same id is not rewritten. (UC1.4)
  <!-- ail sdd.from: instruction-model -->
- **R9** (induced) With no other file named, the rewrite is the same-file move. (UC1.5)
  <!-- ail sdd.from: move#R1 -->
- **R10** (approved) A named other file that does not opt in is left as written. It does not stop the move. (UC1.6)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: instruction-model#R1; sdd.decided-by: Council 2026-12-22 -->
- **R11** (induced) A `depends` edge that names the moved file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent-instruction-language -->
- **R12** (derived) When the move is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4, UC1.7)
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#705 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#705 -->

**Look-alikes** (UC2)

- **R13** (induced) Characters that match an old id path in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R14** (approved) The command `instruction move` with no other file named writes as the same-file move does. With other files named, it writes each rewritten named file, and writes none of them when the move is refused. The caller names each other file; neither the library nor the command walks a directory. (UC1, UC1.5)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#705, cyber-agentkit#750 -->

### Cited uses

- **R15** (approved) A move follows the ids in the moved text into each cited key ([trace](../trace/README.md) K3) of each named other opted-in file: after it, each cited use there names the declaration it named before. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R16** (approved) The command `instruction move` takes each cited key the caller names, and reads those keys in the changed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R17** (assumed) A cited use in a named other file whose range cannot be rewritten, or that would break, that is, name nothing, more than one declaration, or another declaration than it names now, refuses the move with the same code as for an edge. The refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail -->
- **R18** (assumed) Seals in each named other file are renewed, or left broken, as those of the moved file are ([move](../move/README.md)). (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R19** (assumed) The answer names each seal renewed in any of these files, by file, address, and line, and the command `instruction move` prints them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

### Overrides

- **R20** (assumed) Which named files are overrides of the moved file, and what in them is a use of a declaration, is as [trace-across-files](../trace-across-files/README.md) R15 and R17 say. The moved file may itself be an override; it is changed like any other file, so what it says may then stand over nothing. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R21** (decided) A move also updates the overrides of the moved file. (UC1)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R22** (assumed) After a move, each override replaces, adds, removes, and cites the same statements as before. Its section for the moved one moves with it, other text and marker included, and its other sections stay, except that a heading left with nothing under it goes. When the override has no section for the new parent, the move adds its heading. An `over` value is updated as [rename-across-files](../rename-across-files/README.md) R21 says, and each citation of the override's own text that the change moves is updated in the named files. An item of its laid-over list ([statement-override](../../reference/statement-override/spec.md) K52) that takes the moved section, or one under it, names the new place. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R23** (assumed) When a move cannot keep an override over the same statements, it is refused and names the override. That is so, for example, when its section replaces or removes, with all under it, a section that the moved one leaves or enters, an item of its laid-over list takes such a section, or two of its statements would share an ID. (UC1.7)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q5: Is an override found only among the named files, kept over the same statements, and the move refused when that cannot be done (R20, R22, R23, UC1.7)? It is assumed.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#705](https://github.com/cyber-uni/cyber-agentkit/issues/705). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [move](../move/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
