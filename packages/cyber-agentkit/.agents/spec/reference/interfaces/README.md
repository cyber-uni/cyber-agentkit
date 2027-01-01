---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.resolve: ../resolve/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.reference-skill: ../../../../skills/reference/SKILL.md
---

# reference/interfaces — an implementation is known to meet the interface it declares

Part of [reference](../README.md). Its What, key terms, actors, adapters, names, and output contract apply here;
IDs are shared across the parent and its children.

**Non-goals (this child):**

- **N16** (approved) Interface composition: an interface that includes others, or a document that implements several. A name fits
  one interface's namespace, so these would need implementations found by what a document declares. In this version
  `implements` names one interface (UC6.3).
  <!-- ail from: cyber-agentkit#744; sdd.decided-by: cyber-agentkit#744 {Q6, O10} -->
- **N18** (derived) A general pattern over names in `customize`. Its only wildcard is a family (K39): `*` as the last segment, matching
  interfaces. Plain documents and implementations are customized one name at a time; `list` takes any `*` pattern.
  <!-- ail from: ../../../../src/references/reference-list.command.ts -->

## Use Cases

### **UC6** — Publish and check interfaces (A6.3)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a plugin author publishes an interface, or wants to know a contribution meets the interface it
  declares; or a consumer wants the implementations it can load; or CI wants every warning load would raise, for every
  name, so a fault turns up before a skill happens to load the name.
- **Entry points:** Skill: the `reference` skill's Create mode (an interface document), Inspect mode (check), and Find
  mode (implementations). Code: `reference check`, `reference implementations`; `checkReferences`,
  `referenceImplementations`.
- **Inputs:** an interface document, `<id>.interface.md` in the plugin's `references/`, listing the implementation's
  sections in order, each marked required or not, with a line saying what it holds; names, or none; an interface id
  and the versions it accepts; the root; the detected harness.
- **Outcome:** an interface document is valid when its `interface` block meets the format. `check` validates each
  document, composed as UC1 composes it, against the interface it declares, or an interface document against its own
  shape. A plain document, which is neither, is checked for the defects composing it raises (UC6.8). Any failure is an
  entry in the result, which CI reads, not an error (R43). An implementation fails when a
  required section is left out or marked unsupported; an optional one left out is listed unsupported. The line saying
  what a section holds guides implementers (a new implementation is stubbed with it, UC5) and is never checked.
  `implementations` lists the ones that pass, with how to pin each, its tier, description, and unsupported sections; the
  ones left out can be shown with their reasons. For a `one` interface it also says which one is in use: the one a load
  of the name builds on.
- **Success:** `check` reports whether each document meets its interface, and `implementations` lists the ones that pass.
- **Extensions:**
  - **UC6.1** (assumed) A checked name is `missing`, `ambiguous`, or `invalid`: it fails, an entry in the result. A name a `remove`
    turned off (UC3.4) is listed `missing` and does not fail: it is off on purpose.
    <!-- ail -->
  - **UC6.3** (assumed) `implements` is malformed, lists more than one interface, or names an interface that is missing, ambiguous,
    or malformed: failure.
    <!-- ail -->
  - **UC6.4** (assumed) No names: every name found is checked, plain documents included. A name several plugins hold is
    also checked as each `<plugin>/<name>`, so each author sees their own result. Each skill's default is checked as
    its skill loads it, subject to UC3.5.
    <!-- ail -->
  - **UC6.5** (assumed) `implementations` of an unknown interface: an error.
    <!-- ail -->
  - **UC6.6** (assumed) A skill's default is never listed by `implementations`: it has no qualified name to load it by.
    <!-- ail -->
  - **UC6.8** (assumed) Composing a checked name raises a warning that is a defect in the document itself: `check` fails it, so
    `check` is the strict gate while `load` still answers. A warning that depends on what is installed or chosen is
    passed on and never fails the check.
    <!-- ail -->
  - **UC6.9** (assumed) A plugin's or a default's delta records a base version (UC5) that differs from the installed base: `check`
    warns, naming both versions, and does not fail. Load says nothing: the warning is for the delta's author.
    <!-- ail -->
  - **UC6.10** (assumed) An interface adds a required section, or marks an existing one required: its author raises the interface's
    `version`, so implementations that declare the old one fail the version check until they are updated (UC15.5).
    `check` does not enforce the raise; it has no previous version to compare with.
    <!-- ail -->
  - **UC6.11** (assumed) A `repo`, `local`, `user`, or project-section file that a `replace` or `remove` above hides: `check` warns, naming the hiding contribution, and does not fail (R112).
    <!-- ail -->
  - **UC6.12** (assumed) `implementations` lists nothing: an empty answer, not an error (R43).
    <!-- ail -->
  - **UC6.13** (assumed) A `repo`, `local`, or `user` implementation of a `many` interface's `<id>.<key>`, written by `customize` (R111): `implementations` lists it under its bare name, with its tier, and the consuming skill loads it by that name (UC12.2). UC6.6 still holds: a skill's default is never listed.
    <!-- ail -->
  - **UC6.15** (assumed) The name is a family (K39): UC24.
    <!-- ail -->
  - **UC6.14** (assumed) A name has project sections: the warnings load raises for them are passed on, each naming its file, and
    never fail. A project section declares no `implements` (K24), so it is not checked against an interface.
    <!-- ail -->

