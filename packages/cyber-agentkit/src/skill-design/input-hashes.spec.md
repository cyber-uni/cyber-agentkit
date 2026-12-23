---
implements:
  - ../../.agents/spec/skill-design/test/README.md
  - ../../.agents/spec/instruction-explain/README.md
tests:
  - input-hashes.test.ts
  - declaration-inputs.test.ts
  - pinned-hashes.test.ts
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
imports:
  test: ../../.agents/spec/skill-design/test/README.md
  instruction-explain: ../../.agents/spec/instruction-explain/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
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
  <!-- ail sdd.from: test#R224 -->
- **E2** (induced) for a skill that opts in, a Markdown link and a named reference stay inputs, a file
  that does not opt in as a whole file and one that does as the root scope counts `SKILL.md`: its unowned text and the
  sections an edge reaches, and not a section with an id that nothing reaches. A named reference is the content the
  resolver gives, and a `ref:` edge reaches it (R232).
  <!-- ail sdd.from: test#R225 -->
- **E3** (induced) for a skill that opts in, an instructions file's scope reads the whole file, its
  eval folder, the shared part of `SKILL.md` (its front matter and the text before the first `##`) with the edges declared there, its router row, and what the file's edges reach; a heading the scope's text names
  decides nothing.
  <!-- ail sdd.from: test#R226 -->
- **E4** (induced) the trigger scope and every case's hash are the same as for a skill that does not
  opt in.
  <!-- ail sdd.from: test#R228 -->
- **E5** (induced) for a skill that opts in, each scope reports its basis, `edges`,
  and a hash of the skill's text outside its inputs; a skill that does not opt in reports neither.
  <!-- ail sdd.from: test#R181, test#R229 -->
- **E6** (induced) a skill that does not opt in reports no basis, and a scope that names a section
  reads it by its heading.
  <!-- ail sdd.from: test#R178 -->
- **E7** (induced) for a skill that opts in, the description in the front matter of a reached file or
  reference is no input of any scope but the trigger scope's, which reads the description of `SKILL.md` as before.
  <!-- ail sdd.from: test#R233 -->
- **E8** (induced) the outside hash of a scope of a skill that opts in also covers the text of the
  reached files and references that the scope does not read, so an edit there is reported fresh by section.
  <!-- ail sdd.from: test#R229 -->
- **E9** (induced) `scopeClosures` answers, for each
  scope, the inputs `inputHashes` hashes for it with the same options, from the one walk both use; the inputs it reads
  whole, the files of an eval folder included, and, in a scope taken by headings, each file it reaches, each named
  reference with no `##` section, and each file a reference that does not opt in links; the opted-in files and
  references it reads at their root only; each edge it walked that did not resolve; the scope of each case; and the
  paths each case owns (its files folder, setup script, and stub files and folders). It answers why the evals cannot be
  read when they cannot.
  <!-- ail sdd.from: instruction-explain#R8, instruction-explain#R13, instruction-explain#R29, instruction-explain#R31, test#R178, test#{R224, R225, R226, R227} -->
- **E10** (induced) `scopeClosures` also names each case's own definition from
  the pass that hashes it: the eval file that holds its entry, the rubrics it tests, and its files folder, setup script,
  and stubs when it has them, with paths relative to the skill.
  <!-- ail sdd.from: instruction-explain#R7, instruction-explain#R26, test#R180 -->
- **E11** (induced) `runInputOptions` gives the options a run of `skill test`
  hashes with: named references resolved as the run resolves them, with the composed front matter each resolves with
  (reference K49), which the content does not hold, and, on Claude Code only, the skills of the plugins
  the skill's plugin depends on, found among the `--plugin` folders, then the installed plugins. `skill test` and
  `instruction explain` both take their options from it.
  <!-- ail sdd.from: instruction-explain#R22, test#R179 -->
- **E13** (induced) `runReferenceOptions` gives the options that resolve a named reference and an asset as a run does: a reference's content, its composed front matter, the folder its links resolve against, and the file an asset is read from. `skill test`, `skill check` (the stale-case check), and `skill migrate` take them from it, so the three hash a case's inputs the same way, the files a reference that does not opt in links included.
  <!-- ail sdd.from: test#R179; sdd.decided-by: cyber-agentkit#715 -->
- **E12** (induced) `scopeClosures` gives each input of
  each scope the text it hashes, from the pass that hashes it: the file (a path in the skill, `ref:<name>` for a named
  reference's resolved text, or an absolute path for a file outside the skill) and the spans of its model text, or all
  of it. A router row is its line, the description and the argument hint their front matter keys, the root and shared
  text of `SKILL.md` their ranges without the router rows, a section slice its subtree, a heading part of a reference
  its lines; a span that cannot be placed is marked so and counts as all of the file. It also names the cases whose
  rubrics follow the skill's criteria list, as their entry names no criteria and the evals hold rubrics, and where the
  list's `## Done when` sections lie. No hash changes.
  <!-- ail sdd.from: instruction-explain#R28, instruction-explain#R33, instruction-explain#R34, test#R178, test#R180, test#{R224, R225, R226} -->
- **E14** (induced) a declaration of a short key in `SKILL.md`, in a file a scope reaches, in a Markdown file of an eval folder, or in a file a reference links is no input of any scope and names no file the scope reaches, whether or not the skill opts in, so adding, changing, or removing one no dependency uses changes no scope's hash. It is part of the hash of the text outside the scope's inputs. A file that declares none is hashed as it is. One exception: in an opt-in comment that ends in a stray `;`, adding the last declaration after every other key, or removing it, changes the hash of the scopes that read the file once, since the `;` is cut with the declaration.
  <!-- ail sdd.from: test#{R224, R226, R253, R256} -->
- **E15** (induced) a declaration of a reference loaded by name, in its composed front matter or its opt-in comment, is no input either, and the reference system's own line that says what the reference implements is.
  <!-- ail sdd.from: test#{R236, R238, R253, R254} -->
- **E16** (induced) the text `scopeClosures` says an input covers holds no declaration of a short key.
  <!-- ail sdd.from: test#R253, instruction-explain#R35 -->
- **E17** (induced) A file whose front matter writes a declaration of a short key twice is hashed as one that does not opt in, with each of its declarations counted: a skill by its `SKILL.md` through the headings its text names (its front matter read past the problem), and a reference loaded by name without the opt-in of its comment.
  <!-- ail sdd.from: imports#R5, test#R178 -->
- **E18** (induced) A run reads an asset from the `assets/` folders beside the `references/` folders it reads a named reference from, with the skill's own as the default.
  <!-- ail sdd.from: 11d0b4a32 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file a scope reads] --> D{what holds}
  D -->|"E14: it declares a short key"| O14([the declaration is outside the inputs])
  D -->|"E15: a reference loaded by name declares it"| O15([no input, but its implements line is])
  D -->|"E16: an input's text is asked for"| O16([the spans without declarations])
  D -->|"E17: front matter writes a declaration twice"| O17([hashed as not opted in, declarations counted])
  D -->|"E18: a run reads an asset"| O{n}([the folders beside the references ones])
```
