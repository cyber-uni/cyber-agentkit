---
implements:
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - section-dependencies.test.ts
---

# Section dependencies: models in, what each section depends on and what depends on it out

## Intent

Tells, from the models of opted-in files alone, what each section with an id reads directly, what it reaches, which
sections depend on it, and which sections a change to it would make stale. The file's root, the text no section with
an id owns, is told the same way, so an edge the front matter or that text declares is never left out. Each section,
file, and named reference is named as `skill test` names the inputs of a scope. It is pure: it reads no file, and a
lookup answers the models of the files and references an edge leads to.

- E1 (induced, .agents/spec/instruction-explain/README.md R1, .agents/spec/instruction-explain/README.md K1): `reads` lists each edge a section declares, in its own text and in that of
  its subsections that have no id, as written and in file order, with what it leads to; the edges of the front matter
  and of the text no section with an id owns are the file root's.
- E2 (induced, .agents/spec/instruction-explain/README.md R1, .agents/spec/instruction-explain/README.md R19, .agents/spec/instruction-explain/README.md K2): `reaches` is everything the edges lead to, through other sections and
  files in turn: an edge to a section leads to it and its whole subtree, whose edges lead on; an edge to a file that
  opts in leads to its root, whose edges lead on, and not to its sections, as the closure reads such a file; a file that
  does not opt in and a URL lead nowhere further. A cycle ends, and a section a cycle leads back to is listed among
  what it reaches. It follows declared edges only: unlike a scope's closure, it follows no Markdown link, plain path, or
  load by name, and an edge that does not resolve adds nothing.
- E3 (induced, .agents/spec/instruction-explain/README.md R3, .agents/spec/instruction-explain/README.md UC1.3): an edge that does not resolve, for any reason the model gives, or that
  was not checked, stays in `reads` with its status and reason, and leads nowhere.
- E4 (induced, .agents/spec/instruction-explain/README.md R1, .agents/spec/instruction-explain/README.md R4, .agents/spec/instruction-explain/README.md K4): `dependedOnBy` lists the sections and file roots, among the given files,
  whose own edges lead to the section or to a section above it.
- E5 (induced, .agents/spec/instruction-explain/README.md R1, .agents/spec/instruction-explain/README.md R2, .agents/spec/instruction-explain/README.md R28, .agents/spec/instruction-explain/README.md K5): `stale` lists the sections and file roots, among the given files, whose
  reach includes the section: from the edges alone, through other files too.
- E6 (induced, .agents/spec/instruction-explain/README.md R8, .agents/spec/instruction-explain/README.md K6): a section is named `<path>#<id path>`, a section of a named reference
  `reference <name>#<id path>`, a file by its path, and a named reference `reference <name>`, the names `skill test`
  gives the inputs of a scope; reaching a section reaches every section under it.
- E7 (induced, .agents/spec/instruction-explain/README.md R15, .agents/spec/instruction-explain/README.md R17): it reads no file and changes nothing, and the same models give the same
  answer each time.
- E8 (induced, .agents/spec/instruction-explain/README.md R1, .agents/spec/instruction-explain/README.md R12, .agents/spec/instruction-explain/README.md R28, .agents/spec/instruction-explain/README.md R30): given the other names the file goes by, such as `reference <name>` for the
  file a named reference resolves from, an edge to a section under such a name counts as one to the file's section, in
  `dependedOnBy` and `stale`.
- E9 (induced, .agents/spec/instruction-explain/README.md R3, .agents/spec/instruction-explain/README.md R40; .agents/spec/instruction-model/README.md K6, .agents/spec/instruction-model/README.md R57; cyber-agentkit#729): an edge whose address names
  an entry, found by the matcher that finds sections and entries together, is listed in `reads` with `leadsTo` naming the
  entry as `<file>#<entry address>`, and `reaches` holds the entry and what the entry's own edges reach. The section, or
  file root, whose own text holds the entry lists the dependent in `dependedOnBy` and `stale`, and in `staleByEntry`
  when it reaches no more of it than an entry.