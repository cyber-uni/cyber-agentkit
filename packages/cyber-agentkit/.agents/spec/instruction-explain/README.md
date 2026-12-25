---
spec-type: behavioral
metadata:
  ail: "1.0"
  ail.imports.agents: ../../../AGENTS.md
  ail.imports.instruction-model: ../instruction-model/README.md
  ail.imports.test: ../skill-design/test/README.md
  ail.imports.instruction-explain: ../../../src/instruction-design/instruction-explain.ts
  ail.imports.instruction-check: ../instruction-check/README.md
  ail.imports.instruction-command: ../../../src/instruction-design/instruction.command.ts
  ail.imports.imports: ../instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# instruction-explain — an author or reviewer sees what a section of an opted-in instruction file depends on, and what depends on it

Reads the model of [instruction-model](../instruction-model/README.md) and shows facts derived from it; the closure it
prints for an eval case is the one of [skill-design/test](../skill-design/test/README.md). Issue
[#661](https://github.com/cyber-uni/cyber-agentkit/issues/661), under epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654); the command's place and flags were settled in
[#658](https://github.com/cyber-uni/cyber-agentkit/issues/658).

## What

- **G1** (directed) Purpose: an author or a reviewer runs one command on an opted-in instruction file and sees, for each section, what it depends on directly and through other sections, and what a change to it would make stale, and for an eval case, the closure of files and sections its scope depends on.
  <!-- ail sdd.decided-by: cyber-agentkit#661, cyber-agentkit#658 -->

Today the only way to know what an eval case depends on is to read the hashing code's heuristics. An author whose edit made a case stale cannot see why, and a reviewer who reads a new `depends` edge cannot check that it is what the section really needs.

This capability prints those dependencies from the model. For a skill, it also prints what a case's scope reads, which is the set of inputs the stale-case check of `skill test` uses for the scope, and then the case's own definition, which that check also uses. It changes no file.

## Non-goals

- **N1** (directed) Moving, splitting, and merging sections; a strict check mode; and, for the always-loaded profile, anything beyond the sections view of UC1.4 and the stored comparisons of UC1.19 ([#707](https://github.com/cyber-uni/cyber-agentkit/issues/707)).
  <!-- ail sdd.from: agents, instruction-model#N1; sdd.decided-by: cyber-agentkit#658, Council 2026-12-17, Council 2026-12-14 {Q2, O4} -->
- **N2** (directed) The hint in `skill test` that leads an author here. The skill-design test spec states it (R240).
  <!-- ail sdd.decided-by: cyber-agentkit#709 -->
- **N3** (directed) A way to print a scope's closure other than through a case: no `--scope` flag, and the bare command does not print scope closures.
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q1, O1} -->
- **N4** (directed) Explaining the cases of `instruction compare`: what a case runs or reads. The command names the stored results a change would make stale (R45), and says nothing of their cases.
  <!-- ail sdd.decided-by: cyber-agentkit#707, Council 2026-12-14 {Q2, O4} -->
- **N5** (assumed) Comparing with the recorded results of `skill test`. "What a change would make stale" comes from dependencies alone; `skill check` already reports which input of a stale case changed.
  <!-- ail -->
- **N6** (directed) Criteria in the model or its schema, an edge from a criterion, and hashing scoped to one criterion. The language defines no criteria; the command shows those the skill tools read (R43).
  <!-- ail sdd.from: instruction-model#N1; sdd.decided-by: cyber-agentkit#708 -->
- **N7** (assumed) Changing the file, or any other file.
  <!-- ail -->
- **N8** (directed) Searching for skills outside the plugin a shared reference belongs to, and for any skill when the file is in no plugin's shared references folder. The command says plainly that they are not searched (R32).
  <!-- ail sdd.decided-by: cyber-agentkit#711, Council 2026-12-15 {Q7, O16} -->
- **N9** (directed) Composing the text of a named reference: the command explains the sections, ids, and edges of the file it is given. Of the reference the file is a layer of, it composes only whether it opts in (R41).
  <!-- ail sdd.decided-by: cyber-agentkit#712, Council 2026-12-15 {Q14, O31} -->
- **N10** (directed) An explanation of an entry of its own, and what the edges of an entry nothing names reach. An entry is shown where an edge names it (R40).
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q54, O102}, cyber-agentkit#729 -->

## Key terms

Shared terms: [glossary](../glossary.md); opted in, edge, resolved and unresolved, model, id path, address, and namespace are [instruction-model](../instruction-model/README.md) K2, K5, K6, K7, K8, K9, and K10; stale and opt-in of a skill are [skill-design](../skill-design/README.md) K12 and K19.

- **K1** (induced) **reads directly**: what the edges a section declares name, as the file wrote them.
  <!-- ail sdd.from: instruction-model#K5, instruction-model#R12 -->
- **K2** (induced) **reaches**: everything a section's edges lead to, through other sections and files in turn; an edge to a section leads to that section and its whole subtree.
  <!-- ail sdd.from: instruction-model#R12, test#R227 -->
- **K3** (induced) **closure of a case**: the set of files and sections that the case's scope reads. The case's own definition (K9) is not part of it.
  <!-- ail sdd.from: test#{R224, R225, R226, R227}, test#R232; sdd.decided-by: Council 2026-12-14 {Q6, O14} -->
- **K4** (induced) **depended on by**: the sections whose edges lead to a section.
  <!-- ail sdd.from: instruction-model#K5 -->
- **K5** (assumed) **a change would make stale**: for a section or a file root, the sections whose reach includes it, the scopes whose closure reads it, and the cases of those scopes, together with every case whose own definition (K9) holds the file.
  <!-- ail sdd.why: commit 2c644de33 and the Oracle's review -->
- **K6** (induced) **input name**: how a section is named as an input of a case: its file and its full id path joined by `#` with no space, such as `SKILL.md#commands/route`.
  <!-- ail sdd.from: test#R234; sdd.why: the command test of the case closure with a section, and the way `skill test` names an input when it hashes -->
- **K7** (induced) **file root**: the part of an opted-in file that belongs to no section with an id: its front matter, and the text no such section owns.
  <!-- ail sdd.from: instruction-explain; sdd.why: the file-root tests of the command -->
- **K8** (induced) **part of a skill**: a file is part of a skill when the nearest folder above it that holds a `SKILL.md` lists the file; the search stops at a repository root, and a file with no such folder is part of no skill. "In a skill" also has a second sense: a skill above the file's own skill that holds the file in a case's own definition, or whose scope reads the file's text.
  <!-- ail sdd.from: 866f2248b, a084015c9, instruction-explain; sdd.why: the no-skill tests of the command -->
- **K9** (induced) **case's own definition**: what belongs to one case apart from its scope: its entry in the evals, its rubrics (or, when its entry names no criteria, the skill's criteria list), and the files its entry names, such as a files folder, a setup script, or a stub.
  <!-- ail sdd.from: 866f2248b, test#R180 -->

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 author of a skill | See why an edit made an eval case stale, by what the case's scope reads |
| A1.2 | A1 | Know before an edit which sections, scopes, and cases it would make stale |
| A2.1 | A2 reviewer | Check that a new `depends` edge is what the section really needs |
| A3.1 | A3 author of an opted-in file that is not part of a skill, such as an `AGENTS.md` | See what each section depends on and what depends on it |
| A4.1 | A4 program or CI job | Read the same facts as data |

Actors are assumed: the Council named the use cases of A1.1 and A2.1 in #661, and the command's outputs in #658; the other actors are the agent's.

## Use cases

### **UC1** (induced) — Explain the sections of a file (A1.2, A2.1, A3.1)

<!-- ail sdd.from: instruction-explain -->

- **Trigger:** a person asks what the sections of an opted-in instruction file depend on.
- **Entry points:** command `instruction explain <file>`, primary.
- **Inputs:** the file.
- **Success:** for each section, what it reads directly, what it reaches, what depends on it, and what a change to it would make stale.
- **Extensions:**
  - **UC1.1** (assumed) The file does not opt in: the command fails and says it has no model to explain, where `instruction check` passes such a file, and that outcome is told apart from a file that cannot be read.
    <!-- ail -->
  - **UC1.2** (assumed) The file cannot be read: the command fails and says why.
    <!-- ail -->
  - **UC1.3** (assumed) An edge resolves to nothing, or its address is ambiguous: the edge is shown as unresolved with the reason, and is not dropped.
    <!-- ail -->
  - **UC1.4** (directed) The file is opted in and is not part of a skill, such as an `AGENTS.md`: the command shows each section's dependencies and the sections that depend on it, from the model, and no scopes or cases.
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O4} -->
  - **UC1.5** (assumed) A section has no edge, nothing depends on it, and a change to it would make nothing stale: the command says so for that section.
    <!-- ail -->
  - **UC1.6** (induced) The file has edges that belong to no section with an id, such as `depends` in its front matter: they are shown under an entry for the file root (K7), so none is left out.
    <!-- ail sdd.from: instruction-explain; sdd.why: the file-root tests of the command -->
  - **UC1.7** (induced) The file is part of a skill: the sections that depend on a section come from every opted-in Markdown file of the skill outside its evals. A file in no skill: from that file alone.
    <!-- ail sdd.from: instruction-explain; sdd.why: the skill and no-skill tests of the command -->
  - **UC1.8** (induced) The file is part of a skill whose evals cannot be read: the command says the evals cannot be read and shows no scope or case.
    <!-- ail sdd.from: instruction-explain; sdd.why: the unreadable-evals tests of the command -->
  - **UC1.9** (induced) The file is the one a named reference of the skill resolves from, in a default run of `skill test`: it counts as that reference, so a change to one of its sections or its root lists what reads the reference's section or root.
    <!-- ail sdd.from: instruction-explain; sdd.why: commit 2c644de33, “Oracle's finding F1” -->
  - **UC1.10** (induced) The file is part of a case's own definition (K9): a change to its root or any of its sections lists that case, and the command says the file is part of the case's own definition, not something the scope reads.
    <!-- ail sdd.from: instruction-explain; sdd.why: commit 2c644de33, “Oracle's finding F2” -->
  - **UC1.11** (directed) The file is not part of a skill: the command says plainly that skills which load it by a reference name are not searched, and never prints that a change makes nothing stale as if that were known.
    <!-- ail sdd.decided-by: Council 2026-12-15 {Q7, O16} -->
  - **UC1.12** (induced) A skill above the file's own skill holds it: each of that skill's cases whose own definition holds the file, or whose scope reads the file's text, is also listed, named with that skill.
    <!-- ail sdd.from: a084015c9, instruction-explain; sdd.why: commit 866f2248b -->
  - **UC1.13** (induced) The section holds a skill's criteria list: the command lists the cases whose entry names no criteria, with the reason, and says that only a change to a criterion id makes them stale.
    <!-- ail sdd.from: instruction-explain; sdd.why: commit 866f2248b, the Oracle's finding G5 -->
  - **UC1.14** (induced) The file is not part of a skill: the command also says that skills whose cases hold the file in their own files are not searched.
    <!-- ail sdd.from: instruction-explain; sdd.why: commit a084015c9, the Oracle's re-check finding H6 -->
  - **UC1.15** (induced) The file has front matter holding a key that is not a record key (instruction-model K11), that does not declare `metadata.ail` and holds the comment form, a reference file under a skill included: it does not opt in, so the command fails as UC1.1 says.
    <!-- ail sdd.from: instruction-model#R33; sdd.why: `metadata.ail` replaces `metadata.instruction-lang`, which is no longer read; sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q9, O21} -->
  - **UC1.16** (directed) The file is one layer of a named reference that is composed from more than one, such as a repository's override of a plugin's reference: whether it opts in is read from the composed reference, and the command names the layers and the one the opt-in came from.
    <!-- ail sdd.decided-by: cyber-agentkit#712 -->
  - **UC1.17** (directed) The file is in a plugin's shared references folder: the command lists, for each section, the scopes and cases of each skill of that plugin that read it, each named with its skill, and says that skills outside the plugin are not searched.
    <!-- ail sdd.decided-by: cyber-agentkit#711 -->
  - **UC1.18** (directed) The file is part of a skill and holds some of the skill's criteria, in `SKILL.md` or in a command file of a router skill: each criterion is listed under the section that holds it.
    <!-- ail sdd.decided-by: cyber-agentkit#708 -->
  - **UC1.19** (directed) The file is not part of a skill, such as an `AGENTS.md`, and `instruction compare` has stored results for its wordings: for each section, the command names the results a change to it would make stale, those of a section that depends on it included, and says so when there is none.
    <!-- ail sdd.decided-by: cyber-agentkit#707 -->

