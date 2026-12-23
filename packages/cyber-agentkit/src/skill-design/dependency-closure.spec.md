---
implements:
  - ../../.agents/spec/skill-design/test/README.md
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - dependency-closure.test.ts
---

# Dependency closure: what the edges of an opted-in skill reach

## Intent

Walks the edges of an opted-in skill from a scope's seeds, across files, and answers the sections and whole files the
scope reads, the edges that did not resolve, and the parts of a file read only in part. It reads the skill's files
through the instruction model and leaves hashing and the report to its callers. It never changes a file.

- E1 (induced, .agents/spec/skill-design/test/README.md R227): an edge to `#id` or `path#id` reaches that section and its whole subtree, a
  subsection with an id of its own included, as a slice named `<path>#<id>`; an edge to a file reaches the whole file.
- E2 (induced, .agents/spec/skill-design/test/README.md R227): a reached file (or reference, E6) that did not opt in counts whole, and so does a file whose section an
  edge names when it does not declare it; an edge to a file that is not there is an input of its own, and each edge
  that did not resolve is reported as a line naming the file, the line, and the edge, as is an edge that leaves the skill folder, one that is not a valid target, and one to a folder; an edge to a built script is no input and no report.
- E3 (induced, .agents/spec/skill-design/test/README.md R227): the walk ends when nothing new is reached, so edges that lead back to a section or
  file already reached add nothing.
- E4 (induced, .agents/spec/skill-design/test/README.md R225): the links and named references of the text reached are followed, and the edges of
  every opted-in file read, whole or by its root, are followed in turn.
- E5 (induced, .agents/spec/skill-design/test/README.md R229): a file reached in part is returned with the ranges read, and the text outside them
  is available as one string.
- E6 (induced, .agents/spec/skill-design/test/README.md R225): a file or named reference that opts in, reached by a link, a name, or an edge to the
  whole file, is read as the root scope reads `SKILL.md`: one input of its front matter but the description and the
  text no section with an id owns (the title rule of `SKILL.md`: an id on the `#` title owns only the text before the
  first `##`), named by its path, or `reference <name>`; the edges of that text and file-wide are followed in turn. A section
  with an id is an input only when an edge reaches it. A file named as the scope's own instructions file is read whole
  (R226). Resolved content that does not opt in counts whole.
- E7 (induced, .agents/spec/skill-design/test/README.md R232): an edge `ref:<name>` reaches the named reference as E6 says, and `ref:<name>#<id>`
  its section with the subtree, as the input `reference <name>#<id>`. The reference is the content the caller's resolver
  gives for the name; the references of a skill are read by name alone and never by path.
- E8 (induced, .agents/spec/skill-design/test/README.md R232, .agents/spec/skill-design/test/README.md R227): a `ref:` edge whose name does not resolve is reported and counts
  the input `reference <name>` as `(unresolved) <name>`, as an unresolved named reference does; one whose id the
  reference does not declare, or that did not opt in, is reported and counts the reference whole.
- E9 (induced, .agents/spec/skill-design/test/README.md R233): the `description` in the front matter of every reached Markdown file (by its
  `.md` or `.mdx` extension) or reference that opts in, whether read whole or by its root, is no input; a reference that
  does not opt in is read whole as it is, since it may be YAML, not Markdown; `SKILL.md` also leaves out its argument hint. Another key still is.
- E10 (induced, .agents/spec/skill-design/test/README.md R232): a reference does not say where it lives, so an edge from it to a file, other than
  `#id` into itself and `ref:` edges, is reported and reaches nothing. The links and name loads in a named
  reference's text are not followed, the same as for a skill that does not opt in.
- E12 (induced, .agents/spec/skill-design/test/README.md R232): when the caller gives no resolver, a `ref:` edge is not looked up: it is no input
  and is not reported. It is reported only when a resolver ran and could not resolve it.
- E11 (induced, .agents/spec/skill-design/test/README.md R229): a reference or file reached in part is returned with the ranges read, so the text
  outside them, such as a section nothing reaches, is available as one string.
- E13 (induced, .agents/spec/skill-design/test/README.md R227, .agents/spec/skill-design/test/README.md R234): an edge `#address` or `path#address` reaches the one section its address names,
  as a slice named `<path>#<id path>` by the section's full id path, and never the other section of the same id.
- E14 (induced, .agents/spec/skill-design/test/README.md R232): `ref:<name>#<address>` reaches the one section of the reference its address names, as
  the input `reference <name>#<id path>`.
- E15 (induced, .agents/spec/skill-design/test/README.md R227): an address that matches more than one section is an edge that did not resolve: it is
  reported with the full id path of each match and counts the file or reference whole, as an address that names nothing
  does.
- E16 (induced, .agents/spec/skill-design/test/README.md R234): a section nested under a parent with an id is named by the path, so its input name
  gains the parent's id; a skill whose ids are unique keeps its input names for top-level sections.
- E17 (induced, .agents/spec/instruction-explain/README.md R28, .agents/spec/instruction-explain/README.md R33): each item the walk returns, whole, slice, linked, or missing, carries the text
  of its file that it covers, as the pass that names it reads it: a section slice its subtree, the root of an opted-in
  file its front matter but the keys left out and its root ranges, a file read whole all of it but the front matter keys
  left out, a file a reference that does not opt in links all of it by its absolute path, and a file that is not there
  nothing. A named reference's text is given by `ref:<name>`, as the resolver gives it.
- E18 (induced, .agents/spec/skill-design/test/README.md R235; .agents/spec/instruction-model/README.md R33): a named reference opts in from the composed front matter the
  caller gives for its name, as `metadata.ail`, as the resolved text holds no front matter. A reference
  that has front matter and only the comment form does not opt in, and so counts whole; one with no front matter opts
  in with the comment form. The composed front matter is read without its record keys (instruction-model K11, skill-design#R237), so a reference
  whose composed front matter holds only record keys opts in with the comment form, as the file read by itself does
  (instruction-model#R33), and a lower comment-form layer under an upper layer that adds another key is not opted in
  (instruction-model#R34). A file whose own front matter is an empty block opts in with the comment form too, as a
  composed front matter with no key does (instruction-model#R33). The composed front matter is read by the same rule as
  a file's own (`effectiveFrontMatter`, instruction-model#R36): a `metadata` that is not a map adds nothing.
- E19 (induced, .agents/spec/skill-design/test/README.md R236): an opted-in named reference adds its composed front matter, but the description,
  as an input named `reference <name> front matter` beside its text, whenever the walk reads the reference, whole, at
  its root, or by one section. The input does not depend on the order of the keys. A reference that does not opt in
  adds none.
- E20 (induced, .agents/spec/skill-design/test/README.md R239, .agents/spec/skill-design/test/README.md R224, .agents/spec/skill-design/test/README.md R226; .agents/spec/instruction-model/README.md N5): an entry's `depends` (a paragraph or list item)
  adds no input to a scope that reads its section: the walk follows the edges of sections and of the file only, so the inputs, and what an
  unresolved edge reports, are as without the entry's annotation.
- E21 (induced, .agents/spec/skill-design/test/README.md R239; .agents/spec/instruction-explain/README.md R40; .agents/spec/instruction-model/README.md K6; cyber-agentkit#729): an edge whose
  address names an entry of an opted-in file or reference reads that entry alone, with what is nested in it, as an input
  named by its full address, and follows the entry's own edges. A change elsewhere in its section leaves the input as it
  was.
