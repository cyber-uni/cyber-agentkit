---
metadata:
  ail: "1.0"
  ail.implements.judge: ./README.md
  ail.imports.judge-sections: ../../../../src/section-judge/judge-sections.ts
---

# Realization: instruction-enhance judge

The [judge](README.md) design criteria are realized in `src/section-judge/`: `judgeSections`, `judgeInstructionFile`, and the `instruction judge` subcommand, over the declared-sections reader and `classify` of `prose-update`, unchanged.

## R10

- **R10.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`.
  <!-- ail sdd.from: judge-sections -->

## R11

- **R11.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E10`.
  <!-- ail sdd.from: judge-sections -->

## R12

- **R12.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E14`.
  <!-- ail sdd.from: judge-sections -->
- **R12.2** (induced) judge -> classify: [classify intent](../../../../src/prose-update/classify.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E12`, `src/section-judge/judge-sections.test.ts#E16`.
  <!-- ail sdd.from: judge-sections -->

## R13

- **R13.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E4`.
  <!-- ail sdd.from: judge-sections -->

## R14

- **R14.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E6`, `src/section-judge/judge-sections.test.ts#E7`, `src/section-judge/judge-sections.test.ts#E17`.
  <!-- ail sdd.from: judge-sections -->

## R15

- **R15.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E9`.
  <!-- ail sdd.from: judge-sections -->

## R36

- **R36.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E5`, `src/section-judge/judge-sections.test.ts#E11`.
  <!-- ail sdd.from: judge-sections -->
- **R36.2** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E20`, `src/section-judge/judge-sections.test.ts#E21`.
  <!-- ail sdd.from: judge-sections -->
- **R36.3** (induced) judge -> run: [run intent](../../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: judge-sections -->

## R50

- **R50.1** (induced) caller -> judge: [judge intent](../../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E19`.
  <!-- ail sdd.from: judge-sections -->
