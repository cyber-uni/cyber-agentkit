---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/judge/README.md
tests:
  - judge-sections.test.ts
metadata:
  ail: "1.0"
---

# Judge each plugin section of an instruction file against its history

## Intent

Gives each plugin section of an instruction file (an `AGENTS.md` that opts in) one of the six verdicts of K3, as the
library function `judgeSections` (pure, over the file's text and each plugin's declared sections),
`judgeInstructionFile` (which reads the file and each plugin root's declared sections first), and the subcommand
`instruction judge <file> [--root <plugin root>]...` (the working folder by default), which prints the same result as
data. A plugin section is found in the file by its history key, which is its address, and compared with the plugin's
current wording and history through `classify` of `prose-update`, unchanged. It writes nothing.

- **E1** (induced) each section of a plugin, from the library function and from the subcommand
  alike, comes back with one verdict: `current` for `up-to-date`, `outdated` for `update` of a text equal to a retired
  wording, `edited` for any other `update` and for `conflict`, `owner's own` for `owners` and for a text that shares no sentence with the wording (E16), `can't tell` for
  `undetermined`, and `missing` for a section the file does not
  hold.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R10, .agents/spec/instruction-enhance/judge/README.md R11, .agents/spec/instruction-enhance/judge/README.md R12, .agents/spec/instruction-enhance/judge/README.md UC3 -->
- **E2** (induced) a section whose history holds no retired wording is judged with its current
  wording as the only history entry.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R12, .agents/spec/instruction-enhance/README.md K3, cyber-agentkit#691 Q18 -->
- **E3** (induced) an `edited` verdict whose change collides with the current wording carries each
  collision as the sentence texts of the base, the found text, and the offered wording.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md K3, .agents/spec/instruction-enhance/judge/README.md R12 -->
- **E4** (induced) a section is found by its history key, so a reworded heading gives the same verdict.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R13 -->
- **E5** (induced) the found text and each wording are compared without their heading line and the comments
  below it, and the found text is the section's own text plus that of the subsections that declare no id, never that
  of a subsection with an id.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R36 -->
- **E6** (induced) a file that does not opt in answers status `not-opted-in` with no verdicts.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R14, .agents/spec/instruction-enhance/judge/README.md UC3.1 -->
- **E7** (induced) a plugin section the file holds twice (`held-twice`), or holds under the owner's own
  section (`not-accepted`), as the model reports `duplicate-id` and
  `invalid-id`, is listed under `misplaced` with its case and line, has no verdict, and is never `missing`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R14, .agents/spec/instruction-enhance/judge/README.md UC3.2 -->
- **E8** (induced) a plugin's section file that lost its marker, is malformed, or has an
  id `retire` refuses is listed under `unjudged` with its code, and never judged.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R34, .agents/spec/instruction-enhance/history/README.md R35, .agents/spec/instruction-enhance/README.md R39 -->
- **E9** (induced) judging changes no file, and the same inputs give the same result.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R15, .agents/spec/instruction-enhance/README.md R2 -->
- **E10** (induced) a file or a plugin that cannot be read fails with the code of the problem (`file-unreadable`
  or the code of the declared-sections reader); the subcommand writes it to stderr and exits non-zero. Whenever judging
  ran the exit is 0, whatever the verdicts.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md UC3 -->
- **E11** (induced) a subsection of the found text with a heading that neither the current wording nor a
  retired one holds counts as sentences the owner added: the current wording with one is `current`, a retired wording
  with one is `edited`. When nothing else of the found text stays, the text is judged as it is.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R36, .agents/spec/instruction-enhance/README.md K3 -->
- **E12** (induced) a found text that ties two retired wordings is `can't tell`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R12 -->
- **E13** (induced) a history with entries that do not parse is listed under `invalidHistory`
  with the history check's hint, and its section is judged on the entries that do.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R12, .agents/spec/instruction-enhance/history/README.md R35 -->
- **E14** (induced) a plugin wording that is only a heading is listed under `unjudged` as
  `section-wording-empty` and not judged: `can't tell` is for a tied base or an empty found section.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md K3, .agents/spec/instruction-enhance/judge/README.md R12 -->
- **E15** (induced) each plugin's sections and histories are read from the folder its manifest
  declares, whatever it is named.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R1, .agents/spec/instruction-enhance/README.md R23 -->
- **E16** (induced) a found text with sentences, none of which is a sentence of the current wording or of a
  retired one (headings apart), is `owner's own`, whatever subsections the wording has; `classify` is not asked.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R12, .agents/spec/instruction-enhance/README.md K3 -->
- **E17** (induced) the model's ancestors of a duplicated id are walked as the model walks them, lowering
  the level at each ancestor with no id, so an owner's duplicate elsewhere is not taken for a plugin section held twice.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R14, .agents/spec/instruction-enhance/judge/README.md UC3.2 -->
- **E18** (induced) a section the file holds answers its own text without the heading line (`found`);
  an `outdated` section, and an `edited` one whose edits merge, also answer `merged`: that text with the plugin's
  newer wording taken and the owner's sentences kept, the owner's added subsections after it. A section with
  collisions answers no `merged`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R47, .agents/spec/instruction-enhance/judge/README.md R12 -->
- **E19** (induced) the text of the global agent instructions file is judged as any instruction file is, with
  the same six verdicts.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R50 -->
- (induced) E7a: an `AGENTS.md` that opts in through frontmatter is
  judged as one that opts in with the comment form, and the last section before a managed region at the end of the
  file is judged on the text it has without the region.
  <!-- ail sdd.from: .agents/spec/instruction-model/README.md R39, .agents/spec/instruction-model/README.md R40, .agents/spec/instruction-enhance/amend/README.md R68 -->
- **E20** (induced) a section's found text leaves out the comments on the first non-blank
  line after its heading and the lines right after it, so a section in the canonical form of instruction-format R5, a
  blank line between the heading and its id comment, is judged as the same section without that blank line.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R88, .agents/spec/instruction-model/README.md R42 -->
- **E21** (induced) the found text and each wording
  leave out the run of comments under the heading that stays with it (`heading-annotation-run.spec.md`): the annotation's
  run whole, another tool's comment and a comment over several lines in it too, including a comment after a blank line
  when the run holds an annotation, or comments on the line right after the heading. Another tool's comment after a
  blank line, with no annotation in its run, is the section's text. CRLF line ends are read the same.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R36, .agents/spec/instruction-model/README.md R42, .agents/spec/instruction-model/README.md R61 -->
