---
tests:
  - instruction-checks.test.ts
  - skill.command.test.ts
metadata:
  ail: "1.0"
  ail.implements.check: ../../.agents/spec/skill-design/check/README.md
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.skill-design: ../../.agents/spec/skill-design/README.md
  ail.imports.instruction-model: ../../.agents/spec/instruction-model/README.md
  ail.imports.imports: ../../.agents/spec/instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# Structural checks of a skill that opts in to the instruction language

## Intent

Sorts the structural problems of the files of a skill that opts in under check ids of their own, INL-1 to INL-6, all
critical, and warns under INL-7 when an opted-in file is not in canonical form and under INL-8 when a coupling link is
not listed in `depends`. The problems come from `checkInstructionFile`, the check behind `instruction check`; this adds
only the required sections of the skill profile, the canonical-form warning, and the coupling warning. A skill that opts
in nowhere is checked against none of them, and its report has no `instruction-language` aspect.

- **E1** (induced) a skill opts in through `SKILL.md`, or through a Markdown file
  under `references/`; one that opts in nowhere is not checked.
  <!-- ail sdd.from: agent-instruction-language -->
- **E2** (induced) INL-1 fails a file that declares the opt-in and does not parse
  into a model, and an id that is not a name. It does not validate the model against the published schema: the model
  comes from this package's own reader, whose tests cover that.
  <!-- ail sdd.from: agent-instruction-language -->
- **E3** (induced) INL-2 fails a section id used twice under one parent, two entries
  that would get the same address, and an entry id that equals the id of a nested section of its address; the same id under different parents passes. A criterion id used twice is not the language's to report: CRI-2 reports it (#731).
  <!-- ail sdd.from: agent-instruction-language -->
- **E4** (induced) INL-3 fails an edge whose address matches more than one section or entry,
  and INL-4 an edge that names nothing (no section, entry, or file), to the file itself or to another file of the skill.
  <!-- ail sdd.from: agent-instruction-language -->
- **E5** (induced) INL-5 fails a `SKILL.md` that opts in and routes to command
  files through a table, with no section of id `commands`; INL-6 one with an eval suite and no `done-when` section. Each
  is skipped when the skill does not need it, or when only a reference opts in.
  <!-- ail sdd.from: agent-instruction-language -->
- **E6** (induced) `skill check` on a skill that declares a section id twice
  exits 1 and names `INL-2` and the id.
  <!-- ail sdd.from: agent-instruction-language -->
- **E7** (induced) a skill opts in with `metadata.ail` in `SKILL.md` or with the
  tagged opt-in in a reference; the untagged `metadata.instruction-lang` and the untagged comment do not opt it in.
  <!-- ail sdd.from: skill-design#K19, instruction-model#R53 -->
- **E8** (induced) INL-7 fails as a warning when an opted-in file is not in canonical form, names that file and
  `instruction format`, and passes when every opted-in file is canonical or format refuses the file.
  <!-- ail sdd.decided-by: cyber-agentkit#710 -->
- **E9** (induced) INL-8 fails as a warning when a section, an entry, or the file root of an opted-in file has a
  coupling link its `depends` does not list, names that file and that link, and passes when every such link is declared.
  A `depends` on a file declares a link to a section of it; a `depends` on a section does not declare a link to the file
  as a whole. A URL, a `mailto` link, and a link inside a fence or inline code raise no warning.
  <!-- ail sdd.decided-by: cyber-agentkit#666 -->
- **E10** (induced) INL-1 fails a short key declared twice, a name that is no short key, a declaration that names no one whole target, a version in an import, and front matter that writes a declaration twice, in `SKILL.md` or in a reference.
  <!-- ail sdd.from: imports#{R3, R4, R5, R6, R13} -->
- **E11** (induced) INL-4 fails a declared file that is not there and an address that a key for a URL does not take. It says nothing of a declared file that is there outside the skill folder, an absolute path included, which is SHP-8's to report.
  <!-- ail sdd.from: imports#{R7, R8, R17} -->
- **E12** (induced) INL-8 counts a link as declared when a dependency covers it through a short key.
  <!-- ail sdd.from: imports#R21 -->
- **E13** (induced) INL-3 fails an address on a short key that names more than one section, as it fails a written target, and INL-4 does not.
  <!-- ail sdd.from: imports#R19 -->
- **E14** (induced) Of a file whose front matter writes a declaration twice, INL-4 says at an edge to its section that it cannot be read, and INL-5 and INL-6 are skipped with that reason when the file is `SKILL.md`. None says that the file did not opt in.
  <!-- ail sdd.from: imports#R5 -->
- **E15** (induced) The warning of a tool's key in the opt-in comment, which the check of a file gives, is in no outcome of the check of a skill.
  <!-- ail sdd.from: imports#R27 -->
- **E16** (induced) INL-4 fails a declared asset, used or not, and a dependency on one, that a run of the skill would not find. With no way to look for assets, they stay unchecked.
  <!-- ail sdd.from: 06318e45c -->
- **E17** (induced) the canonical form check is given the lookup of assets, so a file with an asset that is not there is reported under `INL-4` and not as out of canonical form.
  <!-- ail sdd.from: 1ab2e6698 -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a file of the skill declares short keys] --> D{what holds}
  D -->|"E10: a declaration cannot be used"| O10([INL-1 fails])
  D -->|"E11: a declared file is not there"| O11([INL-4 fails])
  D -->|"E12: a dependency covers a link through a short key"| O12([INL-8 passes])
  D -->|"E13: an address on a short key is ambiguous"| O13([INL-3 fails])
  D -->|"E14: a file writes a declaration twice"| O14([the message says it cannot be read])
  D -->|"E15: a file has only that warning"| O15([no outcome names it])
  D -->|"E16: a dependency names an asset no run would find"| O16([INL-4 fails])
  D -->|"E17: the canonical form check meets an asset"| O17([it is looked for])
```
