---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skill-doctor: ../../../../skills/skill/references/doctor.md
---

# skill-design/doctor — a skill's user knows whether its references work as installed and configured here

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

`doctor` is its own command, not a mode of `check`. `check` reads a skill as written, against the aspects. `doctor`
reads a skill as this machine and this repository resolve the references it loads, so a managed policy, a
repository, or a user override is part of what it examines. `reference` gets no `doctor`: `reference check` already
composes each name as `load` does here, and covering a reference's variants belongs in that reference's test cases.

## Use cases

### **UC28** — Examine whether a skill's references work here (A8)

<!-- ail sdd.from: skill-doctor -->

(derived)

- **Trigger:** a skill misbehaves in one repository, a team that customizes references updates a plugin, or a
  session-start hook wants an early warning.
- **Entry points:** skill (primary): `/skill doctor [skills...]`. Script: `skill doctor [skills...]`, run without an
  agent.
- **Inputs:** skill names or folders, or none.
- **Success:** each skill is found as `skill where` finds it. Its references are the names its load lines give, read
  as `reference uses` reads them from what the skill actually loads: its `SKILL.md` and every file it links or names,
  and every file those link, wherever each sits, so a skill that does not follow the Agent Skills layout is still
  read whole. Each name is checked as `reference check` composes it here, the skill's own default joined; for an
  interface whose implementations it loads, the interface and each implementation a load may return. The report gives, per reference, the tiers that answer it,
  the file on top, and each failure or warning with what the user can do. Nothing is written.
- **Extensions:**
  - **UC28.1** (assumed) No skill is named: every skill each checked harness loads here is examined, and the report says
    when some harness's skill folders are not verified.
    <!-- ail -->
  - **UC28.2** (assumed) A named skill is not found, or two skills share the name: a usage error, or the folders to choose
    from, and nothing is examined.
    <!-- ail -->
  - **UC28.3** (assumed) A load line inside a fenced example, or in a file nothing the skill reads links to, such as an unlinked
    `README.md` or its `evals/`, is not a load.
    <!-- ail -->
  - **UC28.4** (assumed) A file only one harness reads, such as one under the skill's `agents/` folder, is read only when that
    harness is checked, and only once research verifies which harness reads it; until then it is not read, and the
    report says so. Codex's `agents/openai.yaml` is verified: when Codex is checked, the report warns where Codex
    would ignore the file or one of its icons.
    <!-- ail -->
  - **UC28.6** (assumed) By default the harness running now is checked. When none is detected, the report says so and reads
    only the harness-neutral files: `SKILL.md` and what it loads. On request, every harness detected on this machine
    is checked instead, and the report is given per harness.
    <!-- ail -->
  - **UC28.5** (assumed) A file the skill reads from outside `references/` and `assets/` is a layout matter for `check`, which
    gives pass or fail at development time: the report passes it on as a note pointing to `check`, never a failure.
    <!-- ail -->
- **Example:** the `issue` skill loads the tracker capabilities for the repository's host, and the repository's
  override of the GitHub one leaves out a required section. `skill doctor issue` reports that implementation as
  failed, names the repository's file, and says `reference customize` revises it.

## Criteria

**Doctor (UC28)**

- **R169** (derived) `doctor` writes nothing, whatever it finds, and exits 1 only when a reference fails; a warning alone
  exits 0.
  <!-- ail sdd.from: UC28 -->
- **R170** (derived) Each failure and warning names the file on top and an action: the command that owns the repair, or
  who to ask when a managed policy or a plugin answers.
  <!-- ail sdd.from: UC28 -->
- **R171** (derived) Every name a load line gives in `SKILL.md`, or in a file reached from it through links, is
  reported, wherever the file sits; a name shown only in a fenced example, or in a file nothing reached links to, is
  never reported.
  <!-- ail sdd.from: UC28, UC28.3 -->
- **R172** (derived) A layout problem, or a harness's file not read, is a note and never changes the exit value.
  <!-- ail sdd.from: UC28.4, UC28.5 -->
- **R173** (derived) A harness's own file is examined only in the report for that harness; with no harness
  detected, no harness's own file is examined.
  <!-- ail sdd.from: UC28.4, UC28.6 -->
- **R174** (derived) Without the request, only the running harness is checked, even when others are installed; with it,
  each harness detected here gets a report of its own, and the exit value is 1 when any of them has a failure.
  <!-- ail sdd.from: UC28.6 -->

## Open questions

None.
