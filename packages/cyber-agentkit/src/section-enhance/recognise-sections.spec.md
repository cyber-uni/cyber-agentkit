---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - recognise-sections.test.ts
metadata:
  ail: "1.0"
---

# Recognise the sections of an AGENTS.md that are a plugin's

## Intent

Finds, in the text of an `AGENTS.md` (the repository's or the global agent instructions file), the sections that carry
no id and that `enhance` recognises as a plugin's (K8): the heading matches a plugin section's heading, and the text
equals its current wording or a wording in its history under the judge's own comparison. A section whose heading
matches but whose text equals no wording is reported apart, as a heading-only match that needs the owner's
confirmation. It is the library function `recogniseSections` over the file's text and each plugin's declared sections,
for a file that opts in and for one that does not. It reads and writes nothing, and rests on `comparable` and
`sameText` of the judge.

- **E1** (induced) a section whose heading matches a plugin section (by its current heading or one
  in its history, ignoring case and spacing) and whose text equals the current wording or a wording in its history is
  recognised by its `text`, with its key, its heading, and its line in the file as it is (the lines the opt-in adds in front are not counted, R81 N6).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/README.md K8, .agents/spec/instruction-enhance/amend/README.md UC4.13 -->
- **E2** (induced) a section whose heading matches but whose text equals no wording is a
  `heading` match, reported apart; a section whose heading matches no plugin section is in neither list.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R67, .agents/spec/instruction-enhance/amend/README.md R66, .agents/spec/instruction-enhance/amend/README.md UC4.15, .agents/spec/instruction-enhance/amend/README.md UC4.16 -->
- **E3** (induced) a file that has opted in is read the same way; a section that already carries an id
  is not recognised.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md UC4.17 -->
- **E4** (induced) a heading that more than one section of the file shares is recognised as none of them, and
  a section is recognised as one plugin section only.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R66 -->
- **E5** (induced) a file that opens with front matter (a closing `---` line, not a
  horizontal rule) is read as it would be with the key added to a block-map `metadata`, an empty `metadata:` included,
  and its `line`s are those of the file as it is. It is `blocked` with why when its front matter is no map or does not
  parse, when a parsed key (not a mention in prose) names `ail`, or when `metadata` is flow-style, has a
  quoted key, is an alias or is no map. A file that opens with a horizontal rule takes the comment marker.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R81, .agents/spec/instruction-enhance/amend/README.md R83, .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-enhance/amend/README.md UC4.20 -->
- **E6** (induced) a section of a nested id path is recognised only inside the section its parent id
  names, and records that parent.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R70, .agents/spec/instruction-enhance/README.md K1 -->
- **E8** (induced) a section held before a managed region at the end of the file is
  recognised by its text as it would be without the region.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R40, .agents/spec/instruction-enhance/amend/README.md R68 -->
- **E7** (induced) the same input gives the same answer, and nothing in the input is changed.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2 -->
- **E9** (induced) a section's text is compared by the judge's own comparison
  (`verdictOf` of the judge: `current` or `outdated` is a text match), over its own text and over its text with its
  subsections (to the next heading of the same or a higher level, or to a trailing managed region), so a section with a
  subsection is recognised by its text at any heading level and with or without a region after it, and what is
  recognised by its text is the text the judge calls `current` or `outdated` once tagged.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R77, .agents/spec/instruction-enhance/README.md K8, .agents/spec/instruction-model/README.md R40 -->
- **E10** (induced) front matter is found by the parser's own reader, so an
  empty block and a block closed by `...` are front matter that takes the key, and their `line`s are those of the file
  as it is.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R81, .agents/spec/instruction-enhance/amend/README.md R83, .agents/spec/instruction-model/README.md R35, .agents/spec/instruction-model/README.md R37 -->
