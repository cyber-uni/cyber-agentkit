---
tests:
  - adopt-sections.test.ts
  - adopt-sections.unread.test.ts
metadata:
  ail: "1.0"
  ail.implements.instruction-enhance: ../../.agents/spec/instruction-enhance/README.md
  ail.implements.amend: ../../.agents/spec/instruction-enhance/amend/README.md
  ail.imports.history: ../../.agents/spec/instruction-enhance/history/README.md
  ail.imports.instruction-model: ../../.agents/spec/instruction-model/README.md
  ail.imports.instruction-format: ../../.agents/spec/instruction-format/README.md
  ail.imports.imports: ../../.agents/spec/instruction-model/imports/spec.md
---

# Opt an AGENTS.md in and claim the plugin's sections it holds

## Intent

Applies the owner's approval of the opt-in to an `AGENTS.md`'s text: adds the opt-in marker when the file lacks it,
(a comment, or the key in its front matter) and a comment with the key `plugin` below the heading of each section the file holds that is a plugin's (K8), recognised by its text, or
by its heading when the owner confirmed it. It is the library function `adoptSections`, pure over the text and the
plugins' declared sections, answering the new text with the keys it tagged, or a refusal with its code. It rests on
`recogniseSections` and decides nothing about what to offer.

- **E1** (derived) a file that does not opt in and has no front matter is returned with the tagged comment form `<!-- ail 0.1 -->` of the opt-in marker in front, and each section recognised by its text with a tagged comment that claims it for its plugin, `<!-- ail plugin: <plugin>:<id> -->`, below its heading (E12). The file parses afterwards and each tagged section is found by its key.
  <!-- ail from: amend#R64, amend#R70, amend#R72, amend#UC4.13 -->
  <!-- ail sdd.from: amend#R64, amend#R70, amend#R72, amend#UC4.13 -->
- **E2** (induced) a section that matches by heading only is tagged only when its key is in
  `confirm`; a key in `confirm` that is no heading-only match is refused as `unknown-confirmation`, and nothing is
  returned.
  <!-- ail sdd.from: amend#R67, amend#UC4.15 -->
- **E3** (induced) a section that is not recognised, and every other byte of the file, stay as they
  were.
  <!-- ail sdd.from: amend#R66, amend#UC4.16 -->
- **E4** (induced) with no section recognised, the marker alone is added.
  <!-- ail sdd.from: amend#R71, amend#UC4.18 -->
- **E5** (derived) a file that already opts in gets no marker, only the claims, and keeps the version it declares; one with nothing to tag comes back as it was.
  <!-- ail from: amend#R68, amend#UC4.17 -->
  <!-- ail sdd.from: amend#R68, amend#UC4.17 -->
- **E6** (induced) a leading BOM and CRLF line endings are kept.
  <!-- ail sdd.from: history#R26 -->
- **E7** (derived) a file that opens with front matter gets the key `ail: "0.1"` under its block-map `metadata` (an empty `metadata:` too; added, in the indentation of the map's first key, comment and blank lines skipped), every other byte of the front matter kept, and no comment marker; one whose front matter cannot take the key (E5 of `recognise-sections.spec.md`) is refused as `blocked` and nothing is returned. A file that opens with a horizontal rule is no front matter and takes the comment marker.
  <!-- ail from: amend#R81, amend#R83, amend#R70, amend#UC4.20 -->
  <!-- ail sdd.from: amend#R81, amend#R83, amend#R70, amend#UC4.20 -->
- **E8** (induced) a section of a nested id path takes a claim of its whole key, such as
  `<!-- ail plugin: plug:a/b -->`, and only under a parent that is tagged in the same approval or already holds its claim; a file that would not be read as a tagged,
  opted-in file after the write is refused as `not-accepted`.
  <!-- ail sdd.from: amend#R70, instruction-model#R1 -->
- **E9** (induced) a setext heading takes its claim after its underline, and the same input gives
  the same result.
  <!-- ail sdd.from: instruction-enhance#R2 -->
- **E10** (derived) the front matter is found and read by the parser's own functions, so an empty block (`---` then `---`) takes the key inside it as `metadata` with `ail: "0.1"`, a block closed by `...` takes it before its closer, and the closer and the line endings (CRLF too) are kept; the file is then read as opted in through front matter, with its sections and ids. Front matter that is no map or does not parse is refused as `blocked`, and is never turned into body text under a comment marker.
  <!-- ail from: amend#R81, amend#R83, amend#R70, amend#UC4.20, instruction-model#R35, instruction-model#R37 -->
  <!-- ail sdd.from: amend#R81, amend#R83, amend#R70, amend#UC4.20, instruction-model#R35, instruction-model#R37 -->
- **E11** (derived) the text it writes holds only the tagged forms: `<!-- ail 0.1 -->` before the first heading, `metadata.ail` in front matter, and `<!-- ail plugin: ... -->` under a heading; never the untagged comment, a `metadata.instruction-lang` key, or an untagged id comment.
  <!-- ail from: amend#R87, amend#R70 -->
  <!-- ail sdd.from: amend#R87, amend#R70 -->
- **E12** (induced) each claim comment it writes stands in the canonical form of
  instruction-format R5, one blank line between the heading and the claim comment and one after it, so a file whose other
  text format leaves as it is comes back canonical.
  <!-- ail sdd.from: amend#R88, instruction-format#R5 -->
- **E13** (induced) the claim is written into the run of comments under the
  heading (`heading-annotation-run.spec.md` E4): into the annotation already there, as one `ail` comment
  in format's canonical form, or as the run's first line when the run holds none, so an annotation after a blank line or
  a comment without the tag, or over several lines, with CRLF line ends too, is still read and the file passes `format
  --check`; a comment without the tag after a blank line, with no annotation in its run, stays the section's text after
  the claim. A write that would leave more tagged comments of the file annotating nothing than it held is refused as
  `not-accepted`, and nothing is returned.
  <!-- ail sdd.from: amend#R88, amend#R89, instruction-model#R42, instruction-model#R61 -->
- **E14** (induced) A file whose front matter writes a declaration of a short key twice is refused as `repeated-declaration`, with the line, and not as one that does not opt in.
  <!-- ail sdd.from: imports#R5 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file to opt in] --> D{what holds}
  D -->|"E14: its front matter writes a declaration twice"| O14([refused, repeated-declaration])
```
