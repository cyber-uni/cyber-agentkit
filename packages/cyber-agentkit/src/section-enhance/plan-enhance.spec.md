---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - plan-enhance.test.ts
metadata:
  ail: "1.0"
---

# Plan what to offer for each plugin section

## Intent

Decides, for each plugin section of the repository's `AGENTS.md` and, when given, the global agent instructions file,
one action for `enhance` (UC4): `offer` the newer wording merged with the owner's sentences, `add` a missing section,
`ask` the owner what to keep, `leave` the owner's own, `already-global` (reported), `nothing`, `tell-where`, or
`unresolved`. It is the library function `planEnhance` over the files' text and each plugin's declared sections, and it
rests on `judgeSections`, unchanged but for the merged text it answers. It reads and writes nothing.

- **E1** (induced) a section with verdict `outdated`, or `edited` with edits that merge, is an `offer` for
  the file that holds it, with the merged text, which keeps the owner's sentences and added subsections.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R47, .agents/spec/instruction-enhance/amend/README.md UC4 -->
- **E2** (induced) when the merged text holds the same sentences as the file, the action is `nothing`
  and the verdict stays `edited`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R47, .agents/spec/instruction-enhance/amend/README.md UC4.7 -->
- **E3** (induced) an `owner's own` section is `leave`, with no merged text.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R17, .agents/spec/instruction-enhance/amend/README.md UC4.1 -->
- **E4** (induced) a section with verdict `can't tell`, or `edited` with colliding edits, is `ask`; the
  collisions travel with it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R20, .agents/spec/instruction-enhance/amend/README.md UC4.2 -->
- **E5** (induced) a section the file lacks is an `add` for its destination, taken from its front
  matter (`repository` when it names none), with the section's wording, and the plugin's coverage test and staleness
  guidance for the skill's agent. The plan applies no coverage test (amend#R46 is the skill's).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R45, .agents/spec/instruction-enhance/amend/README.md UC4.5, .agents/spec/instruction-enhance/README.md K6, .agents/spec/instruction-enhance/README.md K7 -->
- **E6** (induced) a section the global file holds at its current wording is `already-global`, and is
  not added anywhere.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R44, .agents/spec/instruction-enhance/amend/README.md UC4.6 -->
- **E7** (induced) a section the global file holds with verdict `outdated` or `edited` is
  offered the newer wording for the global file, as any section is (E1).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R48, .agents/spec/instruction-enhance/amend/README.md UC4.8, .agents/spec/instruction-enhance/judge/README.md R50 -->
- **E8** (induced) a section that belongs in a file that does not opt in, or that was
  not given, is `tell-where` with that file and why (nothing is written to it unless the owner approves its opt-in,
  E16), and is never an `add` or an `offer` for it. A repository file that
  does not opt in still lets a section for the global file be added. For a section that belongs in the global file the
  item also names the repository's `AGENTS.md` as the `alternative` and carries the section's wording as `text`, when
  the repository's file opts in (E12).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R21, .agents/spec/instruction-enhance/amend/README.md R56, .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md UC4.3, .agents/spec/instruction-enhance/amend/README.md UC4.9 -->
- **E9** (induced) the same inputs give the same plan, and planning changes no input.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R2, .agents/spec/instruction-enhance/judge/README.md R15 -->
- **E10** (induced) a section the file holds twice, or where the model accepts none, is `unresolved` and
  is never offered as an addition.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/judge/README.md R14, .agents/spec/instruction-enhance/judge/README.md UC3.2 -->
- **E11** (induced) a section both the repository's `AGENTS.md` and the global file hold is one
  item, handled in the repository's file: its verdict, merged text, and `file` are the repository's, and the global
  copy is neither offered nor reported. When the repository's copy holds the section, a global copy held twice or
  where the model accepts none does not make it `unresolved`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R52, .agents/spec/instruction-enhance/amend/README.md R44, .agents/spec/instruction-enhance/amend/README.md R47, .agents/spec/instruction-enhance/amend/README.md UC4 -->
- **E12** (induced) the `tell-where` of a section that belongs in a global file that does
  not opt in (or was not given) carries the destination's reason as `destinationReason` and in its `reason` when the
  front matter gives one, the section's wording as `text`, and the repository's `AGENTS.md` as the `alternative` for the
  owner to pick when it opts in; planning
  writes nothing, and the global file is the file of a write only through the opt-in the owner approves (E16).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R56, .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md UC4.9, .agents/spec/instruction-enhance/README.md K6, Q27 -->
- **E13** (induced) a missing section whose destination is neither `global` nor `repository`
  is `unresolved`, saying so, and is not offered for the repository as if it had named none; a section that names no
  destination still belongs in the repository (amend#R51).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6 -->
- **E14** (induced) an item for a section the file holds carries the plugin's current wording as
  `text` and its `staleWhen`, and a `nothing`, `already-global`, or `leave` item names the `file` that holds it, so the skill's
  agent can offer the newer wording when the staleness test is met; the verdicts and actions are unchanged by it.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R57, .agents/spec/instruction-enhance/amend/README.md UC4.10, .agents/spec/instruction-enhance/README.md R43 -->
- **E15** (induced) a section that a global file which does not opt in carries under the
  plugin's id is `already-global` with a reason saying the file is not judged, and is not offered as an addition to the
  repository's `AGENTS.md`. Planning only reads the file; it is written only through the opt-in the owner approves
  (R21, R64); a section it holds without an id is for the skill's agent to find by the coverage test, or is
  recognised by its text and offered the tagging (E16).
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R44, .agents/spec/instruction-enhance/amend/README.md R46, .agents/spec/instruction-enhance/amend/README.md R63, .agents/spec/instruction-enhance/amend/README.md UC4.6, .agents/spec/instruction-enhance/amend/README.md R21 -->
- **E16** (induced) a file that was given and does not opt
  in carries an `adopt` offer, even when it holds no recognised section: the opt-in, the sections recognised by their
  text to tag under one approval, and the heading-only matches to confirm one by one. A file with front matter is
  offered the same; one whose front matter cannot take the key carries `blocked`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md R71, .agents/spec/instruction-enhance/amend/README.md R72, .agents/spec/instruction-enhance/amend/README.md R67, .agents/spec/instruction-enhance/amend/README.md R81, .agents/spec/instruction-enhance/amend/README.md UC4.13, .agents/spec/instruction-enhance/amend/README.md UC4.15, .agents/spec/instruction-enhance/amend/README.md UC4.18, .agents/spec/instruction-enhance/amend/README.md UC4.20 -->
- **E17** (induced) a file that opts in and holds a section recognised by its text without an id gets
  the action `tag` for it, not an `add`, and an `adopt` offer to tag it; a section that matches by heading only stays
  an `add` and is offered for confirmation.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md UC4.17 -->
- **E19** (induced) a section recognised by its text and held without an id in either given
  file, opted in or not, is `tag` in the file that holds it (the repository's when both do), whichever file its
  destination names, and is never an `add` or a `tell-where`.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R73, .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md UC4.17, .agents/spec/instruction-enhance/amend/README.md UC4.5 -->
- **E18** (induced) a file that opts in and holds no recognised section without an id carries no `adopt`
  offer.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md R71 -->
