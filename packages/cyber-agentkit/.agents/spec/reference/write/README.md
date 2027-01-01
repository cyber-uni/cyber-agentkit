---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.consume: ../consume/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.reference-skill: ../../../../skills/reference/SKILL.md
  ail.imports.reference-customize: ../../../../skills/reference/references/customize.md
  ail.imports.reference-create: ../../../../skills/reference/references/create.md
---

# reference/write — contributions are created, customized, and removed without editing an installed plugin

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

## Use Cases

### **UC5** — Create a reference (A5.1, A6.1, A6.2, A6.4)

<!-- ail from: reference-create -->

(derived)

- **Trigger:** an author creates a reference: a new name, a skill's default, an implementation of an interface (the
  owner's or another skill's), or an extension of an existing implementation. It goes into their plugin's or skill's
  source, or into the `repo`, `local`, or `user` tier for a name the repository or the user owns; there the `remove`
  operation turns a name off. `create` can do anything `customize` (UC18) does, by hand.
- **Entry points:** Skill: the `reference` skill's Create and Update modes; Update edits the file, then checks the
  trace. Code: `reference create <name>`.
- **Inputs:** a bare name; where it is written (the `repo` tier by default, the `local` or `user` tier, a folder's project
  section, or a plugin's or skill's source folder); the operation (default `patch`); a template or an interface; the root.
- **Outcome:** `create` writes `<name>.md` in that tier's folder with the chosen merge operation (none in a project
  section, which carries no `merge`, K24), and reports the path with a hint that `load <name>` gives the resolved
  reference. The skill shows the user where each section came from and offers the full document. A plugin or default
  file whose `extends` names another plugin records, in `sources`, the version of that plugin it was written against,
  so `check` can warn its author when the base moves on (UC6).
- **Success:** the reference is written in the chosen tier's folder, and its path is reported.
- **Extensions:**
  - **UC5.1** (assumed) The file exists with a body: error, and nothing is written. `create` never overwrites; Update edits it.
    <!-- ail -->
  - **UC5.4** (assumed) A contribution that would hide the new file: written all the same, since the hiding contribution may change
    later, with a warning naming it (UC2.7).
    <!-- ail -->
  - **UC5.12** (assumed) A plugin's file that extends another plugin, or a skill's default that extends a plugin, with
    `merge: replace`: refused, and nothing is written. The file states only the sections it changes, or, to replace the
    base entirely, is a snapshot of its own with no `extends` on that plugin.
    <!-- ail -->

### **UC18** — Customize a reference (A5.1, A8.1)

<!-- ail from: reference-customize -->

(derived)

- **Trigger:** a customizer wants to change what a skill reads for a name, for the repository, for themselves, or for
  one project folder: by picking which plugins and sections it builds on, by saying in their own words what to change
  in the prose, or both.
- **Entry points:** Skill: the `reference` skill's Customize mode. It helps the customizer pick, runs a generator
  subagent when the prose must change, shows the draft, and writes it once they approve. Code:
  `reference customize <name>`, which writes the file and its frontmatter and runs no model. It can also print the
  document the generator reads for a target, and writes nothing then.
- **Inputs:** a name; the target (the `repo` tier by default, the `local` or `user` tier, or a folder below the root); the
  picks, as UC9 gives them; the request (K22); the shape of a changed body (a delta by default, or a whole document; a project
  section takes neither, K24); for a name only an interface defines, the interface; the root; the calling skill's
  folder, for the `default` tier.
- **Outcome:** what is written depends on what the customizer ended up changing. Picks alone write a selection (UC9). A
  request also writes a body: one concise document that applies the request and keeps the stack's heading paths, by
  default a delta holding only the sections it changes, or a whole document. For a folder, it is that folder's project
  section, stating only what differs there. The generator reads the resolved reference with the picks applied (R84),
  never the target file itself, so a request is never applied over its own earlier result when revising (UC20). Nothing
  personal reaches a shared file: the generator leaves out the `user` and `local` tiers when the target is `repo` or a
  folder. It leaves managed text out too, whatever the target, and writes none of it: managed text reaches the agent only at load
  (K27). The frontmatter records the picks, each source with its plugin's version (K34), and the request. A body goes
  stale as K26 says. A later `load` uses it as K23 says.
