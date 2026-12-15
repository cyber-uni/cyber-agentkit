---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/history/README.md
tests:
  - section-history.command.test.ts
---

# The `instruction history check` and `instruction history retire` commands

## Intent

Delivers the wording history over two commands of the `instruction` group. Both act on the plugin whose root is the
working folder, or the folder `--root` names, and read its sections where its manifest declares them.

- E1 (induced, history#R6, R7, R25): `history check --base <ref>` passes, exit 0, when no section changed since the ref or
  every changed section's newest entry equals its text at the ref, and says how many changed.
- E2 (induced, history#R6, R25, UC2): it fails, exit 1, when a changed section has no such entry, naming each such
  section by its history key and why (`history-entry-missing` or `history-entry-differs`), in the format asked for,
  with the shape of the passing report (`plugin`, `base`, `status`, `changed`, `failing`).
- E3 (induced, history#UC2.1, UC2.2, UC2.4, R28): a section new or removed since the ref fails nothing, and a ref that holds no manifest, no sections declaration, or not the declared folder makes every section new, so it passes.
- E4 (induced, history#R8, UC2.3): a ref git cannot read, or a manifest at the ref that does not parse, fails `baseline-unreadable` on stderr, with git's reason and no
  report of sections, apart from a missing entry.
- E5 (induced, history#R9): `history check` changes no file.
- E6 (induced, instruction-enhance#R1, R23): both commands read the folder the plugin's manifest declares; a plugin with
  no manifest or no declaration in the working folder fails with the code of the problem, on stderr (the baseline's own absence is E3).
- E7 (induced, history#R24, R5): `history retire <id> --reason <text>` reads the section's current text, retires it with
  `retire` of `prose-update`, unchanged, into the section's history file, and writes that file, creating it when there
  is none. The entry holds the text without trailing whitespace, the date, and the reason.
- E8 (induced, history#UC1.1): a text equal to the newest entry adds nothing and the file is not written; the reply says
  `unchanged`.
- E9 (induced, history#R24): the section's own text is not touched.
- E10 (induced, history#R24): an id that names no section fails `section-not-found`, an id that is not a plain id path
  fails `bad-id`, and a blank reason fails `bad-reason` (usage), writing nothing.
- E11 (induced, history#R6, R24): after `retire` and an edit, `history check` against the ref before the edit passes.
- E12 (induced, history#R3): each reply names the section by its history key.
