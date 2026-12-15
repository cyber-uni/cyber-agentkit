---
implements:
  - ../../.agents/spec/instruction-enhance/README.md
  - ../../.agents/spec/instruction-enhance/amend/README.md
tests:
  - evals/evals.yaml
---

# The `enhance` skill: the owner dialogue over the plan

## Intent

Runs `instruction enhance` to plan the offers for a repository's `AGENTS.md`, walks the plan's items with the owner one
at a time, applies the plugin's coverage test (K7) before it offers a section the file lacks, and writes only what the
owner approves, through the command's `--approve` and `--resolve`.

- E1 (induced, amend#R46, UC4.5): before a section the plan would `add` is offered, the agent applies the item's
  `coveredWhen` to the owner's file, and a section the file already covers in the owner's own words is not offered or
  added; one it does not cover is offered for the file it belongs in and added only when the owner approves.
- E2 (induced, amend#R19, UC4): nothing is written before the owner approves, and a plan shown for the owner to answer
  later changes no file.
- E3 (induced, amend#R17, UC4.1, R21, UC4.3): an owner's own section is left alone, and a file that does not opt in is
  not changed, with the owner told so.