### **UC15** — Implement another skill's interface (A6.4)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a plugin author wants their plugin to answer an interface another skill publishes with a full document
  of its own, not by building on the owner's default: for example, `cyber-asana` shipping the blueprint
  `project-tracker.blueprints.asana.sections` ([capabilities](../capabilities/README.md)).
- **Entry points:** Skill: the `reference` skill's Create mode, then Inspect mode. Code: `reference create` for an
  implementation (UC5), then `reference check <name>` (UC6).
- **Inputs:** the interface id and version; the name: `<id>` when the interface's cardinality is `one`, or
  `<id>.<key>`, with a key the plugin chooses, when it is `many`; the plugin's folder.
- **Outcome:** the plugin ships `references/<name>.md` declaring `implements: <id>@<version>`, with `merge: replace`,
  so it loads by itself and nothing below it applies. It is in effect once the plugin is installed: for `many`, the
  interface's consumers find it with `implementations` (UC6) and load it by its qualified name; for `one`, it answers
  the name as UC1 resolves it. `check` tells the author whether it meets the interface.
- **Success:** the implementation is in effect once the plugin is installed, and `check` tells the author whether it meets the interface.
- **Extensions:**
  - **UC15.1** (assumed) Cardinality `one`, and only the owner's default besides: unless the name is locked (resolve R240), the plugin's document answers, alone when it writes no `extends` and no `merge` (resolve R236), with the `plugin-changed` warning (resolve R237) until a written `extends` settles it.
    <!-- ail from: cyber-agentkit#929 -->
  - **UC15.2** (assumed) Cardinality `one`, and another plugin implements it too: over the owner's implementation, the added plugin's answers alone, with the `plugin-changed` warning (resolve R235, R236, R237), unless the name is locked (resolve R240); when two plugins other than the owner implement it and neither builds on the other, the name is `ambiguous` (UC1.2) until the customizer picks (UC4.2, UC9).
    <!-- ail from: cyber-agentkit#929 -->
  - **UC15.3** (assumed) Cardinality `many`, and another plugin ships the same key: the name is `ambiguous` (UC1.2), and both are
    left out of `implementations`, with the reason available.
    <!-- ail -->
  - **UC15.4** (assumed) It fails its interface check: `check` fails, `implementations` leaves it out (with its reason available),
    and load still answers it with a warning (UC1.8).
    <!-- ail -->
  - **UC15.5** (assumed) The interface moves to a version its consumers accept and the implementation does not declare: `check`
    fails, and `implementations` leaves it out.
    <!-- ail -->
  - **UC15.6** (assumed) The plugin that publishes the interface is not installed: `check` fails (UC6.3); the document still loads
    by its name.
    <!-- ail -->
  - **UC15.7** (assumed) The author wants to change only some of the owner's sections: that is extending, UC7, not this.
    <!-- ail -->

### **UC24** — Pick or list for a family of interfaces (A5.3, A3.1)

<!-- ail from: reference-skill -->

(derived)

- **Trigger:** a customizer wants one plugin to answer every interface of a family, such as the aspects of a skill
  that publishes one interface per aspect; or wants to see, for each interface of the family, which implementation
  answers it and which ones are available.
- **Entry points:** Skill: the `reference` skill's Customize mode and Find mode. Code: `reference customize <prefix>.*`
  with the steps, and `reference implementations <prefix>.*`; `customizeContribution` and `referenceImplementations`
  given the family.
- **Inputs:** the family; for customize, one list of steps, as UC9 takes them, without `sections`, and the tier.
- **Outcome:** customize writes, for each `one` interface of the family, the selection UC9 writes for those steps.
  The result lists each interface with what was written for it or why nothing was. `implementations` lists each
  interface of the family with what UC6 lists for it, including the implementation in use.
- **Success:** the result lists, for each `one` interface of the family, the selection written or why nothing was.
- **Extensions:**
  - **UC24.1** (assumed) A picked plugin implements some interfaces of the family and not others: the others keep what they had, and
    the result names them.
    <!-- ail -->
  - **UC24.2** (assumed) An interface of the family has cardinality `many`: customize skips it and names it, since a `many` interface
    has no single pick; `implementations` lists it as UC6 does.
    <!-- ail -->
  - **UC24.3** (assumed) No interface matches the family: an error, as an unknown interface is (UC6.5); nothing is written.
    <!-- ail -->
  - **UC24.4** (assumed) A step gives `sections`: an error, since sections differ per interface; nothing is written.
    <!-- ail -->
  - **UC24.5** (assumed) `*` anywhere but the last segment, or a name with `*` given where a family is not accepted: the name is
    `invalid` (R1).
    <!-- ail -->

## Criteria

Edge IDs are in [graph.md](./graph.md).

**Interfaces (UC6)**

