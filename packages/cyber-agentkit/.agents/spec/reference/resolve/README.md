---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.formats: ../formats/README.md
  ail.imports.skill-design: ../../skill-design/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.reference-skill: ../../../../skills/reference/SKILL.md
---

# reference/resolve — a name is answered with the document its contributions compose, with a trace of why

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

## Use Cases

### **UC1** — Resolve names (A1.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a consumer's instructions name one or more references to load.
- **Entry points:** Skill: the `reference` skill's Load mode, which runs `load`. Code: `loadReference`.
- **Inputs:** one or more names; the root (K18); the calling skill's folder, for the `default` tier; the detected
  harness.
- **Outcome:** for each name, in the order asked, with status `found`, its resolved reference (K28): the main document
  (K23), composed as each contribution's `extends` and `merge` declare, followed by each project section below the root,
  in path order, each wrapped with the folder it applies to (R44). The managed contribution applies over the main
  document and over each project section (K27). Every project section in a folder git does not ignore is inlined (N17).
  No contribution's frontmatter is part of it. A section's annotation comments are part of it, and merge markers are not (R202). The main document's
  composed front matter (K49) is read apart from it.
- Success (derived) each name asked for comes back with its status and, when `found`, the document its contributions compose; a fault in one name leaves the others answered.
  <!-- ail from: UC1 -->
- **Extensions:** each name resolves on its own; a fault in one never stops the others.
  - **UC1.1** (assumed) No contribution answers: status `missing`, with the reason: no tier holds the name; the plugin a qualified
    name asks for is not installed; or a `merge: remove` contribution leaves nothing, so a consumer tells a name turned
    off from one that does not exist. The message and the trace name that contribution; they are not a contract (R39).
    <!-- ail -->
  - **UC1.2** (assumed) Its contributions cannot be put in one order (R8, R235), as when two plugins build on the same version and nothing orders them: status `ambiguous`. The record carries the options. The message and the trace name the contributions in conflict and the cause; they are not a contract (R39).
    <!-- ail from: cyber-agentkit#929 -->
  - **UC1.5** (assumed) A contribution has malformed frontmatter, an unknown `merge`, or a bad `extends`: it still answers, with a
    warning and the documented default (R105, R7, R106). A `merge: remove` contribution with a body: the body is
    ignored, with a warning, and the remove still applies.
    <!-- ail -->
  - **UC1.6** (assumed) Only `<name>.md` and `<name>/README.md` answer a name. Both in one folder: the first answers, and the other
    is ignored with a warning.
    <!-- ail -->
  - **UC1.8** (assumed) The document fails its interface check: still answered, with a warning.
    <!-- ail -->
  - **UC1.10** (assumed) A plugin's contribution answers over the default contribution, and no selection names it: as R56 and R237 say.
    <!-- ail from: cyber-agentkit#929 -->
  - **UC1.21** (assumed) The `repo`, `local`, or `user` `extends` that builds the stack leaves out a plugin's file of the name, and does not decline that plugin: as R113 says; the customizer adds it, or leaves it out, with Customize mode (UC9).
    <!-- ail -->
  - **UC1.13** (assumed) A section matches no section below, or a document repeats a heading: still answered, as R6 and R7 say.
    <!-- ail -->
  - **UC1.14** (assumed) A generated document it uses is stale (K26): still answered, with a warning naming each changed or missing
    source and how to revise it (UC20).
    <!-- ail -->
  - **UC1.16** (assumed) No main document, but project sections exist: status `found`, with only the project sections. A generated
    section whose recorded sources are gone is stale (UC1.14).
    <!-- ail -->
  - **UC1.17** (assumed) A name whose main document is not Markdown gets no project sections: a Markdown project section found for it
    is not delivered, and neither is a non-Markdown file in a project folder, each with a warning (R99).
    <!-- ail -->
  - **UC1.19** (assumed) A project section holds `merge`, `extends`, `implements`, or `aliases` (K24): the key is ignored, with a
    warning naming it and the folder, and the section is still delivered.
    <!-- ail -->
  - **UC1.22** (assumed) A contribution is in a legacy form (K37): as R119 says.
    <!-- ail -->
  - **UC1.23** (assumed) A contribution whose `metadata` is not a map: it contributes no `metadata` keys, with a warning, and still answers (R175).
    <!-- ail from: R105 -->
  - **UC1.26** (assumed) A tier or a skill still holds a `governances/` folder, the older name of `references/`: as R20 says.
    <!-- ail -->

### **UC2** — Explain a resolution (A2.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** someone asks what an agent reads for a name and why, or where a customization of it would go.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `load` with a trace, and `where`;
  `resolveReference`, `whereReference`.
- **Inputs:** a name; the root (K18); the calling skill's folder, for the `default` tier; the detected harness;
  optionally a folder below the root.
- **Outcome:** the trace gives the name's status; the stack and what built it; for each section of the main document
  with managed applied over it, by heading path, the contributions that supplied its text and the operation each
  applied; every layer checked, highest first, with its outcome (K7) and the reason when it was not used; each project
  section with its folder; and, for a generated document, each recorded source and its versions. The resolved reference
  itself is unchanged. What `where` gives is as R203 to R213 say.
- Success (derived) the person sees what an agent reads for the name and why, each layer's outcome, and where a customization would go, with the resolved reference unchanged.
  <!-- ail from: UC2 -->
- **Extensions:**
  - **UC2.5** (assumed) `where` on an ambiguous name: as R210 says.
    <!-- ail -->
  - **UC2.6** (assumed) `where` on a plugin's contribution or a default contribution: as R208 and R209 say.
    <!-- ail -->
  - **UC2.7** (assumed) More than one of `local`, `repo`, and `user` holds a contribution: how they apply, and what is `shadowed`, is as R100 says.
    <!-- ail -->
  - **UC2.10** (assumed) `where` on a place a contribution above hides, so the customizer learns before writing that the file would
    not apply: as R212 and R213 say.
    <!-- ail -->