### **UC2** (induced) — Explain one section (A2.1, A1.2)

<!-- ail sdd.from: instruction-explain -->

- **Trigger:** a person asks about one section of an opted-in file.
- **Entry points:** command `instruction explain <file> --section <address>`, primary. The address is as `instruction find` takes it ([instruction-model](../instruction-model/README.md) K9, [instruction-check](../instruction-check/README.md) UC2).
- **Inputs:** the file and the address.
- **Success:** the same facts as UC1, for the one section the address names.
- **Extensions:**
  - **UC2.1** (induced) No section matches the address: the command says so and fails, told apart from an ambiguous address.
    <!-- ail sdd.from: instruction-check#UC2.2 -->
  - **UC2.2** (induced) The address matches sections under different parents: the command says it is ambiguous, fails, and lists the full id path of each match.
    <!-- ail sdd.from: instruction-check#UC2.3 -->
  - **UC2.3** (induced) The file does not opt in: as UC1.1.
    <!-- ail sdd.from: instruction-check#UC2.1 -->

### **UC3** (induced) — Explain an eval case (A1.1)

<!-- ail sdd.from: instruction-explain -->

- **Trigger:** an author asks what an eval case of a skill depends on, for instance after the case went stale.
- **Entry points:** command `instruction explain <file> --case <name>`, primary. The case's scope is named by the case; no flag names a scope directly.
- **Inputs:** a file of the skill, and the case name.
- **Success:** the closure (K3) of the case's scope: everything that scope reads, each section by its input name (K6).
- **Extensions:**
  - **UC3.1** (assumed) The case name is not a case of the skill the file belongs to: the command fails and says no such case, told apart from the other failures.
    <!-- ail -->
  - **UC3.2** (directed) The file is not part of a skill: the command fails and says the file belongs to no skill.
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O4} -->
  - **UC3.3** (induced) An edge of the scope resolves to nothing: the closure counts what `skill test` counts for it, and the command names each edge that did not resolve.
    <!-- ail sdd.from: test#R227 -->
  - **UC3.4** (assumed) `--section` is given with `--case`, for a file that opts in, even when the skill does not: the closure of the case is printed, and it says whether the named section is in it. A section of the file a named reference resolves from counts as that reference's section, and the answer says when the file is part of the case's own definition.
    <!-- ail sdd.from: UC3.7 -->
  - **UC3.5** (assumed) The skill does not opt in (skill-design K19): the closure is the one `skill test` uses for such a skill (skill-design/test R178), with no section of an opted-in model to name.
    <!-- ail -->
  - **UC3.6** (induced) The skill's evals cannot be read: the command fails with a reason told apart from an unknown case.
    <!-- ail sdd.from: instruction-explain; sdd.why: the unreadable-evals tests of the command -->
  - **UC3.7** (induced) `--section` is given with `--case` for a file that does not opt in, whatever the skill does: the command fails and says the file does not opt in, since it has no sections with ids.
    <!-- ail sdd.from: 2c644de33, instruction-explain; sdd.why: the command test for a file that does not opt in -->
  - **UC3.8** (induced) The file is part of no skill: the command fails for that reason before it looks at whether the file opts in.
    <!-- ail sdd.from: instruction-explain; sdd.why: the no-skill test of the command -->
  - **UC3.9** (directed) The case has an own definition (K9): the listing names it after the scope's inputs.
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q6, O14} -->
  - **UC3.10** (induced) With `--case`, the file's own skill has no case of that name, or has no evals, or its evals cannot be read, and a skill that holds the file has the case: that case answers. A name both have answers for the own skill, and the output says the holding skill has one too. A name none has fails and names the cases of each.
    <!-- ail sdd.from: a084015c9, instruction-explain; sdd.why: commit 866f2248b -->
  - **UC3.11** (directed) The case names the criteria it grades: the command names each one and where it sits, beside the case's own definition.
    <!-- ail sdd.decided-by: cyber-agentkit#708 -->

