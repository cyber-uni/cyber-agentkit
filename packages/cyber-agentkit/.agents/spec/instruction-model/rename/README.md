---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
---

# instruction-rename — renaming a declared id updates that declaration and every same-file `depends` edge that names it

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issues [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) and [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). The places to change come from [trace](../trace/README.md). Mentions wait on [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) A tool renames a declared id in an opted-in file and updates every same-file `depends` edge that names it, leaving every other character of the file as written.
  <!-- ail sdd.from: #750, #704 -->

Today renaming an id is a text search. The same characters in prose or in a fenced code block change too, and a `depends` edge that used a trailing id path is easy to miss.

## Non-goals

- **N1** (directed) Mentions. A mention is updated when [mentions](../mentions/README.md) settles its surface form ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.from: #739, #750 -->
- **N2** (directed) Delete, move, and split. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) are later slices.
  <!-- ail sdd.from: #750 -->
- **N3** (induced) An edge in another file. This slice rewrites one opted-in file.
  <!-- ail sdd.from: #750 open question on operations across files -->
- **N4** (induced) A CLI command. This slice is the library rewrite.
  <!-- ail sdd.from: #750 -->

## Key terms

- **K1** (induced) **rename**: replace a declared id with a new id of the same kind, and rewrite every same-file `depends` address that named the old declaration so it names the new one.
  <!-- ail sdd.from: #704, #750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K4, K9, K12, K13, Identifier in [identifier](../identifier/README.md), and trace in [trace](../trace/README.md).

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that edits an opted-in instruction file | Rename a declared id and keep every same-file `depends` edge pointing at it |
| A2 | A2 instruction file author (never invokes) | Have the rest of the file stay byte for byte as written |

## Use cases

### **UC1** (directed) — A tool renames a declared id in one file (A1, A2)

- **Trigger:** a tool asks to rename an address to a new id.
- **Entry points:** library call, primary.
- **Inputs:** the file text, its path, the address of the declaration, and the new id.
- **Success:** the declaration holds the new id, every same-file `depends` edge that named it names the new id, and every other character is unchanged.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not rewritten.
  - **UC1.2** (directed) An address that names no declaration, or more than one, is not rewritten.
  - **UC1.3** (induced) A new id that is not valid for that declaration, or that would duplicate another id, is not rewritten.

### **UC2** (induced) — Look-alike text stays as written (A2)

- **Trigger:** the file holds the old id in prose or inside a fenced code block.
- **Entry points:** library call, primary.
- **Inputs:** the same file, address, and new id as UC1.
- **Success:** that look-alike text is unchanged.
- **Extensions:** none, this slice rewrites only the declaration and the `depends` edges that name it.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) Renaming a uniquely named declaration writes the new id at that declaration. (UC1)
  <!-- ail sdd.from: #704 -->
- **R2** (directed) Every same-file `depends` edge whose address named that declaration names the new id after the rewrite. An address that used an id path keeps the rest of that path. (UC1)
  <!-- ail sdd.from: #704, #750 -->
- **R3** (directed) Every character outside the rewritten declaration and those edges is unchanged. (UC1)
  <!-- ail sdd.from: #750 -->
- **R4** (directed) A file that does not opt in is not rewritten. (UC1.1)
  <!-- ail sdd.from: instruction-model R1 -->
- **R5** (directed) An address that names no declaration, or more than one, is not rewritten. (UC1.2)
  <!-- ail sdd.from: instruction-model R48 -->
- **R6** (induced) A new id that is not valid for that declaration, or that would duplicate another id of the same kind, is not rewritten. (UC1.3)
  <!-- ail sdd.from: instruction-model id grammars -->

**Look-alikes** (UC2)

- **R7** (induced) Characters that match the old id in prose or inside a fenced code block stay as written. (UC2)
  <!-- ail sdd.from: #750 -->

## Open questions

- **Q1** (directed, #750) How a rename that must update another file is applied together with this file. Recommendation: a later slice.
- **Q2** (directed, #739) When a mention is rewritten with the id. Recommendation: add that rewrite when the mentions spec settles its surface form.

This spec is not ready until Q1 and Q2 are answered.

## References

- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750), [#704](https://github.com/cyber-uni/cyber-agentkit/issues/704). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [trace](../trace/README.md), [syntax-tree](../syntax-tree/README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
