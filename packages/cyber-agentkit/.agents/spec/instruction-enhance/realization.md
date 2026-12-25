---
metadata:
  ail: "1.0"
  ail.implements.instruction-enhance: ./README.md
  ail.imports.section-history-command: ../../../src/section-history/section-history.command.ts
  ail.imports.judge-sections: ../../../src/section-judge/judge-sections.ts
  ail.imports.check-history: ../../../src/section-history/check-history.ts
  ail.imports.declared-sections: ../../../src/section-history/declared-sections.ts
  ail.imports.history-key: ../../../src/section-history/history-key.ts
  ail.imports.plan-enhance: ../../../src/section-enhance/plan-enhance.ts
  ail.imports.enhance: ../../../skills/enhance/SKILL.md
---

# Realization: instruction-enhance (the wording history)

The realization of the design criteria of [instruction-enhance](README.md) that the wording history carries; the
[history](history/realization.md) child holds its own: the pieces are in `src/section-history/`. The `history` commands call the declared-sections
reader (which finds the folder in the manifest, in the working folder or at a git ref), the pure history check, the
history key, and `retire` of `prose-update`, unchanged. The [judge](judge/realization.md) and [amend](amend/realization.md) children hold their own realizations.

## R1

- **R1.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`.
  <!-- ail sdd.from: section-history-command -->
- **R1.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.
  <!-- ail sdd.from: section-history-command -->
- **R1.3** (induced) judge -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E15`.
  <!-- ail sdd.from: judge-sections -->

## R2

- **R2.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`, `src/section-history/check-history.test.ts#E13`.
  <!-- ail sdd.from: check-history -->
- **R2.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`, `src/section-history/section-history.command.test.ts#E16`.
  <!-- ail sdd.from: section-history-command -->
- **R2.3** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E9`.
  <!-- ail sdd.from: judge-sections -->

## R23

- **R23.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`, `src/section-history/declared-sections.test.ts#E2`.
  <!-- ail sdd.from: declared-sections -->
- **R23.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.
  <!-- ail sdd.from: section-history-command -->

## R31

- **R31.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: declared-sections -->
- **R31.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E14`.
  <!-- ail sdd.from: section-history-command -->

## R32

- **R32.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E2`, `src/section-history/declared-sections.test.ts#E3`.
  <!-- ail sdd.from: declared-sections -->
- **R32.2** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`.
  <!-- ail sdd.from: history-key -->

## R33

- **R33.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: declared-sections -->

## R34

- **R34.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E10`.
  <!-- ail sdd.from: declared-sections -->
- **R34.2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E14`.
  <!-- ail sdd.from: check-history -->
- **R34.4** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E10`.
  <!-- ail sdd.from: declared-sections -->
- **R34.3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E17`, `src/section-history/section-history.command.test.ts#E18`.
  <!-- ail sdd.from: section-history-command -->
- **R34.5** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E8`.
  <!-- ail sdd.from: judge-sections -->

## R39

- **R39.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E12`.
  <!-- ail sdd.from: declared-sections -->
- **R39.2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E15`.
  <!-- ail sdd.from: check-history -->
- **R39.3** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E4`.
  <!-- ail sdd.from: history-key -->
- **R39.4** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E22`.
  <!-- ail sdd.from: section-history-command -->
- **R39.5** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E8`.
  <!-- ail sdd.from: judge-sections -->

## R42

- **R42.1** (induced) caller -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E14`, `src/section-history/declared-sections.test.ts#E15`.
  <!-- ail sdd.from: declared-sections -->
- **R42.2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E17`.
  <!-- ail sdd.from: check-history -->
- **R42.3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E24`.
  <!-- ail sdd.from: section-history-command -->
- **R42.4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E13`.
  <!-- ail sdd.from: plan-enhance -->

## R43

- **R43.1** (induced) caller -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E14`.
  <!-- ail sdd.from: declared-sections -->
- **R43.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E14`.
  <!-- ail sdd.from: plan-enhance -->
- **R43.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `stale-when`.
  <!-- ail sdd.from: enhance -->
