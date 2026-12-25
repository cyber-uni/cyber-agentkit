---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.resolve: resolve/README.md
  ail.imports.interfaces: interfaces/README.md
  ail.imports.instruction-model: ../instruction-model/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.references-reference: ../../../src/references/reference.command.ts
---

# reference — an agent gets the instructions that apply wherever it works, however many places customize them

The work to make the code meet this spec and its child specs is tracked in #130; its test cases hold the functional detail.

## What

A skill often needs instructions it does not carry itself: how this repository tracks issues, which house style to
follow, which criteria a spec must meet. Many parties want a say in them: the plugin that ships the skill, other
plugins, a company's admin, the user in every repository, the repository, each project in a monorepo, and a single
feature. Without this capability, each of them costs the agent something. Instructions inlined in the skill load on
every run, and no one can change them without forking the plugin. A plugin that supplies its own version, such as one
for another issue tracker, cannot tell whether it covers everything the skill expects. Customizations stacked on one
another hand the agent text they meant to drop, or two texts that disagree, and leave it to reconcile them while it
works. A project's customization is missed when the agent's work moves into that project's folder partway through a
task. A customization goes quietly out of date when the plugin under it updates. And an admin's instructions for every
repository on the machine reach a skill only if something reads them for it.

This capability lets a skill ask for instructions by name and get one concise document, with the additions that apply
around it. The skill's author ships a version of their own, and can publish what any version must contain. Another
plugin can ship a version of its own that meets those requirements, or build on an existing version by replacing or
adding to some of its sections. Either takes effect as soon as the plugin is installed, unless a customizer has already
chosen what the name builds on; then it waits until they add it, and each load says so until they add it or leave it
out. Where several versions could answer, the customizer
picks one. A customizer then states, in their own words, what to change, either for the repository or for themselves in
every repository, and an agent writes the finished document from the chosen versions and those changes, recording what
it was built from. When a skill asks for the name, it gets one main document: what the plugins ship, with the user's own
changes applied over it and the repository's over those. An admin's instructions on the machine apply over it, changing,
adding to, or replacing its sections the way a plugin does. Each project folder adds only what differs there, marked
with the folder it applies to, so the agent follows the right additions wherever its work goes. When a plugin a document
was built from changes, the agent is told to revise the document.

Some instructions cannot be read in advance: those a harness delivers from a company or team server, and a single
feature's own. The agent combines them with the document while it works, following a stated order of precedence.
A skill that works on one artifact, such as one feature's spec, can name it when it loads: the artifact adds what
applies to it alone, and sets a section aside only by a waiver that states a reason and an expiry, which the agent and
the trace both see.
Customizations come from people who never coordinate, so a fault in one never stops the rest: each name is answered with
what can be found, and every fault is reported as a warning.

## Key terms

Shared terms: [glossary](../glossary.md).

- **K1** (assumed) **tier**: where a contribution for a name comes from: `managed`, `artifact`, `local`, `repo`, `project`, `user`, `plugin`, or `default`. `plugin` and `default` build the stack (K14). `user` applies over the stack, `repo` over that, and `local` over that (K23). `managed` applies over the main document, each project section, and the artifact contribution (K27); `project` adds sections after the main document (K24), and `artifact` adds after those (K47). A write goes to `repo`, which reaches everyone working in the repository, to `local`, which reaches only you, in this repository, or to `user`, which reaches only you, in every repository.
  <!-- ail -->
- **K2** (assumed) **layer**: one folder read for a name: one per plugin for `plugin`, the calling skill's folder for `default`, `~/.agents/references/` for `user`, `.agents/references/` at the root for `repo`, `cyber-agentkit/references/` in the git folder every worktree of the clone shares for `local`, each `.agents/references/` below the root and each package plugin's (K36) for `project`, the artifact a load names for `artifact`, and, for `managed`, the one beside the managed settings of the harness that detection names as running. Other harnesses' managed folders are never read, and none is read when detection names more than one harness.
  <!-- ail -->
- **K4** (assumed) **qualified name**: `<plugin>/<name>`: that plugin's implementation of a name, with the stack it builds on.
  <!-- ail -->