### **UC4** (induced) — Read the facts as data (A4.1)

<!-- ail sdd.from: instruction-explain -->

- **Trigger:** a program or CI job asks for the explanation as data.
- **Entry points:** the command of UC1 to UC3 with the global `--format json`, primary.
- **Inputs:** as UC1 to UC3.
- **Success:** the file's model and the dependency facts, as data.
- **Extensions:** none, the outcomes and failures are those of the use case the options select.

## Criteria

**Sections** (UC1, UC2)

- **R1** (directed) For each section of an opted-in file, the command shows what it reads directly (K1), what it reaches (K2), and what a change to it would make stale (K5). (UC1, UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#658 -->
- **R2** (assumed) What a change would make stale is derived from the dependencies alone, and the command compares nothing with the recorded results of `skill test`. (UC1, UC2)
  <!-- ail -->
- **R3** (induced) An edge that resolves to nothing, or whose address is ambiguous (as `instruction find` matches it, instruction-model R57), is shown as unresolved with the reason, and is never left out of what the section reads directly. An edge that resolves to an entry is resolved, not unresolved. (UC1.3)
  <!-- ail sdd.from: UC1.3, instruction-model#R4, instruction-model#R23, instruction-model#K6; sdd.why: .agents/spec/instruction-model/README.md R57, an address names a section or an entry -->
- **R4** (directed) For an opted-in file that is not part of a skill, the command shows each section's dependencies and the sections that depend on it, and shows no scope or case, but for a plugin's shared reference (R42). (UC1.4)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O4} -->
- **R32** (directed) For a file that is not part of a skill, the command says plainly that skills which load it by a reference name are not searched, and never prints that a change makes nothing stale as if it were known. (UC1.11)
  <!-- ail sdd.decided-by: Council 2026-12-15 {Q7, O16} -->
