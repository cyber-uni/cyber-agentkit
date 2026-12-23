---
implements:
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - instruction-explain.command.test.ts
  - instruction-explain.layers.test.ts
  - instruction-explain.mutation.test.ts
  - instruction-explain.shared.test.ts
  - stored-comparisons.test.ts
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
imports:
  instruction-explain: ../../.agents/spec/instruction-explain/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
  test: ../../.agents/spec/skill-design/test/README.md
metadata:
  ail: "1.0"
---

# The `instruction explain` command

## Intent

Delivers the explanation of an opted-in instruction file over the command `instruction explain <file>` of the
`instruction` group. It reads the file, finds the skill it belongs to (the nearest folder above it that holds a
`SKILL.md` listing it, stopping at a repository root), and gives either the dependency facts of each section, or of
the one `--section` names, or, with `--case`, everything that case's scope reads, as `skill test` hashes it, and the
case's own definition. In a skill, the options hashing takes are the ones a default run of `skill test` takes, from the
one function both commands call, for the file's skill and for each skill above it that holds the file. What reads a
section or the file root is told by the text each hashed input covers, as the pass that hashes it reports it, never by
the input's name. What it says a change would make stale never leaves out something that would go stale for an edit
that adds, removes, or changes no id, edge, link, router row, or heading: where it cannot be exact, it lists more and
says so. An edit that changes what an input is, such as a new link, a router row's target, or a heading the criteria
list is read from, is outside the lists, and the output says what they are for. The text output is plain,
sorted, and names no absolute path; `--format json` gives the same facts beside the file's model. It changes no file.

- **E1** (induced) for each section with an id, and for the file's root, the command prints what
  it reads directly, what it reaches, what depends on it, and what a change to it would make stale: the sections whose
  reach includes it and, in a skill, the scopes whose hashed inputs cover some of its own text, and their cases.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R28 -->
- **E2** (induced) the output is the same whatever results of `skill test` the skill has recorded.
  <!-- ail sdd.from: instruction-explain#R2 -->
- **E3** (induced) an edge that does not resolve, or whose address is ambiguous, is printed with
  the model's own message, the full id paths of an ambiguous address included, among what the section reads directly.
  <!-- ail sdd.from: instruction-explain#R3 -->
- **E4** (induced) for a file of no skill, the command prints each section and what
  depends on it, and no scope or case.
  <!-- ail sdd.from: instruction-explain#R4, instruction-explain#R32, instruction-explain#UC1.4 -->
- **E5** (induced) `--section` takes an address as `instruction find` does and prints that
  section's facts; a file that does not opt in fails `not-opted-in`, an address no section matches `section-not-found`,
  and an ambiguous one `section-ambiguous`, listing each full id path.
  <!-- ail sdd.from: instruction-explain#R5 -->
- **E6** (induced) a file that does not opt in fails `not-opted-in`, saying it has no model
  to explain; a file that cannot be read fails `file-unreadable`; neither prints a report.
  <!-- ail sdd.from: instruction-explain#R6, instruction-explain#UC1.2 -->
- **E7** (induced) `--case` prints every input the case's scope reads, the input names
  `skill test` hashes for that scope (a section by its file and full id path), and each edge that scope walked that did
  not resolve; the options it hashes with come from `runInputOptions` for a default run (Claude Code, no `--plugin`),
  the function `skill test` takes its own from.
  <!-- ail sdd.from: instruction-explain#R7, instruction-explain#R8, instruction-explain#R22 -->
- **E8** (induced) for a fixture skill, the text printed for a case, for every section, and for
  one section is the same on every run and is pinned by a test.
  <!-- ail sdd.from: instruction-explain#R9 -->
- **E9** (induced) `--case` on a file of no skill fails `no-skill`, saying the file belongs to no
  skill.
  <!-- ail sdd.from: instruction-explain#R10 -->
- **E10** (induced) a case the skill does not have fails `unknown-case`, naming the cases it has.
  <!-- ail sdd.from: instruction-explain#R11 -->