- **Success:** the customization is written, and a later load uses it.
- **Extensions:**
  - **UC18.1** (assumed) The customizer declines the draft: nothing is written.
    <!-- ail -->
  - **UC18.2** (assumed) A request, and the target holds a body that records no request (written with `create` or by hand): refused,
    and nothing is written, since customizing would replace it. A body that records a request is replaced.
    <!-- ail -->
  - **UC18.3** (assumed) The name resolves to nothing (`missing`): the body is written from the request alone, with no sources, as a
    whole document. Under a found interface's namespace, see UC18.12 and UC18.13.
    <!-- ail -->
  - **UC18.4** (assumed) The name is `ambiguous`: the customizer picks first, then the request, if any, is applied.
    <!-- ail -->
  - **UC18.6** (assumed) The command cannot run: the skill writes nothing and says so (UC4).
    <!-- ail -->
  - **UC18.9** (assumed) Picks alone, and the target holds a body: the body is kept and only `extends` changes. A body that records a
    request was written against the old stack: the output suggests customizing again with that request.
    <!-- ail -->
  - **UC18.10** (assumed) Picks, and a managed contribution's `extends` builds the stack: the picks are written, and the command warns
    that the managed contribution decides the stack (R109).
    <!-- ail -->
  - **UC18.12** (assumed) A name only an interface defines: no default and no plugin implements it, so the name is `missing`. The
    customizer names the interface, as for `create`. The generator's base is the interface's stub alone (R84). The
    written document is a whole document recording the interface and its version, replacing the stack (R111).
    <!-- ail -->
  - **UC18.17** (assumed) The interface is named for a name that is already found: allowed; the whole implementation replaces the
    stack, and the generator's base is the interface's stub followed by the name's current resolved reference (R84), so
    it can carry content over. On a name outside the interface's namespace: refused, and nothing is written.
    <!-- ail -->
  - **UC18.13** (assumed) A `missing` name that falls under a found interface's namespace (R111), customized with a request and no
    interface named: refused, and nothing is written. The failure tells the customizer how to name the interface.
    <!-- ail -->
  - **UC18.14** (assumed) An interface implemented for one project folder: a project section for that folder, written from the
    interface's stub plus the main document and outer sections when the name is found (R84), holding every section of
    the interface. It records no `implements` or `merge` (K24); the agent's nearer-folder rule (R90) makes it win for
    work in that folder, and with no main document it alone answers there (UC1.16). So one package of a monorepo can
    implement an interface differently from the rest.
    <!-- ail -->
  - **UC18.15** (assumed) A `replace` or `remove` above would hide the target file: written all the same, with the warning R26 gives,
    naming the hiding contribution. A selection (UC9) is written likewise.
    <!-- ail -->

### **UC20** — Revise a stale generated document (A5.4, A7.2)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** load reports a generated document stale (UC1.14) and Load passes that on (UC4.6), or a customizer wants
  a generated document brought up to date after updating plugins.
- **Entry points:** Skill: the `reference` skill's Customize mode, which reads the recorded picks and request from
  the trace (UC2), runs the generator, shows the draft, and writes it once the customizer approves. Code:
  `reference customize <name>` with the same target; the command runs no model.
- **Inputs:** a name; the target that holds the stale document (`repo`, `local`, `user`, or a folder); its recorded picks
  and request.
- **Outcome:** the customizer revises without restating their request. The generator reads the resolved reference as
  UC18 does, with the recorded picks, and applies the recorded request to it. That input never includes the stale
  document itself (R84), so the request is not applied over its own earlier result. The draft replaces the stale
  document (UC18.2) and records the installed plugin versions, so load stops reporting it stale.