- **R5** (induced) With `--section`, the command takes an address as `instruction find` does, shows the facts of the section it names, and tells apart a file that does not opt in, an address no section or entry matches, and an ambiguous address (ambiguous as `instruction find` finds it, instruction-model R57: an address ambiguous for find is ambiguous here), listing the full id path of each match for the last. (UC2)
  <!-- ail sdd.from: UC2.1, UC2.2, instruction-check#R7, instruction-check#R8 -->
- **R6** (assumed) A file that does not opt in ends the command in failure, with a statement that it has no model to explain, told apart from a file that cannot be read; `instruction check` passes such a file, and explain does not. (UC1.1, UC1.2, UC2.3)
  <!-- ail -->

- **R18** (induced) Edges that belong to no section with an id are shown under an entry for the file root (K7), and are never left out; what a change to the file root would make stale is the union over its parts, and for each part of the root that a scope reads, the command shows which scopes read it, the trigger scope included when it reads the description or argument hint. A section with an id also shows a breakdown by part when scopes read only parts of its own text. (UC1.6)
  <!-- ail sdd.from: 2c644de33, 866f2248b, instruction-command; sdd.why: the file-root tests of the command and of the dependencies -->
- **R19** (induced) What a section reaches, as the command shows it, follows declared edges only, so it can differ from a scope's closure, which also follows Markdown links, plain paths, and loads by name, and treats an edge that does not resolve, a URL, a built script, and an edge out of the skill folder differently. Like the closure, an edge to an opted-in file reads that file's root and not its sections, and a cycle lists the section itself. (UC1, UC2)
  <!-- ail sdd.from: 2c644de33, instruction-command; sdd.why: the reach and unresolved tests of the dependencies -->
