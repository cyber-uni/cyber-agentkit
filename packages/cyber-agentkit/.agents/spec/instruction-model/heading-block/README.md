---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.instruction-format: ../../instruction-format/README.md
  ail.imports.annotations: ../../reference/annotations/README.md
  ail.imports.heading-comments: ../heading-comments/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-heading-block — format and composition space a heading's comments as one block

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#742](https://github.com/cyber-uni/cyber-agentkit/issues/742). Related: [heading-comments](../heading-comments/README.md) ([#743](https://github.com/cyber-uni/cyber-agentkit/issues/743)).

## What

- **G1** (decided) Format and composition space a heading's comments as one block: one blank line after the heading, the comments in the order written, and after the last comment the blank line the source already had, or none.
  <!-- ail sdd.decided-by: cyber-agentkit#742, cyber-agentkit#735 {Q8, O94} -->

Today format adds a blank line after a heading's annotation, and never after a comment that is not an annotation. The same two comments therefore come out with different spacing depending on which one comes last. Composition always writes a blank line after the comments. An author, and `format --check`, then see two layouts for one heading.

## Key terms

- **K1** (derived) **heading block**: the comments that follow a heading, as [heading-comments](../heading-comments/README.md) K1 reads them.
  <!-- ail sdd.decided-by: cyber-agentkit#742, cyber-agentkit#743 -->
- **K2** (derived) Shared: [instruction-format](../../instruction-format/README.md) K1, [reference annotations](../../reference/annotations/README.md) R171.
  <!-- ail from: instruction-format#K1, annotations#R171 -->

## Non-goals

- **N1** (decided) Changing which comments describe a heading. That is [heading-comments](../heading-comments/README.md).
  <!-- ail sdd.decided-by: cyber-agentkit#743 -->
- **N2** (decided) Mentions. The [mentions](../mentions/README.md) spec covers them ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->
- **N3** (derived) A paragraph's or a list item's annotation spacing. Those placements stay as [instruction-format](../../instruction-format/README.md) R5 says.
  <!-- ail from: instruction-format#R5 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 author, person or agent, who formats an instruction file | Get one spacing for a heading's comments, whichever comment comes last |
| A2 | A2 tool that composes a layered reference | Write the same spacing format writes, so composed output and a formatted source agree |
| A3 | A3 tool that owns a comment-led HTML region (never invokes) | Keep the region's own lines as written, with no blank line inserted after its comments |

## Use cases

### **UC1** — An author formats a heading's comments (A1)

<!-- ail seal: 5fdd5d98 -->

(decided)

- **Trigger:** an author asks to format an opted-in file whose heading is followed by comments.
- **Entry points:** command `instruction format`, primary; library call `formatInstructionFile`.
- **Inputs:** the file text and its path.
- **Success:** the heading has one blank line before its comments, the comments stay in the order written, and the line after the last comment keeps the blank line the source had, or none.
- **Extensions:**
  - **UC1.1** (decided) The source had no blank line after the last comment: format writes none.
    <!-- ail -->
  - **UC1.2** (assumed) A file that does not opt in is left unchanged.
    <!-- ail -->

### **UC2** — Composition writes the same block (A2, A3)

<!-- ail seal: 61612b22 -->

(decided)

- **Trigger:** a tool composes a layered reference whose section has comments under its heading.
- **Entry points:** library call that resolves a reference, primary.
- **Inputs:** the layered documents.
- **Success:** the composed section uses the same heading-block spacing UC1 writes.
- **Extensions:** none, composition writes the layout; it does not invent a second one.

## Criteria

**Format** (UC1)

- **R1** (decided) Format writes one blank line between a heading and its comments. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#742, cyber-agentkit#735 {Q8, O94} -->
- **R2** (decided) After the last comment of a heading block, format keeps a blank line when the source had one, and writes none when the source had none, whatever the last comment is and whatever comes next. More than one blank line there collapses to one. (UC1, UC1.1)
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#742, cyber-agentkit#735 {Q8, O94} -->
- **R3** (derived) A file that does not opt in is left unchanged. (UC1.2)
  <!-- ail from: instruction-format#UC1.1 -->
- **R4** (derived) Comments of a heading block that the source wrote with blank lines between them are written on consecutive lines. (UC1)
  <!-- ail from: heading-comments#N2 -->

**Composition** (UC2)

- **R5** (decided) Composition writes a heading block with the same spacing R1 and R2 give format. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#742 -->

## Open questions

None.

## References

- Issue [#742](https://github.com/cyber-uni/cyber-agentkit/issues/742). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Related [#743](https://github.com/cyber-uni/cyber-agentkit/issues/743).
- Owner decision on [cyber-agentkit#735](https://github.com/cyber-uni/cyber-agentkit/pull/735): format and composition write one blank line after the heading, and after the comments keep what the source had.
- [instruction-format](../../instruction-format/README.md), [reference resolve](../../reference/resolve/README.md), [heading-comments](../heading-comments/README.md).
