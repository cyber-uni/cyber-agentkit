---
implements:
  - ../../.agents/spec/skill-design/test/README.md
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - dependency-closure.test.ts
  - short-key-inputs.test.ts
  - asset-inputs.test.ts
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
imports:
  test: ../../.agents/spec/skill-design/test/README.md
  instruction-explain: ../../.agents/spec/instruction-explain/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# Dependency closure: what the edges of an opted-in skill reach

## Intent

Walks the edges of an opted-in skill from a scope's seeds, across files, and answers the sections and whole files the
scope reads, the edges that did not resolve, and the parts of a file read only in part. It reads the skill's files
through the instruction model and leaves hashing and the report to its callers. It never changes a file.

- **E1** (induced) an edge to `#id` or `path#id` reaches that section and its whole subtree, a
  subsection with an id of its own included, as a slice named `<path>#<id>`; an edge to a file reaches the whole file.
  <!-- ail sdd.from: test#R227 -->
- **E2** (induced) a reached file (or reference, E6) that did not opt in counts whole, and so does a file whose section an
  edge names when it does not declare it; an edge to a file that is not there is an input of its own, and each edge
  that did not resolve is reported as a line naming the file, the line, and the edge, as is an edge that leaves the skill folder, one that is not a valid target, and one to a folder; an edge to a built script is no input and no report.
  <!-- ail sdd.from: test#R227 -->
- **E3** (induced) the walk ends when nothing new is reached, so edges that lead back to a section or
  file already reached add nothing.
  <!-- ail sdd.from: test#R227 -->
- **E4** (induced) the links and named references of the text reached are followed, and the edges of
  every opted-in file read, whole or by its root, are followed in turn.
  <!-- ail sdd.from: test#R225 -->
- **E5** (induced) a file reached in part is returned with the ranges read, and the text outside them
  is available as one string.
  <!-- ail sdd.from: test#R229 -->
- **E6** (induced) a file or named reference that opts in, reached by a link, a name, or an edge to the
  whole file, is read as the root scope reads `SKILL.md`: one input of its front matter but the description and the
  text no section with an id owns (the title rule of `SKILL.md`: an id on the `#` title owns only the text before the
  first `##`), named by its path, or `reference <name>`; the edges of that text and file-wide are followed in turn. A section
  with an id is an input only when an edge reaches it. A file named as the scope's own instructions file is read whole
  (R226). Resolved content that does not opt in counts whole.
  <!-- ail sdd.from: test#R225 -->
- **E7** (induced) an edge `ref:<name>` reaches the named reference as E6 says, and `ref:<name>#<id>`
  its section with the subtree, as the input `reference <name>#<id>`. The reference is the content the caller's resolver
  gives for the name; the references of a skill are read by name alone and never by path.
  <!-- ail sdd.from: test#R232 -->
- **E8** (induced) a `ref:` edge whose name does not resolve is reported and counts
  the input `reference <name>` as `(unresolved) <name>`, as an unresolved named reference does; one whose id the
  reference does not declare, or that did not opt in, is reported and counts the reference whole.
  <!-- ail sdd.from: test#R232, test#R227 -->
- **E9** (induced) the `description` in the front matter of every reached Markdown file (by its
  `.md` or `.mdx` extension) or reference that opts in, whether read whole or by its root, is no input; a reference that
  does not opt in is read whole as it is, since it may be YAML, not Markdown; `SKILL.md` also leaves out its argument hint. Another key still is.
  <!-- ail sdd.from: test#R233 -->
- **E10** (induced) a reference does not say where it lives, so an edge from it to a file, other than
  `#id` into itself and `ref:` edges, is reported and reaches nothing. The links and name loads in a named
  reference's text are not followed, the same as for a skill that does not opt in.
  <!-- ail sdd.from: test#R232 -->
- **E12** (induced) when the caller gives no resolver, a `ref:` edge is not looked up: it is no input
  and is not reported. It is reported only when a resolver ran and could not resolve it.
  <!-- ail sdd.from: test#R232 -->
- **E11** (induced) a reference or file reached in part is returned with the ranges read, so the text
  outside them, such as a section nothing reaches, is available as one string.
  <!-- ail sdd.from: test#R229 -->
- **E13** (induced) an edge `#address` or `path#address` reaches the one section its address names,
  as a slice named `<path>#<id path>` by the section's full id path, and never the other section of the same id.
  <!-- ail sdd.from: test#R227, test#R234 -->
- **E14** (induced) `ref:<name>#<address>` reaches the one section of the reference its address names, as
  the input `reference <name>#<id path>`.
  <!-- ail sdd.from: test#R232 -->
- **E15** (induced) an address that matches more than one section is an edge that did not resolve: it is
  reported with the full id path of each match and counts the file or reference whole, as an address that names nothing
  does.
  <!-- ail sdd.from: test#R227 -->
- **E16** (induced) a section nested under a parent with an id is named by the path, so its input name
  gains the parent's id; a skill whose ids are unique keeps its input names for top-level sections.
  <!-- ail sdd.from: test#R234 -->