### **UC3** — List and search (A3.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** someone wants the names that exist, to load one or customize one.
- **Entry points:** Skill: the `reference` skill's Find mode. Code: `list`, `search`; `listReferences`,
  `searchReferences`.
- **Inputs:** a pattern or a query; the root (K18); the detected harness.
- **Outcome:** `list` gives one row per name with its description, and its status when not `found`; a pattern keeps
  exactly the names it matches. With a trace, it gives one row per name per layer holding it, and one per installed
  skill holding a default contribution of it, each with its outcome (K7); a selection's row is marked as one, a
  generated document's as generated, and a project section's row names its folder. `search` resolves each name as
  `load` would, and reads each project section, then gives matches best first, each with its name, description, and
  match kind; a match in a project section also carries its folder.
- Success (derived) the person finds the names that exist, each with its description and status, and the ones matching a query.
  <!-- ail from: UC3 -->
- **Extensions:**
  - **UC3.1** (assumed) Nothing matches: axi's empty answer, saying zero explicitly. It is not an error.
    <!-- ail -->
  - **UC3.2** (assumed) `search` with an empty query: a usage error.
    <!-- ail -->
  - **UC3.3** (assumed) A name whose plugins cannot be put in one order (R8): `list` marks it ambiguous with the options; `search`
    returns one match per plugin.
    <!-- ail -->
  - **UC3.4** (assumed) A name a `remove` turned off, with no project section left (R49): `list` shows it `missing`, and in the trace
    the `remove` row and each row below it as shadowed; `search` leaves the name out.
    <!-- ail -->
  - **UC3.5** (assumed) The detected harness's skill folders are not verified (`.research/skill-resolution` covers six harnesses): `list` and `search` show no defaults, and say so. It is a limit of the harness, not a
    warning.
    <!-- ail -->

### **UC7** — Build on other contributions (A5.1, A6.2)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** an author (a plugin author, or a customizer in the `repo`, `local`, or `user` tier) wants a
  contribution to build on other plugins' contributions, or on the loading skill's default, in a chosen order and way.
- **Entry points:** Skill: the `reference` skill's Create and Update modes. Code: the contribution's frontmatter
  `extends` and `merge`.
- **Inputs:** `extends`, steps bottom first, each a `<plugin>`, a `<plugin>/<name>`, or `default`, optionally with its own `merge` and `extends` and the sections it takes; the contribution's own `merge`.
- **Outcome:** each step brings its own `extends` beneath it, recursively; a file both listed and brought in appears
  once, at its listed place. Each step applies with its own operation: the step's key, else the own `merge` of the file
  it names, else `patch`. The contribution's body applies on top with its own `merge`. The highest written `extends` among the
  contributions used builds the stack: a managed contribution's, else the `local` one's, else the `repo` one's, else the
  `user` one's, else the own `extends` of the plugins and the default. The `user`, `repo`, and `local` contributions apply over the stack in the order
  K23 gives, and the managed one over the result (K27). A plugin's file of the name, or the default, that the stack leaves out is
  `not used`, also when a step names another file of that plugin (R53, R113). So a house-style plugin changes what a generic skill reads without forking it.
- Success (derived) a contribution builds on the ones it names, so the name resolves to the document its steps compose.
  <!-- ail from: UC7 -->
- **Extensions:**
  - **UC7.1** (assumed) A step cannot be used, a lower `extends` differs, or a file lists itself: the step is skipped or the entry ignored, with a warning, except a `default` step that R55 skips without one (R53, R54, R55, R248).
    <!-- ail -->
  - **UC7.2** (assumed) The steps cannot be put in one order: as UC1.2 says. Repeats: as R54 says. A file brought in twice, or listed and brought in: as R8, R246, and R247 say.
    <!-- ail -->
  - **UC7.3** (assumed) A malformed `extends`: as UC1.5 says; it counts as not written (R106).
    <!-- ail -->
  - **UC7.4** (assumed) A load of a qualified name (K4) builds that plugin's own stack; a written `extends` is not used.
    <!-- ail -->
  - **UC7.5** (assumed) `extends` or `merge` on an interface document: ignored with a warning. An interface is never composed.
    <!-- ail -->
  - **UC7.6** (assumed) More than one of `local`, `repo`, and `user` writes `extends`: only the highest is used, and under a `repo` one the `user` one is not (R8, R100), so the user's own pick never reaches the repository's stack.
    <!-- ail -->

### **UC10** — Confirm a managed contribution is in effect (A4.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** an admin has placed `<name>.md` in a harness's managed folder, by hand or through device management,
  and wants to confirm it is in effect.
- **Entry points:** Skill: the `reference` skill's Inspect mode. Code: `load` with a trace.
- **Inputs:** a name; the root of a repository to check from; the detected harness.
- **Outcome:** the trace shows the managed contribution with its outcome, applied over the main document and each
  project section with its merge operation (K27), and what it changed in each section (UC2). Placing the file is outside
  this capability: it is written like any other contribution, in the managed folder that harness detection finds for
  each harness.
- Success (derived) the person sees that the managed contribution is in effect, and what it applied over.
  <!-- ail from: UC10 -->
- **Extensions:**
  - **UC10.1** (assumed) The harness keeps its managed content where it cannot be read locally (an MDM domain, or a server): the
    trace shows that layer not read, with the reason.
    <!-- ail -->
  - **UC10.2** (assumed) The file sits in the managed folder of a harness other than the current one, or detection names no harness,
    or names more than one (nested harnesses; harness detection then reports `unknown`): that folder is not read, and
    the trace says so and names the detected harnesses, so the admin sees why.
    <!-- ail -->
  - **UC10.3** (assumed) A section of the managed contribution matches no section of the main document: as UC1.13 says. One that
    matches no section of a project section leaves that project section as it is.
    <!-- ail -->
  - **UC10.4** (assumed) A managed `replace` or `remove` drops every project section too.
    <!-- ail -->

