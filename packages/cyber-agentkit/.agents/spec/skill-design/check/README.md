---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skill-check: ../../../../skills/skill/references/check.md
---

# skill-design/check — an author knows whether a skill as written meets each aspect's criteria, without running it

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

## Use cases

### **UC3** — Check a skill as written (A3)

<!-- ail from: skill-check -->

(derived)

- **Trigger:** the author wants to know whether the skill is soundly built as written, meaning its structure,
  description, and instructions meet each aspect's criteria, before running it.
- **Entry points:** skill (primary): `/skill check [skill]`. Script: a check script that `/skill` ships, run without an
  agent, for CI; it covers only the checks a script can decide.
- **Inputs:** the skill, by name or path; the selected implementation for each aspect; optionally, a judge.
- **Success:** every aspect that has criteria, core or open, gets a pass or a fail. Each fail names the criterion it
  breaks and the part of the skill that breaks it. The checks a script can run give the same result without an agent,
  so they can run in CI. Nothing in the skill is run or changed.
  In an interactive run with failures, it ends by offering `fix`; nothing changes unless the author accepts.
- **Extensions:**
  - **UC3.1** (assumed) The skill cannot be found. `/skill` stops and names what it looked for.
    <!-- ail -->
  - **UC3.2** (assumed) The skill fails the Agent Skills specification. Those failures are reported, and the aspects are still
    checked in the same run.
    <!-- ail -->
  - **UC3.3** (assumed) The selected implementation for an aspect cannot be found. The default is used, as in UC1.3.
    <!-- ail -->
  - **UC3.4** (assumed) A criterion can only be decided by running the skill. It is reported as not checked and pointed to
    `test`, never as a pass.
    <!-- ail -->
  - **UC3.5** (assumed) CI gates on the check script, blocking only on critical failures. Each failure carries its severity;
    a critical one must be fixed before a commit, and a warning is reported and let through.
    <!-- ail -->
  - **UC3.6** (assumed) The skill is name-only: another skill loads it by name, and no user request should match it. Its
    description is checked for the form that declares the kind and for carrying nothing a request could match. The
    criteria on how it is matched to requests are reported as skipped, not as failures.
    <!-- ail -->
  - **UC3.7** (assumed) CI checks every skill in the repository with one command. The script finds each skill under a set of
    folders the author can change, naming several at once by glob, checks each skill once even when a symlink reaches
    it twice, and gives one summary and one exit code under the same policy.
    <!-- ail -->
  - **UC3.8** (assumed) The skill loads a reference by reading its bundled default file, where the `reference` skill is the way to
    load it. The default is the fallback for when that command cannot run, and reading it directly drops the user and
    plugin override tiers. The Shape check flags it, and the author decides whether to keep it.
    <!-- ail -->
  - **UC3.9** (assumed) The skill's evals are grouped in scopes (K11). An eval folder named for no instructions file fails; a
    trigger case with no ID of its own, and a stale case (K12), are warnings that name the scope and the input that
    changed.
    <!-- ail -->
  - **UC3.10** (assumed) The skill has no `## Done when` items. That is a warning for every skill, whoever wrote it and whether
    or not it has eval cases: it costs `skill test` the criteria it grades, not the skill its working. A done condition
    stated in prose, in any language, counts as one when the skill is read, with a warning that `skill test` cannot
    grade it.
    <!-- ail -->
  - **UC3.11** (assumed) The skill lacks a piece `/skill` writes but the skill does not need, such as a research record or the
    folder layout `/skill` itself uses. A user who checks a skill someone else wrote, or one from a repository that never
    used these conventions, sees critical failures only for what stops the skill working, makes it unsafe, or stops the
    eval cases it already has from running. The rest are warnings, whoever wrote the skill.
    <!-- ail -->
  - **UC3.12** (derived) The skill has an effect outside its own files that cannot be undone, such as powering the machine off, publishing, or merging. Its author wants to know before a test that the effect can be held back, and which cases would still make it.
    <!-- ail from: cyber-agentkit#749 -->
  - **UC3.13** (derived) A script of the skill names a path that holds only on its author's machine, such as the folder a Windows drive is mounted in. The author does not see it, since it works there.
    <!-- ail from: cyber-agentkit#749 -->
- **Example:** `/skill check release-notes` passes Intent, Criteria, Shape, and Security, and fails Trigger because the
  description says how the skill works instead of when to use it.

## Criteria

**Check (UC3)**

