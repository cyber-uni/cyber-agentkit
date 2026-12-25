---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.skill-assets: ../../../src/assets/skill-assets.ts
  ail.imports.link-location: ../../../src/assets/link-location.ts
  ail.imports.asset-name: ../../../src/assets/asset-name.ts
  ail.imports.select-asset: ../../../src/assets/select-asset.ts
  ail.imports.copy-asset: ../../../src/assets/copy-asset.ts
  ail.imports.resolve-asset: ../../../src/assets/resolve-asset.ts
  ail.imports.asset-command: ../../../src/assets/asset.command.ts
---

# asset — each static file a skill uses can be kept, changed, or overridden without editing the skill's instructions

Related to [reference](../reference/README.md), which it deliberately does not share tiers or merging with.

## What

The open Agent Skills specification names `assets/` as a skill folder for static resources: templates, images, data
files such as lookup tables and schemas (agentskills.io/specification). A skill points to an asset by path. A reference
is fetched by name and composed across tiers; an asset is not, so the `reference` skill never takes it over. This capability gives an author two things: plain file
operations on one skill's `assets/` folder, by path, with no tiers and no merging; and, separately, loading a file by
name through the tiers, so a plugin, the project, or the user can change which file a skill loads by placing its own (a JSON
permission allow/deny list, say).

## Non-goals

- **N1** (approved) Merging or extending. Every file in an `assets/` layer is read as written, Markdown included: no frontmatter, no
  `merge`, no `extends`, no sections. The highest tier holding a name answers whole. By-path operations (UC1) have no
  tiers.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N5** (approved) `extends` or any ordering of plugins. Choosing among plugins is a selection (K5), not a stack.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N2** (induced) Reading an asset from anywhere but an `assets/` folder: the skill's own, or for a call by name one of the folders R8 lists.
  <!-- ail sdd.from: R8 -->
- **N3** (approved) Parsing or validating content. Text is returned as written, except that bytes that are not valid UTF-8 are replaced, with a warning (R102).
  <!-- ail from: cyber-agentkit#744 {Q6, O10}, cyber-agentkit#807 -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10}, cyber-agentkit#807 -->
- **N4** (approved) Writing to an installed copy of a skill. A write targets a skill's source folder in the repository.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N6** (assumed) Loading by name a file with no `.` in its name, such as `LICENSE`, or one whose name R90 refuses. A skill points to it by path.
  <!-- ail -->
- **N7** (induced) Guarding against hard links, against a link put in place of an existing file or folder between the check and the write, or against writes into a git folder inside the repository that a `.git` file names, as `git init --separate-git-dir` makes.
  <!-- ail sdd.from: skill-assets, link-location -->

## Key terms

- **K1** (assumed) **skill folder**: a folder holding `SKILL.md`.
  <!-- ail -->
- **K3** (assumed) **by-name call**: `load`, `names`, `where`, `select`, or `create --copy`, which find an asset by name in the asset tiers (K4). Statuses and warnings are those of [reference](../reference/README.md), except the warnings R101, R102, and R104 state.
  <!-- ail -->
- **K4** (assumed) **asset tiers**: the folders R8 names, each a tier: managed, project, user, plugin, and `default`, the skill's own.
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
- **K7** (directed) **full file name**: the name of a file with its extension, such as `x.json` or `x.bat`. A name without the extension, such as `x`, is a **bare name**.
  <!-- ail sdd.decided-by: cyber-agentkit#795 P1 -->
- **K8** (induced) **bare-name extensions**: `.md`, `.json`, `.yaml`, `.yml`, `.toml`, and `.txt`, in the order they answer within one folder. A bare name finds only a file with one of these.
  <!-- ail sdd.from: asset-name -->
- **K9** (assumed) **which kind a name is**: a name that ends in a bare-name extension (K8) is a full file name. Any other name that holds a `.`, such as `a.b`, but for one that ends in `.select` (R89), is a full file name when a file of exactly that name is in any folder the call reads, or, for a qualified `<plugin>/a.b`, in that plugin's folder; otherwise it is a bare name. A name with no `.` is always a bare name.
  <!-- ail -->
- **K10** (assumed) **binary file**: a file that holds a zero byte.
  <!-- ail -->