### **UC19** — Rename a name (A6.5)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a plugin author renames a name their plugin owns, for example to a neutral name other plugins can
  implement.
- **Entry points:** Code: frontmatter `aliases: [<older name>...]` on the owner's contribution of the new name: its
  plugin contribution, its default, or its interface document.
- **Inputs:** the new name; the older names it replaces.
- **Outcome:** a load of an older name resolves the new name, with a warning naming it, which Load passes on (UC4.7) so
  the skill's load line gets updated. A contribution filed under an older name in the managed, `local`, `repo`,
  `user`, or `project` tier applies as one of the new name, with a warning naming the file to rename. `list` and `search` show
  only the new name; the trace names the alias used.
- Success (derived) a load of an older name resolves the new name, with a warning naming it.
  <!-- ail from: UC19 -->
- **Extensions:**
  - **UC19.1** (assumed) A contribution still holds the older name as its own (an old copy of a plugin, say): as R98 says.
    <!-- ail -->
  - **UC19.2** (assumed) Two names list the same alias: as R98 says.
    <!-- ail -->
  - **UC19.3** (assumed) One tier folder holds files under both the older and the new name: as R97 says.
    <!-- ail -->
  - **UC19.4** (assumed) `aliases` in a `repo`, `local`, `user`, or managed contribution, or in a project section, since only an owner renames: as R96 says.
    <!-- ail -->
  - **UC19.5** (assumed) An alias of an alias: as R96 says, so the owner lists every older name.
    <!-- ail -->
  - **UC19.6** (assumed) A qualified older name `<plugin>/<older name>`: as R96 says.
    <!-- ail -->
  - **UC19.7** (assumed) An alias that is not a valid name (R1): as R96 says.
    <!-- ail -->
  - **UC19.8** (assumed) An interface is renamed: as R96 says.
    <!-- ail -->
  - **UC19.9** (assumed) A plugin's rename table (K38) lists the name as an older one: as R120 says.
    <!-- ail -->
  - **UC19.10** (assumed) A plain document becomes the interface document of a `many` interface: as R128 says.
    <!-- ail -->
  - **UC19.11** (assumed) A name moves from one plugin to another: as R154 says.
    <!-- ail -->

### **UC21** — Scope a package's plugin to its folder (A8.2)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** one package of a monorepo lists a plugin in its own `package.json` that the rest of the repository does
  not use, such as a billing package that tracks issues in Jira while the repository uses GitHub.
- **Entry points:** Skill: the `reference` skill's Load mode, which runs `load`. Code: `loadReference`.
- **Inputs:** a name; the root (K18); the `package.json` files below it; the detected harness.
- **Outcome:** the plugin is a package plugin (K36). Load delivers its contribution of the name as a project section for
  that package's folder (R44), ahead of the folder's own project section, with the managed contribution applied over it
  as over any project section (K27). The main document is the same from every working folder, so work in the package
  follows the plugin's version, and work elsewhere does not see it as theirs (R90).
- Success (derived) the package's plugin answers for the name within its folder, as a package plugin.
  <!-- ail from: UC21 -->
- **Extensions:**
  - **UC21.1** (assumed) The plugin tier already holds the plugin (the harness enables it, or the root declares it), so it is in the main
    document: as R115 says.
    <!-- ail -->
  - **UC21.2** (assumed) A package and a package inside it both declare the plugin: as R115 says.
    <!-- ail -->
  - **UC21.3** (assumed) The `package.json` sits in a folder git ignores: as R115 says.
    <!-- ail -->
  - **UC21.4** (assumed) Several plugins one package declares hold the name: as R214 and R215 say.
    <!-- ail -->
  - **UC21.5** (assumed) The plugin's contribution carries `merge`, `extends`, `implements`, or `aliases`, which shape the plugin's own
    file: as R115 says (contrast UC1.19).
    <!-- ail -->
  - **UC21.6** (assumed) A declared package is not a plugin, or ships no contribution of the name: as R216 says.
    <!-- ail -->
  - **UC21.7** (assumed) A generated project section is written for a folder the package plugin reaches: as R217 and R101 say.
    <!-- ail -->
  - **UC21.8** (assumed) A `repo`, `local`, or `user` `extends` builds the stack: the package plugin never joins it (K36), so R113 raises no warning for it.
    <!-- ail -->

## Criteria

Edge IDs are in [graph.md](./graph.md).

**Composition**

- **R202** (derived) Composition carries each section's annotation comments and reads its merge
  marker as [annotations](../annotations/README.md) says. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#746 -->
- **R3** (assumed) The stack applies bottom first in K17 order, each contribution over the result of everything below it with its own operation; the `user`, `repo`, and `local` contributions then apply over it in the order K23 gives, and the managed one over the result (K27), each with its own operation. With no `merge` written anywhere, every contribution patches, except as R236 says. Load delivers the project sections in path order, so an inner folder's section follows an outer one's; which wins where they conflict is the agent's ordering rule (R90).
  <!-- ail from: UC1, cyber-agentkit#929 -->
- **R100** (derived) When more than one of `local`, `repo`, and `user` holds a contribution, each applies, the `repo` one over the `user` one and the `local` one over both; a `replace` or `remove` in one makes those below it `shadowed`. Only the highest one's `extends` is used (R8).
  <!-- ail from: UC1, UC2 -->