- **K5** (assumed) **merge operation**: how a contribution applies over what is below it, in the order K23 gives; a managed one applies over the main document and over each project section (K27). `replace` puts mine in place of everything below. `patch` (the default) keeps what is below and puts my text in place of the text it matches by heading path, keeping the subsections of a matched section that my text does not match. `combine` keeps what is below and adds my text after the text it matches. `remove` drops what is below. The same four apply to a whole contribution (frontmatter `merge`), to a step, and to one section (a `<!-- merge: ... -->` marker). A heading path is read from each document's own top heading level, so `# Review` and `## Review` match. A `remove` in `repo`, `local`, or `user` turns the main document off when no contribution above it has a body; project sections still answer.
  <!-- ail -->
- **K6** (assumed) **status of a name**: `found`, `missing`, `ambiguous`, or `invalid`. A name is `ambiguous` when its plugins cannot
  be put in one order and no selection settles it, when two plugins hold an interface document of it or the same
  key of a `many` interface, or when two names list it as an alias.
  <!-- ail -->
- **K7** (assumed) **outcome of a layer** (in the trace): `used`, `shadowed`, `ambiguous`, `missing`, `stale` (K26), or `not read` or
  `not used` with a reason. A layer is `shadowed` when a `replace` or `remove` above it drops it.
  <!-- ail -->
- **K8** (assumed) **interface**: a contract declared in a `<id>.interface` reference. It lists the sections an implementation holds,
  in order, which of them are required, and what each holds. An **implementation** declares `implements:
  <id>@<version>`.
  <!-- ail -->
- **K9** (assumed) **consumer**: a plugin or skill that loads references through this capability, by skill, command, or library.
  <!-- ail -->
- **K10** (assumed) **contribution**: a reference file for a name, in one layer. A name may have several.
  <!-- ail -->
- **K13** (assumed) **default**: a skill's own contribution of a name it owns, `references/<name>.default.md` in the skill's folder.
  It is the lowest step of the stack unless its own `extends` or a written `extends` places it.
  A name ending `.default` is reserved for it. A skill's default of an interface answers only when no plugin and no
  other tier holds the interface (R14).
  <!-- ail -->
- **K14** (assumed) **stack**: the plugin and default contributions of a name, applied bottom first, each with its merge operation.
  Frontmatter `extends` lists it.
  <!-- ail -->
- **K15** (assumed) **step**: one entry of `extends`: a plugin or `default`, optionally with the keys (`merge`, `extends`) to use for
  that contribution in place of its own.
  <!-- ail -->
- **K16** (assumed) **selection**: a `repo`, `local`, or `user` contribution with `extends` and no body. It records the customizer's pick of the stack, with the plugins it left out (K35), and changes nothing else.
  <!-- ail -->
- **K17** (assumed) **above and below**: the order the stack applies in, bottom first: its plugins and `default` in `extends` order,
  the first listed lowest; with no written `extends`, `default` lowest unless its own `extends` places it, as a plugin's
  own `extends` places that plugin. Each contribution applies over the result of everything below it, so a higher one
  wins where they conflict. Lower and higher mean below and above. The `managed` and `project` tiers are not in the
  stack: `managed` applies over the main document and each project section (K27), and project sections are delivered
  after it (K24).
  <!-- ail -->
- **K18** (assumed) **root**: the repository root, found from the working folder. Its `.agents/references/` holds the `repo` tier, and
  every `.agents/references/` below it holds a project section.
  <!-- ail -->
- **K33** (assumed) **generated document**: a contribution a generator writes from the customizer's request, never from its own earlier text: a `repo`, `local`, or `user` contribution written from the stack, as a delta by default or a whole document with `merge: replace` (from the interface's stub, for a name only an interface defines or one already found), or a project section, written from the main document and the project sections of the folders above its own. Its frontmatter keeps the selection it was built on (`extends` and `declined`), each source with its plugin's version, and the request. A project section records `sources` and `request` only, with no `extends` (K24). A whole document from the interface's stub records `implements` and the request, and no `sources`.
  <!-- ail -->
