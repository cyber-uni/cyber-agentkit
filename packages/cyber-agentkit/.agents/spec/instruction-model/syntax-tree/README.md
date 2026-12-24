---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-model: ../README.md
  ail.imports.identifier: ../identifier/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-syntax-tree — an opted-in instruction file is read into a syntax tree of its Markdown and AIL nodes

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Mentions are covered by [mentions](../mentions/README.md) ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).

## What

- **G1** (directed) An opted-in instruction file is read into a syntax tree whose nodes keep exact source positions, so a tool can find, trace, and later rewrite ids without searching the raw text.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

Before this slice, the reader walked the file line by line and returned a model of sections, entries, and edges. A tool that needs every mention of an id, or that must rewrite one node and leave the rest of the file byte for byte, had no tree to walk. The line reader also reimplemented parts of Markdown, so a construct the reimplementation missed was invisible to the model.

## Key terms

- **K1** (induced) **syntax tree**: the Markdown nodes of an opted-in file, each with its source range, plus the AIL nodes that overlay them: annotations, Identifiers, sections, entries, and edges.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K2, K3, K4, K12, and Identifier in [identifier](../identifier/README.md).
  <!-- ail sdd.from: instruction-model#K2, instruction-model#K3, instruction-model#K4, instruction-model#K12, identifier -->

## Non-goals

- **N1** (directed) Trace, rename, delete, and re-render. Those operations of [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750) need this tree first. Their API, and how they apply across files, are in [trace](../trace/README.md) and the operation specs.
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N2** (directed) Mention syntax. The [mentions](../mentions/README.md) spec covers it ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739, cyber-agentkit#750 -->
- **N3** (approved) Removing `parseInstructionFile`. The model stays the published view, and is read from the same Markdown parse as the tree.
  <!-- ail from: Council 2026-12-22, cyber-agentkit#750 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#750 -->
- **N4** (induced) A CLI command. This slice is the library read.
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 tool that reads an opted-in instruction file | Walk a tree of the file's Markdown and AIL nodes, each with its source range |
| A1.2 | A1 | Keep using the current model while the tree is added |
| A2 | A2 instruction file author (never invokes) | Have a later rewrite leave untouched text as written |

## Use cases

### **UC1** (directed) — A tool reads an opted-in file as a tree (A1.1)
<!-- ail -->

- **Trigger:** a tool asks for the syntax tree of an opted-in file.
- **Entry points:** library call, primary.
- **Inputs:** the file text and its path.
- **Success:** the tree holds the file's Markdown nodes and its AIL nodes, each with a source range that matches the text.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in yields no tree.
    <!-- ail -->
  - **UC1.2** (assumed) A fenced code block is one node; its contents are not read as headings, labels, or annotations.
    <!-- ail -->

### **UC2** (assumed) — The current model is still available (A1.2)
<!-- ail -->

- **Trigger:** a tool asks for the model of the same opted-in file.
- **Entry points:** `parseInstructionFile`, primary.
- **Inputs:** the same text and path.
- **Success:** the model is a view over the same parse the tree is built from.
- **Extensions:** none, where the earlier line reader and CommonMark disagreed, the model follows CommonMark. A GFM table is the one addition: it is no heading and no entry.

## Criteria

**Tree** (UC1)

- **R1** (directed) An opted-in file yields a syntax tree. Each node names its kind and its source range: start and end offsets, and 1-based start and end lines, in the LF-normalized text with a leading BOM dropped. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R2** (directed) The Markdown nodes come from a CommonMark parse of the file body. A heading, list item, paragraph, fenced code block, HTML comment, and table the CommonMark parse finds is a node. (UC1, UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->
- **R3** (directed) An `ail` annotation, a bold leading Identifier on a list item or heading, a section, an entry, and a `depends` edge are AIL nodes on the tree, each pointing at the Markdown node it overlays. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#750, cyber-agentkit#753 -->
- **R4** (directed) A file that does not opt in yields no tree. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R5** (induced) Text inside a fenced code block is not an AIL node. (UC1.2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

**Model** (UC2)

- **R6** (induced) `parseInstructionFile` and the tree read one CommonMark parse of the file, so every section and entry of the model is a node of the tree, and what Markdown reads as code, a comment, or an HTML block declares nothing in either. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#750 -->

## Open questions

None.

## References

- Parser, answered on [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750): `mdast-util-from-markdown` on `micromark`, bundled like `yaml`, so a consumer of `cyber-agentkit/instruction-language` installs nothing extra. Positions come from that parse.
- Issue [#750](https://github.com/cyber-uni/cyber-agentkit/issues/750). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Mentions [#739](https://github.com/cyber-uni/cyber-agentkit/issues/739).
- [instruction-model](../README.md), [identifier](../identifier/README.md), [labels](../labels/README.md), [heading-labels](../heading-labels/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Grammar.