- **E11** (induced) for a file that opts in, with `--case` and `--section`, the command prints
  the case's closure and whether the section is in it: in it when an input of the case's scope hashes some of the
  section's own text, naming those inputs. It says so when the file is part of the case's own definition, when the
  section holds the criteria list the case's rubrics follow, and, with the reason, when the inputs read only a part of
  the section.
  <!-- ail sdd.from: instruction-explain#R12, instruction-explain#R28 -->
- **E12** (induced) for a skill that does not opt in, `--case` prints the inputs `skill test`
  hashes for such a skill. `--section` with `--case` fails `not-opted-in` when the file does not opt in, whatever the
  skill does: an opted-in file of a skill that does not opt in answers it.
  <!-- ail sdd.from: instruction-explain#R13, instruction-explain#R24 -->
- **E13** (induced) `--format json` gives the file's model, which the published schema
  validates, beside the same facts the text shows: per section what it reads directly, what it reaches, what depends on
  it, and what a change to it makes stale; with `--case`, the closure and the model when the file opts in.
  <!-- ail sdd.from: instruction-explain#R14 -->
- **E14** (induced) the command changes no file.
  <!-- ail sdd.from: instruction-explain#R15 -->
- **E15** (directed) each section, and the file root,
  lists the criteria its own text holds, each by its id and line, read through `criteriaItems`, the reader `skill check`
  and `skill test` share; the JSON gives them as the section's `criteria`. The model in the JSON lists none.
  <!-- ail sdd.from: instruction-explain#R43, instruction-explain#UC1.18, instruction-model#N1; sdd.decided-by: cyber-agentkit#708 -->
- **E16** (induced) an explanation given, a file that does not opt in, a file that cannot be read,
  an address no section matches, an ambiguous address, a case that does not exist, and a file of no skill each end
  differently, each failure with its own code, and the same file gives the same answer each time.
  <!-- ail sdd.from: instruction-explain#R17 -->
- **E17** (induced) a section or file root of a skill with no edge, that nothing
  depends on and whose change would stale nothing, is printed as such; one that a scope or case would go stale for is
  printed with its facts, never with that line. In a file of no skill it is never printed, as E31 says.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R27, instruction-explain#R32, instruction-explain#UC1.5 -->
- **E18** (induced) edges that belong to no section with an id are printed under an entry for
  the file root. What a change to the file root would make stale is the union over its parts: each input whose hashed
  text covers some of the root (its front matter, the text before the first heading, and the text no section with an id
  owns), such as `description`, `argument-hint`, `SKILL.md front matter`, `SKILL.md shared text`, `SKILL.md root text`,
  or the file read whole or at its root, listed with the scopes that hash it, the trigger scope included for the
  description and the argument hint. A router row under a section with an id is that section's part, not the root's.
  The front matter keys no scope reads are named, except in the file a named reference resolves from, whose front
  matter counts as read by the scopes that read the reference (E32).
  <!-- ail sdd.from: instruction-explain#R18, instruction-explain#R28 -->
- **E19** (induced) in a skill, the sections counted as depending on a section come from every
  opted-in Markdown file of the skill outside its evals; for a file of no skill, from that file alone.
  <!-- ail sdd.from: instruction-explain#R20 -->
- **E20** (induced) a file is part of a skill when the nearest folder above it with a
  `SKILL.md` lists it; any other file, such as one under the skill's `node_modules`, is part of no skill, and `--case`
  on it fails `no-skill` before its opt-in status is looked at.
  <!-- ail sdd.from: instruction-explain#R21, instruction-explain#R25 -->
- **E21** (induced) for a skill whose evals cannot be read, `--case` fails with the eval reader's
  code, told apart from `unknown-case`, and the command without `--case` says the evals cannot be read and prints no
  scope or case.
  <!-- ail sdd.from: instruction-explain#R23 -->
- **E22** (induced) the file a named reference resolves from, in the run `skill test` makes,
  also goes by `reference <name>`: its sections count the sections that depend on the reference's sections, and an
  input of the reference counts where the reference's text lies in the file, in what a change would make stale and in
  the `--case` with `--section` answer. In a skill that does not opt in, a scope that reads the reference by its `##`
  headings reads the heading parts it names, so a section is read when its text is in one of them. When the reference's
  text cannot be placed in the file, such as one composed from more than one file, its inputs count as read anywhere
  in the file, and the output says it may list more. A run reads a reference's sections only when its file has no
  front matter: the resolver leaves the front matter out, and with it an opt-in the front matter makes, so a reference
  file with front matter is read whole and its sections are matched only as parts of that whole.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R12, instruction-explain#R28, instruction-explain#R30 -->
