---
spec-type: behavioral
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
metadata:
  ail: "1.0"
---

# asset — a skill's static files are listed, read, written, and deleted by relative path

Related to [reference](../reference/README.md), which it deliberately does not share tiers or merging with.

## What

The open Agent Skills specification names `assets/` as a skill folder for static resources: templates, images, data
files such as lookup tables and schemas (agentskills.io/specification). A skill points to an asset by path. A reference
is fetched by name and composed across tiers; an asset is not, so the `reference` skill never takes it over. This capability gives an author two things: plain file
operations on one skill's `assets/` folder, by path, with no tiers and no merging; and, separately, loading a file by
name through the tiers, so a plugin, the project, or the user can change which file a skill loads by placing its own (a JSON
permission allow/deny list, say).

**Non-goals:**

- **N1** (approved) Merging or extending. Every file in an `assets/` layer is read as written, Markdown included: no frontmatter, no
  `merge`, no `extends`, no sections. The highest tier holding a name answers whole. By-path operations (UC1) have no
  tiers.
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N5** (approved) `extends` or any ordering of plugins. Choosing among plugins is a selection (K5), not a stack.
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N2** (induced) Reading anything outside an `assets/` folder: the skill's own, or for a call by name one of the folders R8 lists.
  <!-- ail sdd.from: R8 -->
- **N3** (approved) Parsing or validating content. Text is returned as written.
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N4** (approved) Writing to an installed copy of a skill. A write targets a skill's source folder in the repository.
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->

**Key terms:**

- **K1** (assumed) **skill folder**: a folder holding `SKILL.md`.
  <!-- ail -->
- **K3** (assumed) **by-name call**: `load`, `names`, `where`, or `select`. The reference engine reads `assets/` where references
  read `references/` (K4); resolution, statuses, and warnings are those of [reference](../reference/README.md).
  <!-- ail -->
- **K4** (assumed) **asset tiers**: the project and user tiers read `.agents/assets/`, a plugin's and a harness's managed tier
  `assets/`, and the skill's own `assets/<name>.<ext>` is the `default` tier, with no `.default` marker.
  <!-- ail -->
- **K5** (assumed) **selection**: a one-line file `<name>.select` in the managed, project, or user `assets/` folder naming a
  plugin or `default`. The highest one wins. It is not an asset and holds nothing else.
  <!-- ail -->
- **K6** (assumed) **managed is not copied**: the managed tier is administrator policy. A copy in a repository or home folder
  would leak its text there (a repository is often shared), and would read as in effect when the managed file still wins.
  Read it with `load`; ask the administrator for changes.
  <!-- ail -->
- **K2** (assumed) **asset path**: a relative path inside `<skill folder>/assets/`, with `/` separators, no `..`, no absolute path,
  no backslash.
  <!-- ail -->

## Use Cases

### UC1 — Manage a skill's assets (A1: skill author)

- **Entry points:** Skill: `/asset`. Code: `asset list|show|create|update|delete --skill <skill folder>`.
- **Outcome:** `list` gives every file under `assets/` as an asset path with its size. `show <path>` prints a text
  file. `create <path>` writes a new file from `--content` or `--from <file>`. `update <path>` replaces an existing
  file. `delete <path>` removes it and any folder it leaves empty.
- **Extensions:**
  - **UC1.1** (assumed) The folder is not a skill folder, or sits outside the repository or inside `node_modules`: refused.
    <!-- ail -->
  - **UC1.2** (assumed) The path breaks K2: refused, and nothing is read or written.
    <!-- ail -->
  - **UC1.3** (assumed) `create` on an existing file, `update` or `show` or `delete` on a missing one: refused, naming which.
    <!-- ail -->
  - **UC1.4** (assumed) `show` on a binary file: refused with its size; use the path.
    <!-- ail -->
  - **UC1.5** (assumed) `--content` and `--from` both or neither on `create` and `update`: usage error.
    <!-- ail -->
  - **UC1.6** (assumed) A symlink under `assets/` that leaves the folder: not listed, not read, not written.
    <!-- ail -->

### UC2 — Override which asset a skill loads (A2: skill author, plugin author, project or user)

