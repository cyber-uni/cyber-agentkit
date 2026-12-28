---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.trace: ../trace/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-rename — renaming a declared id updates that declaration and every same-file `depends` edge that names it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). The places to change come from [trace](../trace/README.md). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool renames a declared id in an opted-in file and updates every same-file `depends` edge that names it, leaving every other character of the file as written.
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#704 -->

Today renaming an id is a text search. The same characters in prose or in a fenced code block change too, and a `depends` edge that used a trailing id path is easy to miss.

## Key terms

- **K1** (induced) **rename**: replace a declared id with a new id of the same kind, and rewrite every same-file `depends` address that named the old declaration so it names the new one.
  <!-- ail sdd.decided-by: cyber-agentkit#704, cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), and trace in [trace](../trace/README.md).
  <!-- ail sdd.from: instruction-model#K4, instruction-model#K9, instruction-model#K12, instruction-model#K13, identifier, trace -->

## Non-goals

- **N1** (directed) Mentions. A mention of the id is rewritten with it. The [mentions](../mentions/README.md) spec states the rule.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N2** (directed) Delete, move, and split. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) are later slices.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file; [rename-across-files](../rename-across-files/README.md) covers edges in named files.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Rename a declared id and keep every same-file `depends` edge pointing at it |
| A2 | A2 instruction file author (never invokes) | Have the rest of the file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool renames a declared id in one file (A1, A2)
<!-- ail -->

- **Trigger:** a tool asks to rename an address to a new id.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the declaration, and the new id; and each cited key the caller names.
- **Success:** the declaration holds the new id, every same-file `depends` edge that named it names the new id, every mention and cited item the rename rewrites names the declaration, or goes through it, under the new id, and every other character is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
    <!-- ail -->
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
    <!-- ail -->
  - **UC1.3** (assumed) A new id that is not valid for that declaration, or that would duplicate another id, is not rewritten.
    <!-- ail -->

### **UC2** (assumed) — Look-alike text stays as written (A2)
<!-- ail -->

- **Trigger:** the file holds the old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file, address, and new id as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration and the `depends` edges, mentions, and cited items that name it or go through its id.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Renaming a uniquely named declaration writes the new id at that declaration. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#704 -->
- **R2** (directed) Every same-file `depends` edge whose address named that declaration names the new id after the rewrite. An address that used an id path keeps the rest of that path. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#704, cyber-agentkit#750 -->
- **R3** (approved) Every character outside the rewritten declaration, those edges, and the mentions and cited items the rename rewrites, and the seals it renews, is unchanged. (UC1)
  <!-- ail from: cyber-agentkit#865, Council 2026-12-24 -->
  <!-- ail sdd.decided-by: cyber-agentkit#750, Council 2026-12-24, cyber-agentkit#865, cyber-agentkit#933 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R5** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model#R48 -->
- **R6** (induced) A new id that is not valid for that declaration, or that would duplicate another id under the same parent, is not rewritten. (UC1.3)
  <!-- ail sdd.from: instruction-model -->

**Look-alikes** (UC2)

- **R7** (induced) Characters that match the old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R8** (induced) The change is refused, and nothing is written, when any edge or mention would name nothing, more than one declaration, or another declaration than it names now. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
**Cited uses** (UC1)

- **R9** (approved) A rename follows the id into each cited key ([trace](../trace/README.md) K3): after it, each cited item that named the declaration or went through its id does so under the new id, so none is left stale. (UC1)
  <!-- ail from: cyber-agentkit#750, Council 2026-12-24 -->
  <!-- ail sdd.from: cyber-agentkit#750; sdd.decided-by: Council 2026-12-24, cyber-agentkit#750 -->
- **R10** (assumed) A cited item is rewritten as a mention is: it keeps its short key and the rest of its id path, and a bare item stays bare, or is written with `#` when the new id is not a bare Identifier. The rename is refused, with nothing written, when a range cannot be rewritten or a cited use would break, that is, name nothing, more than one declaration, or another declaration than it names now, with the same code as for an edge, and the refusal names the key. (UC1)
  <!-- ail -->
- **R11** (assumed) When the rename changes words that a valid seal covers, a section's or a statement's, the heading it rewrites included, it writes that seal again for the new words. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R12** (assumed) A seal that was broken before the rename is left as written. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->
- **R13** (assumed) The answer names each seal the rename renewed, by file, address, and line. (UC1)
  <!-- ail sdd.from: cyber-agentkit#933 -->

## Open questions

None.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
