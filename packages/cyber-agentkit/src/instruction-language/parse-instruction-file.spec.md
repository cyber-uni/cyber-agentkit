---
implements:
  - ../../.agents/spec/instruction-model/README.md
tests:
  - parse-instruction-file.test.ts
---

# Parse an instruction file: text and path in, model out

## Intent

Reads the text of an agent instruction file, with the file's path, into its model, or into nothing when the file does
not opt in. It is pure: it reads no file, so a caller passes the text. It is lenient and never throws on the content.

- E1 (induced, instruction-model#R1): a file that does not opt in, in either form, yields no model, however many
  annotations it holds.
- E2 (induced, instruction-model#R2): a file with frontmatter opts in with `metadata.instruction-lang`; the model holds
  its version, each heading as a section, each declared id, and each edge, including `metadata.depends` as file edges.
- E3 (induced, instruction-model#R2): a file without frontmatter opts in with the comment before its first heading,
  which may also carry file edges.
- E4 (induced, instruction-model#R3, R32): a reference file with no front matter, opted in with the comment form, gets its
  own model, with its own path and the edges resolved against it.
- E5 (induced, instruction-model#R2): an `id` and `depends` annotation on the lines right after a heading describes that
  section; a heading or comment inside fenced code, or any comment not right after a heading, describes nothing.
- E6 (induced, instruction-model#R7): an entry with a key the reader does not know is kept, with its values, the section
  it sits in, and its line.
- E7 (induced, instruction-model#R8): a comment that is not an annotation is skipped, and the annotation after it is read.
- E8 (induced, instruction-model#R9): reserved syntax is kept as plain text, an item as written and a dotted or `x-` key
  as an unknown entry, and a `reserved-syntax` problem is reported.
- E9 (induced, instruction-model#R5): an id declared by more than one section under the same parent (the nearest
  ancestor that has an id, or the file root) is reported as a `duplicate-id` problem, naming the line of the first; the first section keeps the id and the later one does not carry it, so an edge `#id`
  resolves to exactly one section, and the file still reads.
- E10 (induced, instruction-model#R4): an edge to a section the file does not declare comes back unresolved, with an
  `unresolved-edge` problem, and the file still reads.
- E11 (induced, instruction-model#R2): source ranges are on the text with `\r\n` read as `\n`.
- E12 (induced, instruction-model#R5): a section has one id. A second `id` entry on it, or a second item of one `id`
  entry, is reported as an `extra-id` problem on that section and is not taken; an id that is rejected (not a name, a
  duplicate, or extra) is not registered, so it cannot make a later section a duplicate.
- E13 (induced, instruction-model#R2, design Section identifiers): the model says which text each section owns. A
  section with an id owns its own text and that of the descendant sections that have no id of their own; a descendant
  with its own id is not owned (the current rule, which may change). The root owns the preamble before the first heading
  and the top-level sections that have no id and no ancestor with one. Each section keeps its own range as it was.
- E14 (induced, instruction-model#R2): a setext heading (a text line underlined by `===` for level 1 or `---` for level
  2) is a heading, and an annotation on the line after its underline describes it.
- E15 (induced, instruction-model#R2): a `depends` item that is a URL (has a scheme such as `https://`) is kept as
  written, is not normalized as a path, and stays `unchecked`.
- E16 (induced, instruction-model#R13): every slice-1 example of the design document (the fenced examples of its Opt-in,
  Section identifiers, and Dependency edges sections) is read from the document itself, parsed (a fragment with no opt-in
  of its own after an opt-in comment), and gives the model the test records for it.
- E17 (induced, instruction-model#R12, design D7): each section with an id has a `reach`: its own text and every
  subsection under it, up to the next heading of the same or a higher level, including subsections with an id of their
  own. `owned` is unchanged: each piece of text belongs to exactly one id, or the root.
- E18 (induced, instruction-model#R14, design D8): a `depends` item `ref:<name>` or `ref:<name>#<id>` is an edge with a
  `reference` name (and the `id` when there is one) that names no file: its `path` is the item as written, never a path
  of the folder. An invalid id, or no name, is an `invalid-target` edge.
- E23 (induced, instruction-model#R20, R21, K8): the same id declared under different parents is no problem, and each
  section keeps its id; a section with an id carries its id path, its ancestors' ids that have one, outermost first, then
  its own, joined by `/`, and a section with no id carries none.
- E24 (induced, instruction-model#R5): an id declared twice under one parent, with an id-less section between them or
  not, or twice at the top, is a `duplicate-id` problem and the second is not taken.
- E25 (induced, instruction-model#R21, K8): a section with no id between a section with an id and its descendant is
  skipped in the descendant's id path.
- E26 (induced, instruction-model#R14, R22, K9): an edge address after `#` is a name, or names joined by `/`, for a file,
  a `path#`, and a `ref:<name>#` edge; an empty or invalid segment is an `invalid-target` edge.
- E27 (induced, instruction-model#R5, K4): a declaration is one name: an id with a `/` is an `invalid-id` problem.
- E28 (induced, instruction-model#R25): a file whose ids are unique is read as before, each section's id path being its
  id, with the same owned text.

- E29 (induced, instruction-model#R27, R15, K10): a file of the always-loaded profile (an `AGENTS.md` or `CLAUDE.md`, by its base name, with no frontmatter and the comment opt-in) takes an id
  `<plugin>:<id>` on a section that has no ancestor with an id: the section keeps the bare `id`, gains a `namespace`,
  and its id path begins with the namespace and the id (`plugin:id`), which its descendants' paths begin with too.
- E30 (induced, instruction-model#R27, R5): an id is unique with its namespace under one parent: the same bare id under
  different namespaces, or with and without one, is no problem; the same namespace and bare id twice under one parent is
  a `duplicate-id` problem and the second is not taken.
- E31 (induced, instruction-model#R29, R15, R39, K10): an id with a namespace in a file that is not an `AGENTS.md` or
  `CLAUDE.md` (a reference file or a `SKILL.md`, opted in by either form), or on a section that sits under a section
  with an id, is an `invalid-id` problem and the section takes no id. An `AGENTS.md` or `CLAUDE.md` takes a namespace
  whether it opts in with the comment form or with the key in its frontmatter. The message names the cause: the
  profile, for a file that is not an `AGENTS.md` or `CLAUDE.md`, else the ancestor id.
- E32 (induced, instruction-model#R30): a file with no namespace is read as before: no section has a `namespace`, and
  every id path is as it was.
- E33 (induced, instruction-model#R27, K10): a namespace is a plugin's name, as Codex allows one: ASCII letters, digits,
  `_`, and `-`, and `.` between non-empty parts, so `my_plugin`, `acme.tools`, and `2fa` are namespaces and `.a` and
  `a..b` are not (E-CODEX-P8). The id after the `:` keeps the id grammar. The base names `AGENTS.md` and `CLAUDE.md`
  rest on research E-CC-I1, E-CODEX-I1, and E-CUR-I1.
  An `extra-id` message names the id as it is declared, with its namespace (`plug:delegation`).

- E34 (induced, instruction-model#R32, R33, UC2.2): a caller may give the front matter of a file from outside its text,
  such as the composed front matter of a named reference, whose resolved text has none. The file then opts in only
  through `metadata.instruction-lang` and takes its file-wide `metadata.depends` from the given front matter, the
  comment form does not count, and every range still matches the text. Given none, the file is read from its own text
  as before.
- E35 (induced, instruction-model#R33, R34, K11): front matter in the file's own text that holds only record keys
  (`merge`, `extends`, `notice`, `sources`, `request`, `aliases`, `declined`, listed once in `record-keys.ts`) counts as
  no front matter for the opt-in: the file opts in with the comment form, takes its version from the comment, and its
  ranges still start after the front matter. Front matter holding any other key, `description` for one, opts in only
  through `metadata.instruction-lang`, as E34 says. A given front matter is read by the same rule as the file's own
  (E37), so the run's `givenFront` and this reader leave out the same keys, and an empty one is none.
- E36 (induced, instruction-model#R33, K11): front matter in the file's own text that holds no key at all, an empty
  block (`---` then `---`, with nothing or only blank lines or comments between), holds no key but a record key, so it
  counts as no front matter, as E35 says of one with only record keys: the file opts in with the comment form, and its
  ranges still start after the block.
- E37 (induced, instruction-model#R36): the opt-in is read from the effective front matter, the one the run reads too
  (`effectiveFrontMatter` in `front-matter.ts`): front matter that is not a YAML mapping (invalid YAML, a list, a bare
  value) counts as none, a `metadata` that is not a map (`metadata:` with no value, `metadata: x`) contributes nothing
  and does not by itself make the front matter count, and then the record keys are left out (E35). Such a file opts in
  with the comment form, and its ranges still start after the block.
- E38 (induced, instruction-model#R37): a front matter block closes with `---` or with `...`, as the reference parser
  closes one, so a block closed by `...` that holds `description` makes the comment form not count.
- E39 (induced, instruction-model#R40, R16): in an `AGENTS.md` or `CLAUDE.md` that opts in, a section's range ends
  before the managed regions that end the file: each a begin comment `<!-- name:begin -->` and a later end comment
  `<!-- name:end -->` of the same name (whitespace inside either comment free), after the last heading, with nothing
  but blank lines and comments after the first of them. Every consecutive trailing region is excluded, the last section
  has the range and text it has without them, and the model gives where the first begins. A region that begins before
  the last heading, a begin comment with no end comment, or a region followed by a heading ends nothing, and no heading is
  dropped.
- E39a (induced, instruction-model#R40): each excluded region is named by an `excluded-region` problem (an `info`, which
  `instruction check` reports as a warning of severity `info`, and which fails nothing), so nothing is dropped silently,
  also a last section whose own body is such a comment pair.
- E39c (induced, instruction-model#R40): a file outside the always-loaded profile, a reference file or a `SKILL.md`,
  keeps a region in its section and has no such problem.

Known limitation: a fence inside a deeply indented list item (indented four or more spaces) is not seen as a fence, so
a heading-like line or comment inside it is read as one.
