---
implements:
  - ../../.agents/spec/skill-design/check/README.md
tests:
  - instruction-checks.test.ts
  - skill.command.test.ts
sources:
  cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
imports:
  agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  skill-design: ../../.agents/spec/skill-design/README.md
  instruction-model: ../../.agents/spec/instruction-model/README.md
metadata:
  ail: "1.0"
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