- **K34** (assumed) **source**: a contribution a generated document is built from: each step of its stack. A project section records
  the sources of the main document it was written against. A `default` source records its skill's plugin and version
  when the skill ships in a plugin; a standalone skill's default records no version and is never stale. A `user`
  document's sources are only the harness's enabled plugins.
  <!-- ail -->
- **K35** (assumed) **declined**: the plugins that held a name when a customizer wrote its `extends` and that the stack it builds
  leaves out, recorded in frontmatter `declined` beside that `extends`. It records that the customizer decided about
  each one, so load tells a plugin left out on purpose from one installed after the pick.
  <!-- ail -->
- **K22** (assumed) **request**: what the customizer asked to change in the prose, in their own words. Choices of plugins, their
  order, and their sections are metadata (`extends`), not part of the request.
  <!-- ail -->
- **K23** (assumed) **main document**: what the tiers compose for a name: the stack; over it, the `user` contribution; over that, the `repo` one; over that, the `local` one; each with its merge operation. The managed contribution is not part of it: it applies over the main document and over each project section (K27). A selection changes the stack and adds nothing. Its front matter is composed as K49 says.
  <!-- ail -->
- **K24** (assumed) **project section**: a `.agents/references/<name>.md` or `<name>/README.md` below the root, or a package plugin's
  contribution of the name for its package's folder (K36), which states only what differs in that folder. It follows the main document in the resolved reference, wrapped with that folder (R44). It
  carries no `merge`, `extends`, `implements`, or `aliases`: no command writes them on one, and load ignores them with
  a warning.
  <!-- ail -->
- **K26** (assumed) **stale**: said of a generated `repo`, `local`, or `user` document, or a project section, when a source's recorded plugin version differs from the installed one, or a recorded source is gone. Load still uses it, and suggests revising it. A plugin's or a default's own file is compared only by `check`.
  <!-- ail -->
- **K27** (assumed) **managed contribution**: the file answering the name in `references/` of the current harness's managed
  folder, placed there by an admin. It applies at load over the main document, each project section, and the artifact
  contribution, with its merge operation (K5), so it ranks above every other tier. Its text reaches the agent only
  through load: no written contribution holds it, generated or not.
  <!-- ail -->
- **K28** (assumed) **resolved reference**: what load returns for a name: the main document, followed by its project sections and
  then the artifact contribution, with the managed contribution applied over each (K27). A section's id comment, where a
  contribution wrote one, is part of it (annotations R171); no contribution's front matter is.
  <!-- ail -->
- **K49** (assumed) **composed front matter**: the front matter of a name's main document (K23), composed from its contributions bottom first in the order K23 gives, with the seven record keys of instruction-model K11 left out; its `metadata` merges by key (resolve R174). `skill test` reads a reference's opt-in from it (skill-design/test R235, R237, instruction-model R33). What `reference load --metadata` prints beside the content is that front matter with `aliases` and `declined` kept when present: it leaves out only `merge`, `extends`, `sources`, `request`, and `notice`, so its output is unchanged.
  <!-- ail sdd.why: commit 16625887e reads the opt-in with all seven record keys left out, while `reference load --metadata` leaves out five, so R237 of skill-design/test read untrue of the printed form; sdd.decided-by: cyber-agentkit#661 -->
- **K46** (assumed) **artifact**: the one file a skill works on, such as one feature's spec, that a load names by its path. It is a
  Markdown file inside the root, and it is read only for its contributions.
  <!-- ail -->
- **K47** (assumed) **artifact contribution**: the artifact's entry for a name: text it adds to the reference, and waivers. It follows
  the project sections in the resolved reference. Its text adds; it drops or replaces nothing below it.
  <!-- ail -->
- **K48** (assumed) **waiver**: an artifact's statement that one section of a reference, by heading path, does not apply to it, with a
  reason and an expiry date. Until the expiry, the section's text gives way to a note saying so.
  <!-- ail -->
- **K36** (assumed) **package plugin**: a plugin that a `package.json` below the root declares and the plugin tier does not hold (R13).
  It never joins the stack: its contribution of a name reaches only that package's folder, as a project section
  (R115), so the main document is the same from every working folder.
  <!-- ail -->
