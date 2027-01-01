# Changes

The record of the statements of `README.md` and `realization.md` (parent R292).

## G1

Record before 2026-12-23: (directed, the Council 2026-12-14, Q1 O2: "Add an `instruction check <file>` command now. It reports structural problems for any profile and exits non-zero when it finds one.")

## G2

Record before 2026-12-23: (directed, the Council 2026-12-14, Q5 O14 "Also add `instruction find <file> <id>`, which prints the section."; changed by P3 and P4, and by the Council 2026-12-16, cyber-agentkit#726 Q57 O109; confirmed directed as written by the Council 2026-12-17, cyber-agentkit#731 Q12 O23: "ok" (the recommended option); widened by R39 of instruction-model, which reads a front matter opt-in as always-loaded too (the Council 2026-12-17, cyber-agentkit#738 Q21 O46: "Q21: O46."))

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q57 O109; removed sdd.from cyber-agentkit#731 Q12 O23; removed sdd.from cyber-agentkit#738 Q21 O46; added sdd.decided-by cyber-agentkit#726 Q57; added sdd.decided-by cyber-agentkit#726 O109; added sdd.decided-by cyber-agentkit#731 Q12; added sdd.decided-by cyber-agentkit#731 O23; added sdd.decided-by cyber-agentkit#738 Q21; added sdd.decided-by cyber-agentkit#738 O46.

## G3

Record before 2026-12-23: (directed, the Council 2026-12-17, cyber-agentkit#731 Q7 O13: "ok" (the recommended option), names C1)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#731 Q7 O13; added sdd.decided-by cyber-agentkit#731 Q7; added sdd.decided-by cyber-agentkit#731 O13.

## N1

Record before 2026-12-23: (directed, the Council 2026-12-14, Q2 O5: "It reports problems and doesn't show or rewrite the model, so N4 stays as it is.")

## N2

Record before 2026-12-23: (induced, ../../docs/agent-instruction-language.md Intermediate model, Scope; cyber-agentkit#731 (.agents/spec/instruction-model/README.md N1) dropped the first item of this list)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from agent-instruction-language; added sdd.from instruction-model#N1; removed sdd.from ../../docs/agent-instruction-language.md; removed sdd.from .agents/spec/instruction-model/README.md N1; imports entry agent-instruction-language; imports entry instruction-model.

## N4

Record before 2026-12-23: (directed, the Council 2026-12-17, cyber-agentkit#738 Q17: "note as a non-goal that ref: edges go unchecked (depends: ref:missing passes)")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q17; added sdd.decided-by cyber-agentkit#738 Q17.

## K1

Record before 2026-12-23: (induced, the Council 2026-12-14, Q3 O8; revised by the Council 2026-12-14, P1 and P4, and 2026-12-16, cyber-agentkit#726 Q43, Q47 O77, and Q59 O114; widened to a version for cyber-agentkit#755 and to a mention for cyber-agentkit#738; example added for cyber-agentkit#769, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q43; removed sdd.from cyber-agentkit#755; removed sdd.from cyber-agentkit#738; removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#726 Q43; added sdd.decided-by cyber-agentkit#755; added sdd.decided-by cyber-agentkit#738; added sdd.decided-by cyber-agentkit#769.

Revised for cyber-agentkit#795: R43 adds the failing problems of a short key. Updated through the command: text.

Revised for cyber-agentkit#795: lists R43. Updated through the command: text.

For cyber-agentkit#931: a broken seal is a failing problem, so the kinds gain R45. Was induced; assumed, as the added kind is a proposal.

For cyber-agentkit#931: the kinds gain R48, two seals that disagree.

cyber-agentkit#942 (statement-override): one more kind of failing problem.

Ready round 1, commit c66ee07e6: C7: the definition did not cover R49.

Adds R51.

## K2

Record before 2026-12-23: (induced, the Council 2026-12-14, Q3 O8; revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75; terms defined 2026-12-17 on the cold judge's finding, evidence: the parser's extra-id and trailing-text problems; named R16 and R26 on 2026-12-17 on the cold judge's finding that the list left them out (both keep those IDs); defined by what it does 2026-12-17 on the cold judge's findings, meaning unchanged, evidence — the What section; examples reworded, 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q46 O75; removed sdd.from cyber-agentkit#738 Q33 O73; added sdd.decided-by cyber-agentkit#726 Q46; added sdd.decided-by cyber-agentkit#726 O75; added sdd.decided-by cyber-agentkit#738 Q33; added sdd.decided-by cyber-agentkit#738 O73.

Revised for cyber-agentkit#795: lists R44. Updated through the command: text.

For cyber-agentkit#931: a seal that is not read is a warning, so the kinds gain R47. Was induced; assumed, as the added kind is a proposal.

R52 adds the warning of a deprecated version. cyber-agentkit#950: "The warning does not fail the check."

The language has one version, 0.1, and no alias. Council 2026-12-28: "I feel like doing the additional step actually may not worth it that much. How about we remove those and just go ahead and change every instance of 1.0 to 0.1. For the consumers, we can just do the same because I don't think anyone's using it except myself."

## K3

Record before 2026-12-23: (induced, code-controller's fixes of cyber-agentkit#696 after the Oracle's second review (commits 7d6140d7b..77d42da95, findings N1 to N6); .agents/spec/instruction-model/README.md R40; its one case named 2026-12-17 on the cold judge's finding, evidence: the check marks only the excluded-region problem informational)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#696; added sdd.decided-by cyber-agentkit#696.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R40; removed sdd.from .agents/spec/instruction-model/README.md R40.

## UC1.1

Record before 2026-12-23: (directed, the Council 2026-12-14, Q4 O11: "Print that the file doesn't opt in and exit 0. An ordinary Markdown file is valid.")

## UC1.2

Record before 2026-12-23: (directed, the Council 2026-12-14, Q3 O8)

## UC1.6

Record before 2026-12-23: (directed, cyber-agentkit#706)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#706; added sdd.decided-by cyber-agentkit#706.

## UC1.7

Record before 2026-12-23: (directed, cyber-agentkit#774)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#774; added sdd.decided-by cyber-agentkit#774.

## UC1.3

Record before 2026-12-23: (induced, from G1: learning whether a file has problems needs the file read; cited UC1.1 alone until 2026-12-17, fixed on the cold judge's finding)

## UC1.4

Record before 2026-12-23: (directed, cyber-agentkit#688 "Two plugins each add a `delegation` section to one user's AGENTS.md, and the check passes."; .agents/spec/instruction-model/README.md UC7)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#688; added sdd.decided-by cyber-agentkit#688.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#UC7; removed sdd.from .agents/spec/instruction-model/README.md UC7.

## UC1.5

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md UC7.2, .agents/spec/instruction-model/README.md R29)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#UC7.2; added sdd.from instruction-model#R29; removed sdd.from .agents/spec/instruction-model/README.md UC7.2; removed sdd.from .agents/spec/instruction-model/README.md R29.

## UC2.1

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md UC6.1; revised from the code, evidence: find fails when the file does not opt in)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#UC6.1; removed sdd.from .agents/spec/instruction-model/README.md UC6.1.

## UC2.2

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md UC6.2)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#UC6.2; removed sdd.from .agents/spec/instruction-model/README.md UC6.2.

## UC2.3

Record before 2026-12-23: (approved, the Council 2026-12-14, P4: "`instruction find` answers an `ambiguous` status listing the candidates' paths")

## UC2.4

Record before 2026-12-23: (directed, cyber-agentkit#688 "A tool finds `delegation` by its short address when only one plugin has that section, and gets an ambiguity error listing each full id when two do."; .agents/spec/instruction-model/README.md UC6.5, .agents/spec/instruction-model/README.md UC6.6)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#688; added sdd.decided-by cyber-agentkit#688.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#UC6.5; added sdd.from instruction-model#UC6.6; removed sdd.from .agents/spec/instruction-model/README.md UC6.5; removed sdd.from .agents/spec/instruction-model/README.md UC6.6.

## UC2.5

Record before 2026-12-23: (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109 "Yes, with its range")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q57 O109; added sdd.decided-by cyber-agentkit#726 Q57; added sdd.decided-by cyber-agentkit#726 O109.

## UC2.6

Record before 2026-12-23: (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109: "an address that is ambiguous for an edge is ambiguous for find too"; reworded by the Council 2026-12-17, cyber-agentkit#738 Q20: "Q20: reword UC2.6 to cite the matching rules (instruction-model R57 and R28)")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q57 O109; removed sdd.from cyber-agentkit#738 Q20; added sdd.decided-by cyber-agentkit#726 Q57; added sdd.decided-by cyber-agentkit#726 O109; added sdd.decided-by cyber-agentkit#738 Q20.

## UC2.7

Record before 2026-12-23: (induced, UC1.3, the same case for the find command; was assumed, relabelled 2026-12-17 on the cold judge's finding)

## UC2.8

Record before 2026-12-23: (directed, the Council 2026-12-17, cyber-agentkit#738 Q27 O61: "Q27: O61."; the code checked first: find prints the section or entry of a file whose check fails; citation added 2026-12-17 on the eighth cold review, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q27 O61; added sdd.decided-by cyber-agentkit#738 Q27; added sdd.decided-by cyber-agentkit#738 O61.

## R1

Record before 2026-12-23: (directed, the Council 2026-12-14, Q1 O2)

## R2

Record before 2026-12-23: (directed, the Council 2026-12-14, Q3 O8)

## R25

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md R62, cyber-agentkit#755; worded as the outcome 2026-12-22, meaning unchanged, the literal values left to the design; reason clause dropped, 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision; widened to the comment form by the Council 2026-12-22, Q12 O8: "approve")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#755; removed sdd.from cyber-agentkit#738 Q33 O73; added sdd.decided-by cyber-agentkit#755; added sdd.decided-by cyber-agentkit#738 Q33; added sdd.decided-by cyber-agentkit#738 O73.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R62; removed sdd.from .agents/spec/instruction-model/README.md R62.

## R3

Record before 2026-12-23: (directed, the Council 2026-12-14, Q3 O8)

## R35

Record before 2026-12-23: (directed, the owner 2026-12-22, cyber-agentkit#706, "ok to all" to the recommendation that any warning fails the check)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#706; added sdd.decided-by cyber-agentkit#706.

## R36

Record before 2026-12-23: (directed, the Council 2026-12-22, cyber-agentkit#774 O1: "yes" to "let `instruction check` take folders, as the format command already does"; replaces the non-goal N3, one file per run, which the Council removed 2026-12-22)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#774 O1; removed sdd.from Council 2026-12-22; added sdd.decided-by cyber-agentkit#774 O1; added sdd.decided-by Council 2026-12-22.

## R37

Record before 2026-12-23: (induced, R36, R2, R5, R23; .agents/spec/instruction-format/README.md R24, the same rule for format)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-format#R24; removed sdd.from .agents/spec/instruction-format/README.md R24; imports entry instruction-format.

## R38

Record before 2026-12-23: (induced, R10; evidence: `--format json` of one file is published since 2.30.0)

Revised 2026-12-22 after the cold judge's findings: decidable without an earlier version. Updated through the command: text.

## R23

Record before 2026-12-23: (directed, the Council 2026-12-14, Q4 O11; split from R4 by the Council 2026-12-17, cyber-agentkit#731 Q8 O16: "ok" (the recommended option))

Removed R4, which this statement cited as `R4`: its ID is no longer in `sdd.from` or `sdd.serves` (no statement is kept as retired).

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#731 Q8 O16; added sdd.decided-by cyber-agentkit#731 Q8; added sdd.decided-by cyber-agentkit#731 O16.

## R42

Record before 2026-12-23: (approved, the Council 2026-12-22, cyber-agentkit#775 Q3 O4: "o4", choosing "give a warning. The check still passes, but fails with `--strict`, like any other warning")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#775 Q3 O4; added sdd.decided-by cyber-agentkit#775 Q3; added sdd.decided-by cyber-agentkit#775 O4.

## R24

Record before 2026-12-23: (directed, cyber-agentkit#668 "the check fails on a duplicate id"; changed by the Council 2026-12-14, P1 and P4; split from R4 by the Council 2026-12-17, cyber-agentkit#731 Q8 O16: "ok" (the recommended option))

Removed R4, which this statement cited as `R4`: its ID is no longer in `sdd.from` or `sdd.serves` (no statement is kept as retired).

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#668; removed sdd.from cyber-agentkit#731 Q8 O16; added sdd.decided-by cyber-agentkit#668; added sdd.decided-by cyber-agentkit#731 Q8; added sdd.decided-by cyber-agentkit#731 O16.

## R5

Record before 2026-12-23: (induced, UC1.3)

## R6

Record before 2026-12-23: (directed, the Council 2026-12-14, Q2 O5)

## R10

Record before 2026-12-23: (induced, UC1; from the code: each reported problem names its file, line, and section, and says failing or warning; which problems carry a line stated 2026-12-17 on the fourth cold judge's finding, evidence — every problem the check reports, failing, warning, and informational, holds a line; last clause reworded 2026-12-17 on the eighth cold review, as it read two ways, meaning unchanged)

## R11

Record before 2026-12-23: (induced, revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75: "A check passes a prefixed key and warns about an unknown bare key"; ../../docs/agent-instruction-language.md D3 Lenient parsing; builds on .agents/spec/instruction-model/README.md R7, which it does not change)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q46 O75; added sdd.decided-by cyber-agentkit#726 Q46; added sdd.decided-by cyber-agentkit#726 O75.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from agent-instruction-language#D3; added sdd.from instruction-model#R7; removed sdd.from ../../docs/agent-instruction-language.md D3; removed sdd.from .agents/spec/instruction-model/README.md R7.

## R12

Record before 2026-12-23: (induced, revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75, which defines the dotted keys the design reserved and drops `x-`; from the code; builds on R11; terms linked 2026-12-17 on the cold judge's finding)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q46 O75; added sdd.decided-by cyber-agentkit#726 Q46; added sdd.decided-by cyber-agentkit#726 O75.

## R13

Record before 2026-12-23: (induced, src/instruction-language/check-instruction-file.ts, from the code, commit a333d2709; builds on R11 and R12)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts; imports entry check-instruction-file.

## R14

Record before 2026-12-23: (approved, the Council 2026-12-14, P4: "the check fails; the message lists the full path of each match"; reworded by the Council 2026-12-17, cyber-agentkit#738 Q29 O64: "Q29: O64.", meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q29 O64; added sdd.decided-by cyber-agentkit#738 Q29; added sdd.decided-by cyber-agentkit#738 O64.

## R15

Record before 2026-12-23: (approved, the Council 2026-12-14, Q1: "In the AGENTS.md profile only, an id may carry a 'plugin:' prefix"; ../../docs/agent-instruction-language.md D10; .agents/spec/instruction-model/README.md R27, .agents/spec/instruction-model/README.md R29; revised by the Council 2026-12-17, cyber-agentkit#731 Q10 O19: "ok" (the recommended option); widened by R39 of instruction-model, which reads a front matter opt-in as always-loaded too (the Council 2026-12-17, cyber-agentkit#738 Q21 O46: "Q21: O46."))

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#731 Q10 O19; removed sdd.from cyber-agentkit#738 Q21 O46; added sdd.decided-by cyber-agentkit#731 Q10; added sdd.decided-by cyber-agentkit#731 O19; added sdd.decided-by cyber-agentkit#738 Q21; added sdd.decided-by cyber-agentkit#738 O46.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from agent-instruction-language#D10; added sdd.from instruction-model#R27; added sdd.from instruction-model#R29; removed sdd.from ../../docs/agent-instruction-language.md D10; removed sdd.from .agents/spec/instruction-model/README.md R27; removed sdd.from .agents/spec/instruction-model/README.md R29.

## R29

Record before 2026-12-23: (induced, K1: the failing problems R14, R15, R17, R18, and R24 do not yet cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37 — "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are K1's; the reference edge excluded 2026-12-17 on the fourth cold judge's finding, evidence — N4; renumbered from R25 on 2026-12-22, since cyber-agentkit#755 gave that id to the version rule; the invalid section id split into R39 for cyber-agentkit#769)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q18 O37; removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#755; removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#738 Q18; added sdd.decided-by cyber-agentkit#738 O37; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#755; added sdd.decided-by cyber-agentkit#769.

## R39

Record before 2026-12-23: (induced, K1; split from R29 for cyber-agentkit#769, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#769.

## R26

Record before 2026-12-23: (induced, K2: the warnings R11, R12, R13, R20, and R21 do not yet cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37 — "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are K2's; the text after an annotation split into R40 for cyber-agentkit#769)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q18 O37; removed sdd.from Council 2026-12-17; removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#738 Q18; added sdd.decided-by cyber-agentkit#738 O37; added sdd.decided-by Council 2026-12-17; added sdd.decided-by cyber-agentkit#769.

## R40

Record before 2026-12-23: (induced, K2; split from R26 for cyber-agentkit#769, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#769.

## R30

Record before 2026-12-23: (induced, K1: a broken mention is a failing problem that R14, R15, R17, R18, R24, R25, and R29 do not cover; instruction-model [mentions](../instruction-model/mentions/README.md) R1; 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q33 O73; added sdd.decided-by cyber-agentkit#738 Q33; added sdd.decided-by cyber-agentkit#738 O73.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from mentions#R1; removed sdd.from `.agents/spec/instruction-model/mentions/README.md` R1; imports entry mentions.

## R31

Record before 2026-12-23: (induced, K1: an edge written in the front matter, for the whole file, that resolves to nothing; R29 covers an edge from a section and R18 an edge from an entry; 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q33 O73; added sdd.decided-by cyber-agentkit#738 Q33; added sdd.decided-by cyber-agentkit#738 O73.

## R7

Record before 2026-12-23: (directed, the Council 2026-12-14, Q5 O14: "Also add `instruction find <file> <id>`, which prints the section."; changed by P3 and P4: it takes an address and answers `ambiguous` with the candidates; revised by the Council 2026-12-17, cyber-agentkit#731 Q9 O17: "ok" (the recommended option))

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#731 Q9 O17; added sdd.decided-by cyber-agentkit#731 Q9; added sdd.decided-by cyber-agentkit#731 O17.

## R8

Record before 2026-12-23: (induced, UC2.1, UC2.2, UC2.3, UC2.7; revised by the Council 2026-12-14, P4; widened 2026-12-17 on the cold judge's finding, evidence: UC2.2 tells no match apart from an empty section)

## R9

Record before 2026-12-23: (induced, parent guidance on several surfaces; revised by the Council 2026-12-14, P4; reworded 2026-12-22 for cyber-agentkit#748: the outcomes are cited, and "gives the same file the same answer each time" is dropped, since no case could show it failing)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#748; added sdd.decided-by cyber-agentkit#748.

## R16

Record before 2026-12-23: (induced, src/instruction-language/check-instruction-file.ts, code-controller's fixes of cyber-agentkit#696 after the Oracle's second review (commits 7d6140d7b..77d42da95, findings N1 to N6); R3, R10, K3; its one case named 2026-12-17 on the cold judge's finding, as K3)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#696; added sdd.decided-by cyber-agentkit#696.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R17

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md R56, .agents/spec/instruction-model/README.md R46, .agents/spec/instruction-model/README.md R47, .agents/spec/instruction-model/README.md R59, and this spec's K1; revised for the Council 2026-12-16, cyber-agentkit#726 Q59 O114, which "widens" R45 to R56; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R17" a failing problem; the invalid entry id split into R41 for cyber-agentkit#769)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q59 O114; removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#726 Q59; added sdd.decided-by cyber-agentkit#726 O114; added sdd.decided-by cyber-agentkit#769.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R56; added sdd.from instruction-model#R46; added sdd.from instruction-model#R47; added sdd.from instruction-model#R59; removed sdd.from .agents/spec/instruction-model/README.md R56; removed sdd.from .agents/spec/instruction-model/README.md R46; removed sdd.from .agents/spec/instruction-model/README.md R47; removed sdd.from .agents/spec/instruction-model/README.md R59.

For cyber-agentkit#744: no longer cites `R45 to R56`, which names no place to look it up.

## R41

Record before 2026-12-23: (induced, K1; split from R17 for cyber-agentkit#769, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#769; added sdd.decided-by cyber-agentkit#769.

## R18

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md R48, and this spec's K1; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R18" a failing problem; widened 2026-12-17 on the cold judge's finding, evidence — .agents/spec/instruction-model/README.md K6, .agents/spec/instruction-model/README.md R57 match sections and entries together; the reference edge excluded 2026-12-17 on the fourth cold judge's finding, evidence — N4; R14 and R29 cited for the section-only cases, not restated, 2026-12-17 on the fifth cold judge's finding, meaning unchanged; citations moved 2026-12-17 on the eighth cold review, since R29 and R14 cover an edge from a section only, meaning unchanged; the section's case cited and no longer restated, 2026-12-22 for cyber-agentkit#748, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#748; added sdd.decided-by cyber-agentkit#748.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R48; added sdd.from instruction-model#K6; added sdd.from instruction-model#R57; removed sdd.from .agents/spec/instruction-model/README.md R48; removed sdd.from .agents/spec/instruction-model/README.md K6; removed sdd.from .agents/spec/instruction-model/README.md R57.

## R19

Record before 2026-12-23: (directed, the Council 2026-12-16, cyber-agentkit#726 Q53 "don't need to consider backward compatibility"; revised by the Council 2026-12-17, cyber-agentkit#738 Q26 O58: "Q26: O58." to the outcome, the literal syntax left to the design)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q53; removed sdd.from cyber-agentkit#738 Q26 O58; added sdd.decided-by cyber-agentkit#726 Q53; added sdd.decided-by cyber-agentkit#738 Q26; added sdd.decided-by cyber-agentkit#738 O58.

## R20

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md R51, and this spec's R13; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md R13 is about ../../docs/agent-instruction-language.md examples, and this spec's R13 is the no-effect warning "R20" extends; term linked 2026-12-17 on the cold judge's finding)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R51; removed sdd.from .agents/spec/instruction-model/README.md R51.

## R21

Record before 2026-12-23: (induced, .agents/spec/instruction-model/README.md R43; the Oracle's reconcile finding F16: a tagged comment is ours, so dropping it unseen hides a misplaced `depends`; term linked 2026-12-17 on the cold judge's finding)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-model#R43; removed sdd.from .agents/spec/instruction-model/README.md R43.

## R22

Record before 2026-12-23: (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109 "Yes, with its range": "`instruction find` ... return an entry like a section: its source range ... and its text"; revised by the Council 2026-12-17, cyber-agentkit#731 Q11 O22: "ok" (the recommended option))

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#726 Q57 O109; removed sdd.from cyber-agentkit#731 Q11 O22; added sdd.decided-by cyber-agentkit#726 Q57; added sdd.decided-by cyber-agentkit#726 O109; added sdd.decided-by cyber-agentkit#731 Q11; added sdd.decided-by cyber-agentkit#731 O22.

## R27

Record before 2026-12-23: (induced, UC2.4, which R7 and R22 do not cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37: "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are UC2.4's; exact-match case cited 2026-12-17 on the cold judge's finding; its outcome added by the Council 2026-12-22, Q13 O10 — "approve")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q18 O37; removed sdd.from Council 2026-12-17; added sdd.decided-by cyber-agentkit#738 Q18; added sdd.decided-by cyber-agentkit#738 O37; added sdd.decided-by Council 2026-12-17.

## R28

Record before 2026-12-23: (directed, the Council 2026-12-17, cyber-agentkit#738 Q27 O61: "Q27: O61."; the code checked first: find reads no problem of the model; citation added 2026-12-17 on the eighth cold review, meaning unchanged)

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#738 Q27 O61; added sdd.decided-by cyber-agentkit#738 Q27; added sdd.decided-by cyber-agentkit#738 O61.

## R1.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts; imports entry instruction-command.

## R1.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R2.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts; imports entry check-instruction-file.

## R2.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R3.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R3.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R5.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R6.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R6.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R7.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R7.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R7.3

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R7.4

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R8.1

Record before 2026-12-23: (induced, from src/instruction-language/find-section.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from find-section; removed sdd.from src/instruction-language/find-section.ts; imports entry find-section.

## R8.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R8.3

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R8.4

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R8.5

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R9.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R10.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R10.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R11.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R11.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R12.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R12.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R13.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R13.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R14.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R14.2

Record before 2026-12-23: (induced, from src/instruction-language/resolve-edges.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-edges; removed sdd.from src/instruction-language/resolve-edges.ts; imports entry resolve-edges.

## R14.3

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R15.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R15.2

Record before 2026-12-23: (induced, from src/instruction-language/parse-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from parse-instruction-file; removed sdd.from src/instruction-language/parse-instruction-file.ts; imports entry parse-instruction-file.

## R15.3

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R16.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R16.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R17.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R17.2

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R18.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R19.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R20.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R21.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R21.2

Record before 2026-12-23: (induced, from src/instruction-language/parse-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from parse-instruction-file; removed sdd.from src/instruction-language/parse-instruction-file.ts.

## R22.1

Record before 2026-12-23: (induced, from src/instruction-language/find-section.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from find-section; removed sdd.from src/instruction-language/find-section.ts.

## R22.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R23.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R23.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R24.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R24.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R25.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R26.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R26.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R27.1

Record before 2026-12-23: (induced, from src/instruction-language/find-section.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from find-section; removed sdd.from src/instruction-language/find-section.ts.

## R27.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R28.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R29.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R29.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R30.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R30.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R31.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R36.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R37.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R38.1

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R39.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R40.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R41.1

Record before 2026-12-23: (induced, from src/instruction-language/check-instruction-file.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from check-instruction-file; removed sdd.from src/instruction-language/check-instruction-file.ts.

## R42.1

Record before 2026-12-23: (induced, from src/instruction-language/missed-opt-in.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from missed-opt-in; removed sdd.from src/instruction-language/missed-opt-in.ts; imports entry missed-opt-in.

## R42.2

Record before 2026-12-23: (induced, from src/instruction-design/instruction.command.ts)

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from instruction-command; removed sdd.from src/instruction-design/instruction.command.ts.

## R43

Induced from the rules the Council approved on 2026-12-22 in cyber-agentkit#795, which instruction-model/imports holds.

Revised 2026-12-22 after the second round of the cold judge: agrees with imports R7. Updated through the command: text.

Revised 2026-12-22 to cover instruction-model/imports R29: the code reports a version that is not a whole number as the same kind (invalid-declaration) as a target that is not one whole target. Updated through the command: text; added sdd.from imports#R29.

Revised 2026-12-23: follows imports R7 as the Council changed it, cyber-agentkit#795 Q15 O40 and Q16 O42. Updated through the command: text.

Revised 2026-12-23: imports R7 reports it in a dependency only. Updated through the command: text.

Reconciled with instruction-model/imports R9: a declared asset that is not there fails the check. Updated through the command: text.

## R44

Induced from the rules the Council approved on 2026-12-22 in cyber-agentkit#795, which instruction-model/imports holds.

Revised 2026-12-22 after the cold judge's findings: an asset has no other form to suggest. Updated through the command: text.

Reconciled with R9 as revised for cyber-agentkit#795: an asset target is no longer 'not supported yet'. Updated through the command: text.

imports R9 is not a source: the statement no longer names the warning it gave. Assumed in cyber-agentkit#795, on a review finding. Updated through the command: removed sdd.from imports#R9.

## R38.2

Induced from how the code is split in cyber-agentkit#795: caller calls commands.

## R43.1

Induced from how the code is split in cyber-agentkit#795: caller calls commands.

## R44.1

Induced from how the code is split in cyber-agentkit#795: caller calls commands.

## UC1

No entry was written for this use case before 2026-12-24, and no earlier record of it exists. Git holds it from commit affc62bc9 (2026-12-14). Its heading first had a state in commit bfc37ed0c (2026-12-24): (induced), annotated `ail sdd.from: check-instruction-file`.

## UC2

No entry was written for this use case before 2026-12-24, and no earlier record of it exists. Git holds it from commit affc62bc9 (2026-12-14). Its heading first had a state in commit bfc37ed0c (2026-12-24): (induced), annotated `ail sdd.from: find-section`.

## R45

Proposed by the implementer for cyber-agentkit#931; no words of the Council decide it.

For cyber-agentkit#931, on the spec judge's finding: statement, not any entry.

## R46

Proposed by the implementer for cyber-agentkit#931; no words of the Council decide it.

For cyber-agentkit#931, on the spec judge's finding: statement, not any entry.

## R47

Proposed by the implementer for cyber-agentkit#931; no words of the Council decide it.

## R48

For cyber-agentkit#931, on the spec judge's finding: two seals that disagree are reported for a statement as for a section.

## R49

cyber-agentkit#942, the design comment: "Listing a file twice is an error." Council 2026-12-27, on two sections of one file in the list: "Technically, yes, but I have not considered it. But I don't see why not either." Then, to the recommendations on what a repeat is, and that `instruction check` fails while `load` goes on: "I agree to your recommendation, and I think that also matches the existing behavior of the customization system." That sets the state.

## R50

cyber-agentkit#942, the agent's reading, not the Council's words. Options: report it as an edge to nothing, or leave it to `reference check`. Left: the ID stands in the file below, which this check does not read. `reference check` composes the guide and reports it.

## R51

cyber-agentkit#942, the agent's reading after the Council's answer of 2026-12-28, not the Council's words. Options: warn, or fail. Fail: such a call is a mistake in this file alone, and the load goes on with a guess, so the check is where the author must learn of it.

## R53

cyber-agentkit#950: "Any other version, such as `2.0`, is still an `unknown-version` error, and its message suggests `0.1`."

The language has one version, 0.1, and no alias. Council 2026-12-28: "I feel like doing the additional step actually may not worth it that much. How about we remove those and just go ahead and change every instance of 1.0 to 0.1. For the consumers, we can just do the same because I don't think anyone's using it except myself."

## R53.1

Derived with R53: the message is the parser's, which the check reports as it is.

## R53.2

Derived with R53: the command shows the message to the user.

## R54

cyber-agentkit#903, part 4: a file with `### **UC1** (assumed) — Title` passed with no error or warning, so its state was silently not read. The rule on where a state goes is D14's and does not change.

Options on severity, which the issue leaves open: fail, or warn. Warn, the agent's reading: a state with text on the next line, which also does not count, is a warning, and a file that passes today still passes.