- **R99** (derived) Project sections follow the main document, each marked with its `folder` (R44), never composed into
  it. The managed contribution applies over each project section by heading path: a managed section that matches none
  of the project section's is not added to it, and a managed `replace` or `remove` drops every project section. With no
  main document but a project section, the name is `found` with only its project sections. A name whose main document
  is not Markdown gets no project sections, and warns for each one it skips.
  <!-- ail from: UC1, UC10 -->
- **R110** (derived) A project section carries no `merge`, `extends`, `implements`, or `aliases` (K24). Load ignores each such
  key with a warning, and still delivers the section.
  <!-- ail from: UC1 -->
- **R6** (derived) Where two sections merge by statement, and for how the sections of two opted-in files match, [statement-override](../statement-override/spec.md) R246 and R254 hold instead. `patch` keeps what is below and puts each section's text in place of the text it matches by heading path, unless that text is empty. On a matched section, the subsections the contribution does not match are kept, and the ones it matches are replaced, recursively. A section that matches nothing is added at the end of its parent section (at the end of the document, for a top-level one). A section's id comment is kept as R173 says.
  <!-- ail from: UC1, cyber-agentkit#942 -->
- **R5** (derived) `combine` keeps what is below and adds each section's text after the text it matches, lower first, so the
  later text wins where they conflict. When combined text was joined, the resolved reference says so once, before the
  first section whose text was joined, as R173 places it.
  <!-- ail from: UC1 -->
- **R4** (derived) `replace` drops everything below; each contribution below is `shadowed`.
  <!-- ail from: UC1 -->
- **R49** (derived) `remove` drops everything below, and its body is ignored with a warning. When no contribution above it (a
  managed one included) has a body, there is no main document: the name is `missing` and reported as turned off, unless
  a project section answers (R99). A managed `remove` drops the project sections too, so the name is `missing`.
  <!-- ail from: UC1 -->
- **R223** (derived) A Markdown contribution reads the same whatever line endings its file
  has: a Windows line ending is read as a plain one, so composing files that differ only in their line endings gives the
  same text, sections, and warnings. Loading changes no file. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#781 -->
- **R224** (derived) A reference reads the same with and without a byte order mark at the
  start of its files, in Markdown and in the other formats. A command that edits a file's front matter changes the block
  that is there, and keeps the mark first. A bundled copy holds no mark. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#785 -->
- **R42** (derived) A merge marker under a heading applies that operation to that section alone; a section with no marker
  takes its document's operation.
  <!-- ail from: UC1 -->
- **R50** (derived) A contribution with no body changes nothing, except with `remove`.
  <!-- ail from: UC1 -->
- **R105** (derived) A contribution with malformed frontmatter still answers, with a warning and the documented default.
  <!-- ail from: UC1 -->
- **R7** (derived) An unknown `merge` value or marker is read as `patch`, with a warning. An explicit marker that matches
  nothing below warns, and its text goes at the end of its parent section (nothing, for `remove`); an unmarked section
  that matches nothing does not warn. A document repeating a heading warns, and the first is matched.
  <!-- ail from: UC1 -->
- **R300** (assumed) A contribution or a project section that declares an instruction language version this reader does not know is loaded all the same, with the warning `unknown-version`, which names the file, the version it gives, and what to write. A file on a known version, and one that does not opt in, gets none. `reference check` passes the warning on and does not fail on it. (UC1)
  <!-- ail from: cyber-agentkit#954 -->
- **R174** (approved) The composed front matter (K49) merges `metadata` one level deep: an override's `metadata` adds or replaces single keys, and the opt-in stays unless the override sets it. This changes what `reference load --metadata` prints for any layered reference that has `metadata` in more than one layer. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-15 {Q11, O24} -->
- **R175** (assumed) A layer whose `metadata` is not a map contributes no `metadata` keys and warns, and its other front matter and its text are used as before. (UC1.23)
  <!-- ail from: R105 -->
- **R176** (approved) A contribution with `merge: replace` or `merge: remove` composes over nothing, so the `metadata` keys of the layers below it are not in the composed front matter. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-15 {Q13, O29} -->

**Stack**

- **R8** (assumed) The highest written `extends` builds the stack: its steps apply bottom first, each bringing its own `extends` beneath it, recursively. A step names one file. `<plugin>/<name>` is that plugin's file of that name. A bare `<plugin>` is its file of the name the `extends` is for: the name of the file that holds the `extends`, or, in an `extends` a step gives, the name of the file that step names, so in the step `house/extra-rules` with `extends: [other]`, `other` is `other/extra-rules`. `default` is the default of the name being loaded. Steps that name the same file are the same step. Here and in R246 and R247, a file is listed, or named, only by a top-level entry, or a target of a call there, of the `extends` or laid-over list that builds the stack and that a managed, `local`, `repo`, or `user` file writes. An entry of an `extends` a step gives, or of an `extends` or laid-over list in a plugin's file or a default, only brings its file in. A file both listed and brought in appears once, at its listed place and in the way it is listed: its listed step says how much of it applies, with which operation, and what it builds on, and where the step gives no operation or no `extends`, the file's own counts. One that several steps only bring in appears once, as R246 says. The highest is a managed contribution's, else the `local` one's, else the `repo` one's, else the `user` one's. With no written `extends` in the managed, `local`, `repo`, or `user` tiers, the plugins' own `extends` and the placement of R235 order them, and the default's own `extends` places the default, as a plugin's places that plugin. A plugin left unordered makes the name `ambiguous`, with each `<plugin>/<name>` and the default as options.
  <!-- ail from: UC1, UC7, cyber-agentkit#929 -->
- **R53** (derived) A plugin's file of the name, or the default, that the highest written `extends` leaves out is `not used`, also when a step names another file of that plugin (R8), and does not make the name `ambiguous`. A lower contribution's `extends` that builds a different stack is `not used`, with a warning.
  <!-- ail from: UC1, UC7 -->
