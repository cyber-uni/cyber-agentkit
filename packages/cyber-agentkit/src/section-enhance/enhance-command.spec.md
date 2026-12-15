---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - enhance.command.test.ts
---

# `instruction enhance`: plan, and write what the owner approved

## Intent

The library function `enhanceInstructionFiles` and the subcommand `instruction enhance <file> [--global <file>]
[--root <plugin root>]... [--approve <key>]... [--resolve <key>=<file>]...`, which read the files and each plugin
root's declared sections, plan (`planEnhance`), and write only the sections named by `approve`, or given a resolved
text by `resolve`, through `applyEnhancement`. The subcommand prints the same result as data.

- E1 (induced, amend#R19, UC4): with nothing approved or resolved, no file changes, and the plan comes back; the
  library function and the subcommand answer the same result, and the exit code is 0 whenever planning ran.
- E2 (induced, amend#R19, UC4.4): a section the owner approved is written with its planned text to the file the plan
  names; a section not named is left as it was.
- E3 (induced, amend#R20, UC4.2): an `ask` section is written only with the text the owner resolved to, and is refused
  as `needs-choice` without it. The resolved text is the whole chosen body of the section: one that opens with a
  heading line is refused as `heading-in-body`, and nothing is written.
- E4 (induced, amend#R21, R56, UC4.3, UC4.9): a global file that does not opt in is not written, whatever is approved:
  the plan says `tell-where` for a section that belongs there, and an approval of it, an addition or an offer, is
  refused as `nothing-to-write`, unless the owner picks the repository's `AGENTS.md` (E9).
- E5 (induced, amend#R17, R19): approving a section that has nothing to write (`leave`, `nothing`, `already-global`), or
  that is no plugin section, writes nothing and is refused with its code.
- E6 (induced, amend#R45, R44, R48): an approved addition for the global file is written there when it opts in, and the
  section is afterwards reported `already-global`; an approved offer for a section the opted-in global file holds is
  written there too, and the repository file is not touched.
- E7 (induced, judge#E10): a file or plugin that cannot be read fails with the code of the problem, written to stderr,
  and the exit is non-zero; nothing is written.
- E8 (induced, amend#R55, R44, R21, UC4.3, UC4.6): the library takes the global file's path and names no harness;
  without a path a section that belongs there is `tell-where` for the global file, nothing is written to any global
  file, and the plan says where it belongs.
- E9 (induced, amend#R56, UC4.9, Q26): a section that belongs in a global file that does not opt in is written to the
  repository's `AGENTS.md` only when the owner picks it with `to` (`--to <key>=repository`); the owner's choice is the
  approval, the section is added there by its id with its wording (or the `resolve`d text), and the global file is
  left as it was.
- E10 (induced, amend#R48, R21, UC4.3, UC4.8): an approved offer for a section a global file that does not opt in
  holds is refused as `nothing-to-write`, and neither file is written.
- E11 (induced, amend#R56): a `to` for a section the plan offers no write to that file for (an addition for the
  repository, or `global`) is refused as `not-offered`, and an unknown section as `unknown-section`; nothing is written.
- E12 (induced, amend#R57, UC4.10): a section the plan leaves as it is (`nothing`, `already-global`) is written
  with the text the owner `resolve`d to, in the file that holds it, for the newer wording the skill's agent offered on
  the section's `staleWhen`; a section that is the owner's own (`leave`), or `unresolved`, is never written with it, and an
  approval alone writes nothing.
- E13 (induced, amend#R44, UC4.6): when the repository file and the global file are one file, as a symlink is, the two
  are one text: every write lands in it and none overwrites another, and each is still reported `written`.
