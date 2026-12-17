---
implements:
  - ../../.agents/spec/instruction-format/README.md
tests:
  - format-instruction-file.test.ts
---

# Format an instruction file: text in, canonical text out

## Intent

Renders the text of an opted-in instruction file in canonical form (instruction-format#K1), through the model and the
file reader's layout of its annotation comments, or says why it does not: the file does not opt in, or it is refused
(instruction-format#K2). It is pure: it reads no file and writes none, so a caller passes the text, and `lookup` finds
the other files the edges name, as `checkInstructionModel` takes it (instruction-check E21). Only annotation comments and the blank lines around
them change; every other line comes out as it went in.

- E1 (induced, instruction-format#R1, R10): a section's annotations become one `ail` comment on the line right after its
  heading, `id` first, then `depends`, then the other keys in the order written, a prefixed key (`sdd.state`) as any
  other; a comment that is not an annotation among them keeps its bytes and comes after the merged one.
- E2 (induced, instruction-format#R2, R20, R23): in a file that opts in with the comment form, the file annotation is
  one comment, the version first, then `id`, then `depends`, then the other keys. With no text before the first heading,
  it is the first line of the body, followed by one blank line; with text before the heading, it is the line right
  before the heading; in a file with no heading, it is the first line of the body, followed by one blank line.
- E3 (induced, instruction-format#R3): an annotation is written with one space after `<!--`, after the tag, after `:`,
  after `;` and `,`, and before `-->`, on one line.
- E4 (induced, instruction-format#R4): the items of `depends` keep the author's order, and a repeated item stays.
- E5 (induced, instruction-format#R5, R22): no blank line is left between an element and its annotation; after a
  section's annotation there is one blank line before the body (a paragraph, a list, a code block, a comment, or a
  managed region), and the blank lines before a heading that comes next are left as written; the text ends with one
  line ending and no blank line. A blank line anywhere else is not touched.
- E6 (induced, instruction-format#R6, R9): every line that is not an annotation or a blank line E5 names comes out as it
  went in, a criterion marker such as `* **C1** x` included.
- E7 (induced, instruction-format#R7, R20): a paragraph's annotation stays on the line right after it, and a list item's
  on its own line at the end of the item, indented to the item's text; an entry's keys take the order E1 gives.
- E8 (induced, instruction-format#R11): a comment that is not an `ail` annotation, a malformed tagged one included, is
  left byte for byte. When an annotation of an element has text after its `-->`, every annotation of that element is
  left as written.
- E9 (induced, instruction-format#R12): a byte order mark and the line endings of the lines it does not write are kept;
  each line it writes ends with the file's first line ending (`\n` when the file has none).
- E10 (induced, instruction-format#R13, R19): formatting twice gives the bytes formatting once gives, and the model of
  the formatted text equals the model of the input, its positions aside; this holds for each example of the design
  document.
- E11 (induced, instruction-format#R8, UC1.5): a file that does not opt in, one that declares only the untagged form
  included, answers `not-opted-in` and no text.
- E12 (induced, instruction-format#R17, K2): a file whose model reports an error the check fails on (a duplicate id, an invalid id, an unresolved edge), that holds
  a tagged comment the model skips, or that holds the same key (the version included) in two annotations of one element
  answers `refused` with those problems, as `checkInstructionFile` reports them (a repeated key as `repeated-key`), and
  no text. Any error `checkInstructionFile` fails on refuses the file, an invalid id included; a malformed tagged comment such as `<!-- ail id -->` is not a skipped one and does not refuse it (R30).
- E13 (induced, instruction-format#R18): a file already in canonical form answers `canonical` with its own text; one
  that changes answers `formatted` with the new text; the same text gives the same answer each time.
- E14 (assumed, instruction-format#R19, R17): when the rendered text, parsed again, would read to a model other than the one read from the input (the order of the keys aside, which E1 and E2 change), the
  file is refused with an `unsafe-format` problem and no text, so format never changes what the file means. The problem
  is of the whole file, not of one annotation, so it sits on line 1.
- E15 (induced, instruction-format#R17, R11): when a line that is neither blank nor a comment sits between an element and
  its last annotation, the file is refused with an `unplaced-annotation` problem (E12), so none of that element's
  annotations is rewritten.
