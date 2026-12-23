# Changes

The record of the statements of `README.md` and `realization.md` (parent R292).

## UC1.1

Record before 2026-12-23: (induced, .agents/spec/prose-update/history/README.md UC3.2)

## UC1.2

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#505 answer 5)

## UC1.3

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S6)

## UC2.1

Record before 2026-12-23: (assumed, nothing behind it)

## UC2.2

Record before 2026-12-23: (assumed, nothing behind it)

## UC2.3

Record before 2026-12-23: (induced, .agents/spec/instruction-check/README.md UC1.3)

## UC2.4

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S4; UC2.1; revised 2026-12-14, cyber-agentkit#689 reconcile: a baseline with no sections folder declared failed as unreadable, so the first pull request to declare one could not pass)

## UC2.5

Record before 2026-12-23: (induced, .agents/spec/instruction-enhance/README.md R42, .agents/spec/instruction-enhance/README.md K6; `src/section-history/check-history.spec.md` E17)

## R3

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#505 comment "the wording history can be keyed by id"; answer 5: "One history file per full id path, beside the plugin's section text, like today's layout"; answer 6: "the history key becomes namespace plus id path")

## R4

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#505 answer 5: "Renaming an id is not supported: it starts a new history.")

## R5

Record before 2026-12-23: (induced, the Council's proposal "Retiring reuses `retire` unchanged"; .agents/spec/prose-update/history/README.md R12)

## R30

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S6; UC1.3)

## R24

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#689 Q2 O4: "`instruction history retire <id> --reason <text>`. Retire reads the section's current text, retires it into its history file, and writes the file. The author then edits the section.")

## R40

Record before 2026-12-23: (approved, the Council 2026-12-15, cyber-agentkit#689 Q11: "keep the defaults for Q10–Q13"; the default it approved: "`retire` refuses a history that holds an entry that does not parse, and writes nothing")

## R6

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#505 answer 3: "The check compares with a baseline, such as the base branch in CI, and fails when an id's wording changed with no new history entry.")

## R7

Record before 2026-12-23: (induced, R6; the Council 2026-12-14, cyber-agentkit#689 Q3 O6; revised 2026-12-14, cyber-agentkit#689 Q6, R37)

## R25

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#689 Q3 O6: "the history's newest entry must equal the section's wording at the baseline, which is exactly what retiring it produces. It catches a retired entry that holds the wrong text.")

## R8

Record before 2026-12-23: (induced, UC2.3; .agents/spec/instruction-check/README.md R5; revised 2026-12-14, cyber-agentkit#689 reconcile)

## R26

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S2; revised 2026-12-14, cyber-agentkit#689 Q8 P3: a section's wording is its body only; G10; revised 2026-12-15, cyber-agentkit#689 Oracle H1, H6)

## R27

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S3)

## R28

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S4; UC2.4; revised 2026-12-14, cyber-agentkit#689 reconcile: a baseline whose manifest declared no sections folder failed as unreadable, so the pull request that first adds the declaration, or repairs a declared folder the baseline lacks, failed CI with no way to pass, against UC2.1)

## R41

Record before 2026-12-23: (approved, the Council 2026-12-15, cyber-agentkit#689 Q12: "keep the defaults for Q10–Q13"; the default it approved: "a file without the marker at the baseline is not a section, so a change that adds markers counts every such section as new and requires nothing")

## R62

Record before 2026-12-23: (induced, R42, K6; `src/section-history/check-history.spec.md` E17; `src/section-history/section-history-commands.spec.md` E24)

## R37

Record before 2026-12-23: (approved, the Council 2026-12-14, cyber-agentkit#689 Q6: "When a section's wording changed since the baseline, the check passes if the history's newest entry equals the wording at the baseline. This holds even when that entry was added before the baseline.")

## R35

Record before 2026-12-23: (approved, the Council 2026-12-15, cyber-agentkit#689 Q10: "keep the defaults for Q10–Q13"; the default it approved: "a lost marker fails the check (CI), not a warning"; was induced, R31; R9; G9)

## R29

Record before 2026-12-23: (induced, src/section-history/section-history.command.ts, history code, cyber-agentkit#689 S5; R25)

## R38

Record before 2026-12-23: (approved, the Council 2026-12-15, cyber-agentkit#689 Q13: "keep the defaults for Q10–Q13"; the default it approved: "the check compares at the merge base of the current commit and the ref, not at the ref's tip"; was induced, R6; K4; cyber-agentkit#689 Oracle H2)

## R9

Record before 2026-12-23: (induced, .agents/spec/glossary.md, "check": it examines and changes nothing)