- **K11** (induced) **repository**, for the checks on links: the nearest folder at or above the working folder, its own links followed, that holds `.git`; with none, the workspace root at or above it, or else the working folder.
  <!-- ail sdd.from: skill-assets -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 skill author | List, read, add, change, and delete the files a skill keeps in `assets/` |
| A2.1 | A2 skill author, plugin author, or person working in a project | Decide which file a skill gets when it loads an asset by name |

## Use cases

### **UC1** (induced) — Manage a skill's assets (A1.1)

<!-- ail sdd.from: skill-assets -->

- **Trigger:** the author wants to see or change a file in a skill's `assets/` folder.
- **Entry points:** the `asset` skill, primary; the commands `asset list`, `show`, `create`, `update`, and `delete`.
- **Inputs:** the skill folder, and, for all but `list`, an asset path (K2); for `create` and `update`, the text, or a file whose bytes to write.
- **Success:** `list` gives every file under `assets/` as an asset path with its size. `show <path>` prints a text
  file. `create <path>` writes a new file from `--content` or `--from <file>`. `update <path>` replaces an existing
  file. `delete <path>` removes it and any folder it leaves empty.
- **Extensions:**
  - **UC1.1** (assumed) The folder is not a skill folder: refused. For `create`, `update`, and `delete`, a skill folder outside the repository or inside `node_modules`: refused.
    <!-- ail -->
  - **UC1.2** (assumed) The path breaks K2: refused, and nothing is read or written.
    <!-- ail -->
  - **UC1.3** (assumed) `create` on an existing file, `update` or `show` or `delete` on a missing one: refused, naming which.
    <!-- ail -->
  - **UC1.4** (assumed) `show` on a binary file: refused with its size; use the path.
    <!-- ail -->
  - **UC1.5** (assumed) `--content` and `--from` both or neither on `create` and `update`: usage error.
    <!-- ail -->
  - **UC1.6** (induced) A symlink under `assets/` that leaves the folder, one whose target does not exist included: not listed, not read, not written. Nothing is written by path when `assets/` itself leads out of the repository. A symlink that stays inside `assets/` is not listed either; `show` and `delete` refuse it as missing, `create` never writes through it, and `update` writes to the file it links to.
    <!-- ail sdd.from: skill-assets -->
  - **UC1.7** (assumed) `create` or `update` with a `--from` file that is missing or cannot be read: refused, and nothing is written.
    <!-- ail -->

### **UC2** (induced) — Override which asset a skill loads (A2.1)

<!-- ail sdd.from: select-asset, copy-asset, skill-assets -->

- **Trigger:** a skill loads an asset by name, or someone wants it to get another file.
- **Entry points:** the `asset` skill, primary; the commands `asset load`, `names`, `where`, `select`, and `create --copy`; the library function `loadAsset`.
- **Inputs:** an asset name, bare or a full file name (K7), and the folder of the skill that loads it; for `select`, an option; for `create --copy`, a source and a scope.
- **Success:** `load` answers from the highest tier holding the name (managed, project, user, plugin, the skill's own
  file), with the file as written, except that bytes that are not valid UTF-8 are replaced, with a warning. `where` shows where an override goes; `names` lists the names held.
- **Extensions:**
  - **UC2.1** (assumed) Several plugins hold the name and no managed, project, or user file does and no selection names one: `ambiguous`, naming each option. `select` (K5), a tier file, or a qualified name answers.
    <!-- ail -->
  - **UC2.5** (assumed) `create --copy <source>` writes a copy of the file `<source>` holds, under the same file name, in the project (default) or user `assets/` folder. `<source>` is a plugin's name, `default`, `project`, or `user`. It never overwrites, and a source that holds no such asset is refused, listing what does. `managed` is refused (K6).
    <!-- ail -->
  - **UC2.3** (assumed) `select` with an option that holds no such asset: refused, listing the options. `--clear` removes the selection file, and is refused when there is none.
    <!-- ail -->
  - **UC2.4** (assumed) A selection naming something that holds no asset: ignored with a warning.
    <!-- ail -->
  - **UC2.2** (assumed) Missing, an invalid name, or an absent skill folder: as for references, except that a full file name (K7) is a valid name.
    <!-- ail -->
  - **UC2.6** (induced) The file that answers is binary: `load` says so and gives its path instead of its content.
    <!-- ail sdd.from: cyber-agentkit#798 -->
  - **UC2.7** (induced) `select` or `create --copy` with a qualified `<plugin>/<name>`: refused, and nothing is written.
    <!-- ail sdd.from: select-asset, copy-asset -->
  - **UC2.8** (induced) Links lead what `select` or `create --copy` would write where it may not write (R79, R80, R97, R98): refused, and nothing is written or removed.
    <!-- ail sdd.from: skill-assets, select-asset -->
  - **UC2.9** (induced) A selection or a `select` option names a file that is empty, for a bare name: `select` refuses it, an `ambiguous` answer does not offer it, and loading under a selection that already names it warns.
    <!-- ail sdd.from: cyber-agentkit#807 -->
  - **UC2.10** (induced) The text file that answers is not valid UTF-8: it still answers, with a warning.
    <!-- ail sdd.from: cyber-agentkit#807 -->

