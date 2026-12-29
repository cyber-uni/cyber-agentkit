---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skillify: ../skillify/README.md
  ail.imports.skill-create: ../../../../skills/skill/references/create.md
---

# skill-design/create — an author gets a working skill from a described job

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

## Use cases

### **UC1** — Create a skill for a described job (A1)

<!-- ail sdd.from: skill-create -->

(derived)

- **Trigger:** the author wants an agent to do a job repeatably, and has no skill for it.
- **Entry points:** skill (primary): `/skill create [description]`.
- **Inputs:** the author's description of the job; the selected implementation for each aspect (the default unless
  customized); where the skill goes.
- **Success:** the skill exists at the chosen location. It meets the Agent Skills specification and each core aspect's
  criteria, and Verification has passed against the Criteria. The author approved the output of Intent, Criteria, Shape,
  and Trigger before each was written.
- **Extensions:**
  - **UC1.1** (assumed) A skill with that name already exists. `/skill` stops without overwriting it and points to `check`, `fix`,
    or `enhance`.
    <!-- ail -->
  - **UC1.2** (assumed) The author rejects an aspect's draft. That aspect is redrafted, and any aspect approved after it is
    reopened.
    <!-- ail -->
  - **UC1.3** (assumed) The selected implementation for an aspect cannot be found. That aspect uses the default, and the author is
    told which aspect fell back and which implementation was missing.
    <!-- ail -->
  - **UC1.4** (assumed) Verification fails. The skill stays in place, and the failing criteria are reported so `fix` can repair
    them.
    <!-- ail -->
  - **UC1.5** (assumed) The author stops partway. The aspects already approved stay on disk.
    <!-- ail -->
  - **UC1.6** (assumed) Research finds an existing skill that already does the job. `/skill` names it and asks whether to adopt
    it, extend it, or build anyway, before any Criteria is written; on adopt, it creates nothing.
    <!-- ail -->
- **Example:** `/skill create "summarize a PR for release notes"`. The author approves the intent, two criteria, a
  single-file shape, and the trigger description; Verification runs the two criteria against a sample PR.

## Criteria

**Create (UC1, UC2)**

- **R5** (derived) `create` drafts Intent, researches it, then drafts Criteria, Shape, and Trigger in that order, then builds
  the skill, then runs `test`.
  <!-- ail sdd.from: UC1 -->
- **R6** (derived) At `ask`, no aspect's output is written before the author approves it.
  <!-- ail sdd.from: UC1, skillify#UC2 -->
- **R7** (derived) When a skill with that name exists at the chosen location, the command stops, leaves it unchanged,
  and points to `check`, `fix`, and `enhance`.
  <!-- ail sdd.from: UC1.1, skillify#UC2.4 -->
- **R8** (derived) When the author rejects an aspect's draft, that aspect is redrafted, and every aspect after it in K2's
  order that was approved is reopened.
  <!-- ail sdd.from: UC1.2 -->
- **R9** (derived) When the last step's `test` fails, the skill stays in place and the failing criteria are reported.
  <!-- ail sdd.from: UC1.4, skillify#UC2.4 -->
- **R10** (derived) When the author stops partway, every aspect already approved stays on disk.
  <!-- ail sdd.from: UC1.5, skillify#UC2.4 -->
- **R152** (derived) Before Criteria is drafted, the skill's research is recorded: a linked research record, a quick
  prior-art search, or a skip with its reason, through a Research implementation a team can swap.
  <!-- ail sdd.from: UC1 -->
- **R153** (derived) When Research finds an existing skill that does the job, `create` stops at every autonomy level,
  names that skill, and asks whether to adopt it, with no `SKILL.md` written before the answer, as the Stop outcome
  R167 states.
  <!-- ail sdd.from: UC1.6 -->
- **R187** (derived) When the job has more than one part that runs on its own, such as commands, modes, or steps, the Shape
  draft gives each part its own instructions file (K10) and eval folder, and Verification writes each part's outcome
  cases in its folder. A job with one part keeps its instructions in `SKILL.md` and its cases in the root scope. Every
  case `create` writes carries an ID.
  <!-- ail sdd.from: UC1 -->

## Open questions

None.
