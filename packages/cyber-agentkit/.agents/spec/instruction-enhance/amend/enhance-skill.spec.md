---
implements:
  - ../README.md
  - README.md
tests:
  - ../../../../skills/enhance/evals/evals.yaml
metadata:
  ail: "1.0"
---

# The `enhance` skill: the owner dialogue over the plan

## Intent

Runs `instruction enhance` to plan the offers for a repository's `AGENTS.md`, walks the plan's items with the owner one
at a time, applies the plugin's coverage test (K7) before it offers a section the file lacks, and writes only what the
owner approves, through the command's `--approve` and `--resolve`.

- **E1** (induced) before a section the plan would `add`, or would offer as the repository alternative
  of a `tell-where`, is offered or written (also when the owner picked the repository beforehand: the pick is acted on after this test), the agent applies the
  item's `coveredWhen` to the repository file and to the global file, whether or not the global file opts in, which it
  reads and never writes. A section either file already covers in the owner's own words is not offered or added; one
  they do not cover is offered for the file it belongs in and added only when the owner approves.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R46, .agents/spec/instruction-enhance/amend/README.md UC4.5 -->
- **E2** (induced) nothing is written before the owner approves, and a plan shown for the owner to answer
  later changes no file.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R19, .agents/spec/instruction-enhance/amend/README.md UC4 -->
- **E3** (induced) an owner's own section is left alone, and a file
  that does not opt in is not changed unless the owner approves its opt-in; the owner is told it does not opt in and is
  offered the opt-in of the plan's `adopt`, and a decline leaves the file as it was.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R17, .agents/spec/instruction-enhance/amend/README.md UC4.1, .agents/spec/instruction-enhance/amend/README.md R21, .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md R65, .agents/spec/instruction-enhance/amend/README.md UC4.3, .agents/spec/instruction-enhance/amend/README.md UC4.13, .agents/spec/instruction-enhance/amend/README.md UC4.14 -->
- **E4** (induced) the agent always passes the global agent instructions file its harness loaded, with
  `--global`, so a section already there is reported and not offered again as an addition.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R55, .agents/spec/instruction-enhance/amend/README.md UC4.6 -->
- **E5** (induced) for a section the plugin wrote that the file holds (`offer`, `ask`,
  `nothing`, or `already-global` of a global file that opts in), never the owner's own (`leave`) and never an
  `already-global` item of a global file that does not opt in, the agent applies the item's `staleWhen` to the owner's
  text and, when it holds, offers the plugin's newer wording, written only with the owner's approval; the verdicts are
  not changed by it. For a section with no history whose wording is older (judged `edited`, the merge equal to the file,
  so the plan says `nothing`) only this test brings the newer wording.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R57, .agents/spec/instruction-enhance/amend/README.md UC4.10, .agents/spec/instruction-enhance/README.md R43, .agents/spec/instruction-enhance/amend/README.md R17 -->
- **E6** (induced) for a `tell-where` item of a global file that does not opt in, the agent says the
  section belongs there with the item's reason, offers the repository's `AGENTS.md` as the alternative, and adds it
  there (`--to <key>=repository`) only when the owner picks it, and only after the coverage test of E1 finds the
  section in neither file, also when the repository file does not opt in and the item has no alternative; the agent offers the opt-in of the global file with the section added (`--adopt global`,
  `--approve <key>`) as the other choice (R64), and the global file is written only when the owner picks that.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R56, .agents/spec/instruction-enhance/amend/README.md R63, .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md UC4.9 -->
- **E7** (induced) when the harness loaded no global agent instructions file, or it cannot be read, the agent
  runs without `--global` and tells the owner that a section already in their global file may be offered again.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R61, .agents/spec/instruction-enhance/amend/README.md UC4.11 -->
- **E8** (induced) for each `adopt` offer of the plan the agent
  asks the owner once for the opt-in and the sections recognised by their text, naming them and the file, and then
  runs the command with `--adopt <file>`; it asks separately about each heading-only match, naming the section, and
  adds `--confirm <file>=<key>` only for one the owner confirms; it never edits the file by hand, writes nothing on a
  decline, and plans again after the write before it offers the sections the file now holds. A `tag` item is not
  offered as an addition.
  <!-- ail sdd.from: .agents/spec/instruction-enhance/amend/README.md R64, .agents/spec/instruction-enhance/amend/README.md R67, .agents/spec/instruction-enhance/amend/README.md R68, .agents/spec/instruction-enhance/amend/README.md R72, .agents/spec/instruction-enhance/amend/README.md UC4.13, .agents/spec/instruction-enhance/amend/README.md UC4.15, .agents/spec/instruction-enhance/amend/README.md UC4.17, .agents/spec/instruction-enhance/amend/README.md UC4.18 -->