- **R54** (assumed) A cycle only plugins wrote makes the name `ambiguous`, except where a lock holds those plugins back (R240). A front matter `extends` that lists the same step (R8) at two separate places makes it `ambiguous`: `[house, default, house]` does, `[house, default, house/extra-rules]` does not. A file that several bring in is no repeat (R246). A repeat otherwise resolves silently to one place; for one in a laid-over list, [statement-override](../statement-override/spec.md) R270 holds. A file listing itself, or a step whose `extends` lists the file that step names, has that entry ignored, with a warning.
  <!-- ail from: UC1, UC7, cyber-agentkit#929, cyber-agentkit#942 -->
- **R55** (derived) A step whose plugin is not installed, or does not hold the file the step names (R8), is skipped with what only it brings in, with a warning, and the rest of the stack stands. When every step is missing, the `extends` counts as not written, with a warning, and the stack falls through. A `default` step with nothing there is skipped without a warning, unless R248 skips it. An `extends` that lists only `default` does not fall through when there is no default: its empty stack stands, so the name is `missing` when nothing outside the stack answers, and R113 holds for a plugin's file of the name.
  <!-- ail from: UC1 -->
- **R113** (derived) When the `repo`, `local`, or `user` `extends` builds the stack, a plugin's file of the name that the stack leaves out is `not used`, with a warning naming the plugin and how to add that file or leave it out, unless that contribution declines the plugin (K35). It warns also when a step names another file of that plugin: `extends: [house/extra-rules]` leaves out house's own file of the name. A declined plugin's file of the name is `not used` with no warning. A managed `extends` that builds the stack raises no such warning, since a customizer cannot change it (R109). For a `user` `extends`, only the harness's enabled plugins count (R84). A written `extends` with no `declined` declines nothing.
  <!-- ail from: UC1 -->
- **R106** (derived) A malformed `extends` counts as not written, with a warning.
  <!-- ail from: UC7 -->
- **R56** (assumed) A plugin's contribution answering over the default of a loading skill that is in no plugin, when its text or composed front matter differs from that default and no written `extends` names a file of the plugin, or the default, still answers, with a `default-not-selected` warning naming the plugin and how to pick. A plugin whose own `extends` names `default` has placed the default itself, so the warning does not fire for it. In a skill that a plugin ships, R237 says what is warned.
  <!-- ail from: UC1, cyber-agentkit#929 -->

**Reporting**

- **R9** (derived) The trace reports every layer checked, highest first, with where it came from, the file matched, the operation applied and where that came from, and its outcome: used, shadowed (by which contribution), not used (and why), not read (and why, a project section in an ignored folder included), stale, ambiguous, or missing. A plugin's file of another name that a step names (R8) is reported apart from that plugin's file of the name, each with its own outcome. It names the detected harnesses. It gives each project section with its folder, and the package plugin that supplied it, and for a generated document each recorded source with its recorded and installed plugin versions, and the request.
  <!-- ail from: UC2 -->
- **R101** (derived) At load, a generated `repo`, `local`, or `user` document, or a project section, is `stale` when a recorded source's plugin version differs from the installed one, or a recorded source is gone. It is still used, with a warning naming each changed or missing source and how to revise it. A `user` document records only the harness's enabled plugins as sources (R84), so a plugin found only through a repository's `package.json` (R13) is never one of its sources, and its absence in another repository never makes the document stale. A plugin's or a default's own file that records `sources` is never stale at load: only `check` compares it (R86). A contribution that records no sources is never stale.
  <!-- ail from: UC1, UC2 -->

**Where (UC2)**

- **R203** (decided) For each of the `repo`, `local`, and `user` tiers, `where` gives the one file a customization or a selection is written to: the file that answers the name there now, or else the file a write creates. For a name whose main document is not Markdown, that is a file of the document's own extension. Loading the name reads the file once it is written, unless a contribution above hides it (R212). Asked for an older name, it gives the file under the name that resolves (R98). (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#767, cyber-agentkit#747, cyber-agentkit#805 -->
- **R204** (decided) Given a folder strictly below the root, `where` also gives that folder's project section file, always Markdown (R99). It gives none where loading delivers no project section: for a name whose main document is not Markdown (R99), an
  interface, or an `ambiguous` name, and in a folder that is in another repository or leads outside the root, or whose
  file git ignores. (UC2)
  <!-- ail from: R203; sdd.decided-by: cyber-agentkit#767, cyber-agentkit#747 -->
- **R205** (derived) Given the root itself, or a folder outside it, as that folder, `where` fails as a usage error (R43) and
  gives no file. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R206** (derived) Each file `where` gives says who a file there reaches: everyone working in the repository, only the user in every repository, only the user in every worktree of this repository, or everyone working in the folder. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R207** (derived) `where` gives the heading paths of the main document, which a section operation can target. A name that
  is not `found`, or whose main document is not Markdown, gets none. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R208** (derived) `where` never offers a plugin's or a default's file as a place to write. (UC2.6)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R209** (derived) `where` reports the plugins' files and the `default` the stack uses, bottom first, as read-only, telling apart two files of one plugin. (UC2, UC2.6)
  <!-- ail from: cyber-agentkit#747; sdd.decided-by: cyber-agentkit#747 -->
- **R210** (derived) An `ambiguous` name is an answer of `where`, not a failure: it gives each option (R8) and still gives the
  files a selection is written to. (UC2.5)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R211** (derived) For a name that is not valid, `where` answers `invalid` and gives no file. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R212** (derived) `where` marks a `repo`, `local`, or `user` file hidden when a `replace` with a body, or a `remove`, above it would drop it, file there or not, and names the hiding contribution. (UC2.10)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R213** (derived) Only a managed contribution hides a project section file: a managed `replace` with a body, or a managed
  `remove`. (UC2.10)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R220** (derived) `where` leaves out a place whose file loading would not read, and says why. Besides R204's cases, that is a `repo`, `local`, or `user` folder where a Markdown file whose text is not used answers a name whose main document is not Markdown, since a data file beside it is not read either, and one above the document that answers an interface (R14). A file a contribution above hides is not left out: R212 marks it. (UC2)
  <!-- ail from: R203, R204, R14, formats#R67; sdd.decided-by: cyber-agentkit#767 -->