- **K32** (assumed) **alias**: an older name a plugin's or a default's contribution of a name lists in `aliases`, so load lines and
  customizations written for the older name still reach it after a rename. An interface document lists the older ids of
  its interface, which are also older names of the document (R128).
  <!-- ail -->
- **K37** (assumed) **legacy form**: a form of a contribution that version 1 wrote and 2.0 retired, each with the 2.0 form that says
  the same: `merge: merge-sections` (now `patch`, the default, so no `merge`); `merge: first-wins` (now `replace`);
  `overrides: [<plugin>...]`, the plugins a copy sat above, an entry possibly qualified as `<plugin>/<name>` (now
  `extends`); a skill's default at `references/<name>.md` in its folder (now `<name>.default.md`); and, in a project
  folder, a selection, the `extends` with no body that `reference select` wrote when run below the root (now a pick
  for the whole repository, written by `reference customize <name> --extends <step>...`). A qualified-name override,
  `<plugin>/<name>.md` in a subfolder of a tier or project folder, is one too: version 1 guidance described it as the
  override of one plugin's copy, though no version read it (now `<name>.md` with `extends: [<plugin>]`). A selection
  `select` wrote at the root is already a 2.0 selection (K16). Version 1 shipped no pin file, so none is a legacy form.
  <!-- ail -->
- **K38** (assumed) **rename table**: `references/_renames.yaml` in a plugin, a YAML mapping of each older name to its new name. It
  declares renames that `aliases` cannot (K32), such as a plain document renamed to a `one` interface's document.
  Unlike an alias, it changes nothing at load: `migrate` applies it, and a load of an older name warns.
  <!-- ail -->
- **K39** (assumed) **family**: the interfaces whose ids start with a prefix followed by a dot, addressed as `<prefix>.*`, such as
  `skill-design.aspects.*`. It matches interface documents only, at any depth below the prefix: never a plain document
  and never an implementation's `<id>.<key>`. No document is named for the family itself.
  <!-- ail -->
- **K40** (assumed) **capability reference**: a reference named `<system>.capabilities`, `<system>` one segment, that says what one
  system can do. A system is anything a skill operates through commands or an API, remote or on the machine, except a
  harness (N20). It opens with three sections, in order: **System** (name, summary, links to its docs, the versions or
  tiers covered, the tools needed with their minimum versions), **Detect** (how a skill tells this system is the one in
  use), and **Verified** (for each version or tier covered, how the reference was checked, `run`, `from docs`, or
  `untested`, and when; an entry vouches only for the version or tier it names, so a version no entry names is
  unverified even when an older or newer one is). Every later `##` section is a **feature** of the system.
  <!-- ail -->
- **K41** (assumed) **blueprint**: an implementation of a **blueprint interface**, an interface whose id ends in `.blueprints`. It
  describes one whole solution for that interface on one system. Its key is `<system>` or `<system>.<solution>`, so a blueprint
  is named `<id>.<system>` or `<id>.<system>.<solution>`; the system is the first segment and has no dot, and the
  solution is used only when one system has more than one way to fulfill the interface. Its capability reference is
  `<system>.capabilities`. A choice inside a solution
  that its author knows is independent of the rest may be a reference of its own, which the blueprint loads by name.
  <!-- ail -->
- **K42** (assumed) **support level**: how far a section is honored. No marker: supported. `**Partial.**` or `**Unsupported.**` as
  the section's first line, then one sentence saying what is missing or why, and optionally a `Workaround:` line. It
  applies to a capability reference's features and to every implementation's sections.
  <!-- ail -->
- **K43** (assumed) **version line**: a `Since:` or `Until:` line in a feature section, naming the system version or tier the
  feature arrived in or left.
  <!-- ail -->