- **R20** (induced) In a skill, the sections counted as depending on a section come from every opted-in Markdown file of the skill outside its evals; for a file in no skill, from that file alone. (UC1.7)
  <!-- ail sdd.from: instruction-command; sdd.why: the skill and no-skill tests of the command -->
- **R21** (induced) A file is treated as part of a skill exactly as K8 says, and any other file as part of no skill. (UC1.4, UC3.2)
  <!-- ail sdd.from: instruction-command; sdd.why: the no-skill tests of the command -->
- **R46** (induced) A dependency written with a short key is shown as the file wrote it, together with the target the short key stands for in that file, and it counts wherever the same dependency with its target written out would count (R20). (UC1, UC2, UC4)
  <!-- ail sdd.from: K1, imports#R19, R20 -->

**Cases** (UC3)

- **R7** (directed) With `--case`, the command prints everything that the named case's scope reads, and no other option names a scope. (UC3)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q1, O1} -->
- **R8** (induced) For a skill that opts in, the closure printed for a case is the set of inputs `skill test` hashes for that case's scope, each section named by its full id path with its file, and it names each edge that did not resolve. (UC3, UC3.3)
  <!-- ail sdd.from: test#{R224, R225, R226, R227}, test#R232, test#R234; sdd.decided-by: cyber-agentkit#661 -->
