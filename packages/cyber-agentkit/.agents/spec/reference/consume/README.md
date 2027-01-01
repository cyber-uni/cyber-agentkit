---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.reference-skill: ../../../../skills/reference/SKILL.md
---

# reference/consume — a skill loads the references it names, and carries on when one is not answered

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

## Use Cases

### **UC4** — Act on what a load reports (A1.2, A7.1, A7.2)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a name comes back with a status other than `found` or with a warning, or the command does not run.
- **Entry points:** Skill: the `reference` skill's Load mode. This use case is behavior of the skill's instructions.
- **Inputs:** each name's status and warnings, or that the command did not run.
- **Outcome:** the consumer takes the step the reason calls for and carries on; the agent user is told what the agent
  runs without, and what to revise.
- **Success:** the consumer takes the step the reason calls for and carries on.
- **Extensions:**
  - **UC4.1** (assumed) `missing`: the consumer carries on without it, and the user is told the name was not loaded. No substitute
    is searched for, and the skill does not read its own default instead: the command already included it. When a
    `remove` turned the name off, nothing is said; the trace explains it.
    <!-- ail -->
  - **UC4.2** (assumed) `ambiguous`: with a user present, the options are listed (each `<plugin>/<name>`, and the skill's default
    if it has one), the user picks one even when only one is left, and says whether the pick is for the repository
    (the default), for themselves everywhere, or for themselves in this repository alone. The pick is recorded as a customization (UC9) at that
    scope, and the name loads from it. With no user, the consumer carries on without it, and the user is told to settle
    it.
    <!-- ail -->
  - **UC4.3** (assumed) `invalid`: the consumer carries on without it, and the user is told the skill's load line names something
    that is not a reference name, a fault to report to the skill's author.
    <!-- ail -->
  - **UC4.4** (assumed) The command does not run: each name is read from the skill's own default, as R21 says, and the
    user is told that no customization applied, managed contributions and project sections included, and why the
    command did not run. A name with no default contribution is not loaded.
    <!-- ail -->
  - **UC4.5** (assumed) Every name is `found` with no warning: nothing is said.
    <!-- ail -->
  - **UC4.6** (assumed) A generated document is stale (UC1.14): the reference is used as loaded, and the user is told which
    plugins changed and that Customize mode revises it from its recorded request (UC20).
    <!-- ail -->
  - **UC4.7** (assumed) Any other warning: the reference is used as loaded, and the user is told the warning, one line each.
    <!-- ail -->
  - **UC4.8** (assumed) A legacy form or a renamed name (`reference-legacy-format`, `reference-renamed`; [reference](../README.md) R219): the reference is used as
    loaded, and the user is told that Migrate mode brings the files up to date (UC23).
    <!-- ail -->

### **UC12** — Wire a skill to load references (A6.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a skill author wants a skill to load references by name, with defaults others can customize.
- **Entry points:** Skill: the `reference` skill's Wire a skill mode, which gives the load line: "Load `<name>` and
  `<name>` with the `reference` skill of `cyber-agentkit`." Code: none directly; Load runs `load` for the
  names with the skill's folder as the default (UC1).
- **Inputs:** the names; the harness the skill is written for, if only one; the defaults the author ships.
- **Outcome:** the skill carries one load line naming the references and the `reference` skill with its package, in
  words every harness reads. The author ships each default inside the skill. When the skill
  runs, Load resolves the names with the skill's folder as the `default` tier (UC1), acts on what the load reports
  (UC4), and follows the result in order of precedence (UC17); a customizer finds the defaults with `list` (UC3) and
  customizes them (UC18), and a plugin author implements or extends them (UC15, UC7).
- **Success:** the skill carries one load line naming its references and the `reference` skill with its package.
- **Extensions:**
  - **UC12.1** (assumed) A skill written for one harness: the line may add that harness's typed form of the skill
    (`.research/harness-detection` R4). A harness with no typed form recorded gets the words only.
    <!-- ail -->
  - **UC12.2** (assumed) The skill uses an interface: the line names the interface ("Load the implementations of the `<id>` interface ..."); Load lists the implementations (UC6), and the skill loads each by its `pin`: a plugin's qualified name, or a `repo`, `local`, or `user` implementation's bare name.
    <!-- ail -->
  - **UC12.3** (assumed) The agent cannot tell the caller's folder: the names resolve without the `default` tier, and the user is
    told.
    <!-- ail -->
  - **UC12.4** (assumed) The `reference` skill is not installed: the line names the package, so the agent tells the user what to
    install.
    <!-- ail -->
  - **UC12.5** (assumed) A skill ships its copy in the old layout: it is not read as a default. A name no other contribution holds
    is then `missing`, and UC4.1 tells the user.
    <!-- ail -->

