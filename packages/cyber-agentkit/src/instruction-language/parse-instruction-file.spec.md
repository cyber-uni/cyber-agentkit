---
tests:
  - parse-instruction-file.test.ts
  - laid-over.test.ts
metadata:
  ail: "0.1"
  ail.implements.instruction-model: ../../.agents/spec/instruction-model/README.md
  ail.implements.instruction-format: ../../.agents/spec/instruction-format/README.md
  ail.imports.heading-comments: ../../.agents/spec/instruction-model/heading-comments/README.md
  ail.imports.heading-labels: ../../.agents/spec/instruction-model/heading-labels/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.instruction-check: ../../.agents/spec/instruction-check/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# Parse an instruction file: text and path in, model out

## Intent

Reads the text of an agent instruction file, with the file's path, into its model, or into nothing when the file does
not opt in. It is pure: it reads no file, so a caller passes the text. It is lenient and never throws on the content.

- **E1** (induced) a file that does not opt in, in either form, yields no model, however many
  annotations it holds.
  <!-- ail sdd.from: instruction-model#R1 -->
- **E2** (induced) a file with frontmatter opts in with `metadata.ail`; the model holds its
  version, each heading as a section, each declared id, and each edge, including `metadata.ail.depends` as file edges.
  <!-- ail sdd.from: instruction-model#R2, instruction-model#R52 -->
- **E3** (induced) a file without frontmatter opts in with the version in the annotation before
  its first heading, `<!-- ail 0.1 -->`, which may also carry file edges and other entries.
  <!-- ail sdd.from: instruction-model#R2, instruction-model#R51 -->
- **E4** (induced) a reference file with no front matter, opted in with the comment form, gets its
  own model, with its own path and the edges resolved against it.
  <!-- ail sdd.from: instruction-model#R32 -->
- **E5** (induced) a tagged `id` and `depends` annotation on the first non-blank line after a
  heading, with only blank lines between, describes that section, and so does each tagged comment on the comment lines that
  run on from it, an untagged comment among them skipped; a blank line or any other line ends the run. A heading with its
  annotation on the line right after it and one with blank lines between read the same, Prettier's form included. A heading
  or comment inside fenced code, a comment indented as code, or any comment not so placed after a heading, right after a
  paragraph, or on a list item's own line, describes nothing.
  <!-- ail sdd.from: instruction-model#R2, instruction-model#R42, instruction-model#R58 -->
- **E6** (induced) an entry with a key the reader does not know is kept, with its values, the section
  it sits in, and its line.
  <!-- ail sdd.from: instruction-model#R7 -->
- **E7** (induced) a comment that is not an annotation is skipped, and the annotation after it is read.
  <!-- ail sdd.from: instruction-model#R8 -->
- **E8** (induced) reserved syntax is kept as plain text, a quoted item as written, and a
  `reserved-syntax` problem is reported. A dotted key (a prefixed key) and an `x-` key are no longer reserved: each is
  kept as an entry, and no problem is reported.
  <!-- ail sdd.from: instruction-model#R9, instruction-model#UC4.2 -->
- **E9** (induced) an id declared by more than one section under the same parent (the nearest
  ancestor that has an id, or the file root) is reported as a `duplicate-id` problem, naming the line of the first; the first section keeps the id and the later one does not carry it, so an edge `#id`
  resolves to exactly one section, and the file still reads.
  <!-- ail sdd.from: instruction-model#R5, instruction-model#R66 -->
- **E10** (induced) an edge to a section the file does not declare comes back unresolved, with an
  `unresolved-edge` problem, and the file still reads.
  <!-- ail sdd.from: instruction-model#R4 -->
- **E11** (induced) source ranges are on the text with `\r\n` read as `\n`.
  <!-- ail sdd.from: instruction-model#R2 -->
- **E12** (induced) a section has one id. A second `id` entry on it, or a second item of one `id`
  entry, is reported as an `extra-id` problem on that section and is not taken; an id that is rejected (not a name, a
  duplicate, or extra) is not registered, so it cannot make a later section a duplicate.
  <!-- ail sdd.from: instruction-model#R5 -->