- **E23** (induced) for a file in a case's own definition (its files
  folder, setup script, or stub), the root and every section list that case among the cases a change would make stale,
  and say that the file is part of the case's own definition, which skill test hashes with the case, not something its
  scope reads; the JSON names those cases in `ownDefinition`. Such a file's edits stale those cases whatever part they
  are in.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R28, instruction-explain#R31, test#R180 -->
- **E24** (induced) the `--case` listing marks `[whole]` each input whose hashed text is a file
  or reference whole, among them, in a skill that does not opt in, a reference with no `##` section and a file a
  reference that does not opt in links, and `[root only]` each opted-in file or reference read at its root only, the
  names kept as the hashing gives them; the JSON carries `whole` and `rootOnly`. The legend says what the root is, as
  the hashing takes it: the text before the first `##` heading and the text no `##` or deeper section with an id owns,
  so a section on the title is in it; and it says that `--section` tells whether a given section is read.
  <!-- ail sdd.from: instruction-explain#R8, instruction-explain#R29 -->
- **E25** (induced) after the scope's inputs, `--case` names the case's
  own definition as the hashing of the case takes it: its entry and the eval file that holds it, the rubrics it tests,
  and its files folder, setup script, and stubs when it has them, with no hash; the JSON carries it as `definition`. It
  says when the rubrics follow the skill's criteria list, as the entry names no criteria (`followsCriteria`).
  <!-- ail sdd.from: instruction-explain#R7, instruction-explain#R26, test#R180 -->
- **E26** (induced) in fixture skills of every shape the command meets (a router row under a
  section with an id, a title with an id, a linked file of `#` sections only, named references opted in or not, read by
  headings or by edges, a reference that links a file, every kind of file a case owns, a criteria list in a section with
  an id, and a skill inside another skill's case), an edit to one place of an opted-in file (each entry's own text, the
  text before the first heading, the description, the argument hint, another front matter key, a router row, a
  criterion id, a reference's `merge` key, or a file in a case's own definition), rehashed as `skill test` hashes it,
  stales no case that the command does not list for the entry that holds the place, in the file's skill or in a skill
  that holds it; where it lists a case the edit did not stale, the entry says it may list more. Every opted-in file of
  each fixture is explained, an explanation that fails fails the test, and the number of edits checked in each fixture
  is pinned, so none is skipped.
  <!-- ail sdd.from: instruction-explain#R28, instruction-explain#R33 -->
- **E27** (induced) a scope reads a section or the file root when one of its inputs
  hashes some of its own text. A router row under a section with an id stales the row's scope through that section; a
  title with an id stales the scopes that read the text before the first `##`; a linked file of `#` sections only,
  whose root as the hashing reads it is all of it, stales the scope through each of its sections. When the inputs that
  read an entry's text do not each read all of it with the same scopes, the entry lists them by part and says a change
  stales only the scopes that read the part it is in.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R12, instruction-explain#R18, instruction-explain#R28, instruction-explain#R33, instruction-explain#R35 -->
- **E28** (induced) in a skill that does not opt in, a named reference with no `##`
  section and a file a reference that does not opt in links are read whole: each section of them lists the scope, and
  `--case` marks them `[whole]`. In a skill that opts in, a reference loaded by name is marked `[root only]`, and the
  root of the file it resolves from lists the scopes that read it.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R13, instruction-explain#R28, instruction-explain#R29, instruction-explain#R30 -->
- **E29** (induced) a skill above the file's own skill that holds the file, such as one
  whose case's files folder holds a whole skill, adds to what a change would make stale each of its cases whose own
  definition holds the file or whose scope reads its text, named with that skill, and the reason for those of its own
  definition; the file's own skill is still the one it is explained in. `--case` with a case of such a skill that the
  file's own skill does not have, or whose evals it cannot read, answers for that case, naming the section by its path
  in that skill. A case name both have answers for the file's own skill, and the output says in one line which holding
  skills also have it (`alsoIn` in the JSON). A case none of them has fails `unknown-case`, naming the cases of the
  file's own skill, or why its evals cannot be read, and the cases of each skill that holds it.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R12, instruction-explain#R28, instruction-explain#R31, instruction-explain#R37 -->