**Legacy forms (UC1.22)**

- **R119** (derived) A contribution in a legacy form (K37) answers as 2.0 reads it: `merge-sections` and `first-wins` read as `patch`, `overrides` changes nothing, a project-folder selection's `extends` is ignored, a skill's `references/<name>.md` is not read as its default, and a qualified-name override in the `repo`, `local`, or `user` tier or a project folder is not read; a subfolder holding `README.md` is a reference in folder form, not one. Its warning, and its `migrate` row, say that no released version read it, so the override never applied, and that applying the plan turns it on. Each such warning carries a stable code of its own ([reference](../README.md) R219) for a legacy form, in place of the one an unknown `merge` or an ignored project section key would carry, and names the file, the form, its 2.0 form, and who brings it up to date: for a `repo`, `local`, or `user` file or a project section, anyone with `reference migrate`; for an installed plugin's file or a skill's default, its author; for a managed file, an admin, by hand. The default layout warns only when the skill's folder is given and holds no `<name>.default.md`. `check` fails the `compose` check on one in the main document, as on any defect (R116).
  <!-- ail from: UC1 -->

**Layers**

- **R12** (derived) The layers load in this order: the stack, then `user`, then `repo`, then `local`, then managed. The `project` tier holds the folders below the root. Managed is read for the detected harness only; when detection names no harness, or more than one, none is read, and the trace says so. The library keeps no managed folder of its own.
  <!-- ail from: UC1 -->
- **R13** (derived) The plugin tier holds, for the detected harness, each enabled plugin's references, and the declared
  dependencies of the root's `package.json` that are plugins and ship references. Any other dependency adds no plugin
  layer, and a `package.json` below the root adds none either: its plugins are package plugins (R115).
  <!-- ail from: UC1 -->
- **R115** (derived) A package plugin (K36) declared by a `package.json` in a folder git does not ignore, and by no
  package outside that folder, adds its contribution of a name as a project section for that package's folder, ahead
  of the folder's own section. A plugin the plugin tier holds adds none. Keys the plugin's file carries for the stack
  are left out without a warning.
  <!-- ail from: UC21 -->
- **R214** (derived) Each package plugin one package declares that holds the name adds its own project section for that
  package's folder. (UC21.4)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R215** (derived) Within one folder, a package plugin's section follows those of the plugins its own `extends` names, whichever of their files a step names, a step that R248 would skip in a stack included, with no warning for it here; otherwise the sections are in the order of the plugins' names. A cycle among them does not fail the load, and gives the same order on every load. (UC21.4)
  <!-- ail from: cyber-agentkit#747, cyber-agentkit#735; sdd.decided-by: cyber-agentkit#747, cyber-agentkit#735 -->
- **R216** (derived) A declared package that is not a plugin, or a package plugin that ships no Markdown contribution of the
  name, adds no section and raises no warning. (UC21.6)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R217** (derived) A generated project section records, as one of its sources, the package plugin whose section reaches its
  folder. (UC21.7)
  <!-- ail sdd.decided-by: cyber-agentkit#747 -->
- **R14** (derived) An interface document is never composed: `extends` and `merge` on it are ignored with a warning, a higher contribution of it is ignored with a warning, and the lowest answers; two plugins holding it make it `ambiguous`. A skill's default of an interface (`<id>.interface.default.md`, K13) is the lowest only when no plugin and no other tier holds the interface. It never answers over a plugin's copy or a repo, local, or user copy, which is traced `not used` with that reason, and it draws no warning.
  <!-- ail from: UC1 -->
- **R15** (derived) A layer skipped for a reason appears in the trace with that reason and adds no contribution.
  <!-- ail from: UC2 -->
- **R20** (derived) No `governances/` folder is read, in any tier or skill folder.
  <!-- ail from: UC1.26, UC2 -->

**Finding**

- **R16** (derived) `list` has one row per name, with its description and, when not `found`, its status and options. With
  a trace, it has one row per name per layer holding it, and one per installed skill holding a default of it. Two
  installed skills of one name in different folders, each holding a default of the name, get a row each: the harnesses
  disagree on which copy runs, so neither is chosen.
  <!-- ail from: UC3 -->
- **R302** (derived) A pattern given to `list` keeps the names it matches whole: `*` stands for any run of characters, and every other character for itself, its case included.
  <!-- ail from: UC3 -->
- **R17** (derived) `search` gives matches best first: a match on the name (the whole name, then a prefix, then a close name) before one on the description, then a heading, then the body; ties go by name, then by folder. A name resolves as `load` would, and each default as its skill
  loads it, before it is searched; a name a `remove` turned off is left out. Each project section is searched too, and a
  match in one carries its folder.
  <!-- ail from: UC3 -->
- **R18** (derived) `list` and `search` with no match give axi's empty answer, an explicit zero; it is not an error.
  <!-- ail from: UC3 -->
- **R303** (derived) A `search` with an empty query is a usage error.
  <!-- ail from: UC3.2 -->
- **R304** (derived) `search` looks for an `ambiguous` name in each plugin's version of it, and gives a match for each one that matches, under its `<plugin>/<name>`.
  <!-- ail from: UC3.3 -->
- **R58** (derived) Defaults are found in the skill folders the detected harness reads. On a harness whose skill folders
  are not verified, no defaults are listed, and the answer says so. Where each harness keeps a plugin's skills:
  `.research/skill-resolution` A and B.
  <!-- ail from: UC3 -->

