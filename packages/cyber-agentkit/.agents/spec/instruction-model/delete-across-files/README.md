---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.delete: ../delete/README.md
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.trace-across-files: ../trace-across-files/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-delete-across-files — deleting a declared id, alone or with its text, is refused while a named file still names it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Same-file delete is [delete](../delete/README.md). The places to check come from [trace-across-files](../trace-across-files/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool deletes a declared id in an opted-in file, and refuses when a `depends` edge of that file or of a named other file still names that declaration, leaving every other character of those files as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **G2** (directed) A tool removes a declared entry or section completely only when no named file, and nothing outside what goes, still names an id in it, leaving each named file as written.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

Today a same-file delete refuses only when a same-file `depends` edge still names the declaration. An edge in another file that still names the old id is easy to miss, and `instruction check` can only report the damage after the fact.

## Key terms

- **K1** (derived) **across-files delete**: the same-file delete of a declaration, refused when a `depends` edge of that file or of a named other file still names that declaration. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of that declaration counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), delete, removal with text, and removed text in [delete](../delete/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier, delete, trace-across-files -->

## Non-goals

- **N1** (directed) Mentions. A mention counts as a dependent of the delete. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Rename, move, split, and merge across files. Those operations need their own later slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to check.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N5** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice checks. In an override of the deleted file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->
- **N6** (induced) Removing a `depends` edge that still names the declaration. This slice refuses the delete and leaves that edge as written.
  <!-- ail sdd.from: delete#R5; sdd.decided-by: Council 2026-12-22 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits opted-in instruction files | Delete a declared id, alone or with its text, only when nothing that stays, in that file or in each named other file, still names it |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool deletes a declared id after checking named files (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to delete an address, and names other files whose `depends` edges should be checked.
- **Entry points:** library call, primary; command `instruction delete`.
- **Inputs:** the file text, its path, the address of the declaration, and the text and path of each other file to check; and each cited key the caller names.
- **Success:** that declaration no longer holds the id, every other character of the deleted file is unchanged, and each named other file is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.3** (assumed) A same-file `depends` edge that still names the declaration is not rewritten, and no named file is rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) A `depends` edge of a named other file that still names the declaration is not rewritten, and no named file is rewritten.
    <!-- ail -->
  - **UC1.5** (assumed) No other file is named: the rewrite is the same-file delete.
    <!-- ail -->
  - **UC1.6** (assumed) A named other file that does not opt in adds no dependent.
    <!-- ail -->
  - **UC1.7** (assumed) An override in a named file replaces, removes, or cites the declaration: nothing is rewritten.
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** a named other file holds the old id in prose or inside a fenced code block, and no `depends` edge of that file names that id.
- **Entry points:** library call, primary; command `instruction delete`.
- **Inputs:** the same files and address as UC1.
- **Success:** that look-alike text is unchanged, and it is not treated as a dependent.
- **Extensions:** none, this slice counts only declarations, `depends` edges, mentions, and cited uses, and what a named override says of the declaration ([Overrides](#overrides)).

### **UC3** (directed) — A tool removes a declaration with its text after checking named files (A1, A2)

<!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

- Trigger (directed) a tool asks to remove the declaration an address names, its text included, and names the other files to check.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Entry points (directed) library call; command `instruction delete`, primary.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Inputs (directed) the file text, its path, the address of the declaration, the text and path of each other file to check, and each cited key the caller names; for the command, also whether the removal is confirmed.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Success (directed) the removed text is gone from the deleted file, and each named other file is unchanged.
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- Extensions:
  - **UC3.1** (directed) A use in a named file that names an id in the removed text removes nothing.
    <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
  - **UC3.2** (directed) The command is not told the removal is confirmed, and nothing refuses it: it shows the removed text and writes nothing.
    <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
  - **UC3.3** (induced) No other file is named: the removal is the one for one file.
    <!-- ail sdd.from: cyber-agentkit#750 -->

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Deleting a uniquely named declaration leaves that declaration without the id, as [delete](../delete/README.md) R1 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R2** (directed) Every character outside the rewritten declaration is unchanged, in the deleted file. Each named other file is unchanged. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R3** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R4** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R5** (induced) When a same-file `depends` edge still names the declaration, no named file is rewritten. (UC1.3)
  <!-- ail sdd.from: delete#R5 -->
- **R6** (directed) When a `depends` edge of a named other opted-in file whose path names the deleted file and whose address names that declaration still names it, no named file is rewritten. (UC1.4)
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **R7** (induced) With no other file named, the rewrite is the same-file delete. (UC1.5)
  <!-- ail sdd.from: delete#R1 -->
- **R8** (approved) A named other file that does not opt in adds no dependent. It does not stop the delete. (UC1.6)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: instruction-model#R1; sdd.decided-by: Council 2026-12-22 -->
- **R9** (induced) A `depends` edge that names the deleted file as a whole, with no address, is not a dependent of a section or an entry. (UC1)
  <!-- ail sdd.from: agent-instruction-language -->
- **R10** (derived) When the delete is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.4, UC1.7)
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#750 -->

**Look-alikes** (UC2)

- **R11** (induced) Characters that match the old id in prose or inside a fenced code block of a named other file stay as written, and are not dependents. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R12** (approved) The command `instruction delete` with no other file named writes as the same-file delete does. With other files named, it writes the deleted file only when no named file still holds a `depends` edge that names the declaration, and writes none of them when the delete is refused. The caller names each other file; neither the library nor the command walks a directory. (UC1, UC1.5)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **R23** (directed) Not asked to remove the text, the command deletes the id alone, confirmed or not. (UC1)
  <!-- ail sdd.from: UC1, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

### Cited uses

- **R14** (approved) A cited use of the declaration ([trace](../trace/README.md) K3) that names it or goes through its id, left in the deleted file or in a named other opted-in file, refuses the delete with the same code as for an edge. The refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail from: cyber-agentkit#750, cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#865, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#750 -->
- **R15** (approved) The command `instruction delete` takes each cited key the caller names, and reads those keys in the changed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

### UC3

- **R16** (directed) A use in a named opted-in file that names a declaration in the removed text, or goes through its id, refuses the removal, and the one answer lists it with its file beside the uses of the deleted file. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R17** (directed) The command `instruction delete`, asked to remove the text and not told the removal is confirmed, shows the removed text and writes nothing when nothing refuses the removal. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R18** (directed) Told the removal is confirmed, the command writes the deleted file without the removed text when nothing refuses the removal, and writes nothing when something does. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R20** (assumed) A removal that would be refused is refused whether confirmed or not, and the command shows no text to confirm. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750 -->
- **R21** (induced) A named file that does not opt in adds no use to a removal. (UC3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R22** (induced) With no other file named, the removal is the one the delete spec describes for one file, and what refuses it there refuses it with named files too. (UC3, UC3.3)
  <!-- ail sdd.from: UC3, cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->

### Overrides

- **R24** (assumed) Which named files are overrides of the deleted file, and what in them is a use of a declaration, is as [trace-across-files](../trace-across-files/README.md) R15 and R17 say. The deleted file may itself be an override; it is changed like any other file, so without its statement the author's comes back. (UC1, UC3)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R25** (decided) A delete lists where an override replaces, removes, or cites the declaration. (UC1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R26** (assumed) Each such place refuses the delete, as an edge does. When the text is removed too, so does a place that replaces, removes, or cites any declaration in the removed text. (UC1.7, UC3.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q6: Is an override found only among the named files, and does its use refuse the delete (R24, R26, UC1.7)? It is assumed.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [delete](../delete/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
