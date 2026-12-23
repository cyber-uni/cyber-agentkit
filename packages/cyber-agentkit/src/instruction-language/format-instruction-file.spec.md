---
implements:
  - ../../.agents/spec/instruction-format/README.md
tests:
  - format-instruction-file.test.ts
metadata:
  ail: "1.0"
---

# Format an instruction file: text in, canonical text out

## Intent

Renders the text of an opted-in instruction file in canonical form (instruction-format#K1), through the model and the
file reader's layout of its annotation comments, or says why it does not: the file does not opt in, or it is refused
(instruction-format#K2). It is pure: it reads no file and writes none, so a caller passes the text, and `lookup` finds
the other files the edges name, as `checkInstructionModel` takes it (instruction-check E21). Only annotation comments and the blank lines around
them change; every other line comes out as it went in.

- **E1** (induced) a section's annotations become one `ail` comment on the first non-blank
  line after its heading, `id` first, then `depends`, then the other keys in the order written, a prefixed key
  (`sdd.state`) as any other. An element's annotations sit in a run of comment lines, as the reader reads them: from the
  first comment the element takes to the last comment line right after its last annotation. The merged annotation takes
  the place of the element's first annotation, the others go, and a comment that is not an annotation in the run stays
  where it is, byte for byte.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R1, .agents/spec/instruction-format/README.md R10, .agents/spec/instruction-format/README.md R27 -->
- **E2** (induced) in a file that opts in with the comment form, the file annotation is
  one comment, the version first, then `id`, then `depends`, then the other keys. With no text before the first heading,
  it is the first line of the body; with text before the heading, it is the line right before the heading; in a file
  with no heading, it is the first line of the body. Either way one blank line follows it. The blank lines after the
  comment's old place go with it when it stood after a blank line, at the start of the body, or before the heading; a
  comment between two lines of text leaves a blank line between them.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R2, .agents/spec/instruction-format/README.md R20, .agents/spec/instruction-format/README.md R23 -->
- **E3** (induced) an annotation is written with one space after `<!--`, after the tag, after `:`,
  after `;` and `,`, and before `-->`, on one line.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R3 -->
- **E4** (induced) the items of `depends` keep the author's order, and a repeated item stays.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R4 -->
- **E5** (induced) one blank line goes between a
  heading (a setext heading's underline) and the run of comment lines that holds its annotation. After the last comment
  of that run, format keeps a blank line when the source had one, and writes none when the source had none, whatever
  follows it: a paragraph, a list, a code block, or the next heading. Extra blank lines after the run collapse to one.
  Blank lines between the run's comments go, so the comments sit on consecutive lines. A managed region whose comments
  belong to the heading run is spaced as that run; a comment after the run is left as written. No blank line is left
  between a paragraph or a list item and its annotation, except one right after a comment that is not an annotation. The
  text ends with one line ending, whitespace-only lines before it removed. A blank line anywhere else is not touched.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R5, .agents/spec/instruction-format/README.md R22, .agents/spec/instruction-format/README.md R27, .agents/spec/instruction-format/README.md R32, .agents/spec/instruction-format/README.md R42, .agents/spec/instruction-model/heading-block/README.md R1, .agents/spec/instruction-model/heading-block/README.md R2, .agents/spec/instruction-model/heading-block/README.md R4 -->
- **E6** (induced) every line that is not an annotation or a blank line E5 names comes out as it
  went in, a criterion marker such as `* **C1** x` included.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R6, .agents/spec/instruction-format/README.md R9 -->
- **E7** (induced) a paragraph's annotation stays on the line right after it, and a list item's
  on its own line at the end of the item, indented to the item's text; an entry's keys take the order E1 gives.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R7, .agents/spec/instruction-format/README.md R20 -->
- **E8** (induced) a comment that is not an `ail` annotation, a malformed tagged one included, is
  left byte for byte. When an annotation of an element has text after its `-->`, every annotation of that element is
  left as written.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R11 -->
- **E9** (induced) a byte order mark and the line endings of the lines it does not write are kept;
  each line it writes ends with the file's first line ending (`\n` when the file has none).
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R12 -->
- **E10** (induced) formatting twice gives the bytes formatting once gives, and the model of
  the formatted text equals the model of the input, its positions aside; this holds for each example of the design
  document, a fragment with no opt-in of its own read after the opt-in comment.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R13, .agents/spec/instruction-format/README.md R19 -->
- **E16** (induced) formatting each example of the design document gives a text that Prettier's
  Markdown formatting (Prettier 3.10.3, recorded once as fixtures) leaves unchanged.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R41 -->
- **E17** (induced) for each design example and for one file per case (an annotation
  directly before the next heading, text before the file's comment, an annotation directly followed by a comment that is
  not an annotation, and a managed region opened right after an annotation), Prettier's output of the formatted text
  formats as `canonical`, and formatting Prettier's output of the input gives a text Prettier leaves unchanged; Prettier's
  outputs are recorded once as fixtures. A blank line Prettier adds inside a managed region is left as Prettier wrote it.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R41, .agents/spec/instruction-format/README.md R22, .agents/spec/instruction-format/README.md R23, .agents/spec/instruction-format/README.md R42 -->
- **E11** (induced) a file that does not opt in, one that declares only the untagged form
  included, answers `not-opted-in` and no text.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R8, .agents/spec/instruction-format/README.md UC1.5 -->
- **E12** (induced) a file whose model reports an error the check fails on (a duplicate id, an invalid id, an unresolved edge), that holds
  a tagged comment the model skips, or that holds the same key (the version included) in two annotations of one element
  answers `refused` with those problems, as `checkInstructionFile` reports them (a repeated key as `repeated-key`), and
  no text. Any error `checkInstructionFile` fails on refuses the file, an invalid id included; a malformed tagged comment such as `<!-- ail id -->` is not a skipped one and does not refuse it (R30).
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R17, .agents/spec/instruction-format/README.md K2 -->
- **E13** (induced) a file already in canonical form answers `canonical` with its own text; one
  that changes answers `formatted` with the new text; the same text gives the same answer each time.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R18 -->
- **E14** (assumed) when the rendered text, parsed again, would read to a model other than the one read from the input (the order of the keys aside, which E1 and E2 change), the
  file is refused with an `unsafe-format` problem and no text, so format never changes what the file means. The problem
  is of the whole file, not of one annotation, so it sits on line 1.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R19, .agents/spec/instruction-format/README.md R17 -->
- **E15** (induced) when a line that is neither blank nor a comment sits between an element and
  its last annotation, the file is refused with an `unplaced-annotation` problem (E12), so none of that element's
  annotations is rewritten.
  <!-- ail sdd.from: .agents/spec/instruction-format/README.md R17, .agents/spec/instruction-format/README.md R11 -->