**Renames (UC19)**

- **R96** (derived) `aliases` on a plugin's or a default's contribution of a name, or on an interface document, lists
  older names. A load of an older name resolves the name listing it, with a warning naming it, and a qualified older
  name resolves as the same plugin's new name. Aliases are not followed transitively; an invalid one, or `aliases` in
  any other tier, is ignored with a warning (in a project section, R110). On an interface document, `aliases` lists the
  interface's older ids: after the rename, `implements: <old id>@<version>` resolves to the renamed interface, and the
  names `<old id>` and `<old id>.<key>` follow the alias like any renamed name, each with a warning. For a non-Markdown
  name, the owner lists them in its metadata file (K31).
  <!-- ail from: UC19 -->
- **R97** (derived) A contribution filed under an older name in the managed, `repo`, `local`, `user`, or `project` tier applies as one of the new name, with a warning naming its path and the new name. A file under the new name in the same folder wins, and the older one is ignored with a warning.
  <!-- ail from: UC19 -->
- **R98** (derived) A name a contribution holds as its own is never read as an alias, with a warning that the alias is
  not used. An alias two names list is `ambiguous`, with both as options. `list` and `search` show only the new name,
  and the trace names the alias used.
  <!-- ail from: UC19 -->
- **R120** (derived) A load of a name a plugin's rename table (K38) lists as older, and that no contribution holds as
  its own, warns that the name is renamed, naming the new name, the plugin, and `reference migrate`. It still answers as
  that name. An entry that is not a pair of valid bare names is ignored, with a warning. Each warning carries a stable
  code ([reference](../README.md) R219).
  <!-- ail from: UC19 -->
- **R128** (derived) An alias on an interface document is also an older name of the document. A load of
  `<old id>.interface` resolves `<id>.interface`. No implementation of a `many` interface is named `<old id>`, so for
  one a load of `<old id>` resolves the interface document too: a plain document that becomes a `many` interface keeps
  its name. For a `one` interface, `<old id>` is the implementation's older name (R96). A file filed under either older
  name in a tier applies as the interface document (R97) and, as an interface is never composed, is reported as
  R14 says. `check <older name>` checks the interface document, and `implementations <old id>` lists
  the interface's implementations, each with a warning that the name is renamed.
  <!-- ail from: UC19 -->
- **R154** (derived) A qualified alias `<old plugin>/<name>` on another plugin's or a default's contribution (not an
  interface document) says the name moved from the old plugin. While the old plugin holds no such name, a load of
  `<old plugin>/<name>` resolves the owner's name, pinned to the owner's plugin, with a warning that the name is
  renamed, naming the new pin; the bare older name is not renamed by it. When the old plugin still holds the name, it answers as
  its own, with a warning that the alias is not used (R98); two owners listing the move make it `ambiguous`. A step of `extends` that names the
  old plugin for a moved name is missing, and its warning names the new pin, with a warning that the name is renamed,
  pointing to `reference migrate`. A qualified alias naming the owner's own plugin is invalid (R96).
  <!-- ail from: UC19 -->
- **R229** (decided) A `local` contribution lives in the git folder a clone's worktrees share, so every worktree of the clone reads the same one and none can commit it. It is lost when the clone is deleted. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#805 -->
- **R230** (decided) The `local` contribution applies over the `repo` one, and the managed one applies over it. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#805 -->
- **R231** (decided) The tier for one person in one repository is named `local`. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#805 -->
- **R232** (derived) Outside a git repository there is no `local` tier: loading passes over it with no warning, `where` gives no file for it, and a write to it is refused, says why, and writes nothing. (UC1, UC2)
  <!-- ail from: cyber-agentkit#805 -->
- **R233** (decided) A `local` contribution never sets how `skill test` contains the commands it runs: the test passes over a `skill-design.test.sandbox` or a sandbox template there, and says so. Every other reference is read from the tier.
  <!-- ail sdd.decided-by: cyber-agentkit#805; sdd.serves: UC1 -->