### **UC17** — Follow the reference in order of precedence (A1.3)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** an agent works from a resolved reference while it also holds instructions the command cannot load:
  company or team instructions a harness delivers (N13), or a single feature's own document that the consuming skill
  points it at (N7).
- **Entry points:** Skill: the `reference` skill's Load mode, which states the order along with the loaded references.
  This use case is behavior of the skill's instructions.
- **Inputs:** the resolved reference; the other instructions in the agent's context; the folder the work is in.
- **Outcome:** where instructions conflict, the agent follows them highest first: company and team instructions, then
  the feature's own document, then the resolved reference. Within the resolved reference, the project section for the
  folder the work is in ranks over the main document. A managed contribution needs no ranking: load already applied it
  over both (K27). The agent follows a project section whenever its work is in that folder.
- **Success:** where instructions conflict, the agent follows them in the order of precedence.
- **Extensions:**
  - **UC17.1** (assumed) Nothing else applies: the resolved reference is followed as loaded.
    <!-- ail -->
  - **UC17.2** (assumed) The work moves into a folder with a project section partway through the task: the agent follows that
    section from then on, without loading again, and stops when the work leaves the folder.
    <!-- ail -->
  - **UC17.3** (assumed) Nested folders both hold a section, and the work is in the inner one: the agent follows both, and the inner
    one wins where they conflict.
    <!-- ail -->
  - **UC17.5** (assumed) The command did not run (UC4.4): the default is followed in the same order.
    <!-- ail -->

### **UC25** — Keep a skill's bundled default copies in step with its plugin (A6.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a skill ships its own copy of each plugin reference it loads, since an installed skill gets only its
  own folder, and the plugin's canonical reference has changed, or a load line has been added or dropped. A release or
  a verify step checks that the copies still match.
- **Entry points:** Code: `reference defaults <folder>`, given the skill's folder, with `--check` to write nothing and fail when a copy is out of
  date, and `--plugin <folder>` when the skill has no plugin above it. The skill itself never runs the command (UC12).
- **Inputs:** a folder, such as a skill's; never a skill name, which the `skill` skill resolves first (UC28); the plugin's folder, found as the nearest folder above the skill with a
  plugin manifest unless given; whether to check only.
- **Outcome:** each name the skill loads that its plugin ships a canonical reference for has a copy at
  `references/<name>.default.md`, which is the canonical reference with `default` taken out of `extends`. The report
  lists each copy with its state: `current`, `missing`, `stale`, `misnamed`, `orphan`, or `unbundled`. Without
  `--check`, the command writes the missing and stale copies. It never deletes an orphan copy and never renames a
  misnamed one: those are the author's decision. With `--check`, any copy not `current` or `unbundled` is a failure.
- **Success:** every copy the report lists is `current` or `unbundled`, or the report shows which are not.
- **Extensions:**
  - **UC25.1** (assumed) No plugin manifest above the skill and no `--plugin`: refused, and nothing is written.
    <!-- ail -->
  - **UC25.2** (assumed) A loaded name the plugin does not ship a canonical reference for: `unbundled`, reported, not a failure.
    <!-- ail -->
  - **UC25.3** (assumed) A copy held under `<name>.md` instead of `<name>.default.md`: `misnamed`, which fails `--check`. Nothing is
    renamed.
    <!-- ail -->
  - **UC25.4** (assumed) A `<name>.default.md` for a name the skill no longer loads: `orphan`, which fails `--check`. Nothing is
    deleted.
    <!-- ail -->
  - **UC25.5** (assumed) An interface the skill loads (`implementations of the <id> interface`): its copy is the plugin's
    `<id>.interface.md`, written as `references/<id>.interface.default.md`, the default rule (K13) applied to the name
    `<id>.interface`, with no exception. It is listed under the name `<id>.interface`. A copy held as
    `references/<id>.interface.md`, as repobuddy writes one today, is `misnamed` and fails `--check`. A skill default
    of an interface answers only when no other tier holds the interface (R14).
    <!-- ail -->

### **UC28** — Advise on what a text hard-codes, and list what it loads (A6.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** an author wants to know what a text an agent reads (a skill folder, an `AGENTS.md`, an agent
  definition, a command file) hard-codes that another team would choose differently, or which references it loads and
  who answers each.
- **Entry points:** Code: `reference advise <paths...>` for the leads, `reference uses <paths...>` for the loads. Skill:
  the `reference` skill's Advise mode; the `skill` skill's check of SHP-5 and SHP-6, which finds a named skill's
  folder with `skill where <name>` and passes that folder.
