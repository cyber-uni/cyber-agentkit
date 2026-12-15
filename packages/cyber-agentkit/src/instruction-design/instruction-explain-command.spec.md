---
implements:
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - instruction-explain.command.test.ts
---

# The `instruction explain` command

## Intent

Delivers the explanation of an opted-in instruction file over the command `instruction explain <file>` of the
`instruction` group. It reads the file, finds the skill it belongs to (the nearest folder above it that holds a
`SKILL.md` listing it, stopping at a repository root), and gives either the dependency facts of each section, or of
the one `--section` names, or, with `--case`, everything that case's scope reads, as `skill test` hashes it. In a skill,
named references resolve as a run of `skill test` resolves them. The text output is plain, sorted, and names no
absolute path; `--format json` gives the same facts beside the file's model. It changes no file.

- E1 (induced, instruction-explain#R1): for each section with an id, and for the file's root, the command prints what
  it reads directly, what it reaches, what depends on it, and what a change to it would make stale: the sections whose
  reach includes it and, in a skill, the scopes that read it and their cases.
- E2 (induced, instruction-explain#R2): the output is the same whatever results the skill has recorded.
- E3 (induced, instruction-explain#R3): an edge that does not resolve, or whose address is ambiguous, is printed with
  the model's own message, the full id paths of an ambiguous address included, among what the section reads directly.
- E4 (induced, instruction-explain#R4, UC1.4): for a file of no skill, the command prints each section and what depends
  on it, and no scope or case.
- E5 (induced, instruction-explain#R5): `--section` takes an address as `instruction find` does and prints that
  section's facts; a file that does not opt in fails `not-opted-in`, an address no section matches `section-not-found`,
  and an ambiguous one `section-ambiguous`, listing each full id path.
- E6 (induced, instruction-explain#R6, UC1.2): a file that does not opt in fails `not-opted-in`, saying it has no model
  to explain; a file that cannot be read fails `file-unreadable`; neither prints a report.
- E7 (induced, instruction-explain#R7, R8, R22): `--case` prints every input the case's scope reads, the input names
  `skill test` hashes for that scope (a section by its file and full id path), and each edge that scope walked that did
  not resolve.
- E8 (induced, instruction-explain#R9): for a fixture skill, the text printed for a case, for every section, and for
  one section is the same on every run and is pinned by a test.
- E9 (induced, instruction-explain#R10): `--case` on a file of no skill fails `no-skill`, saying the file belongs to no
  skill.
- E10 (induced, instruction-explain#R11): a case the skill does not have fails `unknown-case`, naming the cases it has.
- E11 (induced, instruction-explain#R12): for a skill that opts in, with `--case` and `--section`, the command prints the case's closure and
  whether the section is in it.
- E12 (induced, instruction-explain#R13, R24): for a skill that does not opt in, `--case` prints the inputs `skill test`
  hashes for such a skill; `--section` with it fails `not-opted-in`, since the file has no sections with ids.
- E13 (induced, instruction-explain#R14): `--format json` gives the file's model, which the published schema
  validates, beside the same facts the text shows: per section what it reads directly, what it reaches, what depends on
  it, and what a change to it makes stale; with `--case`, the closure and the model when the file opts in.
- E14 (induced, instruction-explain#R15): the command changes no file.
- E15 (induced, instruction-explain#R16): the command shows no criteria of a section.
- E16 (induced, instruction-explain#R17): an explanation given, a file that does not opt in, a file that cannot be read,
  an address no section matches, an ambiguous address, a case that does not exist, and a file of no skill each end
  differently, each failure with its own code, and the same file gives the same answer each time.
- E17 (induced, instruction-explain#R1, UC1.5): a section with no edge that nothing depends on is printed as such.
- E18 (induced, instruction-explain#R18): edges that belong to no section with an id are printed under an entry for the
  file root; its scopes count a scope that reads the file whole or reads a part of it outside its sections, and do not
  count the trigger scope.
- E19 (induced, instruction-explain#R20): in a skill, the sections counted as depending on a section come from every
  opted-in Markdown file of the skill outside its evals; for a file of no skill, from that file alone.
- E20 (induced, instruction-explain#R21, R25): a file is part of a skill when the nearest folder above it with a
  `SKILL.md` lists it; any other file is part of no skill, and `--case` on it fails `no-skill` before its opt-in status
  is looked at.
- E21 (induced, instruction-explain#R23): for a skill whose evals cannot be read, `--case` fails with the eval reader's
  code, told apart from `unknown-case`, and the command without `--case` says the evals cannot be read and prints no
  scope or case.