- **R9** (directed) For a fixture skill, the closure printed for a case is the same on every run, so a test can pin it. (UC3)
  <!-- ail sdd.decided-by: cyber-agentkit#661 -->
- **R10** (directed) `--case` on a file that is not part of a skill fails and says the file belongs to no skill. (UC3.2)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O4} -->
- **R11** (assumed) A case name that is not a case of the skill fails and says so, told apart from a file that belongs to no skill. (UC3.1)
  <!-- ail -->
- **R12** (assumed) For a file that opts in, with `--case` and `--section` together, the command prints the case's closure and says whether the named section is in it; a section of the file a named reference resolves from counts as that reference's section, and the answer says when the file is part of the case's own definition. (UC3.4)
  <!-- ail sdd.from: R24 -->
- **R13** (assumed) For a skill that does not opt in, the closure printed for a case is the one `skill test` uses for such a skill (skill-design/test R178). (UC3.5)
  <!-- ail -->

- **R22** (induced) In a skill, named references and other skills resolve as a default run of `skill test` resolves them, so the closure printed is the one that run hashes; a run of `skill test` given other options can differ. (UC3)
  <!-- ail sdd.from: instruction-command; sdd.why: the command's wiring -->
- **R23** (induced) For a skill whose evals cannot be read, `--case` fails with a reason told apart from an unknown case, and the command without `--case` says the evals cannot be read and shows no scope or case. (UC1.8, UC3.6)
  <!-- ail sdd.from: instruction-command; sdd.why: the unreadable-evals tests of the command -->
- **R24** (induced) `--case` with `--section` on a file that does not opt in fails and says the file does not opt in, whatever the skill does; an opted-in file of a skill that does not opt in answers. (UC3.7)
  <!-- ail sdd.from: 2c644de33, instruction-command; sdd.why: the command test for a file that does not opt in -->
- **R25** (induced) With `--case`, a file that is part of no skill fails for that reason before the file's opt-in status is looked at. (UC3.8)
  <!-- ail sdd.from: instruction-command; sdd.why: the no-skill test of the command -->
- **R26** (directed) After the scope's inputs, `--case` names the case's own definition (K9), and this adds to what R7 prints and does not replace it. (UC3.9)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q6, O14} -->
- **R29** (induced) The `--case` listing marks as read whole each input whose hashed text is a whole file or reference, which includes a named reference with no second-level section and a file that a reference which does not opt in links, and marks as read at its root only an opted-in file or reference read outside its sections with an id, the root being the text before its first second-level heading and the text that no second-level or deeper section with an id owns, so a section on the title is part of it; the listing says so, and says that `--section` tells whether a given section is read. It keeps each input's name as `skill test` gives it. (UC3)
  <!-- ail sdd.from: 866f2248b, a084015c9, instruction-command; sdd.why: commit 2c644de33, “Oracle's finding F4” -->

**Data** (UC4)

- **R14** (directed) With `--format json`, the command gives the file's parsed model, as the published schema defines it, and beside it the same dependency facts the text shows: per section, what it reads directly, what it reaches, and what a change to it makes stale. (UC4)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q3, O6} -->

- **R27** (induced) The statement that a section has no edge and nothing depends on it is given for a section only when a change to it would also make nothing stale. (UC1.5)
  <!-- ail sdd.from: UC1.5; sdd.why: commit 2c644de33 -->
- **R28** (assumed) For an edit that adds, removes, or changes no id, edge, link, router row, or heading, what the command says a change would make stale lists every case whose hash the edit changes: the cases of each scope whose hashed inputs cover some of the entry's own text, the cases whose own definition holds the file, in its skill or in a skill that holds it, and the cases whose rubrics follow a criteria list the entry holds. Where a list can hold more than a single edit makes stale, the output says so and why. An edit that changes what an input is, such as a new link, a router row's target, or a heading the criteria list is read from, is outside the lists, and the output says what the lists are for. The output also says what it does not cover: the other skills whose trigger scopes read a skill's description, skills that load a file outside any skill by a reference name, and cases of other skills that hold a file outside any skill in their own files. (UC1, UC2, UC3)
  <!-- ail sdd.from: 866f2248b, a084015c9 -->