- **R234** (assumed) The **owner** of a name is the plugin whose skill loads it, when that plugin holds the name; a loading skill's plugin that holds only the skill default also owns it. For an implementation, meaning every plugin holding the name declares `implements`, the owner is instead the single plugin holding the interface document `<name>.interface`, or, for `<id>.<key>`, the document of that `many` interface. When none of these tells an owner, as in a load by hand of a name with no interface, the plugin every other holder builds on stands as owner; with no such plugin, the name has no owner it can tell. R242 says which of two plugins that share a name is taken. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R235** (assumed) With no written `extends` in the managed, `local`, `repo`, or `user` tiers, a plugin other than the owner (R234) whose own `extends` brings in no other plugin's file of the name (none written, or only `default` and steps that are skipped, as R55 and R248 say) sits right above the owner's version, unless the owner itself builds on it. The stack is in one order only when exactly one plugin on top reaches every other holder; otherwise, as when two plugins build on the same version and nothing orders them, the name is `ambiguous`. The length of a chain, the install order, and a plugin's name never decide. A name with no owner it can tell gets no such placement. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R236** (assumed) A plugin other than the owner whose contribution has no `extends` and no `merge`, and implements a `one` interface (its `implements` id equals the name), has `replace` as its own `merge`: it answers alone. A step's `merge` in a written `extends` still wins (UC7). (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R237** (assumed) A plugin other than the owner (R234) changes the owner's version when what load delivers differs, in text or composed front matter (K49): its own step changes what is below it, or the answer without that plugin differs, so undoing another plugin's change, or leaving part of the owner's text out through a step's keys, counts. Then, whether or not it wrote `extends`, the name still loads, with a `plugin-changed` warning: one line that names both plugins and gives a `reference customize <name> --extends ...` command for keeping each. A plugin whose presence changes nothing that load delivers draws none. The owner's own contribution over its own skill's default draws no warning. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R238** (assumed) A written `extends` in the managed, `local`, `repo`, or `user` tiers silences the `plugin-changed` warning (R237). A plugin installed after a `local`, `repo`, or `user` choice is still announced, as R113 says. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R239** (assumed) An owner locks a name with `locked: true` in the front matter (for a data file, in its `<name>.meta.md`) of its plugin contribution, its skill default, or its interface document. `locked` in any other plugin's file is ignored, and nothing a plugin other than the owner writes lifts a lock. `locked` is no part of the composed front matter (K49). (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R240** (assumed) While a name is locked (R239) and no managed, `local`, `repo`, or `user` `extends` is written, the only plugin version that loads is the owner's, with what its own `extends` brings in; each other plugin holding the name is held back with a `reference-locked` warning that names it and the command that chooses it. This holds even when other plugins' `extends` form a cycle (R54). Contributions of the `user`, `repo`, `local`, and managed tiers still apply over it. A written `extends` is the user's choice and overrides the lock. A qualified `<plugin>/<name>` asks for that plugin, so the lock does not hold it. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R241** (assumed) The package's sandbox references, `skill-design.test.sandbox`, `skill-design.test.sandbox.claude-code`, and `skill-design.test.sandbox.folder-only`, and its trust list, `skill-design.vet.trusted-sources`, are locked (R239). (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R242** (assumed) Plugin names are unique only within a marketplace. When two plugins read share a name and hold a name differently, in text, front matter, `merge`, `extends`, lock (R239), or the content of the script their `check-script` names, the owner among them is the one in the loading skill's plugin folder, else the running plugin, else the first read; the other is not read, and a `plugin-name-shared` warning says so. So the loading skill's locked default holds against a same-named plugin from another folder. When nothing tells which of them is the owner and one locks the name, the name is `ambiguous`. When no same-named plugin is told as the owner, a lock in any of their interface documents counts. Identical copies are read as one, with no warning, except as follows. When neither the loading skill's folder nor the running plugin tells the owner, and the answering document sets `check-script`, copies count as identical only when both plugin folders hold identical files, `.git` aside; else the other is also reported with `plugin-name-shared`, and the name is `ambiguous` if either locks it. Imports of a script are not followed. A link leaving the folder, a folder that cannot be compared, or a script outside it counts as different. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R243** (assumed) A package plugin's project section (R115) is held back, with a `reference-locked` warning, while the name is locked (R239) and the package plugin is not the owner, whatever any `extends` says. For a name not locked, a section of a package plugin that is not the owner draws a `plugin-changed` warning (R237), unless a managed, `local`, `repo`, or `user` `extends` is written. (UC1, UC21)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R244** (assumed) With no written `extends` in the managed, `local`, `repo`, or `user` tiers, a plugin other than the owner (R234), and outside what the owner builds on, that adds nothing to what load delivers, text and composed front matter alike, is left out of the stack and traced `not used (adds nothing)`. So a value read relative to the file that gives it, such as an aspect's `check-script`, never comes from a plugin that only repeats the owner's. (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R245** (assumed) Only `locked: true` locks (R239). A `locked` value that is not a boolean, in a plugin's contribution, a skill default, an interface document, or a data file's `<name>.meta.md`, locks nothing and warns `reference-lock-invalid`, which is a defect in `reference check` (R116). (UC1)
  <!-- ail from: cyber-agentkit#929; sdd.serves: UC1 -->
- **R246** (accepted) A file that several steps or plugins bring in, and that the written `extends` or laid-over list building the stack does not name, applies once, at the first place, beneath all that bring it in, so a change one of them makes to it stays. It applies with every section any of them takes, or whole when one takes it whole. A section none of them takes stays out. For a file it does name, what it names decides how much applies, and the load warns of the rest that would be brought in. This holds for a front matter `extends` and for a laid-over list alike. (UC1, UC7)
  <!-- ail from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-28 -->
- **R247** (assumed) When those that bring in a file the list does not name (R246) give one section of it different merge operations, the first of them that names the section decides, and gives the file's own operation when it gives none. The sections none of them names apply as the first that takes the file whole says. Such a file comes with all that any of them has it build on. A file the list does name builds on what its listed step says, else on its own `extends` (R8). What only the others would have it build on stays out. (UC1, UC7)
  <!-- ail from: cyber-agentkit#942 -->
- **R248** (derived) Only a step written in a managed, `local`, `repo`, or `user` file, at any depth, may name another reference than the one whose `extends` lists it. In a file of a plugin or a skill default such a step is skipped with a warning, and the rest of its `extends` stands. A `default` step in a plugin's file of a name other than the one being loaded is such a step, since it names the default of the name being loaded (R8), whether or not there is one. (UC7)
  <!-- ail from: cyber-agentkit#309 -->

## Open questions

- Q27: Does a repeat make a name `ambiguous` only in a front matter `extends` (R54)? It is assumed.
- Q28: When several bring in one file, does the first that names a section decide its merge operation, does all that any of them builds on come in, and does a file listed and brought in apply at its listed place and in the way it is listed (R8, R247, UC7.2)? It is assumed.
- Q29: Are two steps the same only when both the plugin and the name they give match (R8, R54), and does a step that may not name another reference count as one that cannot be used (UC7.1)? It is assumed.
- Q30: Do the rules that spoke of a plugin in a stack count its file of the name, and a load of `<plugin>/<name>` stay apart from a step of that form (UC1.21, UC7.4, R56, R235)? It is assumed.
- Q31: Is a file listed only by a top-level entry of a customizer's or managed file, so that an entry in a step's own `extends` only brings its file in, and does a listed file leave out what only the others would have it build on (R8, R247)? It is assumed.