- **Inputs:** files or folders. No `reference` command looks a skill up by name or reads front matter as a skill's: a
  skill depends on references, never the reverse.
- **Outcome:** `advise` reports pattern leads (hosts, tools, paths, URLs, step lists, templates) with their lines; each
  is a suggestion for the author to judge, never a pass or fail. `uses` reports each name the text loads, whether a
  bundled default ships beside it, and which tier answers it here, and the interfaces whose implementations it loads.
  Neither writes anything.
- **Success:** the author gets the pattern leads and the names the text loads, and nothing is written.
- **Extensions:**
  - **UC28.1** (assumed) A path where nothing is: a usage error, and nothing is read.
    <!-- ail -->
  - **UC28.2** (assumed) `reference audit`, the command these replace, stays for one minor release: it runs both and says which
    commands replace it.
    <!-- ail -->

## Criteria

Edge IDs are in [graph.md](./graph.md).

Every criterion of UC4, UC12, and UC17, like R85 and R107 in [write](../write/README.md), is behavior of the skill's text.
It is checked by confirming that the text holds the instruction, not by what an agent does.

**Fallback (UC4)**

- **R21** (derived) The skill reads its own default of a name only when the command did not run, never for a name the
  command reported, whatever its status.
  <!-- ail from: UC4 -->
- **R59** (derived) With a user present, an `ambiguous` name lists every option, the skill's default included, even when
  one is left; the pick is recorded at the scope the user chose, the repository unless they say otherwise, and the name
  loads from it. With no user, it is not loaded, and the user is told to settle it.
  <!-- ail from: UC4 -->
- **R22** (derived) Every name read from a fallback, and every name not loaded, is reported to the user with the reason,
  except a name a `remove` turned off; nothing is reported when every name came
  from the command.
  <!-- ail from: UC4 -->
- **R23** (derived) An `invalid` name's path is never read.
  <!-- ail from: UC4 -->
- **R88** (derived) Every warning a load returns is passed on to the user, one line each. A stale warning
  also names the plugins that changed and says Customize mode revises the document from its recorded request. A
  `reference-legacy-format` or `reference-renamed` warning ([reference](../README.md) R219) also says Migrate mode updates the file.
  <!-- ail from: UC4 -->

**Load (UC12, UC17)**

- **R89** (derived) The load line names the references and "the `reference` skill of `cyber-agentkit`", or, for an interface, "the implementations of the `<id>` interface"; for a skill written for one harness, it may add that harness's typed form of the skill. When the agent cannot tell the caller's folder, Load runs without the skill's default and tells the user.
  <!-- ail from: UC12 -->
- **R90** (derived) With the loaded references, Load states the order to follow where instructions conflict: company and
  team instructions, then a single feature's own document, then the resolved reference, or the default read by fallback
  (UC4.4); within it, the project section for the folder the work is in over the main document, an inner folder's
  over an outer one's, and in one folder its own section over a package plugin's (K36).
  <!-- ail from: UC17 -->
- **R91** (derived) Load tells the agent to follow a project section whenever its work is in that folder, from the moment
  the work moves there, without loading again.
  <!-- ail from: UC17 -->

**Bundled copies (UC25)**

- **R321** (derived) `defaults` gives each name a folder's text loads one state: `current`, `missing`, `stale`, `misnamed`, or `unbundled`, and each copy of a name it no longer loads `orphan`. A copy is `current` when it holds the plugin's canonical reference with `default` taken out of its `extends` and the notice that names it a default, or, for a non-Markdown one, the same text.
  <!-- ail from: UC25, UC25.2, UC25.3, UC25.4, UC25.5 -->
- **R322** (derived) Without `--check`, `defaults` writes the missing and stale copies. It deletes and renames none.
  <!-- ail from: UC25, UC25.3, UC25.4 -->
- **R323** (derived) With `--check`, `defaults` writes nothing, and fails when a copy is neither `current` nor `unbundled`.
  <!-- ail from: UC25 -->
- **R324** (derived) `defaults` for a folder with no plugin manifest at or above it, and no plugin folder given, is refused, and nothing is written.
  <!-- ail from: UC25.1 -->

**Advice (UC28)**

- **R325** (derived) `advise` gives each lead with its line, as a suggestion: no lead makes it fail.
  <!-- ail from: UC28 -->
- **R326** (derived) `uses` gives each name a text loads, whether a bundled default ships beside it, and which tier answers it here, and each interface whose implementations it loads.
  <!-- ail from: UC28 -->
- **R327** (derived) `advise` and `uses` given a path where nothing is end in an error, and read nothing.
  <!-- ail from: UC28.1 -->

## Open questions

None.