## Criteria

- **R1** (induced) `list` gives the asset path and the size of every regular file under `assets/`, sorted by path; when there is none it says so. A symlink is never listed. (UC1)
  <!-- ail sdd.from: UC1 -->
- **R2** (induced) By path, nothing is written or removed outside `<skill folder>/assets/`, whatever links lead there, a link to something that does not exist included, and `create`, `update`, and `delete` change nothing when `assets/` itself leads out of the repository (K11). `show` reads no file through a link under `assets/` that leaves it; an `assets/` folder that is itself a link is read where it leads. No by-path operation reads any other file outside `assets/`, but the one `--from` names. A path on links that loop is refused. (UC1.2, UC1.6)
  <!-- ail sdd.from: UC1.2, UC1.6, skill-assets -->
- **R3** (induced) By path, `create` fails on an existing file and makes any folder the new path needs; `update` fails on a missing file. (UC1, UC1.3)
  <!-- ail sdd.from: UC1 -->
- **R4** (induced) `delete` removes the file and the folders it leaves empty up to `assets/`, never `assets/` itself. (UC1)
  <!-- ail sdd.from: UC1 -->
- **R5** (induced) A by-path write needs a skill folder inside the repository and outside `node_modules` (N4). `select` and `create --copy` write to no skill. (UC1.1)
  <!-- ail sdd.from: UC1.1 -->
- **R6** (induced) A refusal and a misuse are told apart from success and from each other, and each cause has a stable code. (UC1.3, UC1.4, UC1.5, UC1.7, UC2.3, UC2.5, UC2.7)
  <!-- ail sdd.from: UC1.3, UC1.4, UC1.5, UC1.7, UC2.3, UC2.5 -->
- **R8** (induced) A by-name call reads these folders, in this order from the highest: each detected harness's managed `assets/`; `.agents/assets/` in the project folders, which are the working folder and each folder above it up to the repository root, nearest first, or the working folder alone outside a repository; `~/.agents/assets/`; the `assets/` of each enabled or dependency plugin; and the skill's own `assets/`. (UC2)
  <!-- ail sdd.from: UC2 -->
- **R9** (induced) The skill's own file is the default; a file named `<name>.default.*` in its `assets/` is not special. It never answers `<name>`. The bare name `<name>.default` is invalid; its full file name loads it. (UC2)
  <!-- ail sdd.from: UC2 -->
- **R10** (induced) No `extends`, `merge`, or frontmatter applies to an asset; such text is part of the file. (UC2)
  <!-- ail sdd.from: UC2 -->
- **R80** (induced) `create --copy` copies the bytes of the source's file to a file of the same name under `.agents/assets/` of the working folder or the user's, and refuses the managed tier as a source with a cause of its own (K6). For a bare name it refuses when that folder holds a file the bare name finds; for a full file name, only when it holds a file of that name. A source that holds no such asset is refused, listing what does. When links lead a project destination outside the repository (K11), it is refused, and nothing is written. It never writes through a link to something that does not exist; a user folder that is a link to a folder is followed. A destination on links that loop is refused. (UC2.5, UC2.7, UC2.8)
  <!-- ail sdd.from: UC2.5, copy-asset -->
- **R11** (induced) `loadAsset` answers as `load` does. (UC2)
  <!-- ail sdd.from: UC2 -->