- **E17** (induced) each item the walk returns, whole, slice, linked, or missing, carries the text
  of its file that it covers, as the pass that names it reads it: a section slice its subtree, the root of an opted-in
  file its front matter but the keys left out and its root ranges, a file read whole all of it but the front matter keys
  left out, a file a reference that does not opt in links all of it by its absolute path, and a file that is not there
  nothing. A named reference's text is given by `ref:<name>`, as the resolver gives it.
  <!-- ail sdd.from: instruction-explain#R28, instruction-explain#R33 -->
- **E18** (induced) a named reference opts in from the composed front matter the
  caller gives for its name, as `metadata.ail`, as the resolved text holds no front matter. A reference
  that has front matter and only the comment form does not opt in, and so counts whole; one with no front matter opts
  in with the comment form. The composed front matter is read without its record keys (instruction-model K11, skill-design#R237), so a reference
  whose composed front matter holds only record keys opts in with the comment form, as the file read by itself does
  (instruction-model#R33), and a lower comment-form layer under an upper layer that adds another key is not opted in
  (instruction-model#R34). A file whose own front matter is an empty block opts in with the comment form too, as a
  composed front matter with no key does (instruction-model#R33). The composed front matter is read by the same rule as
  a file's own (`effectiveFrontMatter`, instruction-model#R36): a `metadata` that is not a map adds nothing.
  <!-- ail sdd.from: test#R235, instruction-model#R33 -->
- **E19** (induced) an opted-in named reference adds its composed front matter, but the description,
  as an input named `reference <name> front matter` beside its text, whenever the walk reads the reference, whole, at
  its root, or by one section. The input does not depend on the order of the keys. A reference that does not opt in
  adds none.
  <!-- ail sdd.from: test#R236 -->
- **E20** (induced) an entry's `depends` (a paragraph or list item)
  adds no input to a scope that reads its section: the walk follows the edges of sections and of the file only, so the inputs, and what an
  unresolved edge reports, are as without the entry's annotation.
  <!-- ail sdd.from: test#R239, test#R224, test#R226, instruction-model#N5 -->
- **E21** (induced) an edge whose
  address names an entry of an opted-in file or reference reads that entry alone, with what is nested in it, as an input
  named by its full address, and follows the entry's own edges. A change elsewhere in its section leaves the input as it
  was.
  <!-- ail sdd.from: test#R239, instruction-explain#R40, instruction-model#K6; sdd.decided-by: cyber-agentkit#729 -->
- **E22** (induced) An edge written with a short key reaches what the same edge reaches with the target written in the key's place: the section or entry, the file, the named reference, or the missing file, under the same input names. The name of the target (E24) is added to them.
  <!-- ail sdd.from: test#R255 -->
- **E23** (induced) An edge written with a short key whose target adds no input when it is written out (a URL, an asset, a file outside the skill folder, a folder, a built script, a target that cannot be used) adds only the name of the target (E24), so another target makes the scope stale. A skill that does not opt in takes no input from an edge, so it takes none here.
  <!-- ail sdd.from: test#R255 -->
- **E24** (induced) Each edge written with a short key names what the key stands for as an input of its own, named by the target, the use as written, and the file it is in. Pointing the key at another target then makes the scope stale when both targets are already its inputs, when two keys change places, and when two files change what a key of one name stands for, and leaves every other scope as it was. The address after a key for a URL counts through the use as written, and is not joined to the URL.
  <!-- ail sdd.from: test#R255 -->
- **E25** (induced) An edge to a section of a file or a named reference whose front matter writes a declaration of a short key twice is noted as unresolved, saying that it cannot be read and not that it did not opt in.
  <!-- ail sdd.from: test#R227, imports#R5 -->
- **E26** (induced) An edge written with a short key that reaches no text is noted as the same edge written out is: for a declaration that cannot be used, an address that a key for a URL does not take, a folder, and a file named in a reference loaded by name. A URL, an asset, a built script, and a reference no resolver looks up are not noted. The target is named as an input in every case. One that cannot be used is named as the declaration writes it.
  <!-- ail sdd.from: test#{R227, R255} -->
- **E27** (induced) An edge to an asset makes the file that answers it an input of the scope, named `asset <file name>`: a text file as it is written, a binary file by its bytes. A name the lookup does not answer is noted and is an input, so the file's arrival stales the scope. An edge with an address or with no full file name is noted. Without a lookup of assets, the edge adds nothing.
  <!-- ail sdd.from: 11d0b4a32 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[an edge written with a short key] --> D{what holds}
  D -->|"E22: the target written out adds an input"| O22([the same inputs])
  D -->|"E23: the target written out adds none"| O23([an input named by the target])
  D -->|"E24: a key is pointed at another target"| O24([every scope that depends through it is stale, and no other])
  D -->|"E25: the file it names writes a declaration twice"| O25([noted as one that cannot be read])
  D -->|"E26: the target reaches no text"| O26([its name is an input, and the reason is noted])
  D -->|"E27: an edge names an asset"| O{n}([its file is an input, or it is noted])
```
