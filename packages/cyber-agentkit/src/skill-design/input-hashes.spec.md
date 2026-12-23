---
implements:
  - ../../.agents/spec/skill-design/test/README.md
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - input-hashes.test.ts
metadata:
  ail: "1.0"
---

# Input hashes: each scope's inputs by name, taken by headings or by edges

## Intent

Hashes the inputs of each scope of a skill's evals, by name, and each case's own definition. A skill that opts in to
the instruction language (K19) has its scopes taken by edges; any other skill, by the headings its text names, exactly
as before. What each scope reads is also answered by name, without a hash of its own, from the same walk, so
`instruction explain` prints the closure `skill test` hashes; and, for each input, the text it hashes, in which file
and which spans of it, from the same pass, so what reads a piece of text is told by the text and not by the input's
name.

- **E1** (induced) for a skill that opts in, the root scope's inputs are the front matter but the
  description and the argument hint, the text before the first `##` section, the text no section with an id owns, and
  what the edges declared there reach; a section with an id that nothing reaches is no input. An id on the `#` title owns only the text before the first `##`.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R224 -->
- **E2** (induced) for a skill that opts in, a Markdown link and a named reference stay inputs, a file
  that does not opt in as a whole file and one that does as the root scope counts `SKILL.md`: its unowned text and the
  sections an edge reaches, and not a section with an id that nothing reaches. A named reference is the content the
  resolver gives, and a `ref:` edge reaches it (R232).
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R225 -->
- **E3** (induced) for a skill that opts in, an instructions file's scope reads the whole file, its
  eval folder, the shared part of `SKILL.md` (its front matter and the text before the first `##`) with the edges declared there, its router row, and what the file's edges reach; a heading the scope's text names
  decides nothing.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R226 -->
- **E4** (induced) the trigger scope and every case's hash are the same as for a skill that does not
  opt in.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R228 -->
- **E5** (induced) for a skill that opts in, each scope reports its basis, `edges`,
  and a hash of the skill's text outside its inputs; a skill that does not opt in reports neither.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R181, .agents/spec/skill-design/test/README.md R229 -->
- **E6** (induced) a skill that does not opt in reports no basis, and a scope that names a section
  reads it by its heading.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R178 -->
- **E7** (induced) for a skill that opts in, the description in the front matter of a reached file or
  reference is no input of any scope but the trigger scope's, which reads the description of `SKILL.md` as before.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R233 -->
- **E8** (induced) the outside hash of a scope of a skill that opts in also covers the text of the
  reached files and references that the scope does not read, so an edit there is reported fresh by section.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R229 -->
- **E9** (induced) `scopeClosures` answers, for each
  scope, the inputs `inputHashes` hashes for it with the same options, from the one walk both use; the inputs it reads
  whole, the files of an eval folder included, and, in a scope taken by headings, each file it reaches, each named
  reference with no `##` section, and each file a reference that does not opt in links; the opted-in files and
  references it reads at their root only; each edge it walked that did not resolve; the scope of each case; and the
  paths each case owns (its files folder, setup script, and stub files and folders). It answers why the evals cannot be
  read when they cannot.
  <!-- ail sdd.from: .agents/spec/instruction-explain/README.md R8, .agents/spec/instruction-explain/README.md R13, .agents/spec/instruction-explain/README.md R29, .agents/spec/instruction-explain/README.md R31, .agents/spec/skill-design/test/README.md R178, .agents/spec/skill-design/test/README.md R224 to R227 -->
- **E10** (induced) `scopeClosures` also names each case's own definition from
  the pass that hashes it: the eval file that holds its entry, the rubrics it tests, and its files folder, setup script,
  and stubs when it has them, with paths relative to the skill.
  <!-- ail sdd.from: .agents/spec/instruction-explain/README.md R7, .agents/spec/instruction-explain/README.md R26, .agents/spec/skill-design/test/README.md R180 -->
- **E11** (induced) `runInputOptions` gives the options a run of `skill test`
  hashes with: named references resolved as the run resolves them, with the composed front matter each resolves with
  (reference K49), which the content does not hold, and, on Claude Code only, the skills of the plugins
  the skill's plugin depends on, found among the `--plugin` folders, then the installed plugins. `skill test` and
  `instruction explain` both take their options from it.
  <!-- ail sdd.from: .agents/spec/instruction-explain/README.md R22, .agents/spec/skill-design/test/README.md R179 -->
- **E13** (induced) `runReferenceOptions` gives the three options that resolve a named reference as
  a run does: its content, its composed front matter, and the folder its links resolve against. `skill test`,
  `skill check` (the stale-case check), and `skill migrate` take them from it, so the three hash a case's inputs the
  same way, the files a reference that does not opt in links included.
  <!-- ail sdd.from: .agents/spec/skill-design/test/README.md R179, cyber-agentkit#715 -->
- **E12** (induced) `scopeClosures` gives each input of
  each scope the text it hashes, from the pass that hashes it: the file (a path in the skill, `ref:<name>` for a named
  reference's resolved text, or an absolute path for a file outside the skill) and the spans of its model text, or all
  of it. A router row is its line, the description and the argument hint their front matter keys, the root and shared
  text of `SKILL.md` their ranges without the router rows, a section slice its subtree, a heading part of a reference
  its lines; a span that cannot be placed is marked so and counts as all of the file. It also names the cases whose
  rubrics follow the skill's criteria list, as their entry names no criteria and the evals hold rubrics, and where the
  list's `## Done when` sections lie. No hash changes.
  <!-- ail sdd.from: .agents/spec/instruction-explain/README.md R28, .agents/spec/instruction-explain/README.md R33, .agents/spec/instruction-explain/README.md R34, .agents/spec/skill-design/test/README.md R178, .agents/spec/skill-design/test/README.md R180, .agents/spec/skill-design/test/README.md R224 to R226 -->