- **E30** (induced) the text that holds the skill's criteria list (a `## Done when` section)
  lists among what a change would make stale every case whose rubrics follow the list, as its entry names no criteria,
  with the reason, and says it may list more, since only a change to a criterion id stales them.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R26, instruction-explain#R28, instruction-explain#R34 -->
- **E31** (induced) every explanation of sections says once, in one line, that
  what a change would make stale is for an edit that adds, removes, or changes no id, edge, link, router row, or
  heading. The root of a skill's `SKILL.md` says that the trigger scopes of the other skills that run beside it read
  its description and are not listed. A file of no skill, wherever it sits, says once that skills that load it by a
  reference name, and skills whose cases hold it in their own files, are not searched, and never prints "nothing", or
  that nothing depends on a section, as if it were known: where no section of the file would go stale it says that no
  section here would and that those skills are not searched; where sections would, it lists them and says beside them
  that those skills are not searched. The command's help says the same of the lists, names the `[whole]` and
  `[root only]` marks with the root they mean, the case's own definition, and the cases listed for it.
  <!-- ail sdd.from: instruction-explain#R1, instruction-explain#R4, instruction-explain#R18, instruction-explain#R28, instruction-explain#R32, instruction-explain#R36 -->
- **E32** (induced) in the file a named reference resolves from, the front matter counts
  as read by every scope that reads an input of the reference, as a key there, such as `merge`, can change what the
  reference resolves to; the root lists those scopes and their cases, says it may list more, as most keys change
  nothing, and calls no key of it read by no scope. A reference that opts in has its composed front matter, but
  `description` and the record keys (instruction-model K11), as an input of its own (skill-design/test R236, R238): the
  by-part list names `reference <name> front matter` where a scope reads it, and the reason says that any key but
  `description` and the record keys, which it names, stales it, so it never says that editing `notice` does, while for a
  reference that does not opt in only a key that changes what it resolves to does.
  <!-- ail sdd.from: instruction-explain#R28, instruction-explain#R30, instruction-explain#R35 -->
- **E33** (induced) the command reads a file that is not composed (E36) by its own front matter:
  a file with front matter holding a key that is not a record key (instruction-model K11) opts in only through
  `metadata.ail` there, so a reference file with such front matter and only the comment form ends in the
  failure of a file that does not opt in, and a file with none, or with record keys only, opts in with the comment form. A named reference in a case's closure opts in from its composed front matter, as `skill test` reads it,
  and adds that front matter to the case's inputs.
  Whether the file opts in agrees with whether a run reads the reference by sections when the file is the reference's
  only layer, or its top layer over a default with no front matter, whatever its front matter: none, an empty block,
  record keys only, `description`, `metadata.ail`, front matter that is not a YAML mapping, a `metadata`
  that is not a map, a block closed by `...`, CRLF line ends, or a byte-order mark (instruction-model R33 to R37).
  <!-- ail sdd.from: instruction-explain#R38, instruction-explain#R39, instruction-explain#UC1.15 -->
- **E34** (induced) an entry, its id, and its edges are in no read, reach, or
  stale output of the command: a file whose entries no edge names explains as the same file without them.
  <!-- ail sdd.from: instruction-explain#N10, instruction-model#N5 -->