- **R17** (derived) Every aspect that has criteria, core or open, gets a pass, a fail, or a not checked. Each fail names the
  criterion and the part of the skill that breaks it.
  <!-- ail from: UC3 -->
- **R18** (derived) `check` changes no file and runs no part of the skill.
  <!-- ail from: UC3 -->
- **R19** (derived) The check script runs only the checks a script can decide, and each gives the same result as in
  `/skill check`. It reports every other check as not checked, needing `/skill check`, never as a pass. By default it
  exits non-zero only when a critical check it ran fails; under a fail-on-any policy, when any check it ran fails.
  <!-- ail from: UC3 -->
- **R20** (derived) A skill that fails the Agent Skills specification gets those failures reported, and every aspect is
  still checked in the same run.
  <!-- ail from: UC3.2 -->
- **R21** (derived) A criterion that only a run can decide is reported as not checked and points to `test`, never as a
  pass.
  <!-- ail from: UC3.4 -->
- **R139** (derived) Every check has a severity, critical or warning, and the report shows it on each failure. A check
  that names none is critical.
  <!-- ail from: UC3.5 -->
- **R140** (derived) A name-only skill is told by its description alone. `check` fails one whose description does not take
  the allowed form or carries trigger language, and reports each criterion on how a skill is matched to requests as
  skipped, never as a fail or a pass.
  <!-- ail from: UC3.6 -->
- **R141** (derived) Given no skill, the check script checks every skill under the folders it is given, or under
  `skills` and `.agents/skills` by default, where a folder may be a glob. A skill reached through more than one path
  is checked once. The report gives each skill's result and a summary, and the exit follows R19's policy over every
  check of every skill. Finding no skill is an error, not a pass.
  <!-- ail from: UC3.7 -->
- **R186** (derived) An eval folder with no instructions file of its name is a critical Shape failure. A trigger case with
  no ID of its own is a warning. Each stale case is a warning naming its scope and the input that changed, or that it
  has no entry, and a carried entry (R183) is shown as carried; finding them reads only files.
  <!-- ail from: UC3.9 -->
- **R201** (derived) A skill with no done condition fails the check that it has one as a warning, never as critical. A
  skill that states its done condition only in prose, in any language and any wording, passes that check when `check`
  reads it, with a warning that its criteria have no IDs to grade; the check script alone cannot tell prose and grades
  it as missing.
  <!-- ail from: UC3.10 -->
- **R231** (derived) A check is critical only when what it checks is needed for the skill to work, to be safe, or for
  `skill test` to run the eval cases the skill has. A piece only `/skill`'s own workflow uses, or one only eval cases
  would need on a skill that has none, is a warning. Whose skill it is never changes a check's severity.
  <!-- ail from: UC3.11 -->
- **R164** (derived) A skill whose body reads a reference's bundled `<name>.default.md` directly, where it should load the
  reference with the `reference` skill, gets a Shape failure that names the file and the step. Reading the default is
  not flagged when the step makes it the fallback for a command that cannot run.
  <!-- ail from: UC3.8 -->

**Effects (UC3.12)**

- **R347** (derived) A skill may declare the effects it has outside its own files, each by an area and a name, such as `system:power`. For each one, `check` warns when it is made in more than one script, when the script that makes it takes no override or dry-run switch from the environment, or when that script calls the command by its path, where no stub can replace it. (UC3.12)
  <!-- ail from: UC3.12, cyber-agentkit#749 -->
- **R348** (derived) For a skill that declares effects, `check` warns of each outcome case that neither stubs the commands that make them nor is marked as having an outside effect. A case can say that it reaches none, and saying so does not make it stale. (UC3.12)
  <!-- ail from: UC3.12, cyber-agentkit#749 -->
- **R349** (derived) `check` warns of a script that powers the machine off, publishes, or merges when the skill does not declare the effect, naming the line. (UC3.12)
  <!-- ail from: UC3.12, cyber-agentkit#749 -->
- **R350** (assumed) A skill that declares no effect, and whose scripts make none that can be found, is checked and reported as before. (UC3.12)
  <!-- ail from: UC3.12 -->

**Portable scripts (UC3.13)**

- **R351** (derived) `check` warns of a script of the skill that names a user's home folder, a Windows drive, or the folder a drive or disk is mounted in, and names the line. A comment, and a path built from a variable, are no such name. (UC3.13)
  <!-- ail from: UC3.13, cyber-agentkit#749 -->

## Open questions

None.