- **Entry points:** Skill: `/asset`. Code: `asset load <name> --default <skill folder>`; `asset names`; `asset where
  <name>`; `asset select <name> <option> [--scope project|user] [--clear]`; `asset create <name> --copy <source>
  [--scope project|user]`; `loadAsset(name, {defaultSkill, ...})`.
- **Outcome:** `load` answers from the highest tier holding the name (managed, project, user, plugin, the skill's
  own file), with the file as written. `where` shows where an override goes; `names` lists the names held.
- **Extensions:**
  - **UC2.1** (assumed) Several plugins hold the name and no tier does and no selection names one: `ambiguous`, naming each
    option. `select` (K5), a tier file, or a qualified name answers.
    <!-- ail -->
  - **UC2.5** (assumed) `create --copy <source>` writes `<name>.<ext>` in the project (default) or user `assets/` folder as a copy of
    the file `<source>` holds: a plugin's name, `default`, `project`, or `user`. It never overwrites, and a source that
    holds no such asset is refused, listing what does. `managed` is refused (K6).
    <!-- ail -->
  - **UC2.3** (assumed) `select` with an option that holds no such asset: refused, listing the options. `--clear` removes the file.
    <!-- ail -->
  - **UC2.4** (assumed) A selection naming something that holds no asset: ignored with a warning.
    <!-- ail -->
  - **UC2.2** (assumed) Missing, invalid name, or an absent skill folder: as for references.
    <!-- ail -->

## Criteria

- **R1** (induced) `list` returns `path` and `bytes` for every regular file under `assets/`, sorted by path; none is zero rows,
  stated explicitly.
  <!-- ail sdd.from: UC1 -->
- **R2** (induced) No operation touches a file outside `<skill folder>/assets/`.
  <!-- ail sdd.from: UC1.2, UC1.6 -->
- **R3** (induced) `create` fails on an existing path; `update` fails on a missing one; each writes the folder it needs.
  <!-- ail sdd.from: UC1 -->
- **R4** (induced) `delete` removes the file and the folders it leaves empty up to `assets/`, never `assets/` itself.
  <!-- ail sdd.from: UC1 -->
- **R5** (induced) A write needs a skill folder inside the repository and outside `node_modules`.
  <!-- ail sdd.from: UC1.1 -->
- **R6** (induced) Refusals exit 1 and misuse exits 2, each with a stable code on stderr.
  <!-- ail sdd.from: UC1.3, UC1.4, UC1.5 -->
- R7: By-path operations read or write no tier, and no by-name call reads a `references/` folder. No reference command
  reads `assets/`.
- **R8** (induced) A by-name call reads `.agents/assets/` in the project folders and `~/.agents/assets/`, each enabled or
  dependency plugin's `assets/`, each detected harness's managed `assets/`, and the skill's `assets/` as the `default`
  tier (K4).
  <!-- ail sdd.from: UC2 -->
- **R9** (induced) The skill's `assets/<name>.<ext>` is the default; a `<name>.default.*` there is not special.
  <!-- ail sdd.from: UC2 -->
- **R10** (induced) No `extends`, `merge`, or frontmatter applies to an asset; such text is part of the file.
  <!-- ail sdd.from: UC2 -->
- **R80** (induced) `create --copy` copies the bytes of the source's file to `<name>.<ext>` under `.agents/assets/` or the user's,
  refuses an existing `<name>.*`, and refuses `managed` with `managed-copy-refused` (K6).
  <!-- ail sdd.from: UC2.5 -->
- **R11** (induced) `loadAsset` answers as `load` does.
  <!-- ail sdd.from: UC2 -->
- **R78** (induced) A name two plugins hold, with no tier file and no selection, is `ambiguous` with each option listed; a
  selection, a tier file, or a qualified name resolves it.
  <!-- ail sdd.from: UC2.1 -->
- **R79** (induced) `select` writes `<name>.select` under `.agents/assets/` (project) or the user's, holding the
  option and a newline; a selection also lets `default` answer over one plugin. A bad option is refused; a bad file is
  ignored with a warning.
  <!-- ail sdd.from: UC2.3, UC2.4 -->

## Open questions

None.
