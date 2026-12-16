---
implements:
  - ../README.md
  - README.md
tests:
  - ../../../../skills/enhance/evals/evals.yaml
---

# The `enhance` skill: the owner dialogue over the plan

## Intent

Runs `instruction enhance` to plan the offers for a repository's `AGENTS.md`, walks the plan's items with the owner one
at a time, applies the plugin's coverage test (K7) before it offers a section the file lacks, and writes only what the
owner approves, through the command's `--approve` and `--resolve`.

- E1 (induced, amend#R46, UC4.5): before a section the plan would `add`, or would offer as the repository alternative
  of a `tell-where`, is offered or written (also when the owner picked the repository beforehand: the pick is acted on after this test), the agent applies the
  item's `coveredWhen` to the repository file and to the global file, whether or not the global file opts in, which it
  reads and never writes. A section either file already covers in the owner's own words is not offered or added; one
  they do not cover is offered for the file it belongs in and added only when the owner approves.
- E2 (induced, amend#R19, UC4): nothing is written before the owner approves, and a plan shown for the owner to answer
  later changes no file.
- E3 (induced, amend#R17, UC4.1, R21, UC4.3): an owner's own section is left alone, and a file that does not opt in is
  not changed, with the owner told so.
- E4 (induced, amend#R55, UC4.6): the agent always passes the global agent instructions file its harness loaded, with
  `--global`, so a section already there is reported and not offered again as an addition.
- E5 (induced, amend#R57, UC4.10, R43, R17): for a section the plugin wrote that the file holds (`offer`, `ask`,
  `nothing`, or `already-global` of a global file that opts in), never the owner's own (`leave`) and never an
  `already-global` item of a global file that does not opt in, the agent applies the item's `staleWhen` to the owner's
  text and, when it holds, offers the plugin's newer wording, written only with the owner's approval; the verdicts are
  not changed by it. For a section with no history whose wording is older (judged `edited`, the merge equal to the file,
  so the plan says `nothing`) only this test brings the newer wording.
- E6 (induced, amend#R56, UC4.9): for a `tell-where` item of a global file that does not opt in, the agent says the
  section belongs there with the item's reason, offers the repository's `AGENTS.md` as the alternative, and adds it
  there (`--to <key>=repository`) only when the owner picks it, and only after the coverage test of E1 finds the
  section in neither file; the global file is never written.
- E7 (induced, amend#R61, UC4.11): when the harness loaded no global agent instructions file, or it cannot be read, the agent
  runs without `--global` and tells the owner that a section already in their global file may be offered again.