- **R30** (induced) In a skill, the file a named reference resolves from in a default run of `skill test` also counts as that reference: a change to one of its sections or its root lists the scopes whose reference inputs cover that text, and the sections and cases that read it; where that text cannot be placed in the file, it counts as read anywhere in the file, and the output says it may list more. (UC1.9)
  <!-- ail sdd.from: 866f2248b, instruction-command; sdd.why: commit 2c644de33, “Oracle's finding F1” -->
- **R31** (induced) For a file in a case's own definition (K9), in its own skill or in a skill above that holds it, the command lists that case, named with its skill, among those a change to the file's root or any of its sections would make stale, and says the file is part of the case's own definition, not something the scope reads; a skill above the file's own skill that holds it also adds each of its cases whose scope reads the file's text, named with that skill. (UC1.10, UC1.12, UC3.10)
  <!-- ail sdd.from: 866f2248b, a084015c9, instruction-command; sdd.why: commit 2c644de33, “Oracle's finding F2” -->
- **R33** (induced) The scopes listed for an entry are those whose `skill test` inputs cover the entry's text, whatever the inputs are named: a router row counts for the section that holds it. (UC1, UC2, UC3)
  <!-- ail sdd.from: instruction-command; sdd.why: commit 866f2248b, the Oracle's findings G1 to G3 and the mutation test -->
- **R34** (induced) For the text that holds a skill's criteria list, the command lists the cases whose entry names no criteria, with the reason, says that only a change to a criterion id makes them stale, and the case's own definition says when its rubrics follow that list. (UC1.13)
  <!-- ail sdd.from: instruction-command; sdd.why: commit 866f2248b, the Oracle's finding G5 -->
- **R35** (induced) A front-matter key of a linked file that no scope reads is named as read by no scope; in the file a named reference resolves from, the front matter counts as read by every scope that reads the reference, since a key there can change what the reference resolves to, and the output says it may list more; when the reference opts in, every key of its composed front matter but `description`, the record keys (instruction-model K11), and the declarations of short keys (instruction-model K18) is an input of its own to those scopes (skill-design/test R236, R238), so editing such a key stales them, and a record key, or any key of a reference that did not opt in, stales them only through what the reference resolves to. A declaration of a short key is shown as read by no scope when no dependency uses it, and otherwise as read by each scope a dependency that uses it belongs to. (UC1)
  <!-- ail sdd.from: a084015c9, c4599ca4b, 352c3e785, instruction-command, test#{R236, R253}, test#R238; sdd.why: commit 866f2248b -->
- **R36** (induced) For a file that is not part of a skill, the command also says that skills whose cases hold the file in their own files are not searched. (UC1.14)
  <!-- ail sdd.from: R32, instruction-command; sdd.why: commit a084015c9, the Oracle's re-check finding H6 -->
- **R37** (induced) With `--case`, when the file's own skill has no case of that name, or has no evals, or its evals cannot be read, a case of a skill that holds the file answers; a name both have answers for the own skill and the output says the holding skill has one too; a name none has fails and names the cases of each. (UC3.10)
  <!-- ail sdd.from: instruction-command; sdd.why: commit a084015c9, the Oracle's re-check finding H4 -->
- **R38** (approved) Except where R41 applies, a file with front matter opts in for the command only through `metadata.ail` in that file's own front matter (the effective front matter of instruction-model R36 and R37), so a reference file with front matter holding a key that is not a record key (instruction-model K11) and only the comment form ends in the failure of R6, and a file with no front matter, or with front matter holding only record keys, opts in with the comment form (amended by the Council 2026-12-15, Q15 O33 "Record keys don't count" and Q17: "For those that should be in frontmatter, keep them in frontmatter"). (UC1.15, UC3)
  <!-- ail from: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q14, O31}, cyber-agentkit#654 {Q9, O21} -->
  <!-- ail sdd.from: instruction-model#R33; sdd.decided-by: cyber-agentkit#726 {Q48, O96}, cyber-agentkit#726 Q53, Council 2026-12-15 {Q14, O31}, cyber-agentkit#654 {Q9, O21} -->
- **R39** (induced) For a case's closure, whether a named reference opts in is decided as `skill test` decides it from the composed front matter, by R22. (UC1.15, UC3)
  <!-- ail sdd.from: instruction-model#R33, test#R235 -->
