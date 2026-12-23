---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - apply-enhancement.test.ts
metadata:
  ail: "1.0"
---

# Write one approved change into an instruction file's text

## Intent

Applies one change the owner approved to an instruction file's text: rewrite the text of a section found by its key, or
add a section the file lacks with its id comment. It is the library function `applyEnhancement`, pure over the text and
answering the new text or a refusal with its code. It decides nothing about what to offer.

- **E1** (induced) a rewrite reaches the section by its key, so it still reaches a section whose heading
  the owner reworded; the heading line, the id comment, and every other part of the file stay as they were.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R18, .agents/spec/instruction-enhance/amend/README.md UC4 -->
- **E2** (induced) a file that does not opt in is refused as `not-opted-in`, and no text is returned.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R21, .agents/spec/instruction-enhance/amend/README.md UC4.3 -->
- **E3** (induced) an addition writes the section's heading, an id comment for its key
  (the whole key on a top-level section, its last id on a nested one), and its text, at the end of the file; the section
  is found by its key afterwards.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R32, .agents/spec/instruction-enhance/amend/README.md R45 -->
- **E4** (induced) an addition under a nested key goes at the end of its parent section, and is
  refused as `parent-missing` when the file holds no parent.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R1 -->
- **E5** (induced) a refusal changes nothing: an addition of a section the file holds is `section-exists`, a
  write to a section held twice is `held-twice`, to one the file lacks is `section-not-found`, and a write that would
  leave the section unfound after it is `not-accepted`, and a rewrite whose text opens with a heading line is
  `heading-in-body`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R19 -->
- **E6** (induced) a leading BOM and the file's CRLF line endings are kept.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E7** (induced) a rewrite replaces the section's own text and that of its subsections with no id,
  and leaves each subsection with an id of its own, and every later section, as they were.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R4 -->
- **E8** (induced) the same input gives the same result, and the input text is not changed.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2 -->
- **E9** (induced) a rewrite that replaces the owner's subsections without an id
  keeps the section's heading line and its id comment, and the subsection with an id stays after the new text. An owner's subsection without an id that sat after a subsection
  with an id, and that the new text still ends with, stays after that subsection, in the owner's original order.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R54, .agents/spec/instruction-enhance/amend/README.md R18, .agents/spec/instruction-enhance/amend/README.md R47, .agents/spec/instruction-enhance/amend/README.md UC4 -->
- **E10** (induced) a top-level addition to an `AGENTS.md` or `CLAUDE.md` that ends in a
  managed region goes before the region, so the region stays last and no section absorbs it; elsewhere it goes at the
  end of the file.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R40, .agents/spec/instruction-enhance/amend/README.md R82 -->
- **E11** (induced) a child added under the last section before a managed region keeps one blank line
  between the new section and the region.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R40 -->
- **E12** (induced) a rewrite reaches a section whose id comment is
  on the first non-blank line after its heading, as format writes it, and keeps the blank line and the id comment; an
  addition writes the canonical form of instruction-format R5, one blank line between the heading and the id comment
  and one after it, so a file that was canonical before either write is canonical after it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-format/README.md R5, .agents/spec/instruction-model/README.md R42 -->
- **E13** (induced) a rewrite keeps under the heading the run of comments the parser
  reads as the heading's (`heading-annotation-run.spec.md`), another tool's comment and a comment over several lines in it
  too, and replaces everything after it: a comment after a blank line below the run, or one indented as code, is the
  section's text. CRLF line ends are read the same.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-model/README.md R42, .agents/spec/instruction-model/README.md R61 -->
- **E14** (induced) an addition writes the id into the run of comments the
  section holds under its heading (`heading-annotation-run.spec.md` E4): into the annotation there, as one `ail` comment
  with `id` first, or as the run's first line when the run holds none, so each annotation is still read and a file
  canonical before is canonical after; it changes only the run and the blank lines around it, and the blank lines in the
  rest of the section, a code block's included, stay as written.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-enhance/amend/README.md R90, .agents/spec/instruction-format/README.md R1, .agents/spec/instruction-format/README.md R5, .agents/spec/instruction-format/README.md R27 -->
- **E15** (induced) a rewrite writes one blank line between the run under the heading
  and the new text, and, for the last section of the file, one line break after the new text and none more, whatever
  blank lines the offered text opens or closes with and whether the run ends the file with a line break or not; before
  a later section the blank lines after the old text stay as they were.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R91, .agents/spec/instruction-format/README.md R5, .agents/spec/instruction-format/README.md R22 -->
- **E16** (induced) an addition of a section whose own annotation under its heading already
  carries an `id` is refused as `not-accepted`, and nothing is written, so the file never holds a second id for a
  section.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R93, .agents/spec/instruction-enhance/amend/README.md R92 -->
