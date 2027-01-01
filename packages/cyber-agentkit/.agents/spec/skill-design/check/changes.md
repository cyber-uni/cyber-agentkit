# Changes

The record of the statements of `README.md` and `realization.md` (parent R292).

## UC3.1

Record before 2026-12-23: (assumed)

## UC3.2

Record before 2026-12-23: (assumed)

## UC3.3

Record before 2026-12-23: (assumed)

## UC3.4

Record before 2026-12-23: (assumed)

## UC3.5

Record before 2026-12-23: (assumed)

## UC3.6

Record before 2026-12-23: (assumed)

## UC3.7

Record before 2026-12-23: (assumed)

## UC3.8

Record before 2026-12-23: (assumed)

## UC3.9

Record before 2026-12-23: (assumed)

## UC3.10

Record before 2026-12-23: (assumed)

## UC3.11

Record before 2026-12-23: (assumed)

## R17

Record before 2026-12-23: (induced, UC3)

## R18

Record before 2026-12-23: (induced, UC3)

## R19

Record before 2026-12-23: (induced, UC3)

## R20

Record before 2026-12-23: (induced, UC3.2)

## R21

Record before 2026-12-23: (induced, UC3.4)

## R139

Record before 2026-12-23: (induced, UC3.5)

## R140

Record before 2026-12-23: (induced, UC3.6)

## R141

Record before 2026-12-23: (induced, UC3.7)

## R186

Record before 2026-12-23: (induced, UC3.9)

## R201

Record before 2026-12-23: (induced, UC3.10)

## R231

Record before 2026-12-23: (induced, UC3.11)

## R164

Record before 2026-12-23: (induced, UC3.8)

## UC3

No change record was written for this use case when it was added. Git holds its title since 70d1194a4 (2026-11-10). Its heading got its state and source in bfc37ed0c (2026-12-24), which wrote no record. This entry dates from 2026-12-24.

## UC3.12

From the problem statement of cyber-agentkit#749.

## R347

Issue cyber-agentkit#749: "each declared effect goes through an adapter with an override or dry-run path (P1)". P1 also says "only through one script command the skill owns" and "never from a fixed absolute path".

## R348

Issue cyber-agentkit#749: "each eval case that reaches an effect either stubs it (P2) or is `effects: outside`". A script cannot tell which cases reach the effect, so the case says it reaches none. That mark is an agent's choice.

## R349

Issue cyber-agentkit#749: "no script triggers a power or destructive effect the skill does not declare (a SEC-style check)". Which effects are looked for is an agent's choice. Destroying data broadly fails the Security aspect already, declared or not.

## R350

Not in the issue. No Council words.

## UC3.13

From cyber-agentkit#749: "afk-shutdown shipped a fallback to `/mnt/c/Windows/System32/shutdown.exe`, which holds only on a machine with that mount root and system drive".

## R351

Issue cyber-agentkit#749: "Flag machine-specific assumptions in `scripts/`: absolute paths under `/mnt/<drive>`, `/home/<user>`, `/Users/<user>`, or `C:\`, and fixed mount roots."
