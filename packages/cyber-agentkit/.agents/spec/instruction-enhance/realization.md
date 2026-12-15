# Realization: instruction-enhance (the wording history)

The realization of the design criteria of [instruction-enhance](README.md) and its [history](history/README.md) child that
the wording history carries: the pieces are in `src/section-history/`. The `history` commands call the declared-sections
reader (which finds the folder in the manifest, in the working folder or at a git ref), the pure history check, the
history key, and `retire` of `prose-update`, unchanged. The judge and amend children are not realized here.

## instruction-enhance#R1

- R1-E1 (induced, from section-history.command.ts) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`.
- R1-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.

## instruction-enhance#R2

- R2-E1 (induced, from check-history.ts) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`.
- R2-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`.

## instruction-enhance#R23

- R23-E1 (induced, from declared-sections.ts) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`, `src/section-history/declared-sections.test.ts#E2`.
- R23-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.

## instruction-enhance#R3

- R3-E1 (induced, from declared-sections.ts) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
- R3-E2 (induced, from history-key.ts) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`, `src/section-history/history-key.test.ts#E2`.
- R3-E3 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E12`.

## instruction-enhance#R4

- R4-E1 (induced, from history-key.ts) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E3`.
- R4-E2 (induced, from check-history.ts) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E8`.

## instruction-enhance#R5

- R5-E1 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.

## instruction-enhance#R6

- R6-E1 (induced, from check-history.ts) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`.
- R6-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E2`, `src/section-history/section-history.command.test.ts#E11`.

## instruction-enhance#R7

- R7-E1 (induced, from check-history.ts) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`.
- R7-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E11`.

## instruction-enhance#R8

- R8-E1 (induced, from declared-sections.ts) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E7`.
- R8-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E4`.

## instruction-enhance#R9

- R9-E1 (induced, from declared-sections.ts) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E5`.
- R9-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`.

## instruction-enhance#R24

- R24-E1 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E8`, `src/section-history/section-history.command.test.ts#E9`, `src/section-history/section-history.command.test.ts#E10`.

## instruction-enhance#R25

- R25-E1 (induced, from check-history.ts) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E3`.
- R25-E2 (induced, from section-history.command.ts) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E2`.
