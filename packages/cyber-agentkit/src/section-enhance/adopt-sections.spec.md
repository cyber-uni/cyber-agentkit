---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - adopt-sections.test.ts
metadata:
  ail: "1.0"
---

# Opt an AGENTS.md in and give an id to the plugin's sections it holds

## Intent

Applies the owner's approval of the opt-in to an `AGENTS.md`'s text: adds the opt-in marker when the file lacks it,
(a comment, or the key in its front matter) and an id comment below the heading of each section the file holds that is a plugin's (K8), recognised by its text, or
by its heading when the owner confirmed it. It is the library function `adoptSections`, pure over the text and the
plugins' declared sections, answering the new text with the keys it tagged, or a refusal with its code. It rests on
`recogniseSections` and decides nothing about what to offer.

- **E1** (induced) a file that does not opt in and has no front matter is returned with the
  tagged comment form `<!-- ail 1.0 -->` of the opt-in marker in front, and each section recognised by its text with a tagged id comment, `<!-- ail id: ... -->`, below its heading (E12): the
  plugin's namespace and the id on a top-level section. The file parses afterwards and each tagged section is found
  by its key.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-enhance/amend/README.md R72, .agents/spec/instruction-enhance/amend/README.md UC4.13 -->
- **E2** (induced) a section that matches by heading only is tagged only when its key is in
  `confirm`; a key in `confirm` that is no heading-only match is refused as `unknown-confirmation`, and nothing is
  returned.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R67, .agents/spec/instruction-enhance/amend/README.md UC4.15 -->
- **E3** (induced) a section that is not recognised, and every other byte of the file, stay as they
  were.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R66, .agents/spec/instruction-enhance/amend/README.md UC4.16 -->
- **E4** (induced) with no section recognised, the marker alone is added.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R71, .agents/spec/instruction-enhance/amend/README.md UC4.18 -->
- **E5** (induced) a file that already opts in gets no marker, only the ids; one with nothing to tag
  comes back as it was.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md UC4.17 -->
- **E6** (induced) a leading BOM and CRLF line endings are kept.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/history/README.md R26 -->
- **E7** (induced) a file that opens with front matter gets the key `ail: "1.0"`
  under its block-map `metadata` (an empty `metadata:` too; added, in the indentation of the map's first key, comment and blank lines skipped), every other
  byte of the front matter kept, and no comment marker; one whose front matter cannot take the key (E5 of
  `recognise-sections.spec.md`) is refused as `blocked` and nothing is returned. A file that opens with a horizontal
  rule is no front matter and takes the comment marker.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R81, .agents/spec/instruction-enhance/amend/README.md R83, .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-enhance/amend/README.md UC4.20 -->
- **E8** (induced) a section of a nested id path takes its last id, and only under a
  parent that is tagged in the same approval or already holds its id; a file that would not be read as a tagged,
  opted-in file after the write is refused as `not-accepted`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-model/README.md R1 -->
- **E9** (induced) a setext heading takes its id after its underline, and the same input gives
  the same result.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2 -->
- **E10** (induced) the front matter is found and read by the
  parser's own functions, so an empty block (`---` then `---`) takes the key inside it as `metadata` with
  `ail: "1.0"`, a block closed by `...` takes it before its closer, and the closer and the line endings
  (CRLF too) are kept; the file is then read as opted in through front matter, with its sections and ids. Front matter
  that is no map or does not parse is refused as `blocked`, and is never turned into body text under a comment marker.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R81, .agents/spec/instruction-enhance/amend/README.md R83, .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-enhance/amend/README.md UC4.20, .agents/spec/instruction-model/README.md R35, .agents/spec/instruction-model/README.md R37 -->
- **E11** (induced) the text it writes holds only the tagged forms: `<!-- ail 1.0 -->` before the first
  heading, `metadata.ail` in front matter, and `<!-- ail id: ... -->` under a heading; never the untagged comment, a
  `metadata.instruction-lang` key, or an untagged id comment.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R87, .agents/spec/instruction-enhance/amend/README.md R70 -->
- **E12** (induced) each id comment it writes stands in the canonical form of
  instruction-format R5, one blank line between the heading and the id comment and one after it, so a file whose other
  text format leaves as it is comes back canonical.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-format/README.md R5 -->
- **E13** (induced) the id is written into the run of comments under the
  heading (`heading-annotation-run.spec.md` E4): into the annotation already there, as one `ail` comment with `id` first,
  in format's canonical form, or as the run's first line when the run holds none, so an annotation after a blank line or
  a comment without the tag, or over several lines, with CRLF line ends too, is still read and the file passes `format
  --check`; a comment without the tag after a blank line, with no annotation in its run, stays the section's text after
  the id. A write that would leave more tagged comments of the file annotating nothing than it held is refused as
  `not-accepted`, and nothing is returned.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-enhance/amend/README.md R89, .agents/spec/instruction-model/README.md R42, .agents/spec/instruction-model/README.md R61 -->