- **R78** (induced) A name two plugins hold, with no managed, project, or user file and no selection, is `ambiguous` with each option listed, but for an empty one R100 leaves out; a selection, a managed, project, or user file, or a qualified name resolves it. The skill's own file does not resolve it; it is one of the options, as `default`. (UC2.1)
  <!-- ail sdd.from: UC2.1 -->
- **R79** (induced) `select` writes a one-line selection (K5) under `.agents/assets/` of the working folder (project) or the user's; a selection also lets `default` answer over one plugin. An option that holds no such asset is refused, and a selection file that names none is ignored with a warning. A selection chooses only among the plugins and `default`: a managed, project, or user file that holds the name answers over it, whichever tier the selection is in. A selection ignored because what it names holds no such asset still hides one in a lower tier; one whose text is not a plugin name or `default` does not. `--clear` removes the selection file, and is refused when there is none; where the selection file is a link, dangling or not, it removes the link and not the file it leads to. When links lead a project selection file outside the repository (K11), writing and clearing it are refused, and nothing is written or removed; links to a user selection file are followed. A selection file on links that loop is refused. (UC2.3, UC2.4, UC2.7, UC2.8)
  <!-- ail sdd.from: UC2.3, UC2.4, select-asset -->
- **R81** (directed) Loading a full file name answers with the file of exactly that name, whatever its extension, from the highest tier that holds one. A file with another extension never answers it: a project's `x.yaml` does not answer `x.json`. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#795 P1 -->
- **R82** (directed) A bare name keeps working: taking full file names does not change which file it finds, which is as R92 states, except where R83 says so. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#795 P1 -->
- **R83** (directed) When a file named exactly `a.b` and a file the bare name `a.b` finds, such as `a.b.json`, both exist, loading `a.b` answers with the file named exactly `a.b`. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#798 {Q11, O31} -->
- **R84** (assumed) Which tier holds the exact file does not matter to that choice: with `a.b` only in the skill and `a.b.json` in the project, `a.b` answers with the skill's `a.b`. (UC2)
  <!-- ail -->
- **R85** (induced) Loading a binary file by name finds it, says it is binary, and gives its path and none of its content, from the command and from `loadAsset`. (UC2.6)
  <!-- ail sdd.from: cyber-agentkit#798 -->
- **R86** (assumed) `names` lists each bare name that finds a file, an ambiguous one included, and the full file name of each file that a full file name can load, or would once an ambiguity is settled, unless its bare name gives a file of that name; for an ambiguous bare name, unless one of its options does. It lists no selection file (K5). (UC2)
  <!-- ail -->
- **R87** (assumed) For a full file name, `where` gives the path of a file of exactly that name in the working folder's `.agents/assets/` and in the user's. (UC2)
  <!-- ail -->
- **R88** (assumed) A selection holds for the name it was made for only: one for `x` does not decide `x.json`. (UC2.1)
  <!-- ail -->
- **R89** (assumed) A selection file is never loaded as an asset: a name that ends in `.select` is never a full file name. (UC2)
  <!-- ail sdd.from: K5 -->
- **R90** (assumed) A full file name, after an optional `<plugin>/`, holds letters, digits, `-`, `_`, and `.`, and starts with a letter, a digit, or `_`. A name with any other character, a deeper folder, or `..` as a part is an invalid name, and nothing is read for it. (UC2.2)
  <!-- ail -->
- **R91** (assumed) No by-name call reads a `references/` folder, and no reference command reads `assets/`. (UC2)
  <!-- ail -->
- **R92** (induced) Loading a bare name `x` answers from the highest tier that holds a file `x` with a bare-name extension (K8), and within one folder with the first in K8's order. No other file answers it, not `x.bat` and not a file named only `x`. An empty file is passed over for one in a lower tier. Empty means nothing but white space; the other files of its folder are passed over with it, and when no lower tier holds the name, it is missing. A plugin's empty file still counts as held for R78. (UC2)
  <!-- ail sdd.from: resolve-asset -->
- **R93** (induced) By path, `create` and `update` write the bytes of the file `--from` names unchanged, a binary file's included. (UC1)
  <!-- ail sdd.from: UC1, asset-command -->
- **R94** (induced) An empty file of a full file name answers it: R92 passes an empty file over for a bare name only. (UC2)
  <!-- ail sdd.from: resolve-asset -->
