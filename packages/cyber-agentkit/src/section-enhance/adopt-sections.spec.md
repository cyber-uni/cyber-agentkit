---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - adopt-sections.test.ts
---

# Opt an AGENTS.md in and give an id to the plugin's sections it holds

## Intent

Applies the owner's approval of the opt-in to an `AGENTS.md`'s text: adds the opt-in marker when the file lacks it,
and an id comment below the heading of each section the file holds that is a plugin's (K8), recognised by its text, or
by its heading when the owner confirmed it. It is the library function `adoptSections`, pure over the text and the
plugins' declared sections, answering the new text with the keys it tagged, or a refusal with its code. It rests on
`recogniseSections` and decides nothing about what to offer.

- E1 (induced, amend#R64, R70, R72, UC4.13): a file that does not opt in is returned with the comment form of the
  opt-in marker in front, and each section recognised by its text with an id comment right below its heading: the
  plugin's namespace and the id on a top-level section. The file parses afterwards and each tagged section is found
  by its key.
- E2 (induced, amend#R67, UC4.15): a section that matches by heading only is tagged only when its key is in
  `confirm`; a key in `confirm` that is no heading-only match is refused as `unknown-confirmation`, and nothing is
  returned.
- E3 (induced, amend#R66, UC4.16): a section that is not recognised, and every other byte of the file, stay as they
  were.
- E4 (induced, amend#R71, UC4.18): with no section recognised, the marker alone is added.
- E5 (induced, amend#R68, UC4.17): a file that already opts in gets no marker, only the ids; one with nothing to tag
  comes back as it was.
- E6 (induced, instruction-enhance#R26): a leading BOM and CRLF line endings are kept.
- E7 (induced, amend#R64, R70): a file that opens with front matter and does not opt in is refused as `front-matter`,
  since the comment form of the marker cannot be added to it, and nothing is returned.
- E8 (induced, amend#R70, instruction-model#R1): a section of a nested id path takes its last id, and only under a
  parent that is tagged in the same approval or already holds its id; a file that would not be read as a tagged,
  opted-in file after the write is refused as `not-accepted`.
- E9 (induced, instruction-enhance#R2): a setext heading takes its id after its underline, and the same input gives
  the same result.