- **Success:** the revised document replaces the stale one, and load stops reporting it stale.
- **Extensions:**
  - **UC20.1** (assumed) The customizer declines the draft: nothing is written, and the document stays stale.
    <!-- ail -->
  - **UC20.2** (assumed) A recorded source is gone (its plugin was removed): the customizer is told before generating, and picks
    again (UC9) or goes on without it.
    <!-- ail -->
  - **UC20.3** (assumed) The customizer changes the request while revising: that is customizing again (UC18) with the new request.
    <!-- ail -->
  - **UC20.4** (assumed) A stale main document and stale project sections: the main document is revised first, then each project
    section, since each records the sources of the main document it was written against (K34).
    <!-- ail -->
  - **UC20.5** (assumed) No user is present: nothing is revised, and load keeps reporting it stale.
    <!-- ail -->
  - **UC20.6** (assumed) A non-Markdown document: regenerated whole, and its metadata file updated (UC13.7).
    <!-- ail -->
  - **UC20.7** (assumed) The command cannot run: nothing is written, and the skill says so (UC4.4).
    <!-- ail -->

### **UC9** — Pick what a name builds on (A5.3)

<!-- ail from: reference-customize -->

(derived)

- **Trigger:** a name is ambiguous, or a customizer wants to choose which plugins, or the default, a name builds on,
  in what order, and which of their sections.
- **Entry points:** Skill: Load mode asks (UC4.2), or Customize mode (UC18). Code: `reference customize <name>` with
  the picks, given as steps or as a file holding the whole `extends` list.
- **Inputs:** a bare name; one or more steps, bottom first, each a `<plugin>`, a `<plugin>/<name>` for another file of that plugin, or `default` (K15), optionally with the keys
  `merge`, `extends`, and `sections` (the top-level sections, by heading, that it contributes); the tier written to
  (`repo` by default, `local`, or `user`); the root.
- **Outcome:** `<name>.md` in that tier's folder holds an `extends` listing the steps, and a `declined` listing each
  plugin whose file of the name the stack leaves out, also when a step names another file of that plugin (K35). With no body, it is a selection (K16). The name then resolves through that stack (K14), as K23 says. A step with `sections` contributes only those
  sections, each with its operation; its other sections are not used. A selection is a contribution, so `list` marks
  it and the trace explains it.
- **Success:** the name resolves through the picked stack.
- **Extensions:**
  - **UC9.1** (assumed) A picked plugin is no longer installed: it is skipped with a warning (R55). When every step is gone, the
    selection counts as not written and the stack falls through; a name left ambiguous is asked again (UC4.2).
    <!-- ail -->
  - **UC9.3** (assumed) The `local`, `repo`, and `user` tiers pick differently: the highest one builds the stack and the `extends` of each below it is `not used` (R8, UC7.6).
    <!-- ail -->
  - **UC9.8** (assumed) The name is a family (K39), to pick for each of its interfaces at once: UC24.
    <!-- ail -->
  - **UC9.7** (assumed) A plugin installed after the picks holds the name: load warns (UC1.21). The customizer adds it to the
    picks, or writes the same picks again, which records it as declined; either stops the warning (R114).
    <!-- ail -->

### **UC11** — Remove a customization (A5.2)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a customizer wants a `repo`, `local`, `user`, or project-folder contribution gone, or an author wants
  one gone from their plugin's or skill's source.
