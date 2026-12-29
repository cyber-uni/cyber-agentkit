---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.enhance: ../enhance/README.md
  ail.imports.instruction-model: ../../instruction-model/README.md
  ail.imports.skill-fix: ../../../../skills/skill/references/fix.md
---

# skill-design/fix — the failures that check or test found are repaired

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

## Use cases

### **UC4** — Fix what check or test found (A4)

<!-- ail sdd.from: skill-fix -->

(derived)

- **Trigger:** failures were reported, by a `check` or `test` run that just ended or by an earlier result, and the
  author, or an agent, wants them repaired.
- **Entry points:** skill (primary): `/skill fix [skill]`, or accepting the offer at the end of `check` or `test`.
- **Inputs:** the skill; the failures, from the latest `check` or `test` result in the session, or else from running
  `check`, and `test` only when the author asks for it; the selected implementation for each aspect; optionally, a
  judge.
- **Success:** each failure is repaired, or reported as not repaired with the reason. Each change touches only what a
  failure named. The checks that failed are run again and pass.
- **Extensions:**
  - **UC4.1** (assumed) The skill cannot be found. `/skill` stops and names what it looked for.
    <!-- ail -->
  - **UC4.2** (assumed) There are no failures. `/skill` says there is nothing to fix and leaves the skill unchanged.
    <!-- ail -->
  - **UC4.3** (assumed) A repair needs a decision only the author can make, such as changing the Intent. The author is asked;
    with no author present, the failure is reported as not repaired.
    <!-- ail -->
  - **UC4.4** (assumed) A repair makes another criterion fail. With the author present, `/skill` shows both criteria and the
    author keeps the change, undoes it, or asks for another repair. With no author present, the repair is undone and
    both criteria are reported.
    <!-- ail -->
  - **UC4.5** (assumed) The skill came from an installed plugin. Before the first edit, `/skill` says that a plugin update will
    overwrite it, then edits, and offers to file an issue with the plugin's source. With no author present, no issue is
    filed.
    <!-- ail -->
  - **UC4.6** (assumed) The selected implementation for an aspect cannot be found. The default is used, as in UC1.3.
    <!-- ail -->
  - **UC4.7** (assumed) The `test` result warns that a criterion passes without the skill too in some cases (UC6.30). `fix`
    drafts a harder case for each, one where the natural move without the skill breaks the criterion, runs it, and
    keeps it when the baseline fails and the skill passes. When the author says the behavior is meant to hold without
    the skill, the case is marked a guard instead. `test` itself drafts no case.
    <!-- ail -->
- **Example:** `check` fails Trigger on `release-notes` and offers `fix`. The author accepts, `fix` adds when-not-to-use
  lines to the description, and `check` then passes Trigger.

## Criteria

**Fix (UC4)**

- **R36** (derived) `fix` repairs the failures in the latest `check` or `test` result of the session. With none, it runs
  `check`, and runs `test` only when the author asks.
  <!-- ail sdd.from: UC4 -->
- **R37** (derived) Each failure is repaired or reported as not repaired, with the reason.
  <!-- ail sdd.from: UC4 -->
- **R38** (derived) No part of the skill changes that no failure named.
  <!-- ail sdd.from: UC4 -->
- **R39** (derived) After repairing, `fix` runs the failed checks again and reports their result.
  <!-- ail sdd.from: UC4 -->
- **R193** (derived) A test `fix` runs after repairing covers the cases that failed and the cases its repair made stale (K12),
  not every case.
  <!-- ail sdd.from: UC4 -->
- **R40** (derived) With no failures, `fix` says there is nothing to fix and leaves the skill unchanged.
  <!-- ail sdd.from: UC4.2 -->
- **R41** (derived) A repair that needs a decision only the author can make is asked, with the Stop outcome R167
  states. With no author present, the failure is reported as not repaired.
  <!-- ail sdd.from: UC4.3 -->
- **R42** (derived) When a change makes another criterion fail, the author is shown both criteria and keeps the
  change, undoes it, or asks for another repair. With no author present, the change is undone and both criteria are
  reported.
  <!-- ail sdd.from: UC4.4 -->
- **R165** (derived) `fix` and `enhance` never replace a load through the `reference` skill with a direct read of the
  reference's bundled default, and repair a flagged one by loading it through the `reference` skill.
  <!-- ail sdd.from: UC4, enhance#UC5 -->
- **R197** (derived) `fix` and `enhance` meet each criterion a `test` result lists as passing without the skill too
  with a harder case for it, added through the `case` command and kept only when its baseline runs fail and its runs
  with the skill pass, or with a guard mark when the author says so. Neither removes, weakens, or stops testing the
  criterion, or marks a guard on its own judgment. `test` drafts no case.
  <!-- ail sdd.from: UC4.7, enhance#UC5 -->
- **R43** (derived) `fix` edits a skill that came from an installed plugin. Before the first edit it says that a plugin
  update will overwrite the change, and after it offers to file an issue with the plugin's source. With no author
  present, no issue is filed.
  <!-- ail sdd.from: UC4.5 -->

## Open questions

None.
