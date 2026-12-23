<!-- ail 1.0 -->

# Realization: instruction-enhance (the wording history)

The realization of the design criteria of [instruction-enhance](README.md) and its [history](history/README.md) child that
the wording history carries: the pieces are in `src/section-history/`. The `history` commands call the declared-sections
reader (which finds the folder in the manifest, in the working folder or at a git ref), the pure history check, the
history key, and `retire` of `prose-update`, unchanged. The judge child is realized in `src/section-judge/`: `judgeSections`, `judgeInstructionFile`, and the `instruction judge` subcommand, over the declared-sections reader and `classify` of `prose-update`, unchanged. The amend child is realized in `src/section-enhance/`: `planEnhance` (what to offer), `applyEnhancement` (one approved write, found by id), and `enhanceInstructionFiles` with the `instruction enhance` subcommand, over the judge and the declared-sections reader; the opt-in and the tagging of an existing `AGENTS.md` are `recogniseSections` (which sections are a plugin's, K8) and `adoptSections` (the marker and the ids), planned in `planEnhance` and written by `enhanceInstructionFiles` on the owner's approval; whether an owner already covers a missing section (R46), that a present section's "Stale when" test is met (R57), and that the global file is always passed (R55) are the `enhance` skill's agent's, checked by its eval.

## instruction-enhance#R1

- **R1-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R1-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R1-E3** (induced) judge -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E15`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R2

- **R2-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`, `src/section-history/check-history.test.ts#E13`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R2-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`, `src/section-history/section-history.command.test.ts#E16`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R2-E3** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R23

- **R23-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E1`, `src/section-history/declared-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R23-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E6`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R3

- **R3-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R3-E2** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`, `src/section-history/history-key.test.ts#E2`.
  <!-- ail sdd.from: src/section-history/history-key.ts -->
- **R3-E3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E12`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R4

- **R4-E1** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E3`.
  <!-- ail sdd.from: src/section-history/history-key.ts -->
- **R4-E2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E8`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R4-E3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E15`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R5

- **R5-E1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R6

- **R6-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R6-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E2`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R7

- **R7-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E4`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R7-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E1`, `src/section-history/section-history.command.test.ts#E11`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R8

- **R8-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E7`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R8-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E4`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R9

- **R9-E1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E5`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R24

- **R24-E1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E8`, `src/section-history/section-history.command.test.ts#E9`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R25

- **R25-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E1`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R25-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E2`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R26

- **R26-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E7`, `src/section-history/check-history.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R26-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`, `src/section-history/section-history.command.test.ts#E14`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

- **R26-E3** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E11`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R26-E4** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E19`, `src/section-history/section-history.command.test.ts#E20`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R27

- **R27-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E3`, `src/section-history/declared-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->

## instruction-enhance#R28

- **R28-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E6`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R28-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E3`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R29

- **R29-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E2`, `src/section-history/check-history.test.ts#E3`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->

## instruction-enhance#R30

- **R30-E1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E7`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R31

- **R31-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R31-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E14`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R32

- **R32-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E2`, `src/section-history/declared-sections.test.ts#E3`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R32-E2** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E1`.
  <!-- ail sdd.from: src/section-history/history-key.ts -->

## instruction-enhance#R33

- **R33-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->

## instruction-enhance#R34

- **R34-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R34-E2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E14`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R34-E4** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R34-E3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E17`, `src/section-history/section-history.command.test.ts#E18`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R34-E5** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E8`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R38

- **R38-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E13`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R38-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E21`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R39

- **R39-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E12`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R39-E2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E15`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R39-E3** (induced) commands -> key: [key intent](../../../src/section-history/history-key.spec.md#intent). Tests: vitest tests `src/section-history/history-key.test.ts#E4`.
  <!-- ail sdd.from: src/section-history/history-key.ts -->
- **R39-E4** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E22`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R39-E5** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E8`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R35

- **R35-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E11`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R35-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E13`, `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R37

- **R37-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E9`, `src/section-history/check-history.test.ts#E1`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->

## instruction-enhance#R40

- **R40-E1** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R41

- **R41-E1** (induced) commands -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R41-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E23`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R10

- **R10-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R11

- **R11-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R12

- **R12-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E14`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R12-E2** (induced) judge -> classify: [classify intent](../../../src/prose-update/classify.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E1`, `src/section-judge/judge-sections.test.ts#E2`, `src/section-judge/judge-sections.test.ts#E3`, `src/section-judge/judge-sections.test.ts#E12`, `src/section-judge/judge-sections.test.ts#E16`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R13

- **R13-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R14

- **R14-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E6`, `src/section-judge/judge-sections.test.ts#E7`, `src/section-judge/judge-sections.test.ts#E17`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R15

- **R15-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R36

- **R36-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E5`, `src/section-judge/judge-sections.test.ts#E11`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R36-E2** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E20`, `src/section-judge/judge-sections.test.ts#E21`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R36-E3** (induced) judge -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R42

- **R42-E1** (induced) caller -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E14`, `src/section-history/declared-sections.test.ts#E15`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R42-E2** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E17`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R42-E3** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E24`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->
- **R42-E4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R43

- **R43-E1** (induced) caller -> reader: [declared intent](../../../src/section-history/declared-sections.spec.md#intent). Tests: vitest tests `src/section-history/declared-sections.test.ts#E14`.
  <!-- ail sdd.from: src/section-history/declared-sections.ts -->
- **R43-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R43-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `stale-when`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R50

- **R50-E1** (induced) caller -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E19`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->

## instruction-enhance#R17

- **R17-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E3`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R17-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R18

- **R18-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E1`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R18-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R19

- **R19-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E1`, `src/section-enhance/enhance.command.test.ts#E2`, `src/section-enhance/enhance.command.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R19-E2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E5`, `src/section-enhance/apply-enhancement.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->

## instruction-enhance#R20

- **R20-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R20-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E3`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R21

- **R21-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R21-E2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R21-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E4`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R21-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R21-E5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R21-E6** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->

## instruction-enhance#R44

- **R44-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R44-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R44-E3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R44-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->


## instruction-enhance#R45

- **R45-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R45-E2** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E3`, `src/section-enhance/apply-enhancement.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R45-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R45-E4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E8`, `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R47

- **R47-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E1`, `src/section-enhance/plan-enhance.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R47-E2** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E18`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R47-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R48

- **R48-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E7`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R48-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E6`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R48-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R46

- **R46-E1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-missing`, `uncovered-missing`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R46-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R46-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-unmarked`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->


## instruction-enhance#R51

- **R51-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R52

- **R52-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E11`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R55

- **R55-E1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R55-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R55-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R56

- **R56-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R56-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E9`, `src/section-enhance/enhance.command.test.ts#E11`, `src/section-enhance/enhance.command.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R56-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `repo-alternative`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R56-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R56-E5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R56-E6** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R57

- **R57-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R57-E2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `stale-when`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R57-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->


## instruction-enhance#R54

- **R54-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E7`, `src/section-enhance/apply-enhancement.test.ts#E9`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->

## instruction-enhance#R58

- **R58-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E12`, `src/section-enhance/plan-enhance.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R58-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R58-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R58-E4** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R59

- **R59-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R60

- **R60-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R60-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->


## instruction-enhance#R61

- **R61-E1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `no-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R62

- **R62-E1** (induced) commands -> check: [check intent](../../../src/section-history/check-history.spec.md#intent). Tests: vitest tests `src/section-history/check-history.test.ts#E17`.
  <!-- ail sdd.from: src/section-history/check-history.ts -->
- **R62-E2** (induced) caller -> commands: [commands intent](../../../src/section-history/section-history-commands.spec.md#intent). Tests: vitest tests `src/section-history/section-history.command.test.ts#E24`.
  <!-- ail sdd.from: src/section-history/section-history.command.ts -->

## instruction-enhance#R63

- **R63-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R63-E2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `covered-unmarked`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R63-E3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R63-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R63-E5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R64

- **R64-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R64-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R64-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E16`, `src/section-enhance/enhance.command.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R64-E4** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-text`, `adopt-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R64-E5** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R64-E6** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R65

- **R65-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R65-E2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R66

- **R66-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`, `src/section-enhance/recognise-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R66-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E3`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R66-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-unrecognised`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R67

- **R67-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R67-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R67-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R67-E4** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-heading-only`, `adopt-heading-declined`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R68

- **R68-E1** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E3`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R68-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`, `src/section-enhance/plan-enhance.test.ts#E18`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R68-E3** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R68-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R68-E5** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R68-E6** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R68-E7** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E7a`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R68-E8** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R69

- **R69-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R69-E2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-text`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R70

- **R70-E1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R70-E2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R70-E3** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R70-E4** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R70-E5** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->

## instruction-enhance#R71

- **R71-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E18`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R71-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R71-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-unrecognised`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R72

- **R72-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R72-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E1`, `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R72-E3** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R72-E4** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R73

- **R73-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`, `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R73-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R73-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`, `adopt-heading-only`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->
- **R73-E4** (induced) plan -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R81

- **R81-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R81-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R81-E3** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R81-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E18`, `src/section-enhance/enhance.command.test.ts#E20`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R81-E5** (induced) command -> parse: [parse intent](../../../src/instruction-language/parse-instruction-file.spec.md#intent). Tests: vitest tests `src/instruction-language/parse-instruction-file.test.ts#E31`.
  <!-- ail sdd.from: src/instruction-language/parse-instruction-file.ts -->
- **R81-E6** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R81-E7** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E10`, `src/section-enhance/recognise-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->

## instruction-enhance#R82

- **R82-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E19`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R82-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R82-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-untagged`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R83

- **R83-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R83-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E7`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R83-E3** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E10`, `src/section-enhance/adopt-sections.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R84

- **R84-E1** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global-covered`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R75

- **R75-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E3`, `src/section-enhance/recognise-sections.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R75-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R76

- **R76-E1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E8`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R76-E2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E6`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R77

- **R77-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E6`, `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R77-E2** (induced) recognise -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E9`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R78

- **R78-E1** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`, `src/section-enhance/enhance.command.test.ts#E15`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R78-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E2`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->

## instruction-enhance#R79

- **R79-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E5`, `src/section-enhance/plan-enhance.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R79-E2** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `adopt-global`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R80

- **R80-E1** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->
- **R80-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E4`, `src/section-enhance/enhance.command.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R80-E3** (induced) caller -> skill: [enhance intent](amend/enhance-skill.spec.md#intent). Tests: enhance cases `not-opted-in`, `adopt-heading-declined`.
  <!-- ail sdd.from: skills/enhance/SKILL.md -->

## instruction-enhance#R85

- **R85-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E10`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R85-E2** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E21`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->

## instruction-enhance#R86

- **R86-E1** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E1`, `src/section-enhance/recognise-sections.test.ts#E2`, `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->
- **R86-E2** (induced) caller -> plan: [plan intent](../../../src/section-enhance/plan-enhance.spec.md#intent). Tests: vitest tests `src/section-enhance/plan-enhance.test.ts#E16`, `src/section-enhance/plan-enhance.test.ts#E17`.
  <!-- ail sdd.from: src/section-enhance/plan-enhance.ts -->

## instruction-enhance#R87

- **R87-E1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E11`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R87-E2** (induced) adopt -> recognise: [recognise intent](../../../src/section-enhance/recognise-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/recognise-sections.test.ts#E5`.
  <!-- ail sdd.from: src/section-enhance/recognise-sections.ts -->

## instruction-enhance#R88

- **R88-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E12`, `src/section-enhance/apply-enhancement.test.ts#E13`, `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R88-E2** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E12`, `src/section-enhance/adopt-sections.test.ts#E13`, `src/section-enhance/adopt-sections.unread.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R88-E3** (induced) plan -> judge: [judge intent](../../../src/section-judge/judge-sections.spec.md#intent). Tests: vitest tests `src/section-judge/judge-sections.test.ts#E20`, `src/section-judge/judge-sections.test.ts#E21`.
  <!-- ail sdd.from: src/section-judge/judge-sections.ts -->
- **R88-E4** (induced) caller -> command: [command intent](../../../src/section-enhance/enhance-command.spec.md#intent). Tests: vitest tests `src/section-enhance/enhance.command.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/enhance-files.ts -->
- **R88-E5** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`, `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R88-E6** (induced) adopt -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R88-E7** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-enhance#R89

- **R89-E1** (induced) command -> adopt: [adopt intent](../../../src/section-enhance/adopt-sections.spec.md#intent). Tests: vitest tests `src/section-enhance/adopt-sections.test.ts#E13`, `src/section-enhance/adopt-sections.unread.test.ts#E13`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R89-E2** (induced) adopt -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/adopt-sections.ts -->
- **R89-E3** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-enhance#R90

- **R90-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R90-E2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R90-E3** (induced) run -> annotations: [annotations intent](../../../src/instruction-language/annotations.spec.md#intent). Tests: vitest tests `src/instruction-language/annotations.test.ts#E7`.
  <!-- ail sdd.from: src/instruction-language/heading-annotation-run.ts -->

## instruction-enhance#R91

- **R91-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E15`, `src/section-enhance/apply-enhancement.test.ts#E12`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R91-E2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E3`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->

## instruction-enhance#R92

- **R92-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E14`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
- **R92-E2** (induced) apply -> run: [run intent](../../../src/instruction-language/heading-annotation-run.spec.md#intent). Tests: vitest tests `src/instruction-language/heading-annotation-run.test.ts#E4`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->

## instruction-enhance#R93

- **R93-E1** (induced) command -> apply: [apply intent](../../../src/section-enhance/apply-enhancement.spec.md#intent). Tests: vitest tests `src/section-enhance/apply-enhancement.test.ts#E16`.
  <!-- ail sdd.from: src/section-enhance/apply-enhancement.ts -->
