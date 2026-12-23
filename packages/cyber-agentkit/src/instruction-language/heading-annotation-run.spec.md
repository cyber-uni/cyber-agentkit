---
implements:
  - ../../.agents/spec/instruction-model/README.md
  - ../../.agents/spec/instruction-format/README.md
  - ../../.agents/spec/reference/annotations/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
  - ../../.agents/spec/instruction-enhance/judge/README.md
tests:
  - heading-annotation-run.test.ts
imports:
  heading-comments: ../../.agents/spec/instruction-model/heading-comments/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
  annotations: ../../.agents/spec/reference/annotations/README.md
  judge: ../../.agents/spec/instruction-enhance/judge/README.md
  amend: ../../.agents/spec/instruction-enhance/amend/README.md
  instruction-format: ../../.agents/spec/instruction-format/README.md
metadata:
  ail: "1.0"
---

# Read and write the run of comments under a heading

## Intent

Reads the comments under a heading as the instruction parser reads them, the one rule for every tool that keeps a
section's annotation with its heading or leaves it out of the section's text: reference composition, `enhance`'s
rewrite and adoption, and the judge's found text. It also writes a new tagged comment into that run so each annotation
of it is still read. It is pure over the lines it is given, with `\r` line ends read as the parser reads them.

- **E1** (induced) after the heading, blank lines are
  passed over; the comments from the first non-blank line, one over several lines too, form the run, and blank lines
  between those comments do not end it. Any other line, a comment indented by four spaces or more, or a comment that
  does not close ends it. The parser reads the same comments as the heading's: each comment of the run is one the parser
  anchors to that heading.
  <!-- ail sdd.from: heading-comments#R4, instruction-model#R42, instruction-model#R58, instruction-model#R61 -->
- **E2** (induced) the run is the heading's annotation when any comment of it is a tagged comment
  that parses; a comment without the tag among them is part of the run, not a stop.
  <!-- ail sdd.from: instruction-model#R41, instruction-model#R61 -->
- **E3** (induced) a run stays with the heading when it
  holds an annotation, or when it stands on the line right after the heading. A run of comments without the tag after a
  blank line is the section's text, as it was written.
  <!-- ail sdd.from: annotations#R181, annotations#R182, annotations#R183, judge#R36 -->
- **E4** (induced) a new tagged comment is written into the run in
  the canonical form format writes: one blank line between the heading and the run, and one blank line before the text.
  When the run holds an annotation, the new comment's keys go into it: one `ail` comment, rendered as format renders it
  (`annotations.spec.md` E7), `id` first, in the place of the run's first annotation, the run's other annotations gone
  into it and each comment without the tag where it stood. When the run holds no annotation, or one with text after its
  `-->` (which format keeps as written), the new comment is the run's first line and the run's comments follow it. Every
  annotation of the run is still read. A run that does not stay with the heading stays text after the new comment. Blank
  lines that end the lines given are kept.
  <!-- ail sdd.from: amend#R88, amend#R89, amend#R90, instruction-format#R1, instruction-format#R5, instruction-format#R26, instruction-format#R27 -->
- **E5** (induced) a line ending in `\r` reads as the same line without it.
  <!-- ail sdd.from: instruction-model#R42 -->