- **K45** (assumed) **contract**: a reference named `<id>.contract` whose frontmatter `contract:` block gives its id, its version,
  and its parties, each a top-level section of its body. Its version names one exact text both parties share, unlike
  an interface's, which names a shape. The line a brief quotes and a report opens with, `Version: <id>-contract
  <version>`, is built from the block.
  <!-- ail -->
- **K44** (assumed) **needs line**: a `Needs:` line in a blueprint's section, naming features of its capability reference the
  section relies on.
  <!-- ail -->

## Non-goals

- **N1** (approved) Installing, enabling, or removing plugins. That is [dependencies](../dependencies/README.md).
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N2** (approved) Finding references by meaning. Results are returned in a deterministic order.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N3** (approved) Reading any path, or a folder other than `references/`. A name is never a path. Non-Markdown references are
  [formats](./formats/README.md); `assets/` belongs to [asset](../asset/README.md). The one file read by path is the
  artifact a load names (K46), and only for its contribution.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N13** (approved) Reading company or team instructions a harness delivers from a server. The agent combines them at run time
  (`.research/machine-wide-content`).
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N14** (approved) Running a model when a name is loaded, in this version. A model runs only when a customizer generates or revises a
  document.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N15** (approved) Detecting where the agent works, or reloading when its work moves. Every folder's additions are delivered up
  front.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N7** (approved) Finding a document for a single use, such as one feature's spec. The consuming skill points the agent at it.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N8** (approved) Noticing changes to a source's content. Only a plugin's version is compared; a customizer who changes their
  request generates the document again.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N17** (approved) A routing table that lists project sections in place of their text. Every project section is inlined: no one can
  predict which folders the agent will touch after it loads a name, or rely on it to open a route when its work moves.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N26** (approved) Writing an artifact's contribution or waivers. Its author edits the artifact; no command writes to it.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N27** (approved) Limiting how long a waiver may last, or who may write one. Review of the artifact decides that.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N28** (approved) Taking an artifact in `list`, `search`, `where`, or `check`. A `load` with a trace shows what it did.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N9** (approved) Editing a generated document by hand. A change goes in the customizer's request, and the document is generated
  again.
  <!-- ail from: cyber-agentkit#744 {Q6, O10} -->
  <!-- ail sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->

## Use Cases

**Actors and goals.** A4, A5.7, A7, and A8 are affected by the outcome without invoking it.

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 consumer (a skill, or the agent running it) | Load the instructions it names: the main document and each project section after it, with any managed contribution applied over both, marked with the folder it applies to |
| A1.2 | A1 | When a name can't be answered, know the reason, since each needs a different next step, and carry on |
| A1.4 | A1 | Hand work to another agent with the rules both follow quoted in the brief, and know whether a report answered to them |
| A1.5 | A1 | Load the instructions for the one artifact it works on, with that artifact's additions and waivers applied |
| A1.3 | A1 | Know the order of precedence for combining the document with instructions it cannot load: company and team instructions, and a single feature's own |
| A2.1 | A2 inspector (anyone) | Know what an agent reads for a name, and why |
| A3.1 | A3 finder (anyone) | Find the names that exist, to load one or customize one |
| A4.1 | A4 admin | Have their instructions reach every repository on the machine, applied over everything else |
| A5.1 | A5 customizer (a team for its repository, or a user for themselves) | Change what a skill reads without forking the plugin: say in their own words what to change, and get one concise document generated from it, or turn the name off |
| A5.2 | A5 | Remove a customization, and learn what answers afterwards |
| A5.3 | A5 | Pick which implementation answers a name, and the order in which plugins extend it; or pick one for every interface of a family at once, and see which one each uses |
| A5.4 | A5 | Revise a generated document when a plugin it was built from changes, without restating their request |
| A5.5 | A5 | Bring the files they wrote in a legacy form, or under a name a plugin renamed, to the current form and name, seeing every change before it is made |
| A5.6 | A5 | Describe how their setup differs from a system's docs once, and have every blueprint for that system follow it |
| A6.1 | A6 plugin author | Ship skills that load references by name, with defaults others can implement or extend |
| A6.2 | A6 | Extend another plugin's implementation, or the loading skill's default, by replacing or adding to some of its sections, in effect once installed |
| A6.3 | A6 | Publish an interface that states which sections an implementation must hold and what each holds, and know an implementation meets it |
| A6.4 | A6 | Ship its own implementation of another skill's interface, loaded by itself under a name the plugin owns |
| A6.5 | A6 | Rename a name its plugin owns without breaking the load lines and customizations written for the old one |
| A6.6 | A6 | Declare its renames once, so every customizer's files move to the new names without the plugin rewriting them |
| A6.7 | A6 | Describe what a system can do once, as a capability reference every blueprint for it builds on, and check it against the system |
| A6.8 | A6 | Offer one whole way to fulfill a consumer's interface on a system, among possibly several, without a change to the consumer |
| A6.9 | A6 | Ship a contract two parties share, and know a version still names one text after edits and customizations |
| A7.1 | A7 agent user | Be told when the agent ran without instructions it asked for, or without the customizations placed for it |
| A7.2 | A7 | Be told when a document was built from plugins that have since changed, and how to revise it |
| A7.3 | A7 | When a step fails on a system, learn whether the system differs from its description, and how to report it |
| A8.1 | A8 project maintainer (a team owning one folder of a monorepo) | Add only what differs in their folder, and have the agent follow it whenever its work is there |
| A8.2 | A8 | List a plugin in their package's `package.json` and have its version of a name apply only to work in their folder |
| A5.7 | A5 | Know when an artifact sets aside one of their sections, why, and until when, and keep a section it must not lower |
| A9.1 | A9 artifact author (who writes the artifact a skill works on, such as one feature's spec) | Add what applies to their artifact alone to the reference loaded for it |
| A9.2 | A9 | Set one section aside for their artifact, visibly, with a reason and an expiry |

**Child specs.** Each use case lives in the child that owns it; UC8 stays here.

| Child | Use cases | Criteria |
| --- | --- | --- |
| [resolve](./resolve/README.md) | UC1, UC2, UC3, UC7, UC10, UC19, UC21 | Composition, Stack, Reporting, Where, Legacy forms, Layers, Finding, Renames |
| [annotations](./annotations/README.md) | resolve's UC1.24, UC1.25 | Annotation composition |
| [write](./write/README.md) | UC5, UC9, UC11, UC18, UC20, UC22, UC23 | Writing, Migrating |
| [interfaces](./interfaces/README.md) | UC6, UC15, UC24 | Interfaces, Families |
| [consume](consume/README.md) | UC4, UC12, UC17 | Fallback, Load |
| [formats](./formats/README.md) | UC13 | R65 to R72, R92 to R95 |
| [capabilities](./capabilities/README.md) | UC29 to UC33 | Capability references, Support levels, Blueprints, Setups, Doctor |
| [contracts](./contracts/README.md) | UC34 to UC37 | R156 to R163 |
| [artifact](./artifact/README.md) | UC38, UC39 | Artifact contributions, Waivers |

### **UC8** (induced) — Consumers read a stable output (A1.1)

<!-- ail sdd.from: references-reference -->

- **Trigger:** a consumer's code (a skill's script, or a program using the library) needs fields from a result, not
  prose.
- **Entry points:** Code: the commands' structured output; the library functions return the same records.
- **Inputs:** a command and its arguments; the output format.
- **Outcome:** each result carries the same fields in every adapter, so an agent pays for no detail it did not ask for,
  and a consumer reads status, metadata, and codes instead of prose. Removing or renaming a field is a breaking change.
  Each failure and warning carries a stable code; the human wording is not a contract. Warnings are in one place, so a
  consumer reads every fault from there. Project sections are records of their own.
- **Success:** the consumer reads status, metadata, and codes instead of prose.
- **Extensions:**
  - **UC8.1** (assumed) A name not `found`: its entry carries the status and a code, and the other names still resolve.
    <!-- ail -->
  - **UC8.2** (assumed) A warning in structured output goes in one place in the entry, so a consumer reads every fault from it.
    <!-- ail -->
  - **UC8.3** (assumed) The name has project sections: structured output gives each as its own record with its folder, and its text,
    apart from the main document, so code can take the one for the folder it works in without parsing headings, and code
    reading only the main document is unchanged. Such an entry is always a record, never the bare content. Text output
    inlines them as UC1 says.
    <!-- ail -->

## Criteria

Edge IDs are in [graph.md](./graph.md); E1 and E2 are in [resolve's](./resolve/graph.md).

**Adapters**

- **R43** (induced) Exit values follow clibuilder's `axi` contract. Exit 0: the command did what was asked or
  answered, a no-op and an empty answer included; a name not `found` is a status in the answer, not a failure. Exit 1:
  the command was called correctly but could not complete. Exit 2: it was called incorrectly, and retrying cannot help.
  <!-- ail sdd.from: resolve#UC1, UC8, interfaces#UC6 -->
- **R44** (induced) In text, one name prints its resolved reference; several print each in the order asked, each marked with
  its name; a name not `found` prints its message in its place, with its options when `ambiguous`. Each project section
  follows the main document as `<project folder="...">...</project>`, in path order. The wrapper, not a heading, marks
  where a section starts and ends, so its own headings keep their levels. The `folder` is the section's path relative
  to the root. The artifact contribution follows the project sections as `<artifact path="...">...</artifact>`, its
  path relative to the root.
  <!-- ail sdd.from: resolve#UC1 -->

**Names**

- **R1** (induced) A name is never a path (N3). A name that is not valid is `invalid`, nothing is read for it, and the
  other names still resolve.
  <!-- ail sdd.from: resolve#UC1 -->
- **R2** (induced) `<plugin>/<name>` is pinned to that plugin's version of a name, with the stack it builds on; the `user`, `repo`, and `local` contributions still apply over it, as K23 orders them, and the managed one over the result (K27); its project sections still follow it.
  <!-- ail sdd.from: resolve#UC1, resolve#UC7 -->

**Consumers (UC8)**

- **R39** (induced) Every failure and warning carries a stable `code`, following clibuilder's `axi` error contract. A
  name not `found` is `missing`, `ambiguous`, or `invalid`, and a stale generated document warns (UC4.6 acts on it).
  The human wording is not a contract.
  <!-- ail sdd.from: UC8 -->
- **R219** (induced) This rule defines two warning codes, and every other rule links to it. A contribution
  in a legacy form warns with the code `reference-legacy-format` (resolve R119), and a load of a name a plugin's rename table
  lists as older warns with `reference-renamed` (resolve R120). Consumers, such as the reference skill's Migrate mode, act on
  these codes, so neither code changes. (UC8)
  <!-- ail sdd.decided-by: cyber-agentkit#766 -->

**Read-only reads**

- **R19** (induced) `load`, `where`, `list`, `search`, `check`, `implementations`, and `migrate` without
  `--write` create, change, or delete no file. Only `create`, `customize`, `delete`, and `migrate --write` write; none
  writes in the managed tier or an installed copy of a plugin or skill.
  <!-- ail sdd.from: interfaces#UC6 -->

## Open questions

None.

## References

- Legacy forms and `migrate` (K37, K38, UC22): issue #142; the qualified-name override: issue #147.
- Interfaces design: issue #97 (closed). Name-pattern listing: #79 (closed). #110 (open): its default marker and pin
  file are replaced by `extends` and selection (UC7, UC9), and its alias by K32 (UC19). #107 (open): overrides and hard
  plugin dependencies.
- Output rules (R43, R44): clibuilder v12's `axi` output. A returned value goes to stdout in the asked format,
  diagnostics to stderr, errors coded; this spec's extra fields are opt-in.
- Harness facts for enabled-plugin layers and managed folders: `.research/harness-detection`. What stays unverified
  about skill folders and plugin records (Cursor's enabled marketplace plugins, Claude Code's project-scope records, the
  text OpenCode and Gemini CLI give a loaded skill): #114.
- Machine-wide and managed content, including admin skill folders: `.research/machine-wide-content`.
- Where each harness keeps a plugin's skills, its install records, same-name precedence, what a loaded skill is told
  about its folder, and that a plugin-root `references/` is ours: [`.research/skill-resolution`](../../../../../.research/skill-resolution/conclusion.md).
- Skill folders package managers write (pnpm, `npx skills`) and which harnesses read them:
  `.research/package-manager-skills`.
- The agent-facing procedure: `skills/reference/SKILL.md` and `skills/reference/references/load.md`.
- Consumers surveyed: universal-plugin ADR 0017, cyberplace `skill-design`, repobuddy `project-tracker`, cynapse ADR
  0008, cyberfleet ADR 0024.
- Why rationale is linked, not inlined: `.research/design-spec-criteria`.
- Capability references and blueprints: issue #366, decision 0008, `.research/capability-references`.
