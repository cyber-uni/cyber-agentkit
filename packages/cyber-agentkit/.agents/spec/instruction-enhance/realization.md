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
  ail.imports.enhance-files: ../../../src/section-enhance/enhance-files.ts
  ail.imports.apply-enhancement: ../../../src/section-enhance/apply-enhancement.ts
  ail.imports.adopt-sections: ../../../src/section-enhance/adopt-sections.ts
  ail.imports.recognise-sections: ../../../src/section-enhance/recognise-sections.ts
  ail.imports.parse-instruction-file: ../../../src/instruction-language/parse-instruction-file.ts
  ail.imports.heading-annotation-run: ../../../src/instruction-language/heading-annotation-run.ts
---

# Realization: instruction-enhance (the wording history)

The realization of the design criteria of [instruction-enhance](README.md) and its [history](history/README.md) child that
the wording history carries: the pieces are in `src/section-history/`. The `history` commands call the declared-sections
reader (which finds the folder in the manifest, in the working folder or at a git ref), the pure history check, the
history key, and `retire` of `prose-update`, unchanged. The judge child is realized in `src/section-judge/`: `judgeSections`, `judgeInstructionFile`, and the `instruction judge` subcommand, over the declared-sections reader and `classify` of `prose-update`, unchanged. The amend child is realized in `src/section-enhance/`: `planEnhance` (what to offer), `applyEnhancement` (one approved write, found by id), and `enhanceInstructionFiles` with the `instruction enhance` subcommand, over the judge and the declared-sections reader; the opt-in and the tagging of an existing `AGENTS.md` are `recogniseSections` (which sections are a plugin's, K8) and `adoptSections` (the marker and the ids), planned in `planEnhance` and written by `enhanceInstructionFiles` on the owner's approval; whether an owner already covers a missing section (R46), that a present section's "Stale when" test is met (R57), and that the global file is always passed (R55) are the `enhance` skill's agent's, checked by its eval.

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

## R3

- **R3.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: declared-sections -->
- **R3.2** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`, `src/section-history/history-key.test.ts#E2`.
  <!-- ail sdd.from: history-key -->
- **R3.3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E12`.
  <!-- ail sdd.from: section-history-command -->

## R4

- **R4.1** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E3`.
  <!-- ail sdd.from: history-key -->
- **R4.2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E8`.
  <!-- ail sdd.from: check-history -->
- **R4.3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E15`.
  <!-- ail sdd.from: section-history-command -->

## R5

- **R5.1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
  <!-- ail sdd.from: section-history-command -->

## R6

- **R6.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`.
  <!-- ail sdd.from: check-history -->
- **R6.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E2`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: section-history-command -->

## R7

- **R7.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`.
  <!-- ail sdd.from: check-history -->
- **R7.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: section-history-command -->

## R8

- **R8.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E7`.
  <!-- ail sdd.from: declared-sections -->
- **R8.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E4`.
  <!-- ail sdd.from: section-history-command -->

## R9

- **R9.1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`.
  <!-- ail sdd.from: section-history-command -->

## R24

- **R24.1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E8`, `src/section-history/section-history.command.test.ts#E9`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R25

- **R25.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: check-history -->
- **R25.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E2`.
  <!-- ail sdd.from: section-history-command -->

## R26

- **R26.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E7`, `src/section-history/check-history.test.ts#E10`.
  <!-- ail sdd.from: check-history -->
- **R26.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E14`.
  <!-- ail sdd.from: section-history-command -->

- **R26.3** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E11`.
  <!-- ail sdd.from: declared-sections -->
- **R26.4** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E19`, `src/section-history/section-history.command.test.ts#E20`.
  <!-- ail sdd.from: section-history-command -->

## R27

- **R27.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: declared-sections -->

## R28

- **R28.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E6`.
  <!-- ail sdd.from: declared-sections -->
- **R28.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E3`.
  <!-- ail sdd.from: section-history-command -->

## R29

- **R29.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: check-history -->

## R30

- **R30.1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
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

## R38

- **R38.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E13`.
  <!-- ail sdd.from: declared-sections -->
- **R38.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E21`.
  <!-- ail sdd.from: section-history-command -->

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

## R35

- **R35.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E11`.
  <!-- ail sdd.from: check-history -->
- **R35.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E13`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R37

- **R37.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E9`, `src/section-history/check-history.test.ts#E1`.
  <!-- ail sdd.from: check-history -->

## R40

- **R40.1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: section-history-command -->

## R41

- **R41.1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: declared-sections -->
- **R41.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E23`.
  <!-- ail sdd.from: section-history-command -->

## R10

- **R10.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`.
  <!-- ail sdd.from: judge-sections -->

## R11

- **R11.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E10`.
  <!-- ail sdd.from: judge-sections -->

## R12

- **R12.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E14`.
  <!-- ail sdd.from: judge-sections -->
- **R12.2** (induced) judge -> classify: [classify intent](../../../src/prose-update/classify.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E12`, `src/section-judge/judge-sections.test.ts#E16`.
  <!-- ail sdd.from: judge-sections -->

## R13

- **R13.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E4`.
  <!-- ail sdd.from: judge-sections -->

## R14

- **R14.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E6`, `src/section-judge/judge-sections.test.ts#E7`, `src/section-judge/judge-sections.test.ts#E17`.
  <!-- ail sdd.from: judge-sections -->

## R15

- **R15.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E9`.
  <!-- ail sdd.from: judge-sections -->

## R36

- **R36.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E5`, `src/section-judge/judge-sections.test.ts#E11`.
  <!-- ail sdd.from: judge-sections -->
- **R36.2** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E20`, `src/section-judge/judge-sections.test.ts#E21`.
  <!-- ail sdd.from: judge-sections -->
- **R36.3** (induced) judge -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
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

## R50

- **R50.1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E19`.
  <!-- ail sdd.from: judge-sections -->

## R17

- **R17.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E3`.
  <!-- ail sdd.from: plan-enhance -->
- **R17.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E5`.
  <!-- ail sdd.from: enhance-files -->

## R18

- **R18.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E1`.
  <!-- ail sdd.from: apply-enhancement -->
- **R18.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E2`.
  <!-- ail sdd.from: enhance-files -->

## R19

- **R19.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E1`, `src/section-enhance/enhance.command.test.ts#E2`, `src/section-enhance/enhance.command.test.ts#E5`.
  <!-- ail sdd.from: enhance-files -->
- **R19.2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E5`, `src/section-enhance/apply-enhancement.test.ts#E8`.
  <!-- ail sdd.from: apply-enhancement -->

## R20

- **R20.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E4`.
  <!-- ail sdd.from: plan-enhance -->
- **R20.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E3`.
  <!-- ail sdd.from: enhance-files -->

## R21

- **R21.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E8`.
  <!-- ail sdd.from: plan-enhance -->
- **R21.2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E2`.
  <!-- ail sdd.from: apply-enhancement -->
- **R21.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E4`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: enhance-files -->
- **R21.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: enhance-files -->
- **R21.5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`.
  <!-- ail sdd.from: enhance -->
- **R21.6** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E5`.
  <!-- ail sdd.from: adopt-sections -->

## R44

- **R44.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E6`.
  <!-- ail sdd.from: plan-enhance -->
- **R44.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`.
  <!-- ail sdd.from: enhance-files -->
- **R44.3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: plan-enhance -->
- **R44.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E13`.
  <!-- ail sdd.from: enhance-files -->


## R45

- **R45.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: plan-enhance -->
- **R45.2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E3`, `src/section-enhance/apply-enhancement.test.ts#E4`.
  <!-- ail sdd.from: apply-enhancement -->
- **R45.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`.
  <!-- ail sdd.from: enhance-files -->
- **R45.4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E8`, `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: plan-enhance -->

## R47

- **R47.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E1`, `src/section-enhance/plan-enhance.test.ts#E2`.
  <!-- ail sdd.from: plan-enhance -->
- **R47.2** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E18`.
  <!-- ail sdd.from: judge-sections -->
- **R47.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E2`.
  <!-- ail sdd.from: enhance-files -->

## R48

- **R48.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E7`.
  <!-- ail sdd.from: plan-enhance -->
- **R48.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: enhance-files -->
- **R48.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: enhance-files -->

## R46

- **R46.1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-missing`, `uncovered-missing`.
  <!-- ail sdd.from: enhance -->
- **R46.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: plan-enhance -->
- **R46.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-unmarked`.
  <!-- ail sdd.from: enhance -->


## R51

- **R51.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: plan-enhance -->

## R52

- **R52.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E11`.
  <!-- ail sdd.from: plan-enhance -->

## R55

- **R55.1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-global`.
  <!-- ail sdd.from: enhance -->
- **R55.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E6`.
  <!-- ail sdd.from: plan-enhance -->
- **R55.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E8`.
  <!-- ail sdd.from: enhance-files -->

## R56

- **R56.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: plan-enhance -->
- **R56.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E9`, `src/section-enhance/enhance.command.test.ts#E11`, `src/section-enhance/enhance.command.test.ts#E4`.
  <!-- ail sdd.from: enhance-files -->
- **R56.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `repo-alternative`.
  <!-- ail sdd.from: enhance -->
- **R56.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: enhance-files -->
- **R56.5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: enhance -->
- **R56.6** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: enhance -->

## R57

- **R57.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: enhance-files -->
- **R57.2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `stale-when`.
  <!-- ail sdd.from: enhance -->
- **R57.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: enhance-files -->


## R54

- **R54.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E7`, `src/section-enhance/apply-enhancement.test.ts#E9`.
  <!-- ail sdd.from: apply-enhancement -->

## R58

- **R58.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E12`, `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: plan-enhance -->
- **R58.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: plan-enhance -->
- **R58.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: enhance -->
- **R58.4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: plan-enhance -->

## R59

- **R59.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E13`.
  <!-- ail sdd.from: plan-enhance -->

## R60

- **R60.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: enhance-files -->
- **R60.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E13`.
  <!-- ail sdd.from: enhance-files -->


## R61

- **R61.1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `no-global`.
  <!-- ail sdd.from: enhance -->

## R62

- **R62.1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E17`.
  <!-- ail sdd.from: check-history -->
- **R62.2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E24`.
  <!-- ail sdd.from: section-history-command -->

## R63

- **R63.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: plan-enhance -->
- **R63.2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-unmarked`.
  <!-- ail sdd.from: enhance -->
- **R63.3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: plan-enhance -->
- **R63.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: enhance-files -->
- **R63.5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: enhance -->

## R64

- **R64.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: plan-enhance -->
- **R64.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E4`.
  <!-- ail sdd.from: adopt-sections -->
- **R64.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E16`, `src/section-enhance/enhance.command.test.ts#E19`.
  <!-- ail sdd.from: enhance-files -->
- **R64.4** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-text`, `adopt-global`.
  <!-- ail sdd.from: enhance -->
- **R64.5** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: apply-enhancement -->
- **R64.6** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: enhance-files -->

## R65

- **R65.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`.
  <!-- ail sdd.from: enhance-files -->
- **R65.2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`.
  <!-- ail sdd.from: enhance -->

## R66

- **R66.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`, `src/section-enhance/recognise-sections.test.ts#E4`.
  <!-- ail sdd.from: recognise-sections -->
- **R66.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E3`.
  <!-- ail sdd.from: adopt-sections -->
- **R66.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-unrecognised`.
  <!-- ail sdd.from: enhance -->

## R67

- **R67.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`.
  <!-- ail sdd.from: recognise-sections -->
- **R67.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: adopt-sections -->
- **R67.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: enhance-files -->
- **R67.4** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-heading-only`, `adopt-heading-declined`.
  <!-- ail sdd.from: enhance -->

## R68

- **R68.1** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E3`.
  <!-- ail sdd.from: recognise-sections -->
- **R68.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`, `src/section-enhance/plan-enhance.test.ts#E18`.
  <!-- ail sdd.from: plan-enhance -->
- **R68.3** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E5`.
  <!-- ail sdd.from: adopt-sections -->
- **R68.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: enhance-files -->
- **R68.5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`.
  <!-- ail sdd.from: enhance -->
- **R68.6** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: plan-enhance -->
- **R68.7** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E22`.
  <!-- ail sdd.from: judge-sections -->
- **R68.8** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E8`.
  <!-- ail sdd.from: recognise-sections -->

## R69

- **R69.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E19`.
  <!-- ail sdd.from: enhance-files -->
- **R69.2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-text`.
  <!-- ail sdd.from: enhance -->

## R70

- **R70.1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E8`.
  <!-- ail sdd.from: adopt-sections -->
- **R70.2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E6`.
  <!-- ail sdd.from: recognise-sections -->
- **R70.3** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: adopt-sections -->
- **R70.4** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->
- **R70.5** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E10`.
  <!-- ail sdd.from: adopt-sections -->

## R71

- **R71.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E18`.
  <!-- ail sdd.from: plan-enhance -->
- **R71.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E4`.
  <!-- ail sdd.from: adopt-sections -->
- **R71.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-unrecognised`.
  <!-- ail sdd.from: enhance -->

## R72

- **R72.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: plan-enhance -->
- **R72.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: adopt-sections -->
- **R72.3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: enhance-files -->
- **R72.4** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->

## R73

- **R73.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`, `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: plan-enhance -->
- **R73.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: enhance-files -->
- **R73.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`, `adopt-heading-only`.
  <!-- ail sdd.from: enhance -->
- **R73.4** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`.
  <!-- ail sdd.from: recognise-sections -->

## R81

- **R81.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->
- **R81.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: adopt-sections -->
- **R81.3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: plan-enhance -->
- **R81.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E18`, `src/section-enhance/enhance.command.test.ts#E20`.
  <!-- ail sdd.from: enhance-files -->
- **R81.5** (induced) command -> parse: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: parse-instruction-file -->
- **R81.6** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->
- **R81.7** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E10`, `src/section-enhance/recognise-sections.test.ts#E10`.
  <!-- ail sdd.from: adopt-sections -->

## R82

- **R82.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: plan-enhance -->
- **R82.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: enhance-files -->
- **R82.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`.
  <!-- ail sdd.from: enhance -->

## R83

- **R83.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->
- **R83.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: adopt-sections -->
- **R83.3** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E10`, `src/section-enhance/adopt-sections.test.ts#E10`.
  <!-- ail sdd.from: recognise-sections -->

## R84

- **R84.1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: enhance -->

## R75

- **R75.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E3`, `src/section-enhance/recognise-sections.test.ts#E4`.
  <!-- ail sdd.from: recognise-sections -->
- **R75.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: plan-enhance -->

## R76

- **R76.1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E8`.
  <!-- ail sdd.from: adopt-sections -->
- **R76.2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E6`.
  <!-- ail sdd.from: recognise-sections -->

## R77

- **R77.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E6`, `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: recognise-sections -->
- **R77.2** (induced) recognise -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: recognise-sections -->

## R78

- **R78.1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: enhance-files -->
- **R78.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: adopt-sections -->

## R79

- **R79.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`, `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: plan-enhance -->
- **R79.2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: enhance -->

## R80

- **R80.1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: plan-enhance -->
- **R80.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E4`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: enhance-files -->
- **R80.3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`, `adopt-heading-declined`.
  <!-- ail sdd.from: enhance -->

## R85

- **R85.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: apply-enhancement -->
- **R85.2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: enhance-files -->

## R86

- **R86.1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E2`, `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->
- **R86.2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: plan-enhance -->

## R87

- **R87.1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E11`.
  <!-- ail sdd.from: adopt-sections -->
- **R87.2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: recognise-sections -->

## R88

- **R88.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E12`, `src/section-enhance/apply-enhancement.test.ts#E13`, `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: apply-enhancement -->
- **R88.2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E12`, `src/section-enhance/adopt-sections.test.ts#E13`, `src/section-enhance/adopt-sections.unread.test.ts#E13`.
  <!-- ail sdd.from: adopt-sections -->
- **R88.3** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E20`, `src/section-judge/judge-sections.test.ts#E21`.
  <!-- ail sdd.from: judge-sections -->
- **R88.4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`.
  <!-- ail sdd.from: enhance-files -->
- **R88.5** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`, `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: apply-enhancement -->
- **R88.6** (induced) adopt -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: adopt-sections -->
- **R88.7** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: heading-annotation-run -->

## R89

- **R89.1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E13`, `src/section-enhance/adopt-sections.unread.test.ts#E13`.
  <!-- ail sdd.from: adopt-sections -->
- **R89.2** (induced) adopt -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: adopt-sections -->
- **R89.3** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: heading-annotation-run -->

## R90

- **R90.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: apply-enhancement -->
- **R90.2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: apply-enhancement -->
- **R90.3** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: heading-annotation-run -->

## R91

- **R91.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E15`, `src/section-enhance/apply-enhancement.test.ts#E12`.
  <!-- ail sdd.from: apply-enhancement -->
- **R91.2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: apply-enhancement -->

## R92

- **R92.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: apply-enhancement -->
- **R92.2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: apply-enhancement -->

## R93

- **R93.1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E16`.
  <!-- ail sdd.from: apply-enhancement -->
