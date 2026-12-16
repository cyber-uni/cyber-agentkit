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
- E8 (induced, amend#R21, R56, UC4.3, UC4.9): a section that belongs in a file that does not opt in, or that was not
  given, is `tell-where` with that file and why, and is never an `add` or an `offer` for it. A repository file that
  does not opt in still lets a section for the global file be added. For a section that belongs in the global file the
  item also names the repository's `AGENTS.md` as the `alternative` and carries the section's wording as `text`, when
  the repository's file opts in (E12).
- E9 (induced, instruction-enhance#R2, judge#R15): the same inputs give the same plan, and planning changes no input.
- E10 (induced, judge#R14, UC3.2): a section the file holds twice, or where the model accepts none, is `unresolved` and
  is never offered as an addition.
- E11 (induced, amend#R52, R44, R47, UC4): a section both the repository's `AGENTS.md` and the global file hold is one
  item, handled in the repository's file: its verdict, merged text, and `file` are the repository's, and the global
  copy is neither offered nor reported. When the repository's copy holds the section, a global copy held twice or
  where the model accepts none does not make it `unresolved`.
- E12 (induced, amend#R56, UC4.9, K6, Q27): the `tell-where` of a section that belongs in a global file that does not
  opt in (or was not given) carries the destination's reason as `destinationReason` and in its `reason` when the front
  matter gives one, and the repository's `AGENTS.md` as the `alternative` for the owner to pick; planning writes
  nothing, and the global file is never the file of a write.
- E13 (induced, instruction-enhance#R42, K6): a missing section whose destination is neither `global` nor `repository`
  is `unresolved`, saying so, and is not offered for the repository as if it had named none; a section that names no
  destination still belongs in the repository (amend#R51).
- E14 (induced, amend#R57, UC4.10, R43): an item for a section the file holds carries the plugin's current wording as
  `text` and its `staleWhen`, and a `nothing`, `already-global`, or `leave` item names the `file` that holds it, so the skill's
  agent can offer the newer wording when the staleness test is met; the verdicts and actions are unchanged by it.
- E15 (induced, amend#R44, R46, UC4.6, R21): a section that a global file which does not opt in carries under the
  plugin's id is `already-global` with a reason saying the file is not judged, and is not offered as an addition to the
  repository's `AGENTS.md`. The file is only read, never written (R21); a section it holds without an id is for the
  skill's agent to find by the coverage test.