- **R64** (derived) A `required` section that an implementation leaves out, or marks unsupported, fails the check. Every
  other section is optional. An implementation may hold sections the interface does not list, anywhere; the listed
  sections that are present must appear in the listed order. `holds` is never checked.
  <!-- ail from: UC6 -->
- **R34** (derived) An optional listed section left out, or marked unsupported, is listed as unsupported.
  <!-- ail from: UC6 -->
- **R316** (derived) An implementation fails `check` when its `implements` is malformed, gives more than one interface, or names one that is missing, `ambiguous`, or malformed.
  <!-- ail from: UC6.3, UC15.6 -->
- **R317** (derived) An implementation fails `check` when the version it declares is not one the interface accepts. `check` does not notice an interface that changed its sections and kept its version.
  <!-- ail from: UC6.10, UC15.5 -->
- **R35** (derived) `implementations <id>` lists an implementation only when it passes `check` for that interface; every other candidate is left out, with each reason available. A candidate is a plugin's implementation, listed by its qualified name, or a `repo`, `local`, or `user` implementation of a `many` interface's `<id>.<key>`, written by `customize` (R111), listed by its bare name with its tier; the consuming skill loads it by that name (`UC12.2`). When a plugin also holds that `<id>.<key>`, only the bare name is listed, since loading it returns the `repo`, `local`, or `user` one; the plugin's is left out, with that reason. A skill's default is never listed. `implementations` of an unknown interface is an error; with nothing listed it is an empty answer, not an error.
  <!-- ail from: UC6 -->
- **R36** (derived) `check` with no names covers every name found. A name several plugins hold is also checked as each
  `<plugin>/<name>`, and each skill's default as its skill loads it.
  <!-- ail from: UC6 -->
- **R37** (derived) `load` prints a document that fails its interface check, with a warning naming the failed
  check.
  <!-- ail from: resolve#UC1, UC15 -->
- **R86** (derived) `check` warns when a plugin or default file extends another plugin and the version it recorded
  differs from that plugin's installed version, and the check still passes. `load` gives no such warning.
  <!-- ail from: UC6 -->
- **R87** (assumed) Two plugins holding the same `<id>.<key>` of a `many` interface make that name `ambiguous`: both are left out of `implementations` until a customizer picks one (`UC9`), and then only the pick is listed. A plugin's implementation of a `one` interface that replaces the owner's (`merge: replace`, or none written, resolve R236) answers alone, with the warning of resolve R237, unless the name is locked (resolve R240).
  <!-- ail from: UC15, cyber-agentkit#929 -->
- **R112** (derived) `check` warns for a `repo`, `local`, `user`, or project-section file that a higher `replace` or `remove` hides, naming the hiding contribution. The warning is passed on and never fails a check.
  <!-- ail from: UC6 -->
- **R116** (derived) `check` reports every warning `load` raises for a checked name. A defect in the document itself fails it, whether it is a plain document, an interface document, or an implementation; any other warning is passed on. For an override's statements and the list it is laid over, [statement-override](../statement-override/spec.md) R265, R274, R275, R280, R281, and R298 say what fails and what only warns. A plain document passes when composing it raises no defect.
  <!-- ail from: UC6, cyber-agentkit#942 -->
- **R117** (derived) A checked name that is `missing`, `ambiguous`, or `invalid` fails, except a name a `remove` turned
  off, which is listed `missing` and passes.
  <!-- ail from: UC6 -->
- **R129** (derived) For a `one` interface, `implementations` reports the implementation in use: the pin of the
  listed candidate, or `default`, that a load of the name builds on, or none when the name is not `found`.
  <!-- ail from: UC6, UC24 -->
- **R118** (derived) `check` reports every warning `load` raises for a name's project sections, each naming its file.
  None of them fails the check.
  <!-- ail from: UC6 -->

**Families (UC24)**

- **R130** (derived) A family (K39) matches every interface whose id starts with its prefix and a dot, at any depth, and
  nothing else.
  <!-- ail from: UC24 -->
- **R131** (derived) `customize <family>` with steps writes, for each matched `one` interface those steps can answer,
  the same file `customize <id>` with those steps writes, in the tier asked.
  <!-- ail from: UC24 -->
- **R132** (derived) An interface no step can answer keeps the contribution it had, and the result names it.
  <!-- ail from: UC24.1 -->
- **R133** (derived) A matched `many` interface is skipped by `customize` and named in the result.
  <!-- ail from: UC24.2 -->
- **R134** (derived) `implementations <family>` lists each matched interface, in name order, with what
  `implementations <id>` lists for it.
  <!-- ail from: UC24 -->
- **R135** (derived) A family matching no interface, or a `customize` step with `sections` on a family, is an
  error, and nothing is written.
  <!-- ail from: UC24.3, UC24.4 -->
- **R136** (derived) `*` anywhere but the last segment makes the name `invalid`, and a family given as a name to any
  command other than `customize` and `implementations` is `invalid`. `list` takes no name: it reads the same text as a pattern (N18).
  <!-- ail from: UC24.5 -->

## Open questions

None.
