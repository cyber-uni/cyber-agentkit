---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - apply-enhancement.test.ts
---

# Write one approved change into an instruction file's text

## Intent

Applies one change the owner approved to an instruction file's text: rewrite the text of a section found by its key, or
add a section the file lacks with its id comment. It is the library function `applyEnhancement`, pure over the text and
answering the new text or a refusal with its code. It decides nothing about what to offer.

- E1 (induced, amend#R18, UC4): a rewrite reaches the section by its key, so it still reaches a section whose heading
  the owner reworded; the heading line, the id comment, and every other part of the file stay as they were.
- E2 (induced, amend#R21, UC4.3): a file that does not opt in is refused as `not-opted-in`, and no text is returned.
- E3 (induced, instruction-enhance#R32, amend#R45): an addition writes the section's heading, an id comment for its key
  (the whole key on a top-level section, its last id on a nested one), and its text, at the end of the file; the section
  is found by its key afterwards.
- E4 (induced, instruction-model#R1): an addition under a nested key goes at the end of its parent section, and is
  refused as `parent-missing` when the file holds no parent.
- E5 (induced, amend#R19): a refusal changes nothing: an addition of a section the file holds is `section-exists`, a
  write to a section held twice is `held-twice`, to one the file lacks is `section-not-found`, and a write that would
  leave the section unfound after it is `not-accepted`, and a rewrite whose text opens with a heading line is
  `heading-in-body`.
- E6 (induced, instruction-enhance#R26): a leading BOM and the file's CRLF line endings are kept.
- E7 (induced, instruction-model#R4): a rewrite replaces the section's own text and that of its subsections with no id,
  and leaves each subsection with an id of its own, and every later section, as they were.
- E8 (induced, instruction-enhance#R2): the same input gives the same result, and the input text is not changed.
- E9 (induced, amend#R54, R18, instruction-enhance#R47, UC4): a rewrite that replaces the owner's subsections without an id
  keeps the section's heading line and its id comment, and the subsection with an id stays after the new text. An owner's subsection without an id that sat after a subsection
  with an id, and that the new text still ends with, stays after that subsection, in the owner's original order.
- E10 (induced, instruction-model#R40, amend#R82): a top-level addition to an `AGENTS.md` or `CLAUDE.md` that ends in a
  managed region goes before the region, so the region stays last and no section absorbs it; elsewhere it goes at the
  end of the file.
- E11 (induced, instruction-model#R40): a child added under the last section before a managed region keeps one blank line
  between the new section and the region.
- E12 (induced, amend#R88, instruction-format#R5, instruction-model#R42): a rewrite reaches a section whose id comment is
  on the first non-blank line after its heading, as format writes it, and keeps the blank line and the id comment; an
  addition writes the canonical form of instruction-format R5, one blank line between the heading and the id comment
  and one after it, so a file that was canonical before either write is canonical after it.
- E13 (induced, amend#R88, instruction-model#R42, R61): a rewrite keeps under the heading the run of comments the parser
  reads as the heading's (`heading-annotation-run.spec.md`), another tool's comment and a comment over several lines in it
  too, and replaces everything after it: a comment after a blank line below the run, or one indented as code, is the
  section's text. CRLF line ends are read the same.
- E14 (induced, amend#R88, instruction-format#R5, R27): an addition writes the id comment first in the run of comments the
  section holds under its heading, so each of them is still read, and changes only the blank lines around that run; the
  blank lines in the rest of the section, a code block's included, stay as written.
