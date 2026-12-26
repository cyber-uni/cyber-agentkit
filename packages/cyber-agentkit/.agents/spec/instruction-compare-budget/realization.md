---
metadata:
  ail: "1.0"
  ail.imports.instruction-cases: ../../../src/instruction-design/instruction-cases.spec.md
  ail.imports.compare-budget: ../../../src/instruction-design/compare-budget.spec.md
  ail.implements.instruction-compare-budget: ./spec.md
---

# Realization: an author compares two wordings with enough runs to trust, without spending past a budget

## R1

- **R1.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E1`, `src/instruction-design/instruction-compare-budget.command.test.ts#E1`.
  <!-- ail sdd.from: instruction-cases -->

## R2

- **R2.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E2`, `src/instruction-design/instruction-compare-budget.command.test.ts#E2`.
  <!-- ail sdd.from: instruction-cases -->

## R3

- **R3.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E3`, `src/instruction-design/instruction-compare-budget.command.test.ts#E3`.
  <!-- ail sdd.from: instruction-cases -->

## R4

- **R4.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E4`.
  <!-- ail sdd.from: instruction-cases -->

## R5

- **R5.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E5`.
  <!-- ail sdd.from: instruction-cases -->

## R6

- **R6.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E1`.
  <!-- ail sdd.from: compare-budget -->
- **R6.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R14: with --plan reports the estimate, the budget, and over, and starts no run`.
  <!-- ail sdd.from: instruction-compare-budget#R6 -->

## R7

- **R7.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E1`.
  <!-- ail sdd.from: compare-budget -->
- **R7.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R7: counts the judge calls when a judge is named`.
  <!-- ail sdd.from: instruction-compare-budget#R7 -->

## R8

- **R8.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E13`.
  <!-- ail sdd.from: compare-budget -->
- **R8.2** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E14`.
  <!-- ail sdd.from: compare-budget -->

## R9

- **R9.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E2`.
  <!-- ail sdd.from: compare-budget -->
- **R9.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R9: prices the next comparison from what the last saved one cost per run`.
  <!-- ail sdd.from: instruction-compare-budget#R9 -->

## R10

- **R10.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E3`.
  <!-- ail sdd.from: compare-budget -->

## R11

- **R11.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E4`.
  <!-- ail sdd.from: compare-budget -->
- **R11.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R11: starts no run over the run limit, and R12: says the estimate, the budget, and how to go on`.
  <!-- ail sdd.from: instruction-compare-budget#R11 -->

## R12

- **R12.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E12`.
  <!-- ail sdd.from: compare-budget -->
- **R12.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R11: starts no run over the run limit, and R12: says the estimate, the budget, and how to go on`.
  <!-- ail sdd.from: instruction-compare-budget#R12 -->

## R13

- **R13.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E4`.
  <!-- ail sdd.from: compare-budget -->
- **R13.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R13: starts at both limits without asking`.
  <!-- ail sdd.from: instruction-compare-budget#R13 -->

## R14

- **R14.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R14: with --plan reports the estimate, the budget, and over, and starts no run`.
  <!-- ail sdd.from: instruction-compare-budget#R14 -->

## R15

- **R15.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E11`.
  <!-- ail sdd.from: compare-budget -->

## R16

- **R16.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R16: refuses a budget limit that is not positive, or a run limit that is not whole, and starts no run`.
  <!-- ail sdd.from: instruction-compare-budget#R16 -->

## R17

- **R17.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E5`.
  <!-- ail sdd.from: compare-budget -->
- **R17.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R17: takes the compare budget, else the test budget, the repository or user set`.
  <!-- ail sdd.from: instruction-compare-budget#R17 -->

## R18

- **R18.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E5`.
  <!-- ail sdd.from: compare-budget -->

## R19

- **R19.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E6`.
  <!-- ail sdd.from: compare-budget -->
- **R19.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R19: reads neither the shipped test budget nor a plugin's compare budget`.
  <!-- ail sdd.from: instruction-compare-budget#R19 -->

## R20

- **R20.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E7`.
  <!-- ail sdd.from: compare-budget -->

## R21

- **R21.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E8`.
  <!-- ail sdd.from: compare-budget -->

## R22

- **R22.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E8`.
  <!-- ail sdd.from: compare-budget -->

## R23

- **R23.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E9`.
  <!-- ail sdd.from: compare-budget -->
- **R23.2** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R23: tells the author a budget heading was not read`.
  <!-- ail sdd.from: instruction-compare-budget#R23 -->

## R24

- **R24.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E5`.
  <!-- ail sdd.from: compare-budget -->

## R25

- **R25.1** (assumed) author -> documentation: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R25: %s states the default run count, the budget, and how to set it`.
  <!-- ail sdd.from: instruction-compare-budget#R25 -->

## R26

- **R26.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R26: refuses a run count that is not a positive whole number, and starts no run`.
  <!-- ail sdd.from: instruction-compare-budget#R26 -->

## R27

- **R27.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R27: passes a criterion whose threshold is above the planned runs when every counted run meets it`.
  <!-- ail sdd.from: instruction-compare-budget#R27 -->

## R28

- **R28.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R28: does not count a run lost to a ${fault} fault`.
  <!-- ail sdd.from: instruction-compare-budget#R28 -->

## R29

- **R29.1** (assumed) command -> compare: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R29: runs a started comparison to its end though it spends more than the budget`.
  <!-- ail sdd.from: instruction-compare-budget#R29 -->

## R30

- **R30.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E6`.
  <!-- ail sdd.from: compare-budget -->

## R31

- **R31.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E10`.
  <!-- ail sdd.from: compare-budget -->

## R32

- **R32.1** (assumed) author -> documentation: integration test `src/instruction-design/instruction-compare-budget.command.test.ts` `R32: %s says how to choose the run count`.
  <!-- ail sdd.from: instruction-compare-budget#R32 -->

## R33

- **R33.1** (assumed) command -> budget: [budget intent](../../../src/instruction-design/compare-budget.spec.md#intent). Tests: vitest tests `src/instruction-design/compare-budget.test.ts#E5`.
  <!-- ail sdd.from: compare-budget -->

## R34

- **R34.1** (assumed) command -> planner: [planning intent](../../../src/instruction-design/instruction-cases.spec.md#intent). Tests: vitest tests `src/instruction-design/instruction-cases.test.ts#E4`.
  <!-- ail sdd.from: instruction-cases -->