- **R95** (induced) Loading `<plugin>/<name>` looks, among the plugins, only in that one, and not at the skill's own file. A managed, project, or user file that holds `<name>` still answers over it. When that plugin does not hold `<name>`, the name is missing, whatever a managed, project, or user file holds. (UC2)
  <!-- ail sdd.from: resolve-asset -->
- **R96** (induced) By path, an `assets/` folder that is a link to a folder inside the repository is read and written where it leads, except as R97 says. A path through a linked folder that stays inside `assets/` is shown, created, updated, and deleted as any other path, but `list` lists no file through it. (UC1.6)
  <!-- ail sdd.from: skill-assets, link-location -->
- **R97** (induced) A by-path write, and a project-scope `select`, `--clear`, or `create --copy`, is refused when links lead what it would write into a `.git` or `node_modules` folder: once such a link is followed, a location in a folder of either name at any depth below the repository (K11), in any case of letters, or at or below the repository's own two, wherever those lead. For a by-path write such a link is one at `assets/` or below, judged from the skill folder's real location, or one that leads the skill folder itself into such a folder; for the others it is any link in the repository. A link that goes by `node_modules` to a folder elsewhere in the repository is followed. It does not refuse a path when no such link was followed; R5 still applies. (UC1.6, UC2.8)
  <!-- ail sdd.from: skill-assets, copy-asset -->
- **R98** (induced) Writing a selection is refused, naming the link, when the folder it would land in does not exist because a link leads there; so is a by-path `create`; clearing a selection is not. (UC1.6, UC2.8)
  <!-- ail sdd.from: select-asset, link-location, skill-assets -->
- **R99** (induced) In the home folder the project `assets/` folder is the user's own, so a project-scope `select`, `--clear`, or `create --copy` there follows links as the user scope does: R79, R80, and R97 refuse none of them for where they lead. (UC2.3, UC2.5)
  <!-- ail sdd.from: skill-assets, select-asset -->
- **R100** (induced) For a bare name, an option whose file is empty is not offered, though its holder counts for ambiguity as R92 states: `select` refuses it, saying so, and an `ambiguous` answer leaves it out. When every file that holds the name is empty, that answer says so and suggests no `select`. A full file name keeps an empty option (R94). (UC2.1, UC2.3, UC2.9)
  <!-- ail sdd.from: cyber-agentkit#807 -->
- **R101** (induced) Where the selection of a bare name names an option whose file is empty, the selection still holds: the skill’s own file answers if it is not empty, else the name is missing, and no other plugin and no lower selection is tried. Loading warns `selection-empty` only when the selection is consulted, so not when a managed, project, or user file answers, nor for a qualified name. (UC2.4, UC2.9)
  <!-- ail sdd.from: cyber-agentkit#807 -->
- **R102** (induced) Loading a text file that is not valid UTF-8 still answers, and warns `not-utf8` that some characters were replaced and that the file should be saved as UTF-8. A binary file gets no such warning. (UC2.10)
  <!-- ail sdd.from: cyber-agentkit#807 -->
- **R103** (induced) After `select`, the command says which one file answers: a plugin’s, `default`’s, or that of the managed, project, or user tier. It gives the warnings of that answer: among the result in JSON output, and on stderr otherwise. (UC2)
  <!-- ail sdd.from: cyber-agentkit#807 -->
- **R104** (induced) Loading a bare name `x` that finds a file `x.default.md` in a managed, project, user, or plugin `assets/` folder warns `default-in-tier`, whether or not another file answers: the file is ignored, and a skill’s default asset is a file in the skill’s own `assets/` folder. A full file name raises no such warning. (UC2)
  <!-- ail sdd.from: cyber-agentkit#807 -->

## Open questions

None.

## References

- [cyber-agentkit#798](https://github.com/cyber-uni/cyber-agentkit/issues/798): loading an asset by its full file name.
- [Agent instruction language](../../../../../docs/agent-instruction-language.md) D8 and D13: `asset:<file name>`, which names an asset by its full file name.
- Research: skipped, the harness facts R8 rests on, managed folders and enabled plugins, are held by [harness-detection](../../../../../.research/harness-detection/conclusion.md); the rest is this package's own behavior.