- **E35** (induced) an edge whose address names an entry is shown
  as resolved and names the entry (`-> <file>#<entry address>`), and the section reaches the entry; the section that
  holds the entry says the reader goes stale only when that entry changes; `--section` matches an address among sections and entries as `instruction find` does, so an
  address that is ambiguous for find is ambiguous here, and an address that names an entry shows the section with an id that holds it (the one its address borrows, instruction-model#R49), or is not found when the entry sits in no such section.
  <!-- ail sdd.from: instruction-explain#R3, instruction-explain#R5, instruction-explain#R40, instruction-model#K6, instruction-model#R57 -->
- **E36** (directed) a file that is one of two or more layers in use of a
  named reference opts in when the composed reference does: from its composed front matter, or, when that holds nothing
  but record keys, from the comment form in its composed text. A note names the reference, its layers from the lowest
  up, and the layer whose front matter gave the opt-in; the JSON gives the same as `composed`. When the composed
  reference does not opt in, the `not-opted-in` failure names them too, even for a file that would opt in by itself.
  Only the opt-in comes from the other layers: the sections, ids, and edges are the file's own.
  <!-- ail sdd.from: instruction-explain#R41, instruction-explain#UC1.16; sdd.decided-by: cyber-agentkit#712 -->
- **E37** (directed) for a file in the `references/` folder at the root of a
  plugin, each section and the root list, per skill of that plugin, the scopes whose hashed inputs cover some of its
  text and their cases, `loadedBy` in the JSON, with the reasons the lists may hold more. The heading line and the note
  name the plugin searched (`searched` in the JSON), and say that any other skill is not searched; a skill whose evals
  cannot be read is named in a note, and a skill with no evals has no case to list. A file in no such folder reads as
  E31 says.
  <!-- ail sdd.from: instruction-explain#R42, instruction-explain#UC1.17; sdd.decided-by: cyber-agentkit#711 -->
- **E38** (directed) `--case` lists, after the rubrics of the case's own
  definition, each criterion the case's entry names, with the section with an id that holds it, or the file, and its
  line; one the skill's list does not hold is said not to be in it. The JSON gives them as `criteria`. A case that names
  none follows the skill's list, as E25 says, and lists none here.
  <!-- ail sdd.from: instruction-explain#R44, instruction-explain#UC3.11; sdd.decided-by: cyber-agentkit#708 -->
- **E39** (directed) for a file of no skill, each section and the root say
  which stored comparisons of the file a change would make stale, each with its winner and when it was saved, and, for
  one reached only through an edge, the section it measures that depends on this one; or `none`. A result is matched to
  a section by the hash of the text it measured, so one kept under a name of the author's own is found. A comparison
  whose wordings the file no longer holds is listed apart, as already out of date. The JSON gives them per section as
  `comparisons` and `outdated`. For a file of a skill nothing is said of comparisons.
  <!-- ail sdd.from: instruction-explain#R45, instruction-explain#UC1.19; sdd.decided-by: cyber-agentkit#707 -->
- **E40** (induced) A dependency written with a short key is shown as written with the target the key stands for after it, in parentheses, and in the data as `standsFor`. What it leads to, what depends on it, and the sections, scopes, and cases a change would make stale are those of the same dependency with its target written out. One that does not resolve is shown with its own problem, not with that of another dependency on the line that names it. An address on a key for a URL is shown beside the URL, and is in the data as `address`.
  <!-- ail sdd.from: instruction-explain#R46 -->
- **E41** (induced) For the root of a file whose readers are known, each declaration of a short key is listed with its line, its target, and the scopes a dependency that uses the key belongs to: those that read the text the dependency is in, or the entry it is in. One no such dependency uses is read by no scope. For a plugin's shared reference, the scopes are named by skill.
  <!-- ail sdd.from: instruction-explain#R35, test#{R253, R255} -->
- **E42** (induced) An edge of the explained file to a section of a file whose front matter writes a declaration of a short key twice is reported unresolved, saying that the file cannot be read and not that it did not opt in.
  <!-- ail sdd.from: instruction-explain#R46 -->
- **E43** (induced) an asset is looked for: for a file of a skill where a run of the skill looks, and for a file of no skill where `instruction check` looks. An asset that is there is in what the section reaches, and one that is not is shown unresolved.
  <!-- ail sdd.from: 1ab2e6698 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file that declares short keys is explained] --> D{what holds}
  D -->|"E40: a dependency is written with a short key"| O40([shown as written and as what it stands for])
  D -->|"E41: a file declares a short key"| O41([listed with the scopes that read it])
  D -->|"E42: an edge names a file that writes a declaration twice"| O42([unresolved, as it cannot be read])
  D -->|"E43: a section names an asset"| O43([it is looked for])
```
