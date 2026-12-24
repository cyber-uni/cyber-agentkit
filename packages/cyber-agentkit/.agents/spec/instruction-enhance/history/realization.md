---
metadata:
  ail: "1.0"
  ail.implements.history: ./README.md
  ail.imports.section-history-command: ../../../../src/section-history/section-history.command.ts
  ail.imports.check-history: ../../../../src/section-history/check-history.ts
  ail.imports.declared-sections: ../../../../src/section-history/declared-sections.ts
  ail.imports.history-key: ../../../../src/section-history/history-key.ts
---

# Realization: instruction-enhance history

The [history](README.md) design criteria are realized in `src/section-history/`. The `history` commands call the
declared-sections reader (which finds the folder in the manifest, in the working folder or at a git ref), the pure history
check, the history key, and `retire` of `prose-update`, unchanged.

## R3

- **R3.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: declared-sections -->
- **R3.2** (induced) commands -> key: [key intent](../../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`, `src/section-history/history-key.test.ts#E2`.
  <!-- ail sdd.from: history-key -->
- **R3.3** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E12`.
  <!-- ail sdd.from: section-history-command -->

## R4

- **R4.1** (induced) commands -> key: [key intent](../../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E3`.
  <!-- ail sdd.from: history-key -->
- **R4.2** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E8`.
  <!-- ail sdd.from: check-history -->
- **R4.3** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E15`.
  <!-- ail sdd.from: section-history-command -->

## R5

- **R5.1** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
  <!-- ail sdd.from: section-history-command -->

## R6

- **R6.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`.
  <!-- ail sdd.from: check-history -->
- **R6.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E2`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: section-history-command -->

## R7

- **R7.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`.
  <!-- ail sdd.from: check-history -->
- **R7.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: section-history-command -->

## R8

- **R8.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E7`.
  <!-- ail sdd.from: declared-sections -->
- **R8.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E4`.
  <!-- ail sdd.from: section-history-command -->

## R9

- **R9.1** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`.
  <!-- ail sdd.from: section-history-command -->

## R24

- **R24.1** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E8`, `src/section-history/section-history.command.test.ts#E9`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R25

- **R25.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: check-history -->
- **R25.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E2`.
  <!-- ail sdd.from: section-history-command -->

## R26

- **R26.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E7`, `src/section-history/check-history.test.ts#E10`.
  <!-- ail sdd.from: check-history -->
- **R26.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E14`.
  <!-- ail sdd.from: section-history-command -->

- **R26.3** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E11`.
  <!-- ail sdd.from: declared-sections -->
- **R26.4** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E19`, `src/section-history/section-history.command.test.ts#E20`.
  <!-- ail sdd.from: section-history-command -->

## R27

- **R27.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: declared-sections -->

## R28

- **R28.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E6`.
  <!-- ail sdd.from: declared-sections -->
- **R28.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E3`.
  <!-- ail sdd.from: section-history-command -->

## R29

- **R29.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: check-history -->

## R30

- **R30.1** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
  <!-- ail sdd.from: section-history-command -->

## R38

- **R38.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E13`.
  <!-- ail sdd.from: declared-sections -->
- **R38.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E21`.
  <!-- ail sdd.from: section-history-command -->

## R35

- **R35.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E11`.
  <!-- ail sdd.from: check-history -->
- **R35.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E13`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R37

- **R37.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E9`, `src/section-history/check-history.test.ts#E1`.
  <!-- ail sdd.from: check-history -->

## R40

- **R40.1** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R41

- **R41.1** (induced) commands -> reader: [declared intent](../../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: declared-sections -->
- **R41.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E23`.
  <!-- ail sdd.from: section-history-command -->

## R62

- **R62.1** (induced) commands -> check: [check intent](../../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E17`.
  <!-- ail sdd.from: check-history -->
- **R62.2** (induced) caller -> commands: [commands intent](../../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E24`.
  <!-- ail sdd.from: section-history-command -->
