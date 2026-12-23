---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - enhance.command.test.ts
imports:
  amend: ../../.agents/spec/instruction-enhance/amend/README.md
  judge-sections: ../section-judge/judge-sections.spec.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
metadata:
  ail: "1.0"
---

# `instruction enhance`: plan, and write what the owner approved

## Intent

The library function `enhanceInstructionFiles` and the subcommand `instruction enhance <file> [--global <file>]
[--root <plugin root>]... [--approve <key>]... [--resolve <key>=<file>]... [--adopt <repository|global>]...
[--confirm <file>=<key>]...`, which read the files and each plugin
root's declared sections, plan (`planEnhance`), and write only the sections named by `approve`, or given a resolved
text by `resolve`, through `applyEnhancement`, and write a file's opt-in and the ids of its recognised sections only for
a file named by `adopt`, through `adoptSections`. The subcommand prints the same result as data.

- **E1** (induced) with nothing approved or resolved, no file changes, and the plan comes back; the
  library function and the subcommand answer the same result, and the exit code is 0 whenever planning ran.
  <!-- ail sdd.from: amend#R19, amend#UC4 -->
- **E2** (induced) a section the owner approved is written with its planned text to the file the plan
  names; a section not named is left as it was.
  <!-- ail sdd.from: amend#R19, amend#UC4.4 -->
- **E3** (induced) an `ask` section is written only with the text the owner resolved to, and is refused
  as `needs-choice` without it. The resolved text is the whole chosen body of the section: one that opens with a
  heading line is refused as `heading-in-body`, and nothing is written.
  <!-- ail sdd.from: amend#R20, amend#UC4.2 -->
- **E4** (induced) a global file that does not opt in is not written, whatever is
  approved, unless the owner approves its opt-in with `adopt` (E14, E16): the plan says `tell-where` for a section that
  belongs there, and an approval of it, an addition or an offer, is refused as `nothing-to-write`, unless the owner
  picks the repository's `AGENTS.md` (E9).
  <!-- ail sdd.from: amend#R21, amend#R56, amend#R64, amend#UC4.3, amend#UC4.9 -->
- **E5** (induced) approving a section that has nothing to write (`leave`, `nothing`, `already-global`), or
  that is no plugin section, writes nothing and is refused with its code.
  <!-- ail sdd.from: amend#R17, amend#R19 -->
- **E6** (induced) an approved addition for the global file is written there when it opts in, and the
  section is afterwards reported `already-global`; an approved offer for a section the opted-in global file holds is
  written there too, and the repository file is not touched.
  <!-- ail sdd.from: amend#R45, amend#R44, amend#R48 -->
- **E7** (induced) a file or plugin that cannot be read fails with the code of the problem, written to stderr,
  and the exit is non-zero; nothing is written.
  <!-- ail sdd.from: judge-sections#E10 -->
- **E8** (induced) the library takes the global file's path and names no harness;
  without a path a section that belongs there is `tell-where` for the global file, nothing is written to any global
  file, and the plan says where it belongs.
  <!-- ail sdd.from: amend#R55, amend#R44, amend#R21, amend#UC4.3, amend#UC4.6 -->
- **E9** (induced) a section that belongs in a global file that does not opt in is written to the
  repository's `AGENTS.md` only when the owner picks it with `to` (`--to <key>=repository`); the owner's choice is the
  approval, the section is added there by its id with its wording (or the `resolve`d text), and the global file is
  left as it was.
  <!-- ail sdd.from: amend#R56, amend#UC4.9 -->
- **E10** (induced) an approved offer for a section a global file that does not opt in
  holds is refused as `nothing-to-write`, and neither file is written, unless the owner approves its opt-in (E16).
  <!-- ail sdd.from: amend#R48, amend#R21, amend#R64, amend#UC4.3, amend#UC4.8 -->
- **E11** (induced) a `to` for a section the plan offers no write to that file for (an addition for the
  repository, or `global`) is refused as `not-offered`, and an unknown section as `unknown-section`; nothing is written.
  <!-- ail sdd.from: amend#R56 -->
- **E12** (induced) a section the plan leaves as it is (`nothing`, `already-global`) is written
  with the text the owner `resolve`d to, in the file that holds it, for the newer wording the skill's agent offered on
  the section's `staleWhen`; a section that is the owner's own (`leave`), or `unresolved`, is never written with it, and an
  approval alone writes nothing.
  <!-- ail sdd.from: amend#R57, amend#UC4.10 -->
- **E13** (induced) when the repository file and the global file are one file, as a symlink is, the two
  are one text: every write lands in it and none overwrites another, and each is still reported `written`.
  <!-- ail sdd.from: amend#R44, amend#UC4.6 -->
- **E14** (induced) a file named by `adopt` is written with the opt-in
  marker and an id for each section recognised by its text, and the sections after it are planned over the opted-in
  file, so the plan the result carries is that of the file as written, and its `adopted` lists the file, whether the
  marker was added, and the keys tagged. A file not named by `adopt` is not written: an owner who declines keeps it
  byte for byte.
  <!-- ail sdd.from: amend#R64, amend#R65, amend#R69, amend#R70, amend#R72, amend#UC4.13, amend#UC4.14 -->
- **E15** (induced) a section that matches by heading only is given its id only when `confirm` names it
  for that file, and is left as it was otherwise; a `confirm` for a key the plan does not offer for that file is
  refused as `unknown-confirmation`, and one for a file not named by `adopt` as `needs-adopt`; nothing is written for
  a refused one.
  <!-- ail sdd.from: amend#R67, amend#UC4.15 -->
- **E16** (induced) an `adopt` of a global file that does not opt in, with `approve`
  of a section that belongs there, writes the file opted in with the section added; the repository file is not
  touched.
  <!-- ail sdd.from: amend#R56, amend#R64, amend#R21, amend#UC4.9, amend#UC4.13 -->
- **E17** (induced) a section the opted-in file holds without an id, recognised by its text, is `tag`
  in the plan, an `approve` of it writes nothing (`nothing-to-write`), and `adopt` tags it, so it is afterwards judged
  by its history and the file holds it once.
  <!-- ail sdd.from: amend#R68, amend#UC4.17 -->
- **E18** (induced) an `adopt` of a file that offers none, or that is not given, is refused as
  `nothing-to-adopt`, and one of a file whose front matter cannot take the key as `blocked`; nothing is written for it.
  <!-- ail sdd.from: amend#R64, amend#R81, amend#UC4.13 -->
- **E20** (induced) an `adopt` of a file that opens with front matter writes the key into its front
  matter and tags as usual, and the file is read as opted in afterwards.
  <!-- ail sdd.from: amend#R81, amend#R70, amend#UC4.20 -->
- **E19** (induced) the subcommand takes `--adopt <repository|global>` and `--confirm <file>=<key>`, prints
  the `adopt` offers and what was `adopted`, and exits non-zero for a value that names neither file.
  <!-- ail sdd.from: amend#R64, amend#R67 -->
- **E21** (induced) after an opt-in of a file that ends in a managed region, an approved
  addition is written before the region, and the section before it is still judged on its own text.
  <!-- ail sdd.from: instruction-model#R40, amend#R82, amend#R64 -->