- **E13** (induced) the model says which text each section owns. A
  section with an id owns its own text and that of the descendant sections that have no id of their own; a descendant
  with its own id is not owned (the current rule, which may change). The root owns the preamble before the first heading
  and the top-level sections that have no id and no ancestor with one. Each section keeps its own range as it was.
  <!-- ail sdd.from: instruction-model#R2, agent-instruction-language -->
- **E14** (induced) a setext heading (a text line underlined by `===` for level 1 or `---` for level
  2) is a heading, and an annotation on the line after its underline describes it.
  <!-- ail sdd.from: instruction-model#R2 -->
- **E15** (induced) a `depends` item that is a URL (has a scheme such as `https://`) is kept as
  written, is not normalized as a path, and stays `unchecked`.
  <!-- ail sdd.from: instruction-model#R2 -->
- **E16** (induced) every slice-1 example of the design document (the fenced examples of its Opt-in,
  Section identifiers, and Dependency edges sections) is read from the document itself, parsed (a fragment with no opt-in
  of its own after an opt-in comment), and gives the model the test records for it.
  Accepted departure (E16, Council: instruction-format#R13, from the Oracle's F2; commit e0b56e647): the design document's
  Dependency-edges example now declares `## Setup` (id `setup`), so it is a whole valid file; the test's expectations
  for it changed, the `#setup` edge from unresolved to resolved and the problems from 1 to 0.
  <!-- ail sdd.from: instruction-model#R13 -->
- **E17** (induced) each section with an id has a `reach`: its own text and every
  subsection under it, up to the next heading of the same or a higher level, including subsections with an id of their
  own. `owned` is unchanged: each piece of text belongs to exactly one id, or the root.
  <!-- ail sdd.from: instruction-model#R12, agent-instruction-language#D7 -->
- **E18** (induced) a `depends` item `ref:<name>` or `ref:<name>#<id>` is an edge with a
  `reference` name (and the `id` when there is one) that names no file: its `path` is the item as written, never a path
  of the folder. An invalid id, or no name, is an `invalid-target` edge.
  <!-- ail sdd.from: instruction-model#R14, agent-instruction-language#D8 -->
- **E19** (induced) a comment ends at its first `-->`. Text after an annotation's
  end on that line is not read and is reported as a `trailing-text` problem with its line, and the annotation still
  describes what it follows; text after a comment without the tag is no problem.
  <!-- ail sdd.from: instruction-model#R65, instruction-check#R26 -->
- **E23** (induced) the same id declared under different parents is no problem, and each
  section keeps its id; a section with an id carries its id path, its ancestors' ids that have one, outermost first, then
  its own, joined by `/`, and a section with no id carries none.
  <!-- ail sdd.from: instruction-model#R20, instruction-model#R21, instruction-model#K8 -->
- **E24** (induced) an id declared twice under one parent, with an id-less section between them or
  not, or twice at the top, is a `duplicate-id` problem and the second is not taken.
  <!-- ail sdd.from: instruction-model#R5, instruction-model#R66 -->
- **E25** (induced) a section with no id between a section with an id and its descendant is
  skipped in the descendant's id path.
  <!-- ail sdd.from: instruction-model#R21, instruction-model#K8 -->
- **E26** (induced) an edge address after `#` is a name, or names joined by `/`, for a file,
  a `path#`, and a `ref:<name>#` edge; an empty or invalid segment is an `invalid-target` edge.
  <!-- ail sdd.from: instruction-model#R14, instruction-model#R22, instruction-model#K9 -->
- **E27** (induced) a declaration is one name: an id with a `/` is an `invalid-id` problem.
  <!-- ail sdd.from: instruction-model#R5, instruction-model#K4 -->
- **E28** (induced) a file whose ids are unique is read as before, each section's id path being its
  id, with the same owned text.
  <!-- ail sdd.from: instruction-model#R30 -->

- **E29** (induced) a file of the always-loaded profile (an `AGENTS.md` or `CLAUDE.md`, by its base name, with no frontmatter and the comment opt-in) takes an id
  `<plugin>:<id>` on a section that has no ancestor with an id: the section keeps the bare `id`, gains a `namespace`,
  and its id path begins with the namespace and the id (`plugin:id`), which its descendants' paths begin with too.
  <!-- ail sdd.from: instruction-model#R27, instruction-model#R15, instruction-model#K10 -->
- **E30** (induced) an id is unique with its namespace under one parent: the same bare id under
  different namespaces, or with and without one, is no problem; the same namespace and bare id twice under one parent is
  a `duplicate-id` problem and the second is not taken.
  <!-- ail sdd.from: instruction-model#R27, instruction-model#R5 -->
- **E31** (induced) an id with a namespace in a file that is not an `AGENTS.md` or
  `CLAUDE.md` (a reference file or a `SKILL.md`, opted in by either form), or on a section that sits under a section
  with an id, is an `invalid-id` problem and the section takes no id. An `AGENTS.md` or `CLAUDE.md` takes a namespace
  whether it opts in with the comment form or with the key in its frontmatter. The message names the cause: the
  profile, for a file that is not an `AGENTS.md` or `CLAUDE.md`, else the ancestor id.
  <!-- ail sdd.from: instruction-model#R29, instruction-model#R15, instruction-model#R39, instruction-model#K10 -->
- **E32** (induced) a file with no namespace is read as before: no section has a `namespace`, and
  every id path is as it was.
  <!-- ail sdd.from: instruction-model#R30 -->
- **E33** (induced) a namespace is a plugin's name, as Codex allows one: ASCII letters, digits,
  `_`, and `-`, and `.` between non-empty parts, so `my_plugin`, `acme.tools`, and `2fa` are namespaces and `.a` and
  `a..b` are not (E-CODEX-P8). The id after the `:` keeps the id grammar. The base names `AGENTS.md` and `CLAUDE.md`
  rest on research E-CC-I1, E-CODEX-I1, and E-CUR-I1.
  An `extra-id` message names the id as it is declared, with its namespace (`plug:delegation`).
  <!-- ail sdd.from: instruction-model#R27, instruction-model#K10 -->

- **E34** (induced) a caller may give the front matter of a file from outside its text,
  such as the composed front matter of a named reference, whose resolved text has none. The file then opts in only
  through `metadata.ail` and takes its file-wide `metadata.ail.depends` from the given front matter, the
  comment form does not count, and every range still matches the text. Given none, the file is read from its own text
  as before.
  <!-- ail sdd.from: instruction-model#R32, instruction-model#R33, instruction-model#UC2.2 -->
- **E35** (induced) front matter in the file's own text that holds only record keys
  (`merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`, listed once in `record-keys.ts`) counts as
  no front matter for the opt-in: the file opts in with the comment form, takes its version from the comment, and its
  ranges still start after the front matter. Front matter holding any other key, `description` for one, opts in only
  through `metadata.ail`, as E34 says. A given front matter is read by the same rule as the file's own
  (E37), so the run's `givenFront` and this reader leave out the same keys, and an empty one is none.
  <!-- ail sdd.from: instruction-model#R33, instruction-model#R34, instruction-model#K11 -->
- **E36** (induced) front matter in the file's own text that holds no key at all, an empty
  block (`---` then `---`, with nothing or only blank lines or comments between), holds no key but a record key, so it
  counts as no front matter, as E35 says of one with only record keys: the file opts in with the comment form, and its
  ranges still start after the block.
  <!-- ail sdd.from: instruction-model#R33, instruction-model#K11 -->
- **E37** (induced) the opt-in is read from the effective front matter, the one the run reads too
  (`effectiveFrontMatter` in `front-matter.ts`): front matter that is not a YAML mapping (invalid YAML, a list, a bare
  value) counts as none, a `metadata` that is not a map (`metadata:` with no value, `metadata: x`) contributes nothing
  and does not by itself make the front matter count, and then the record keys are left out (E35). Such a file opts in
  with the comment form, and its ranges still start after the block.
  <!-- ail sdd.from: instruction-model#R36 -->
- **E38** (induced) a front matter block closes with `---` or with `...`, as the reference parser
  closes one, so a block closed by `...` that holds `description` makes the comment form not count.
  <!-- ail sdd.from: instruction-model#R37 -->
- **E39** (induced) in an `AGENTS.md` or `CLAUDE.md` that opts in, a section's range ends
  before the managed regions that end the file: each a begin comment `<!-- name:begin -->` and a later end comment
  `<!-- name:end -->` of the same name (whitespace inside either comment free), after the last heading, with nothing
  but blank lines and comments after the first of them. Every consecutive trailing region is excluded, the last section
  has the range and text it has without them, and the model gives where the first begins. A region that begins before
  the last heading, a begin comment with no end comment, or a region followed by a heading ends nothing, and no heading is
  dropped.
  <!-- ail sdd.from: instruction-model#R40, instruction-model#R16 -->
- **E69** (induced) each excluded region is named by an `excluded-region` problem (an `info`, which
  `instruction check` reports as a warning of severity `info`, and which fails nothing), so nothing is dropped silently,
  also a last section whose own body is such a comment pair.
  <!-- ail sdd.from: instruction-model#R40 -->
- **E70** (induced) a file outside the always-loaded profile, a reference file or a `SKILL.md`,
  keeps a region in its section and has no such problem.
  <!-- ail sdd.from: instruction-model#R40 -->

- **E40** (induced) a comment without the tag is never an annotation, whatever keys it holds:
  the model is as if it were absent, with no entry, edge, id, or problem from it.
  <!-- ail sdd.from: instruction-model#R41, instruction-model#UC4.3 -->
- **E41** (induced) a paragraph, and a list item (a nested or numbered one too),
  takes `id` and `depends` from the annotation on the line right after the paragraph, or on its own indented line at the
  end of the item. The model holds the entry in `entries` with its kind, its section, its line, its source range (the
  paragraph's lines to its annotation, or the whole list item with what is nested in it), its id, and its address, the
  id path of its section and `/` and the id (the id alone at the file root); the address finds it, as a section's finds
  the section. An entry changes no section and no owned text.
  <!-- ail sdd.from: instruction-model#R42, instruction-model#R44, instruction-model#R57, instruction-model#K12, instruction-model#K13 -->
- **E42** (assumed) a tagged comment after a blank line, after text that is no paragraph or
  list item, unindented under a list item, or inside fenced code describes nothing; it is skipped from the model and
  reported as an `unplaced-annotation` problem with its line.
  <!-- ail sdd.from: instruction-model#R43, instruction-model#UC9.4 -->
- **E43** (induced) two entries of one section with one id are reported as a `duplicate-id`
  problem naming the line of the first; the first keeps the id, the later does not, and the file still reads. A second
  id on an entry is an `extra-id` problem. The same id in two sections is no problem.
  <!-- ail sdd.from: instruction-model#R56, instruction-model#R66, instruction-model#UC9.1 -->
- **E44** (induced) an entry id equal to the id of a section nested under the same parent
  (an entry of a section with no id counts under the nearest ancestor with an id) is a `duplicate-id` problem, and the
  one declared later does not take the id.
  <!-- ail sdd.from: instruction-model#R46, instruction-model#UC9.2 -->
- **E45** (induced) an entry id takes no namespace, and starts with a letter and holds letters,
  digits, hyphens, and `.` between parts that are not empty (`UC7.1` is valid; `UC.`, `.UC`, `a..b`, and `7.1` are not):
  any other is an `invalid-id` problem and the entry takes no id. A section id still holds no `.`.
  <!-- ail sdd.from: instruction-model#R47, instruction-model#R59 -->
- **E46** (induced) each item of an entry's `depends` is an edge with the entry's `entry` and
  its section, resolved against the sections and entries as a section's edge is: missing, ambiguous, or resolved; an
  unresolved one is an `unresolved-edge` problem. An edge of a section carries no `entry`.
  <!-- ail sdd.from: instruction-model#R48, instruction-model#UC9.3 -->
- **E47** (assumed) an entry before the first heading is of the file root; one in a
  section with no id takes its address from the nearest ancestor with an id, and its id is unique among the entries that
  share that address prefix, so two that would get the same address are a `duplicate-id`.
  <!-- ail sdd.from: instruction-model#R49, instruction-model#R56, instruction-model#UC9.5 -->
- **E48** (induced) a prefixed key is kept as a key, on a section or an entry, with the
  entry's `entry`, and reports no problem; an `x-` key is an ordinary unknown bare key.
  <!-- ail sdd.from: instruction-model#R50, instruction-model#K14 -->
- **E49** (induced) the annotation before the first heading may start with a bare version and
  carry keys; the version opts the file in, and keys alone do not. A bare version after a heading or an entry is
  not read and is reported as an `unplaced-version` problem; the keys of that comment are read.
  <!-- ail sdd.from: instruction-model#R51, instruction-model#K15 -->
- **E50** (induced) in front matter the opt-in is `metadata.ail` and the file's edges are the flat
  key `metadata.ail.depends`, a string or a list; the old `metadata.depends` and a nested `ail` map are not read.
  <!-- ail sdd.from: instruction-model#R52 -->
- **E51** (induced) the untagged comment and `metadata.instruction-lang` are not read: a file
  that declares only those yields no model, and in a tagged file the untagged annotations add nothing.
  <!-- ail sdd.from: instruction-model#R53, instruction-model#UC4.5 -->
- **E52** (induced) each design example is read in its tagged form, as `design-examples.fixture.ts`
  reads it from the design document as written, and an entry's id is found by its address.
  <!-- ail sdd.from: instruction-model#R13, instruction-model#R57 -->
- **E53** (induced) an annotation describes a paragraph only when it follows a paragraph: one
  that follows a table, a code block, an HTML block, or a quote describes nothing. It describes a list item only when it
  is the item's own indented line at the item's end, or one of several such lines there, not amid the item's content.
  Each one that describes nothing is skipped and reported as `unplaced-annotation` (E42).
  <!-- ail sdd.from: instruction-model#R58, instruction-model#UC9.8 -->
- **E54** (induced) an entry id is valid when it starts with a letter and each `.`-separated part is
  not empty (E45); the rule is one grammar the address pattern shares, so `a/UC7.1` is an address and `a/UC.` is not.
  <!-- ail sdd.from: instruction-model#R59 -->
- **E55** (induced) entries that would get the same address are a duplicate (E43, E47),
  whether the section has an id, borrows the nearest ancestor's, or is the file root; an entry under a subsection with an
  id of its own has that id's prefix, so the same id there is no duplicate.
  <!-- ail sdd.from: instruction-model#R56, instruction-model#R49, instruction-model#UC9.5 -->
- **E56** (induced) the model names an annotated paragraph or list item an entry (`entries`,
  each with its `range`), and one `key: value` part of an annotation a key (`keys`); an edge or a key points back to the
  entry it sits in by `entry`.
  <!-- ail sdd.from: instruction-model#R60, instruction-model#K12, instruction-model#K16 -->

Known limitation: a fence inside a deeply indented list item (indented four or more spaces) is not seen as a fence, so
a heading-like line or comment inside it is read as one.
- **E57** (induced) a list item takes its own indented last line as
  its annotation after a blank line when the item is loose; a paragraph's annotation is still the line right after it, and
  a comment at the margin after a list, or after a blank line that follows a paragraph, describes nothing.
  <!-- ail sdd.from: instruction-model#R58, instruction-model#UC9.8 -->
- **E58** (induced) in a file that opts in
  through front matter, a tagged comment before the first heading describes nothing: it adds no edge, key, or entry, and
  it is reported as `unplaced-annotation` with its line. A comment that describes a paragraph or list item before the
  first heading is placed, and an untagged one is another tool's.
  <!-- ail sdd.from: instruction-model#R43, instruction-model#R33, instruction-model#UC9.4, instruction-check#R21 -->
- **E59** (induced) `readInstructionLayout` gives, beside the model, every
  line of the file (with `\r\n` and a lone `\r` each read as a line break and the byte order mark dropped), the index of the line the body starts
  on (after front matter), each heading's first and
  last line (a setext heading takes two), and each comment of the body with its first and last line, its text, the text
  after its `-->`, the annotation it reads to, and what it annotates: the file, a section, or an entry, by index into the
  model, with the element it follows as its anchor (a heading with its first and last line, a paragraph, or a list item); a tagged comment the model skips annotates nothing, and a comment
  that is not an annotation reads to none. It answers `undefined` for a file that does not opt in.
  <!-- ail sdd.from: instruction-format#R1, instruction-format#R2, instruction-format#R7, instruction-format#R11, instruction-format#R20 -->
- **E60** (induced) the tagged comments from where an
  element's annotation begins (a heading's first non-blank line, the line right after a paragraph, a list item's own
  indented line at its end) all annotate that element, keys and edges alike, and an untagged comment among them is
  skipped, not a stop. A heading's comments continue across blank lines. A paragraph's and a list item's comments stay
  on consecutive lines, so a tagged comment after a blank line that ends those runs annotates nothing.
  <!-- ail sdd.from: heading-comments#R4, instruction-model#R61, instruction-model#R42, instruction-model#R58 -->
- **E61** (derived) a file opts in through front matter only when `metadata.ail` is the string `"0.1"`. Any other value (`"2.0"`, `"1.0"`, a number such as `1` or `0.1`, empty, `null`) is an `unknown-version` error problem whose message says to write `0.1`, and the model carries the value as text, as the front matter reads it (`1` for an unquoted `1.0`), so the file is not read as the known version. That problem is on the line that declares the version. A `metadata.ail` that is a map or a list holds no version and does not opt in, as before. The version that opts a file in through the comment form is held to the same rule: `<!-- ail 2.0 -->` is an `unknown-version` error problem on the line of the comment.
  <!-- ail from: instruction-model#{R62, R70} -->
  <!-- ail sdd.from: instruction-model#{R62, R70}; sdd.decided-by: cyber-agentkit#755 -->
- **E67** (induced) a CommonMark renderer that does not read the language renders an
  opted-in file, its comment opt-in and its annotations of a heading, a paragraph, and a list item, as it renders the
  file without them, apart from the HTML comments themselves. In front matter the opt-in adds only string values under
  `metadata`, and every other key is as it was.
  <!-- ail sdd.from: instruction-model#R64, agent-instruction-language#D1 -->
- **E68** (induced) a heading's bold label with a `.`, such as `**UC3.2**`, declares its
  section's id, and an address may pass through it (`#UC3.2/R1`); an id in a comment under a heading takes no `.`.
  <!-- ail sdd.from: heading-labels#K2 -->
- **E71** (derived) the items of `ail.extends`, in the opt-in comment, in a front matter list, or in a front matter string, are edges of the whole file with the relation `extends`, in order, each with the functions of the calls it stands in, outermost first, and with its place where the text writes it.
  <!-- ail from: instruction-model#{R67, R68, R69} -->
  <!-- ail sdd.from: instruction-model#{R67, R68, R69} -->
- **E72** (derived) a `remove` under a heading gives the section the ids it names, each with the value of the `over` beside it, and an `over` on a statement gives the statement that value. One that stands where it has no effect, or whose values do not fit the ids, is an `unusable-override` problem, and never an edge or an unknown key.
  <!-- ail from: instruction-model#R68 -->
  <!-- ail sdd.from: instruction-model#R68 -->

## Decision graph

The graph shows the statements about a file laid over another.

```mermaid
flowchart TD
  A[an opted-in file] --> L{what says it is laid over another}
  L -->|"E71: its list extends"| X([edges of the whole file, in order, with their calls])
  L -->|"E72: remove or over"| O([on the section or the statement, or a problem])
```
