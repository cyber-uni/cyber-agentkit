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
- E4 (induced, amend#R21, UC4.3): a global file that does not opt in is not written, whatever is approved: the plan says
  `tell-where` for a section that belongs there, and an approval of it, an addition or an offer, is refused as
  `nothing-to-write`.
- E5 (induced, amend#R17, R19): approving a section that has nothing to write (`leave`, `nothing`, `already-global`), or
  that is no plugin section, writes nothing and is refused with its code.
- E6 (induced, amend#R45, R44, R48): an approved addition for the global file is written there when it opts in, and the
  section is afterwards reported `already-global`; an approved offer for a section the opted-in global file holds is
  written there too, and the repository file is not touched.
- E7 (induced, judge#E10): a file or plugin that cannot be read fails with the code of the problem, written to stderr,
  and the exit is non-zero; nothing is written.
- E8 (induced, amend#R53, R44, R21, UC4.3, UC4.6): the global file is read only when the owner names it with `--global`;
  without it a section that belongs there is `tell-where` for the global file, nothing is written to any global file,
  and the plan says where it belongs.
