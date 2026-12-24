---
spec-type: behavioral
status: draft
metadata:
  ail: "1.0"
  ail.imports.instruction-format: ../../instruction-format/README.md
  ail.imports.instruction-model: ../README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-heading-comments — a heading's comments continue across blank lines

Child of [instruction-model](../README.md). Syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md). Slice of epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue [#743](https://github.com/cyber-uni/cyber-agentkit/issues/743). Related: [#742](https://github.com/cyber-uni/cyber-agentkit/issues/742).

## What

- **G1** (directed) A blank line between the comments under a heading does not end those comments, so an annotation after another tool's comment and a blank line still describes the heading.
  <!-- ail sdd.decided-by: cyber-agentkit#743, cyber-agentkit#735 {Q39, O92} -->

Today the comments under a heading stop at the first blank line. An annotation written after another tool's comment and a blank line is refused as unplaced, and the section gets no id.

## Key terms

- **K1** (induced) **heading comments**: the comments that follow a heading, after any blank lines between the heading and the first comment, and that continue across blank lines until the run ends.
  <!-- ail sdd.decided-by: cyber-agentkit#743 -->
- **K2** (induced) Shared: [instruction-model](../README.md) K3, R42, R58, R61.
  <!-- ail sdd.from: instruction-model#K3, instruction-model#R42, instruction-model#R58, instruction-model#R61 -->

## Non-goals

- **N1** (directed) A paragraph's or a list item's annotation. Those placements stay as [instruction-model](../README.md) R42 and R58 say.
  <!-- ail sdd.decided-by: cyber-agentkit#743 -->
- **N2** (induced) Format rewriting blank lines inside a heading's comments. Format still writes the canonical consecutive form.
  <!-- ail sdd.from: instruction-format#R27 -->
- **N3** (induced) Mentions. The [mentions](../mentions/README.md) spec covers them ([#739](https://github.com/cyber-uni/cyber-agentkit/issues/739)).
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#739 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 tool that reads an opted-in instruction file | Read a heading's annotation even when a blank line stands between the comments under that heading |
| A2 | A2 instruction file author (never invokes) | Put another tool's comment first and the annotation after a blank line, and keep the section's id |

## Use cases

### **UC1** (directed) — An annotation after a blank line still describes the heading (A1, A2)
<!-- ail -->

- **Trigger:** a tool reads an opted-in file whose heading is followed by a comment, a blank line, and a tagged annotation.
- **Entry points:** library call, primary.
- **Inputs:** the file text and its path.
- **Success:** the heading's section holds the id and the other keys of that annotation, and the annotation is not reported as unplaced.
- **Extensions:**
  - **UC1.1** (directed) A file that does not opt in is not read as a model.
    <!-- ail -->
  - **UC1.2** (assumed) A line that is not a comment still ends the heading's comments, so a tagged comment after that line describes nothing.
    <!-- ail -->

### **UC2** (assumed) — Consecutive comments still describe the heading (A1)
<!-- ail -->

- **Trigger:** a tool reads an opted-in file whose heading comments sit on consecutive lines.
- **Entry points:** library call, primary.
- **Inputs:** the same file form the reader already accepts.
- **Success:** those comments still describe the heading, as they do today.
- **Extensions:** none, this slice keeps the consecutive form and adds the form with blank lines between comments.

## Criteria

**Rewrite** (UC1)

- **R1** (directed) In an opted-in file, a tagged annotation under a heading describes that heading when only blank lines and comments stand between the heading and the annotation. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#743 -->
- **R2** (directed) That annotation is not an `unplaced-annotation` problem. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#743 -->
- **R3** (directed) A file that does not opt in is not read as a model. (UC1.1)
  <!-- ail sdd.from: instruction-model#R1 -->
- **R4** (approved) A line that is not a blank line and not a comment ends the heading's comments. A tagged comment after that line describes nothing. (UC1.2)
  <!-- ail from: Council 2026-12-22, cyber-agentkit#743 -->
  <!-- ail sdd.decided-by: Council 2026-12-22, cyber-agentkit#743 -->

**Consecutive form** (UC2)

- **R5** (induced) Comments on consecutive lines under a heading still describe that heading. (UC2)
  <!-- ail sdd.from: instruction-model#R61 -->

## Open questions

None.

## References

- Issue [#743](https://github.com/cyber-uni/cyber-agentkit/issues/743). Parent [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654). Related [#742](https://github.com/cyber-uni/cyber-agentkit/issues/742).
- [instruction-model](../README.md), [mentions](../mentions/README.md).
- [agent instruction language](../../../../../../docs/agent-instruction-language.md): Processing instructions, D1.
