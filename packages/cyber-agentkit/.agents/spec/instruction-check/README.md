---
spec-type: behavioral
---

# instruction-check — an author or CI learns whether an instruction file has structural problems, and can print a section by its address

Reads the model of [instruction-model](../instruction-model/README.md) and reports; syntax is the design's:
[agent instruction language](../../../../../docs/agent-instruction-language.md). Slice 2 of epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue
[#668](https://github.com/cyber-uni/cyber-agentkit/issues/668). It reopens the choice of
[#658](https://github.com/cyber-uni/cyber-agentkit/issues/658) not to have a separate check command; the Council chose one on 2026-12-14 (Q1 O2).

## What

- G1 (directed, the Council 2026-12-14, Q1 O2: "Add an `instruction check <file>` command now. It reports structural problems for any profile and exits non-zero when it finds one.") Purpose: an author or a CI job runs one command on an instruction file and learns whether the file has structural problems.

- G2 (directed, the Council 2026-12-14, Q5 O14 "Also add `instruction find <file> <id>`, which prints the section."; changed by P3 and P4, and by the Council 2026-12-16, cyber-agentkit#726 Q57 O109; confirmed directed as written by the Council 2026-12-17, cyber-agentkit#731 Q12 O23: "ok" (the recommended option); widened by R39 of instruction-model, which reads a front matter opt-in as always-loaded too (the Council 2026-12-17, cyber-agentkit#738 Q21 O46: "Q21: O46.")) Purpose: a person or a tool runs one command on an opted-in file and gets the text of the one section, or entry, that an address names.
- G3 (directed, the Council 2026-12-17, cyber-agentkit#731 Q7 O13: "ok" (the recommended option), names C1) Exception to C1 (one intent): this spec holds both `instruction check` and `instruction find` in one spec. The outcome is not split into two specs.

Today the problems the reader finds in an opted-in file (an id declared twice, an edge to nothing) sit in the model, and no one acts on them: a duplicate id can stand until a tool that relies on the id picks the wrong section. A person or a CI job has no way to ask whether an `AGENTS.md` is sound.

This capability reports those problems for a file of any profile. It fails on the ones that break an id, an edge, or a mention, and on a version the reader does not know, warns about the rest, and treats an ordinary Markdown file as valid. It also prints one section of an opted-in file by its address.

## Non-goals

- N1 (directed, the Council 2026-12-14, Q2 O5: "It reports problems and doesn't show or rewrite the model, so N4 stays as it is.") Showing or rewriting the model. The check reports problems only.
- N2 (induced, ../../docs/agent-instruction-language.md Intermediate model, Scope; cyber-agentkit#731 (.agents/spec/instruction-model/README.md N1) dropped the first item of this list) Checks a profile adds, such as required sections. They come with their profile's slices.
- N4 (directed, the Council 2026-12-17, cyber-agentkit#738 Q17: "note as a non-goal that ref: edges go unchecked (depends: ref:missing passes)") Checking a reference edge. A `ref:` edge goes unchecked: `depends: ref:missing` passes.

## Key terms

Shared terms: [glossary](../glossary.md); the model, section id, edge, and opted in are [instruction-model](../instruction-model/README.md) K7, K4, K5, and K2.

- K1 (induced, the Council 2026-12-14, Q3 O8; revised by the Council 2026-12-14, P1 and P4, and 2026-12-16, cyber-agentkit#726 Q43, Q47 O77, and Q59 O114; widened to a version for cyber-agentkit#755 and to a mention for cyber-agentkit#738; example added for cyber-agentkit#769, meaning unchanged) **failing problem**: a problem that breaks an id, an edge, or a mention, or a version the reader does not know, so it makes the check fail (R2). For example, a section depends on `#setup` and no section has that id. R14, R15, R17, R18, R24, R25, R29, R30, R31, R39, and R41 are the kinds.
- K2 (induced, the Council 2026-12-14, Q3 O8; revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75; terms defined 2026-12-17 on the cold judge's finding, evidence: the parser's extra-id and trailing-text problems; named R16 and R26 on 2026-12-17 on the cold judge's finding that the list left them out (both keep those IDs); defined by what it does 2026-12-17 on the cold judge's findings, meaning unchanged, evidence — the What section; examples reworded, 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision) **warning**: any other problem: it is reported and does not make the check fail (R3). For example, an annotation has the key `depnds`, which the reader does not know. R11, R12, R13, R16, R20, R21, R26, R40, and R42 are the kinds.
- K3 (induced, code-controller's fixes of cyber-agentkit#696 after the Oracle's second review (commits 7d6140d7b..77d42da95, findings N1 to N6); .agents/spec/instruction-model/README.md R40; its one case named 2026-12-17 on the cold judge's finding, evidence: the check marks only the excluded-region problem informational) **informational**: a warning that notes what the tool did and asks nothing of the author. There is one: a trailing managed region left out of the last section's range (instruction-model R40). It is reported among the warnings and fails nothing.

## Actors and goals

| ID | Actor | Goal |
| --- | --- | --- |
| A1.1 | A1 file author or CI job | Learn whether an instruction file has structural problems, and be stopped by the ones that break ids or edges |
| A1.2 | A1 | Know that a file that does not opt in is fine as it is |
| A2.1 | A2 plugin author or tool user (here the one who needs one section) | Get the text of the one section or entry of an opted-in file that an address names |

Actors are assumed: the Council named the commands, not the actors. A2.1's goal was reworded 2026-12-17 to G2's result, on the cold judge's finding that it restated the command.

## Use cases

### UC1 — Check a file (A1.1, A1.2)

- **Trigger:** an author or a CI job asks to check an instruction file.
- **Entry points:** command `instruction check`, primary. The check works for a file of any profile.
- **Inputs:** one or more files or folders.
- **Success:** each problem of the file is reported, each failing problem makes the check fail, and a file with none, or with warnings only, passes.
- **Extensions:**
  - UC1.1 (directed, the Council 2026-12-14, Q4 O11: "Print that the file doesn't opt in and exit 0. An ordinary Markdown file is valid.") The file does not opt in: the check says so and passes.
  - UC1.2 (directed, the Council 2026-12-14, Q3 O8) The file has only warnings: they are printed and the check passes.
  - UC1.6 (directed, cyber-agentkit#706) A CI job asks for a strict check, so that a likely typo in a key fails a pull request: a file with a warning fails.
  - UC1.7 (directed, cyber-agentkit#774) A CI job names several files, or a folder: every file they name is checked in one run, so a new opted-in file in a folder is checked without naming it.
  - UC1.3 (induced, from G1: learning whether a file has problems needs the file read; cited UC1.1 alone until 2026-12-17, fixed on the cold judge's finding) The file cannot be read: the check fails and says why, and that outcome is told apart from a problem of the file.
  - UC1.4 (directed, cyber-agentkit#688 "Two plugins each add a `delegation` section to one user's AGENTS.md, and the check passes."; .agents/spec/instruction-model/README.md UC7) An always-loaded file has the same bare id under different namespaces under one parent: the check passes, with no duplicate reported.
  - UC1.5 (induced, .agents/spec/instruction-model/README.md UC7.2, .agents/spec/instruction-model/README.md R29) A file of another profile has an id with a namespace: the check fails and reports an id that is not valid.

### UC2 — Print a section or entry by its address (A2.1)

- **Trigger:** a person or tool asks for the section of a file that an address names.
- **Entry points:** command `instruction find <file> <address>`, primary.
- **Inputs:** the file and the address ([instruction-model](../instruction-model/README.md) K9, or an entry address, K13).
- **Success:** the section's text is printed. The command prints the file's own text of the section, not the model.
- **Extensions:**
  - UC2.1 (induced, .agents/spec/instruction-model/README.md UC6.1; revised from the code, evidence: find fails when the file does not opt in) The file does not opt in: the command says so and fails, and prints nothing as a section.
  - UC2.2 (induced, .agents/spec/instruction-model/README.md UC6.2) No section matches the address: the command says so and fails, and that outcome is told apart from an empty section.
  - UC2.3 (approved, the Council 2026-12-14, P4: "`instruction find` answers an `ambiguous` status listing the candidates' paths") The address matches sections under different parents: the command says it is ambiguous and fails, lists the full id path of each match, and prints no section.
  - UC2.4 (directed, cyber-agentkit#688 "A tool finds `delegation` by its short address when only one plugin has that section, and gets an ambiguity error listing each full id when two do."; .agents/spec/instruction-model/README.md UC6.5, .agents/spec/instruction-model/README.md UC6.6) In the always-loaded profile, the address leaves out a namespace: with one match the section is printed; with more than one, and no full-id match, the command says it is ambiguous and fails, lists the full id of each match, namespace included, and prints no section.
  - UC2.5 (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109 "Yes, with its range") The address names an entry of the file: the command prints the entry's text and its source range (the paragraph's lines, or the whole list item), as for a section.
  - UC2.6 (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109: "an address that is ambiguous for an edge is ambiguous for find too"; reworded by the Council 2026-12-17, cyber-agentkit#738 Q20: "Q20: reword UC2.6 to cite the matching rules (instruction-model R57 and R28)") The address matches more than one section or entry by the matching rules of [instruction-model](../instruction-model/README.md) R57 (sections and entries) and R28 (a namespace left out): the command says it is ambiguous and fails, lists each match's full address, and prints nothing.
  - UC2.7 (induced, UC1.3, the same case for the find command; was assumed, relabelled 2026-12-17 on the cold judge's finding) The file cannot be read: the command fails and says why, and that outcome is told apart from a file that does not opt in, an address no section matches, and an ambiguous address.
  - UC2.8 (directed, the Council 2026-12-17, cyber-agentkit#738 Q27 O61: "Q27: O61."; the code checked first: find prints the section or entry of a file whose check fails; citation added 2026-12-17 on the eighth cold review, meaning unchanged) The file has failing problems (K1), and the address names one section or entry: the command prints it as it does for a file with no problem. For a duplicate id, that is the first section or entry that declares it (instruction-model R19, R66).

## Criteria

**Check** (UC1)

- R1 (directed, the Council 2026-12-14, Q1 O2) The check reports each problem the reader found in the file, for a file of any profile. (UC1)
- R2 (directed, the Council 2026-12-14, Q3 O8) The check fails when the file has a failing problem. (UC1)
- R25 (induced, .agents/spec/instruction-model/README.md R62, cyber-agentkit#755; worded as the outcome 2026-12-22, meaning unchanged, the literal values left to the design; reason clause dropped, 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision; widened to the comment form by the Council 2026-12-22, Q12 O8: "approve") A version in the opt-in, in front matter or in the comment form, that the reader does not know (instruction-model R62) is a failing problem. (UC1)
- R3 (directed, the Council 2026-12-14, Q3 O8) A warning is reported, and the check passes when the file has no failing problem. (UC1.2)
- R35 (directed, the owner 2026-12-22, cyber-agentkit#706, "ok to all" to the recommendation that any warning fails the check) A caller can ask for a strict check. It fails also when the file has a warning, and names each warning that made it fail. A file that does not opt in passes a strict check, except as R42 says, and so does one with only informational problems (K3), which ask nothing of the author. (UC1.6)
- R36 (directed, the Council 2026-12-22, cyber-agentkit#774 O1: "yes" to "let `instruction check` take folders, as the format command already does"; replaces the non-goal N3, one file per run, which the Council removed 2026-12-22) The check takes one or more files or folders. It finds the files of a folder as format does ([instruction-format](../instruction-format/README.md) R21, R34, R35, R36, R43), and checks each. (UC1.7)
- R37 (induced, R36, R2, R5, R23; .agents/spec/instruction-format/README.md R24, the same rule for format) A run over several files or a folder fails when a file in it fails the check, or a path is missing or cannot be read. The other files are still checked, and the report tells apart, for each, a file that passes, one that fails, one that does not opt in, a path that is missing, and one that cannot be read, with the reason for the last two. (UC1.7)
- R38 (induced, R10; evidence: `--format json` of one file is published since 2.30.0) A run that names one file and no folder gives the report it gave before the check took several. (UC1)
- R4 (retired, split by the Council 2026-12-17, cyber-agentkit#731 Q8 O16: "ok" (the recommended option) into R23 (a file that does not opt in) and R24 (a duplicate id); the ambiguous edge stays R14's alone; the Council 2026-12-14, Q4 O11; #668 "the check fails on a duplicate id"; changed by the Council 2026-12-14, P1 and P4) A file that does not opt in is reported as not opted in and passes; an opted-in file with a section id declared twice under one parent, or with an edge whose address is ambiguous, fails; the same id under different parents does not. (UC1.1, UC1)
- R23 (directed, the Council 2026-12-14, Q4 O11; split from R4 by the Council 2026-12-17, cyber-agentkit#731 Q8 O16: "ok" (the recommended option)) A file that does not opt in is reported as not opted in and passes. (UC1.1)
- R42 (approved, the Council 2026-12-22, cyber-agentkit#775 Q3 O4: "o4", choosing "give a warning. The check still passes, but fails with `--strict`, like any other warning") A file that does not opt in, and has a comment written for the language, one that starts with `ail`, where the reader looks for comments, is reported as not opted in, with a warning at the first such comment that says how to opt in. The check passes, and a strict check (R35) fails. (UC1.1, UC1.6)
- R24 (directed, cyber-agentkit#668 "the check fails on a duplicate id"; changed by the Council 2026-12-14, P1 and P4; split from R4 by the Council 2026-12-17, cyber-agentkit#731 Q8 O16: "ok" (the recommended option)) An opted-in file with a section id declared twice under one parent fails the check; the same id under different parents does not. (UC1)
- R5 (induced, UC1.3) A file that cannot be read fails the check with a reason that is told apart from a problem of the file. (UC1.3)
- R6 (directed, the Council 2026-12-14, Q2 O5) The check changes no file and shows no model. (UC1)

- R10 (induced, UC1; from the code: each reported problem names its file, line, and section, and says failing or warning; which problems carry a line stated 2026-12-17 on the fourth cold judge's finding, evidence — every problem the check reports, failing, warning, and informational, holds a line; last clause reworded 2026-12-17 on the eighth cold review, as it read two ways, meaning unchanged) The check reports each problem, failing, warning, and informational alike, with the line of the file it is on, which section it belongs to (or that it belongs to the whole file), and whether it fails the check or only warns, and it gives this report whether the check passes or fails. (UC1)

- R11 (induced, revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75: "A check passes a prefixed key and warns about an unknown bare key"; ../../docs/agent-instruction-language.md D3 Lenient parsing; builds on .agents/spec/instruction-model/README.md R7, which it does not change) The check reports a bare annotation key the reader does not know as a warning, and a prefixed key (instruction-model K14) not at all, and that warning alone does not fail the check. (UC1.2)

- R12 (induced, revised by the Council 2026-12-16, cyber-agentkit#726 Q46 O75, which defines the dotted keys the design reserved and drops `x-`; from the code; builds on R11; terms linked 2026-12-17 on the cold judge's finding) A key (instruction-model K16) the language defines is never reported as an unknown annotation key, and syntax the design reserves gets only the reserved-syntax warning, not also an unknown-key one. (UC1.2)

- R13 (induced, src/instruction-language/check-instruction-file.ts, from the code, commit a333d2709; builds on R11 and R12) A key the language defines that sits where it has no effect, such as an id outside any section or the language key inside a section, is reported as a warning that it has no effect, not as an unknown key, and that warning alone does not fail the check. (UC1.2)

- R14 (approved, the Council 2026-12-14, P4: "the check fails; the message lists the full path of each match"; reworded by the Council 2026-12-17, cyber-agentkit#738 Q29 O64: "Q29: O64.", meaning unchanged) The check reports an edge whose address matches more than one section as a failing problem, and the report lists each match's full id path. (UC1)

- R15 (approved, the Council 2026-12-14, Q1: "In the AGENTS.md profile only, an id may carry a 'plugin:' prefix"; ../../docs/agent-instruction-language.md D10; .agents/spec/instruction-model/README.md R27, .agents/spec/instruction-model/README.md R29; revised by the Council 2026-12-17, cyber-agentkit#731 Q10 O19: "ok" (the recommended option); widened by R39 of instruction-model, which reads a front matter opt-in as always-loaded too (the Council 2026-12-17, cyber-agentkit#738 Q21 O46: "Q21: O46.")) In the always-loaded profile a section id with a namespace is a valid id, and two sections are a duplicate only when they share the namespace and the bare id under one parent; in any other profile a section id with a namespace fails the check as an id that is not valid. (UC1, UC1.4, UC1.5)

- R29 (induced, K1: the failing problems R14, R15, R17, R18, and R24 do not yet cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37 — "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are K1's; the reference edge excluded 2026-12-17 on the fourth cold judge's finding, evidence — N4; renumbered from R25 on 2026-12-22, since cyber-agentkit#755 gave that id to the version rule; the invalid section id split into R39 for cyber-agentkit#769) The check fails an opted-in file with an edge from a section that resolves to nothing. A reference edge (instruction-model R14) is not such an edge: it goes unchecked and fails nothing, as N4 says. (UC1)
- R39 (induced, K1; split from R29 for cyber-agentkit#769, meaning unchanged) The check fails an opted-in file with a section id that is not a valid id (instruction-model K4). (UC1)

- R26 (induced, K2: the warnings R11, R12, R13, R20, and R21 do not yet cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37 — "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are K2's; the text after an annotation split into R40 for cyber-agentkit#769) The check reports as a warning a section that declares more than one id, since the ids after its first are not taken, and that warning alone does not fail the check. (UC1.2)
- R40 (induced, K2; split from R26 for cyber-agentkit#769, meaning unchanged) The check reports as a warning text on an annotation's line after the annotation ends, since it is not read (instruction-model R65), and that warning alone does not fail the check. (UC1.2)
- R30 (induced, K1: a broken mention is a failing problem that R14, R15, R17, R18, R24, R25, and R29 do not cover; instruction-model [mentions](../instruction-model/mentions/README.md) R1; 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision) The check fails an opted-in file with a mention (instruction-model mentions R1) that names no section or entry. As for every problem, the report gives its line (R10). (UC1)
- R31 (induced, K1: an edge written in the front matter, for the whole file, that resolves to nothing; R29 covers an edge from a section and R18 an edge from an entry; 166554, the session running this PR, 2026-12-22 (cyber-agentkit#738 Q33 O73), not a Council decision) The check fails an opted-in file when a file-wide edge its front matter declares (instruction-model R52) resolves to nothing. (UC1)

**Find** (UC2)

- R7 (directed, the Council 2026-12-14, Q5 O14: "Also add `instruction find <file> <id>`, which prints the section."; changed by P3 and P4: it takes an address and answers `ambiguous` with the candidates; revised by the Council 2026-12-17, cyber-agentkit#731 Q9 O17: "ok" (the recommended option)) The find command takes an address and prints the text of the section it names; an ambiguous address ends it with no section printed and each candidate's full address listed. (UC2, UC2.3)
- R8 (induced, UC2.1, UC2.2, UC2.3, UC2.7; revised by the Council 2026-12-14, P4; widened 2026-12-17 on the cold judge's finding, evidence: UC2.2 tells no match apart from an empty section) A file that cannot be read, a file that does not opt in, an address no section or entry matches, and an ambiguous address each end the find command without a section printed, and the four are told apart from each other and from a section found, an empty one included. (UC2.1, UC2.2, UC2.3, UC2.7)

**Adapters** (UC1, UC2)

- R9 (induced, parent guidance on several surfaces; revised by the Council 2026-12-14, P4; reworded 2026-12-22 for cyber-agentkit#748: the outcomes are cited, and "gives the same file the same answer each time" is dropped, since no case could show it failing) Each command's answer tells its caller which outcome it reached: for the check, R2 or R3; for find, one of those R8 names. (UC1, UC2)
- R16 (induced, src/instruction-language/check-instruction-file.ts, code-controller's fixes of cyber-agentkit#696 after the Oracle's second review (commits 7d6140d7b..77d42da95, findings N1 to N6); R3, R10, K3; its one case named 2026-12-17 on the cold judge's finding, as K3) The check reports the informational problem (K3), a trailing managed region left out of the last section's range (instruction-model R40), among the warnings, with its file, line, and section as R10 says, and it never makes the check fail. (UC1.2)

- R17 (induced, .agents/spec/instruction-model/README.md R56, .agents/spec/instruction-model/README.md R46, .agents/spec/instruction-model/README.md R47, .agents/spec/instruction-model/README.md R59, and this spec's K1; revised for the Council 2026-12-16, cyber-agentkit#726 Q59 O114, which "widens" R45 to R56; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R17" a failing problem; the invalid entry id split into R41 for cyber-agentkit#769) The check fails a file where an entry would get the same address as another entry, or as a section nested under the same parent (instruction-model R56). (UC1)
- R41 (induced, K1; split from R17 for cyber-agentkit#769, meaning unchanged) The check fails a file with an entry id that is not a valid id. One that carries a namespace is not valid (instruction-model R59). (UC1)
- R18 (induced, .agents/spec/instruction-model/README.md R48, and this spec's K1; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R18" a failing problem; widened 2026-12-17 on the cold judge's finding, evidence — .agents/spec/instruction-model/README.md K6, .agents/spec/instruction-model/README.md R57 match sections and entries together; the reference edge excluded 2026-12-17 on the fourth cold judge's finding, evidence — N4; R14 and R29 cited for the section-only cases, not restated, 2026-12-17 on the fifth cold judge's finding, meaning unchanged; citations moved 2026-12-17 on the eighth cold review, since R29 and R14 cover an edge from a section only, meaning unchanged; the section's case cited and no longer restated, 2026-12-22 for cyber-agentkit#748, meaning unchanged) The check fails an edge from an entry that R29 or R14 would fail from a section. It also fails an edge, from either, that is ambiguous with an entry among its matches (instruction-model K6, R57). A reference edge (instruction-model R14) from an entry goes unchecked and fails nothing, as N4 says. (UC1)
- R19 (directed, the Council 2026-12-16, cyber-agentkit#726 Q53 "don't need to consider backward compatibility"; revised by the Council 2026-12-17, cyber-agentkit#738 Q26 O58: "Q26: O58." to the outcome, the literal syntax left to the design) A file that declares only the untagged opt-in forms that came before the tag (instruction-model R53) is reported as not opted in and passes, with no warning that the old forms are deprecated. (UC1.1)
- R20 (induced, .agents/spec/instruction-model/README.md R51, and this spec's R13; citation fixed 2026-12-17, evidence: .agents/spec/instruction-model/README.md R13 is about ../../docs/agent-instruction-language.md examples, and this spec's R13 is the no-effect warning "R20" extends; term linked 2026-12-17 on the cold judge's finding) A bare version (instruction-model K15) after a heading or an entry, where the language reads none, is reported as a warning that it has no effect, and that warning alone does not fail the check. (UC1.2)
- R21 (induced, .agents/spec/instruction-model/README.md R43; the Oracle's reconcile finding F16: a tagged comment is ours, so dropping it unseen hides a misplaced `depends`; term linked 2026-12-17 on the cold judge's finding) The check reports, as a warning with its line, each tagged comment (an annotation, instruction-model K3) that follows nothing it can describe (instruction-model R42, R58), and that warning alone does not fail the check. This covers a tagged comment before the first heading of a file that opts in through front matter (instruction-model R33, R43; second-round finding F31). (UC1.2)
- R22 (approved, the Council 2026-12-16, cyber-agentkit#726 Q57 O109 "Yes, with its range": "`instruction find` ... return an entry like a section: its source range ... and its text"; revised by the Council 2026-12-17, cyber-agentkit#731 Q11 O22: "ok" (the recommended option)) The find command takes an address that names an entry and prints the file's own text of the entry, with its source range; an address that is ambiguous for an edge is ambiguous for find, and the command tells it apart as R8 says. (UC2, UC2.5, UC2.6)
- R27 (induced, UC2.4, which R7 and R22 do not cover; added as the Council chose 2026-12-17, cyber-agentkit#738 Q18 O37: "Q18: O37." ("add only the missing criteria for K1, K2, and UC2.4"); relabelled from directed 2026-12-17 — the Council chose to add it, and its words are UC2.4's; exact-match case cited 2026-12-17 on the cold judge's finding; its outcome added by the Council 2026-12-22, Q13 O10 — "approve") In the always-loaded profile, the find command takes an address that leaves out a namespace: with one match it prints the section; with more than one, and no section whose full id path equals the address (instruction-model R28), it ends as ambiguous as R7 says, and the full id it lists for each match includes the namespace. An address that equals exactly one section's full id path means that section, however many others match once their namespace is left out. (UC2.4)
- R28 (directed, the Council 2026-12-17, cyber-agentkit#738 Q27 O61: "Q27: O61."; the code checked first: find reads no problem of the model; citation added 2026-12-17 on the eighth cold review, meaning unchanged) A failing problem (K1) in the file does not stop the find command: for an address that names one section or entry, it prints that section's or entry's text and ends as it does for a file with no problem. For a duplicate id, that is the first section or entry that declares it (instruction-model R19, R66). (UC2.8)

## Open questions

None.

## References

- [instruction-model](../instruction-model/README.md): the model, its problems, and the library function that finds a section.
- [Agent instruction language](../../../../../docs/agent-instruction-language.md): opt-in, section identifiers, D3 lenient parsing, D6.
- Issue [#668](https://github.com/cyber-uni/cyber-agentkit/issues/668), and the Council's words of 2026-12-14 (Q1 O2, Q2 O5, Q3 O8, Q4 O11, Q5 O14).
- Issues cited by the statements: [#688](https://github.com/cyber-uni/cyber-agentkit/issues/688) (plugin namespaces), [#696](https://github.com/cyber-uni/cyber-agentkit/issues/696), [#726](https://github.com/cyber-uni/cyber-agentkit/issues/726) (the tag, entries, and prefixed keys), and [#731](https://github.com/cyber-uni/cyber-agentkit/issues/731) (criteria leave the language).
- Research: skipped, the design document the Council approved (epic #654) holds the prior art; this adds a command over it.
