---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - plan-enhance.test.ts
---

# Plan what to offer for each plugin section

## Intent

Decides, for each plugin section of the repository's `AGENTS.md` and, when given, the global agent instructions file,
one action for `enhance` (UC4): `offer` the newer wording merged with the owner's sentences, `add` a missing section,
`ask` the owner what to keep, `leave` the owner's own, `already-global` (reported), `nothing`, `tell-where`, or
`unresolved`. It is the library function `planEnhance` over the files' text and each plugin's declared sections, and it
rests on `judgeSections`, unchanged but for the merged text it answers. It reads and writes nothing.

- E1 (induced, amend#R47, UC4): a section with verdict `outdated`, or `edited` with edits that merge, is an `offer` for
  the file that holds it, with the merged text, which keeps the owner's sentences and added subsections.
- E2 (induced, amend#R47, UC4.7): when the merged text holds the same sentences as the file, the action is `nothing`
  and the verdict stays `edited`.
- E3 (induced, amend#R17, UC4.1): an `owner's own` section is `leave`, with no merged text.
- E4 (induced, amend#R20, UC4.2): a section with verdict `can't tell`, or `edited` with colliding edits, is `ask`; the
  collisions travel with it.
- E5 (induced, amend#R45, UC4.5, K6, K7): a section the file lacks is an `add` for its destination, taken from its front
  matter (`repository` when it names none), with the section's wording, and the plugin's coverage test and staleness
  guidance for the skill's agent. The plan applies no coverage test (amend#R46 is the skill's).
- E6 (induced, amend#R44, UC4.6): a section the global file holds at its current wording is `already-global`, and is
  not added anywhere.
- E7 (induced, amend#R48, UC4.8, judge#R50): a section the global file holds with verdict `outdated` or `edited` is
  offered the newer wording for the global file, as any section is (E1).
- E8 (induced, amend#R21, UC4.3): a section that belongs in a file that does not opt in, or that was not given, is
  `tell-where` with that file and why, and is never an `add` or an `offer` for it. A repository file that does not opt
  in still lets a section for the global file be added.
- E9 (induced, instruction-enhance#R2, judge#R15): the same inputs give the same plan, and planning changes no input.
- E10 (induced, judge#R14, UC3.2): a section the file holds twice, or where the model accepts none, is `unresolved` and
  is never offered as an addition.
- E11 (induced, amend#R52, R44, R47, UC4): a section both the repository's `AGENTS.md` and the global file hold is one
  item, handled in the repository's file: its verdict, merged text, and `file` are the repository's, and the global
  copy is neither offered nor reported. When the repository's copy holds the section, a global copy held twice or
  where the model accepts none does not make it `unresolved`.
