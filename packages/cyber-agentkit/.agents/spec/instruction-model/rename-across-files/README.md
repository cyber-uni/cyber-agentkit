---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.rename: ../rename/README.md
  ail.imports.trace-across-files: ../trace-across-files/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-rename-across-files — renaming a declared id updates every `depends` edge, in named files, that names it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Same-file rename is [rename](../rename/README.md). The places to change come from [trace-across-files](../trace-across-files/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool renames a declared id in an opted-in file and updates every `depends` edge that names it, in that file and in the other files the caller names, leaving every other character of those files as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#704 -->

Today a same-file rename leaves a `depends` edge in another file pointing at the old id. An agent doing the rename may miss that edge, and `instruction check` can only report the damage after the fact.

## Key terms

- **K1** (derived) **across-files rename**: the same-file rename of a declaration, plus a rewrite of every `depends` edge of each named other file whose path and address name that same declaration. What a named override ([statement-override](../../reference/statement-override/spec.md) K51) says of that declaration counts too, as [Overrides](#overrides) says.
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#704, cyber-agentkit#750 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#704, cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), rename in [rename](../rename/README.md), and across-files trace in [trace-across-files](../trace-across-files/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier, rename, trace-across-files -->

## Non-goals

- **N1** (directed) Mentions. A mention of the id is rewritten with it. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Delete, move, split, and merge across files. Those operations need their own later slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) Walking a directory for files the caller did not name. The caller names the files to update.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N4** (induced) A `depends` edge that names a file as a whole, with no address. That edge depends on the file, not on one section or entry.
  <!-- ail sdd.from: agent-instruction-language -->
- **N5** (derived) A `ref:` edge or a URL. Those name a reference or a remote target, not a file path this slice rewrites. In an override of the renamed file, one that names that file is not left out ([Overrides](#overrides)).
  <!-- ail from: agent-instruction-language, cyber-agentkit#942 -->
  <!-- ail sdd.from: agent-instruction-language, cyber-agentkit#942 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits opted-in instruction files | Rename a declared id and keep every `depends` edge, in that file and in each named other file, pointing at it |
| A2 | A2 instruction file author (never invokes) | Have the rest of each named file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool renames a declared id across named files (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to rename an address to a new id, and names other files whose `depends` edges should follow.
- **Entry points:** library call, primary; command `instruction rename`.
- **Inputs:** the file text, its path, the address of the declaration, the new id, and the text and path of each other file to update; and each cited key the caller names.
- **Success:** the declaration holds the new id, every same-file `depends` edge that named it names the new id, every `depends` edge of a named other file whose path and address named that declaration names the new id, every mention and cited item the rename rewrites names the declaration, or goes through it, under the new id, each override in the named files says of the new id what it said of the old one, and every other character of those files is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.3** (assumed) A new id that is not valid for that declaration, or that would duplicate another id, is not rewritten.
    <!-- ail -->
  - **UC1.4** (assumed) No other file is named: the rewrite is the same-file rename.
    <!-- ail -->
  - **UC1.5** (assumed) A named other file that does not opt in is left as written.
    <!-- ail -->
  - **UC1.6** (assumed) An override in a named file cannot follow the new id: nothing is rewritten.
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** a named other file holds the old id in prose or inside a fenced code block, and no `depends` edge of that file names that id.
- **Entry points:** library call, primary; command `instruction rename`.
- **Inputs:** the same files, address, and new id as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration and the `depends` edges, mentions, and cited items that name it or go through its id, and what a named override says of the declaration ([Overrides](#overrides)).

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Renaming a uniquely named declaration writes the new id at that declaration, as [rename](../rename/README.md) R1 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#704 -->
- **R2** (directed) Every same-file `depends` edge whose address named that declaration names the new id after the rewrite, as [rename](../rename/README.md) R2 says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#704, cyber-agentkit#750 -->
- **R3** (directed) Every `depends` edge of each named other opted-in file whose path names the renamed file and whose address named that declaration names the new id after the rewrite. An address that used an id path keeps the rest of that path. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#704 -->
- **R4** (accepted) Every character outside the rewritten declaration, those edges, and the mentions and cited items the rename rewrites, the seals it renews, and what it updates in an override, is unchanged, in the renamed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933, Council 2026-12-27 -->
- **R5** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R6** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R7** (induced) A new id that is not valid for that declaration, or that would duplicate another id of the same kind, is not rewritten. (UC1.3)
  <!-- ail sdd.from: instruction-model -->
- **R8** (induced) With no other file named, the rewrite is the same-file rename. (UC1.4)
  <!-- ail sdd.from: rename#R1 -->
- **R9** (approved) A named other file that does not opt in is left as written. It does not stop the rename. (UC1.5)
  <!-- ail from: Council 2026-12-22 -->
  <!-- ail sdd.from: instruction-model#R1; sdd.decided-by: Council 2026-12-22 -->
- **R10** (induced) A `depends` edge that names the renamed file as a whole, with no address, is left as written. (UC1)
  <!-- ail sdd.from: agent-instruction-language -->
- **R11** (derived) When the rename is refused, no named file is rewritten. (UC1.1, UC1.2, UC1.3, UC1.6)
  <!-- ail from: cyber-agentkit#942, cyber-agentkit#704 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#704 -->

**Look-alikes** (UC2)

- **R12** (induced) Characters that match the old id in prose or inside a fenced code block of a named other file stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Adapters** (UC1)

- **R13** (approved) The command `instruction rename` with no other file named writes as the same-file rename does. With other files named, it writes each rewritten named file, and writes none of them when the rename is refused. The caller names each other file; neither the library nor the command walks a directory. (UC1, UC1.4)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#704, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#704, cyber-agentkit#750 -->

### Cited uses

- **R14** (approved) A rename follows the id into each cited key ([trace](../trace/README.md) K3) of each named other opted-in file: after it, each cited item there that named the declaration or went through its id does so under the new id. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R15** (approved) The command `instruction rename` takes each cited key the caller names, and reads those keys in the changed file and in each named other file. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R16** (assumed) A cited use in a named other file whose range cannot be rewritten, or that would break, that is, name nothing, more than one declaration, or another declaration than it names now, refuses the rename with the same code as for an edge. The refusal names the file and the key, and no named file is rewritten. (UC1)
  <!-- ail -->
- **R17** (assumed) Seals in each named other file are renewed, or left broken, as those of the renamed file are ([rename](../rename/README.md)). (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R18** (assumed) The answer names each seal renewed in any of these files, by file, address, and line, and the command `instruction rename` prints them. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

### Overrides

- **R19** (assumed) Which named files are overrides of the renamed file, and what in them is a use of a declaration, is as [trace-across-files](../trace-across-files/README.md) R15 and R17 say. The renamed file may itself be an override; it is changed like any other file, so a replacement whose label it changes becomes an added statement. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R20** (accepted) A rename also updates each override in the named files: the label of its statement, the IDs its `remove` names, and its `over` value. (UC1)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R21** (assumed) The `over` values a rename updates are those written over a statement whose words the rename changed, such as one that mentions the id. Each is updated only when it matched before; one that did not match stays as written. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R22** (assumed) Every citation in an override that names the declaration, or goes through its id, follows the rename. So does the label of its section that matches the renamed section by that id ([statement-override](../../reference/statement-override/spec.md) R254). When a label of the override changes, so does each citation of it in the named files. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R23** (assumed) A rename that would leave an override naming nothing, or another statement than before, is refused and names the override. That is so when the override already adds a statement or a section under the new ID, or a range in its `remove` takes in the old one. (UC1.6)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q4: Is an override found only among the named files, and do its `over` value, its citations, and a clash behave as written (R19, R21, R22, R23, UC1.6)? It is assumed.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [rename](../rename/README.md), [trace-across-files](../trace-across-files/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