- **R40** (directed) An edge that resolves to an entry names the entry as what is read, and reaches the entry and what the entry's own edges reach. The section that holds the entry lists the reader among what a change would make stale, and says that only a change to the entry does. (UC1)
  <!-- ail sdd.from: instruction-model#K6, instruction-model#R57, test#R239; sdd.decided-by: cyber-agentkit#729 -->
- **R41** (directed) When the file is one of two or more layers a named reference is composed from, the file opts in exactly when the composed reference does, whatever the file's own front matter says, and the command names the reference, its layers from the lowest up, and the layer whose front matter gave the opt-in. A skill's default and a plugin's shared reference are composed as a default run of `skill test` composes them; a repository's, a user's, or a managed file as the reference loads there. A file that is no layer of a named reference, is its only layer, or is not used by it, is read by its own front matter (R38). (UC1.16, UC2, UC3)
  <!-- ail sdd.from: R38; sdd.decided-by: cyber-agentkit#712 -->
- **R42** (directed) For a file in a plugin's shared references folder, what a change to a section or the file root would make stale includes, for each skill of that plugin, the scopes that read its text in a default run of `skill test`, and their cases, named with the skill, under the same rules as in a skill (R28, R30, R33). The command says which plugin it searched, that skills outside it are not searched, and which skills of it have evals that cannot be read. (UC1.17)
  <!-- ail sdd.from: R4, R32; sdd.decided-by: cyber-agentkit#711 -->
- **R43** (directed) For a file of a skill, the command shows each criterion the file holds under the section with an id that holds it, or under the file root, as `skill check` and `skill test` read the skill's criteria; one with no id is shown as having none. The model lists no criteria (instruction-model N1). (UC1.18)
  <!-- ail sdd.decided-by: cyber-agentkit#708 -->
- **R44** (directed) With `--case`, for a case whose entry names criteria, the command lists each one with the section or file that holds it, and says so when the skill lists no such criterion. (UC3.11)
  <!-- ail sdd.decided-by: cyber-agentkit#708 -->
- **R45** (directed) For a file that is not part of a skill, the command names, for each section and the file root, each stored comparison a change to it would make stale, by the name its results are kept under, a plugin's namespace folder included (instruction-compare R8), and says so when there is none. A stored comparison is one of the file when a text it compared is the present text of the file or of one of its sections. A change makes it stale when the change is in that text, or in a section that text depends on through its edges. A comparison of a wording the file no longer holds is out of date already, and is named as such, not among what a change would make stale. The results are the last of each name, under the file's own repository and the one worked in, or the home folder outside a repository. (UC1.19)
  <!-- ail sdd.from: N1, N4; sdd.decided-by: cyber-agentkit#707 -->

**No side effects** (UC1, UC2, UC3)

- **R15** (assumed) The command changes no file. (UC1, UC2, UC3)
  <!-- ail -->

**Adapters** (UC1 to UC4)

- **R17** (induced) The command tells apart an explanation given, a file that does not opt in, a file that cannot be read, an address no section matches, an ambiguous address, a case that does not exist, and a file that belongs to no skill, and the same file gives the same answer each time. (UC1, UC2, UC3, UC4)
  <!-- ail sdd.from: instruction-check#R9 -->

## Open questions

None.

## References

- [instruction-model](../instruction-model/README.md): the model, edges, addresses, and the finder (K5 to K10, R4, R12, R23, N1, N4).
- [instruction-check](../instruction-check/README.md): the find command (UC2, R7 to R9) whose address answers explain mirrors.
- [skill-design/test](../skill-design/test/README.md): the stale case and the inputs of a scope (R178, R224 to R227, R232, R234, UC6.25, UC6.34).
- The Council's answers Q6 O14 (the case's own definition, 2026-12-14) and Q7 O16 (a file outside any skill, 2026-12-15), and the Oracle's reviews of the built command, findings F1, F2, F4 and G1 to G7.
- Issue [#661](https://github.com/cyber-uni/cyber-agentkit/issues/661), the decision comment on [#658](https://github.com/cyber-uni/cyber-agentkit/issues/658), and the Council's words of 2026-12-14 (Q1 O1, Q2 O4, Q3 O6, Q4 O9).
- Research: skipped, the design document of epic #654 holds the prior art; this adds a command that shows facts the model and `skill test` already hold.