- **Entry points:** Skill: the `reference` skill's Delete mode. Code: `reference delete <name>`.
- **Inputs:** a bare name; where it is deleted from (the `repo` tier by default, the `local` or `user` tier, a
  folder's project section, or a plugin's or skill's source folder); the root.
- **Outcome:** `delete` removes only that file, and reports what answers the name afterwards: its status, and the stack
  with what built it. The status can be `ambiguous`, with the options, when the file held the selection that ordered
  the plugins. A name left `missing` or `ambiguous` is an answer, not a failure (R43).
- **Success:** only that file is removed, and the user is told what answers the name afterwards.
- **Extensions:**
  - **UC11.1** (assumed) No contribution there: a no-op whose answer says nothing was there and what answers the name now.
    An installed plugin's, a managed, or an installed skill's contribution is never deleted.
    <!-- ail -->
  - **UC11.2** (assumed) A qualified name: refused as a usage error, naming the bare name to use.
    <!-- ail -->
  - **UC11.3** (assumed) A dry run prints the path and the answer afterwards, and deletes nothing.
    <!-- ail -->
  - **UC11.4** (assumed) The file also holds a selection (`extends`): both go, and the report says the selection went too and how to
    restore it.
    <!-- ail -->
  - **UC11.5** (assumed) A plugin's or skill's source folder: only that folder's file goes, and only when the folder is one the
    author owns in this repository.
    <!-- ail -->
  - **UC11.6** (assumed) A non-Markdown name: its file goes, with its metadata file (K31); a selection that is a metadata file alone
    goes by itself.
    <!-- ail -->

### **UC22** — Migrate legacy files (A5.5, A6.6)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** load or check warns `reference-legacy-format` or `reference-renamed` (UC1.22, UC19.9; [reference](../README.md) R219), or a customizer
  updates a plugin that moved to 2.0 or renamed its names. The customizer often does not know cyber-agentkit is there:
  it came as a dependency of the plugin they installed.
- **Entry points:** Skill: the `reference` skill's Migrate mode (UC23), the primary delivery. Code:
  `reference migrate [name...]`; `migrateReferences`.
- **Inputs:** optionally, names to limit the run to; the root; optionally a plugin's or a skill's source folder in the
  repository, in place of the tiers; whether to apply (`--write`).
- **Outcome:** the plan: one row per change, each with the file, its tier (and folder for a project section), the
  form, what it is now, and what it becomes. Without `--write`, nothing is written. With `--write`, each change is
  applied and the same plan is returned. A rewrite changes only the legacy form; the body and every other key stay as
  written. A file under an older name, from a plugin's rename table (K38) or an owner's `aliases` (K32), is renamed to
  the new name, a non-Markdown file with its metadata file. Afterwards, load raises no `reference-legacy-format` or
  `reference-renamed` ([reference](../README.md) R219) for a changed file. So a plugin moving to 2.0, or renaming a name, does not have to find and
  rewrite its customizers' files itself.
- **Success:** the plan lists each change and, with `--write`, each change is applied.
- **Extensions:**
  - **UC22.1** (assumed) Nothing to migrate: the empty answer, an explicit zero. It is not an error.
    <!-- ail -->
  - **UC22.2** (assumed) `overrides` beside an `extends`: dropped when `extends` names every plugin it names; otherwise the row is
    manual, with why, and the file is not changed.
    <!-- ail -->
  - **UC22.3** (assumed) A selection in a project folder: manual. The row gives the `reference customize <name> --extends <step>...`
    that records the pick for the whole repository; the file is left for the customizer to delete.
    <!-- ail -->
  - **UC22.4** (assumed) A legacy `merge` or `overrides` in a project section: removed, since a project section carries neither
    (K24).
    <!-- ail -->
  - **UC22.5** (assumed) A file under an older name whose new name already has a file in that folder, a reference in its folder form whose new name is a folder that holds files or is not a folder, or an older name that two sources rename differently: manual, and nothing is moved.
    <!-- ail -->
  - **UC22.6** (assumed) A `user` or `local` file: changed like the others with `--write`. No git history restores it, so its rows say so.
    <!-- ail -->
  - **UC22.7** (assumed) A skill's source folder: a default in the old layout is renamed only for a name given, since the folder's
    other files may be the skill's own documents, not defaults.
    <!-- ail -->
  - **UC22.8** (assumed) A plugin's or a skill's source folder that does not qualify, or lies outside the repository (an installed
    copy): refused, and nothing is written (R123).
    <!-- ail -->
  - **UC22.9** (assumed) A qualified-name override for a plugin the plugin tier does not hold, beside a file that already answers
    the name, or in a project folder (which carries no `extends`, K24): manual. The row says what it would extend, and
    for a project folder gives the `reference customize <name> --extends <plugin>` that picks it for the repository.
    <!-- ail -->
  - **UC22.10** (assumed) A `repo`, `local`, or `user` file whose `extends` names a plugin for a name that moved to another plugin (UC19.11): each such step is rewritten to the new owner, shown as a rename row. A name that moved under another name is manual.
    <!-- ail -->

### **UC23** — Migrate from the skill (A5.5)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a load reports `reference-legacy-format` or `reference-renamed` ([reference](../README.md) R219), or the user asks to migrate their
  reference files.
- **Entry points:** Skill: the `reference` skill's Migrate mode, reached as `/cyber-agentkit:reference migrate` in
  Claude Code. This use case is behavior of the skill's instructions.
- **Inputs:** the request; the plan `migrate` returns.
- **Outcome:** the user sees every change, with the `user` and `local` tiers' rows called out, and the skill applies them only once
  the user approves, then checks the names again.
- **Success:** the changes the user approves are applied, and the names are checked again.
- **Extensions:**
  - **UC23.1** (assumed) The user declines: nothing is written.
    <!-- ail -->
  - **UC23.2** (assumed) No user is present: nothing is written, and the plan is reported.
    <!-- ail -->
  - **UC23.3** (assumed) A manual row: the skill shows why, and for a project-folder selection offers the `customize` it gives.
    <!-- ail -->

## Criteria

Edge IDs are in [graph.md](./graph.md).

**Writing (UC5, UC9, UC11, UC20, UC18)**

- **R60** (derived) `create` never overwrites a file with a body, nor a file that answers the name in another form. On a
  file holding only a selection, it adds the body and keeps the `extends`.
  <!-- ail from: UC5 -->
- **R309** (derived) `create` refuses, and writes nothing, for a plugin's file or a skill's default that extends another plugin with `merge: replace`, since it would drop what it builds on.
  <!-- ail from: UC5.12 -->
- **R26** (derived) `create` and `customize` write the file even when a `replace` or `remove` above would hide it,
  because the hiding contribution may change later. They warn, naming the hiding contribution. The trace shows the file
  is not applied (R9), and `where` marks it hidden.
  <!-- ail from: UC5, UC18 -->
- **R225** (derived) `create` and `customize` refuse a folder given with `--in` whose project section load would never read, and write nothing: one in a repository of its own, or a link that leads out of the root. A link is judged by where it leads. `delete` still takes a folder that is a repository of its own, so a file left there can be removed; a link out of the repository refuses it (R226). (UC5, UC11, UC18)
  <!-- ail sdd.decided-by: cyber-agentkit#779 -->
- **R114** (derived) Writing picks records as `declined` every plugin whose file of the name the stack those picks build leaves out, also when a step names another file of that plugin (K35), and replaces any earlier `declined`. Removing the picks removes it too. (UC9, UC18)
  <!-- ail from: UC9, UC18 -->
- **R83** (derived) picks on a target holding a body keep the body; when that body records a request, the output suggests
  customizing again with it.
  <!-- ail from: UC18 -->
- **R308** (derived) `customize` with a request refuses, and writes nothing, when the target holds a body that records no request. A body that records one is replaced.
  <!-- ail from: UC18.2 -->
- **R310** (derived) A step that gives `sections` contributes those top-level sections alone, each with the operation the step gives it. One its file does not hold is skipped, with a warning.
  <!-- ail from: UC9 -->
- **R84** (derived) the generator's input never includes the target file itself, managed text, the tier above the target, or, for a target others read, personal text. A `local` target's input holds the `repo` and `user` text below it, since its file is personal; no other target's holds `local` text. A managed contribution's `extends` still builds the stack, being structure. For a folder target, it holds the main document, the sections of the folders above, and the package plugins' sections for that folder (K36), whose plugins it records as sources. For a `user` target the stack holds only the harness's enabled plugins (R13), so a `user` document means the same in every repository. `customize` can print this input without writing. With an interface named, the input is the interface's stub, followed by the name's current resolved reference when it is found. `load` offers no way to leave tiers out.
  <!-- ail from: UC20, UC18 -->
- **R109** (derived) picks under a managed contribution whose `extends` builds the stack (R8) are written, since the file
  is the customizer's, with a warning that names that managed contribution (R53).
  <!-- ail from: UC18 -->
- **R85** (derived) Customize mode shows the draft and writes only once the customizer approves; with no user present,
  it writes nothing. The written body holds no managed contribution's text. Revising (UC20), it tells the customizer of
  a recorded source that is gone before generating, and revises the main document before its project sections.
  <!-- ail from: UC20, UC18 -->
- **R107** (derived) Create mode shows the user where each section came from and offers the full document.
  <!-- ail from: UC5 -->
- **R30** (derived) `delete` removes only the file at the place chosen, with its metadata file for a non-Markdown name
  (R95), never a managed contribution or an installed copy, and reports the status and stack afterwards; when the file
  held a selection, the report says so. A name left `missing` or `ambiguous` is reported, not a failure. With no
  file there, it is a no-op saying nothing was there and what answers the name now.
  <!-- ail from: UC11 -->
- **R311** (derived) `delete` of a qualified name is refused as a usage error that gives the bare name.
  <!-- ail from: UC11.2 -->
- **R312** (derived) `delete` in a dry run gives the path and what would answer the name afterwards, and deletes nothing.
  <!-- ail from: UC11.3 -->
- **R111** (derived) an implementation of an interface can be written by request for a name nothing implements, or for
  one already found, whose stack the whole document then replaces. The name must fall under the interface's namespace.
  The written document is whole and records the interface and its version. A `missing` name under a found interface's
  namespace is not customized without naming the interface. Naming the interface with a project folder writes a project
  section instead (UC18.14).
  <!-- ail from: UC18 -->

**Migrating (UC22, UC23)**

- **R121** (derived) `migrate` without `--write` writes nothing and returns the plan, one row per change, each with its
  path, tier, folder for a project section, form, from, and to, or `manual` with why in place of to. With `--write`,
  it applies every row that is not manual, and returns the same plan.
  <!-- ail from: UC22 -->
- **R122** (derived) Each legacy form becomes its 2.0 form (K37): `merge: merge-sections` is removed, `merge: first-wins`
  becomes `merge: replace`, `overrides` becomes `extends` (R313 says when it does not), a
  default's `references/<name>.md` becomes `<name>.default.md`, and a qualified-name override moves out of its
  subfolder to `<name>.md` with `extends: [<plugin>]`. In a project section, a legacy `merge` and `overrides` are
  removed. The body and every other key are kept as written.
  <!-- ail from: UC22 -->
- **R313** (derived) An `overrides` beside an `extends` that already names every plugin it names is removed. One that names a plugin the `extends` leaves out, or that holds a `<plugin>/<name>` entry, which `extends` now reads as another reference, is a manual row, and the file is not changed.
  <!-- ail from: UC22.2 -->
- **R314** (derived) A selection in a project folder is a manual row that gives the `customize` command recording the same pick for the repository.
  <!-- ail from: UC22.3 -->
- **R315** (derived) A qualified-name override is a manual row when its plugin is not installed, when its file writes its own `extends`, when a file already answers the name in that folder, or in a project folder. The row says what stands in the way, and for a project folder gives the `customize` command that picks the plugin.
  <!-- ail from: UC22.9 -->
- **R123** (derived) By default `migrate` reads the `repo`, `user`, and `local` tiers, and every project section below the root in a folder git does not ignore. Given a plugin's or a skill's source folder (`--plugin`, `--default`), it reads only that folder's `references/`, which must qualify: a plugin's folder holds a plugin manifest, a skill's holds a `SKILL.md`, and either lies in the repository. It never reads to change a managed folder, an installed plugin, or an installed skill.
  <!-- ail from: UC22 -->
- **R124** (derived) A `repo`, `local`, `user`, or project-section file filed under an older name, from a rename table (K38) of a plugin the plugin tier holds or from an owner's `aliases` (K32), is renamed to the new name, with its metadata file. When the new name already has a file in that folder, or two sources give different new names, the row is manual. When the file is in its folder form and the new name is a folder that holds anything, or is not a folder, the rename is a manual row saying which, every file of the old name keeps its name, and the other rows still apply; an empty folder of the new name is replaced.
  <!-- ail from: UC22 -->
- **R155** (derived) In a `repo`, `local`, or `user` file, each `extends` step that names a plugin for a name that moved from it (R154), the file's own name for a bare step or the step's `<plugin>/<name>`, is rewritten to the new owner: the new plugin, or `default` for a default, for a bare step; the new pin for a `<plugin>/<name>` step. The row is a rename row from the old steps to the new. When the name moved under another name, the row is manual and the file is not changed. While the old plugin still holds the name, nothing is planned.
  <!-- ail from: UC22 -->
- **R125** (derived) Names given limit the run to the files of those names, a file under an older name of one included. A
  default in the old layout is recognized only for a name given with `--default`.
  <!-- ail from: UC22 -->
- **R126** (derived) After `migrate --write`, `load` of each changed name raises no `reference-legacy-format`, and no
  `reference-renamed` ([reference](../README.md) R219) for a renamed file.
  <!-- ail from: UC22 -->
- **R127** (derived) Migrate mode shows the plan, calls out each `user` or `local` row as having no git history, and runs `migrate --write` only once the user approves; with no user present, it writes nothing.
  <!-- ail from: UC23 -->
- **R226** (derived) `create`, `customize`, `delete`, and `defaults` change nothing when links keep a change off any file of it, a dry run included: a file of the repository, a project section or a source folder included, whose links lead out of the repository or into a `.git` or `node_modules` folder, loop, or name nothing. The repository is the nearest folder at or above the root, its own links followed, that holds `.git`; with none, the workspace root at or above it, or else the root, as [asset](../../asset/README.md) K11 says. R225's root is narrower: a link may leave the root and stay in the repository. Links that stay inside are followed. `delete` removes a link, not the file it leads to. `defaults --check` only compares, and refuses nothing for a link. A `local` file's links may lead nowhere outside that tier's one folder, which is the only part of the git folder these commands change, and no file of another tier may be led there. The person's own other files, the `user` tier and the `repo` tier when the home folder is the project folder, are followed wherever linked; only a loop or a link to nothing refuses them. (UC5, UC11, UC18)
  <!-- ail from: UC5, UC11, UC18 -->
- **R227** (derived) `migrate` judges every file of its plan before it writes any. A change that links keep off its file (R226) is a manual row, saying so, and the other rows still apply. The files of one name are renamed together or not at all: one of them linked off, or being a link to a file the plan moves, keeps the whole name, whose files still take their other changes; a write through such a link is a manual row. When a name's files are left, the new name stays free for another file. Folders that lead to one place are read once, and a repository folder that only links to the `user` or the `local` tier's folder is read as that tier's. (UC22)
  <!-- ail from: UC22 -->
- **R228** (derived) `defaults` writes no copy when a link sitting in a repository leads its folder out of that repository, or into a `.git` or `node_modules` folder; a link outside any repository, or one whose repository is the home folder itself, is the person's own and is followed. With no `.git` above it, a folder whose real location is below a plugin root is bounded as R226 says, starting from that plugin root. ([consume](../consume/README.md) UC25)
  <!-- ail from: consume#UC25 -->

## Open questions

None.
