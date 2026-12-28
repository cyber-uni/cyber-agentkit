---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.instruction-model: ../instruction-model/README.md
  ail.imports.instruction-format: ../instruction-format/README.md
  ail.imports.check-instruction-file: ../../../src/instruction-language/check-instruction-file.ts
  ail.imports.mentions: ../instruction-model/mentions/README.md
  ail.imports.imports: ../instruction-model/imports/spec.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.find-section: ../../../src/instruction-language/find-section.ts
---

# instruction-check — an author or CI learns whether an instruction file has structural problems, and can print a section by its address

Reads the model of [instruction-model](../instruction-model/README.md) and reports; syntax is the design's:
[agent instruction language](../../../../../docs/agent-instruction-language.md). Slice 2 of epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654), issue
[#668](https://github.com/cyber-uni/cyber-agentkit/issues/668). It reopens the choice of
[#658](https://github.com/cyber-uni/cyber-agentkit/issues/658) not to have a separate check command; the Council chose one on 2026-12-14 (Q1 O2).

## What

- **G1** (directed) Purpose: an author or a CI job runs one command on an instruction file and learns whether the file has structural problems.
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q1, O2} -->

- **G2** (directed) Purpose: a person or a tool runs one command on an opted-in file and gets the text of the one section, or entry, that an address names.
  <!-- ail sdd.from: R39; sdd.decided-by: cyber-agentkit#726 {Q57, O109}, cyber-agentkit#731 {Q12, O23}, cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 {Q5, O14}, Council 2026-12-14 P3, Council 2026-12-14 P4 -->
- **G3** (directed) Exception to C1 (one intent): this spec holds both `instruction check` and `instruction find` in one spec. The outcome is not split into two specs.
  <!-- ail sdd.decided-by: cyber-agentkit#731 {Q7, O13} -->

Today the problems the reader finds in an opted-in file (an id declared twice, an edge to nothing) sit in the model, and no one acts on them: a duplicate id can stand until a tool that relies on the id picks the wrong section. A person or a CI job has no way to ask whether an `AGENTS.md` is sound.

This capability reports those problems for a file of any profile. It fails on the ones that break an id, an edge, a mention, or a short key, and on a version the reader does not know, warns about the rest, and treats an ordinary Markdown file as valid. It also prints one section of an opted-in file by its address.

## Key terms

Shared terms: [glossary](../glossary.md); the model, section id, edge, and opted in are [instruction-model](../instruction-model/README.md) K7, K4, K5, and K2.

- **K1** (assumed) **failing problem**: a problem that breaks an id, an edge, a mention, a short key (instruction-model K17), the list a file is laid over (instruction-model R67), or a seal, or a version the reader does not know, so it makes the check fail (R2). For example, a section depends on `#setup` and no section has that id. R14, R15, R17, R18, R24, R25, R29, R30, R31, R39, R41, R43, R45, R48, R49, and R51 are the kinds.
  <!-- ail sdd.from: cyber-agentkit#931, cyber-agentkit#942; sdd.decided-by: cyber-agentkit#726 Q43, cyber-agentkit#755, cyber-agentkit#738, cyber-agentkit#769, Council 2026-12-14 {Q3, O8}, Council 2026-12-14 P1, Council 2026-12-14 P4, cyber-agentkit#726 {Q47, O77}, cyber-agentkit#726 {Q59, O114} -->
- **K2** (assumed) **warning**: any other problem: it is reported and does not make the check fail (R3). For example, an annotation has the key `depnds`, which the reader does not know. R11, R12, R13, R16, R20, R21, R26, R40, R42, R44, and R47 are the kinds.
  <!-- ail sdd.from: R26, cyber-agentkit#931; sdd.decided-by: cyber-agentkit#726 {Q46, O75}, cyber-agentkit#738 {Q33, O73}, Council 2026-12-14 {Q3, O8}; sdd.why: the parser's extra-id and trailing-text problems -->
- **K3** (induced) **informational**: a warning that notes what the tool did and asks nothing of the author. There is one: a trailing managed region left out of the last section's range (instruction-model R40). It is reported among the warnings and fails nothing.
  <!-- ail sdd.from: instruction-model#R40; sdd.why: the check marks only the excluded-region problem informational; sdd.decided-by: cyber-agentkit#696 -->

## Non-goals

- **N1** (directed) Showing or rewriting the model. The check reports problems only.
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O5} -->
- **N2** (induced) Checks a profile adds, such as required sections. They come with their profile's slices.
  <!-- ail sdd.from: agent-instruction-language, instruction-model#N1 -->
- **N4** (directed) Checking a reference edge. A `ref:` edge goes unchecked: `depends: ref:missing` passes.
  <!-- ail sdd.decided-by: cyber-agentkit#738 Q17 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 file author or CI job | Learn whether an instruction file has structural problems, and be stopped by the ones that break ids or edges |
| A1 | A1 | Know that a file that does not opt in is fine as it is |
| A2 | A2 plugin author or tool user (here the one who needs one section) | Get the text of the one section or entry of an opted-in file that an address names |

Actors are assumed: the Council named the commands, not the actors. A2's goal was reworded 2026-12-17 to G2's result, on the cold judge's finding that it restated the command.

## Use cases

### **UC1** (induced) — Check a file (A1)

<!-- ail sdd.from: check-instruction-file -->

- **Trigger:** an author or a CI job asks to check an instruction file.
- **Entry points:** command `instruction check`, primary. The check works for a file of any profile.
- **Inputs:** one or more files or folders.
- **Success:** each problem of the file is reported, each failing problem makes the check fail, and a file with none, or with warnings only, passes.
- **Extensions:**
  - **UC1.1** (directed) The file does not opt in: the check says so and passes.
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q4, O11} -->
  - **UC1.2** (directed) The file has only warnings: they are printed and the check passes.
    <!-- ail sdd.decided-by: Council 2026-12-14 {Q3, O8} -->
  - **UC1.6** (directed) A CI job asks for a strict check, so that a likely typo in a key fails a pull request: a file with a warning fails.
    <!-- ail sdd.decided-by: cyber-agentkit#706 -->
  - **UC1.7** (directed) A CI job names several files, or a folder: every file they name is checked in one run, so a new opted-in file in a folder is checked without naming it.
    <!-- ail sdd.decided-by: cyber-agentkit#774 -->
  - **UC1.3** (induced) The file cannot be read: the check fails and says why, and that outcome is told apart from a problem of the file.
    <!-- ail sdd.from: G1; sdd.why: learning whether a file has problems needs the file read -->
  - **UC1.4** (directed) An always-loaded file has the same bare id under different namespaces under one parent: the check passes, with no duplicate reported.
    <!-- ail sdd.from: instruction-model#UC7; sdd.decided-by: cyber-agentkit#688 -->
  - **UC1.5** (induced) A file of another profile has an id with a namespace: the check fails and reports an id that is not valid.
    <!-- ail sdd.from: instruction-model#UC7.2, instruction-model#R29 -->

### **UC2** (induced) — Print a section or entry by its address (A2)

<!-- ail sdd.from: find-section -->

- **Trigger:** a person or tool asks for the section of a file that an address names.
- **Entry points:** command `instruction find <file> <address>`, primary.
- **Inputs:** the file and the address ([instruction-model](../instruction-model/README.md) K9, or an entry address, K13).
- **Success:** the section's text is printed. The command prints the file's own text of the section, not the model.
- **Extensions:**
  - **UC2.1** (induced) The file does not opt in: the command says so and fails, and prints nothing as a section.
    <!-- ail sdd.from: instruction-model#UC6.1; sdd.why: find fails when the file does not opt in -->
  - **UC2.2** (induced) No section matches the address: the command says so and fails, and that outcome is told apart from an empty section.
    <!-- ail sdd.from: instruction-model#UC6.2 -->
  - **UC2.3** (approved) The address matches sections under different parents: the command says it is ambiguous and fails, lists the full id path of each match, and prints no section.
    <!-- ail from: Council 2026-12-14 P4 -->
    <!-- ail sdd.decided-by: Council 2026-12-14 P4 -->
  - **UC2.4** (directed) In the always-loaded profile, the address leaves out a namespace: with one match the section is printed; with more than one, and no full-id match, the command says it is ambiguous and fails, lists the full id of each match, namespace included, and prints no section.
    <!-- ail sdd.from: instruction-model#UC6.5, instruction-model#UC6.6; sdd.decided-by: cyber-agentkit#688 -->
  - **UC2.5** (approved) The address names an entry of the file: the command prints the entry's text and its source range (the paragraph's lines, or the whole list item), as for a section.
    <!-- ail from: cyber-agentkit#726 {Q57, O109} -->
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109} -->
  - **UC2.6** (approved) The address matches more than one section or entry by the matching rules of [instruction-model](../instruction-model/README.md) R57 (sections and entries) and R28 (a namespace left out): the command says it is ambiguous and fails, lists each match's full address, and prints nothing.
    <!-- ail from: cyber-agentkit#726 {Q57, O109}, cyber-agentkit#738 Q20 -->
    <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109}, cyber-agentkit#738 Q20 -->
  - **UC2.7** (induced) The file cannot be read: the command fails and says why, and that outcome is told apart from a file that does not opt in, an address no section matches, and an ambiguous address.
    <!-- ail sdd.from: UC1.3 -->
  - **UC2.8** (directed) The file has failing problems (K1), and the address names one section or entry: the command prints it as it does for a file with no problem. For a duplicate id, that is the first section or entry that declares it (instruction-model R19, R66).
    <!-- ail sdd.decided-by: cyber-agentkit#738 {Q27, O61} -->

## Criteria

**Check** (UC1)

- **R1** (directed) The check reports each problem the reader found in the file, for a file of any profile. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q1, O2} -->
- **R2** (directed) The check fails when the file has a failing problem. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q3, O8} -->
- **R25** (induced) A version in the opt-in, in front matter or in the comment form, that the reader does not know (instruction-model R62) is a failing problem. (UC1)
  <!-- ail sdd.from: instruction-model#R62; sdd.why: “approve”; sdd.decided-by: cyber-agentkit#755, cyber-agentkit#738 {Q33, O73}, Council 2026-12-22 {Q12, O8} -->
- **R3** (directed) A warning is reported, and the check passes when the file has no failing problem. (UC1.2)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q3, O8} -->
- **R35** (directed) A caller can ask for a strict check. It fails also when the file has a warning, and names each warning that made it fail. A file that does not opt in passes a strict check, except as R42 says, and so does one with only informational problems (K3), which ask nothing of the author. (UC1.6)
  <!-- ail sdd.decided-by: cyber-agentkit#706 -->
- **R36** (directed) The check takes one or more files or folders. It finds the files of a folder as format does ([instruction-format](../instruction-format/README.md) R21, R34, R35, R36, R43), and checks each. (UC1.7)
  <!-- ail sdd.decided-by: cyber-agentkit#774 O1, Council 2026-12-22 -->
- **R37** (induced) A run over several files or a folder fails when a file in it fails the check, or a path is missing or cannot be read. The other files are still checked, and the report tells apart, for each, a file that passes, one that fails, one that does not opt in, a path that is missing, and one that cannot be read, with the reason for the last two. (UC1.7)
  <!-- ail sdd.from: R36, R2, R5, R23, instruction-format#R24 -->
- **R38** (induced) A run that names one file and no folder reports that file alone, in the published form of a one-file report, and not as a list of files. (UC1)
  <!-- ail sdd.from: R10; sdd.why: `--format json` of one file is published since 2.30.0 -->
- **R23** (directed) A file that does not opt in is reported as not opted in and passes. (UC1.1)
  <!-- ail sdd.decided-by: cyber-agentkit#731 {Q8, O16}, Council 2026-12-14 {Q4, O11} -->
- **R42** (approved) A file that does not opt in, and has a comment written for the language, one that starts with `ail`, where the reader looks for comments, is reported as not opted in, with a warning at the first such comment that says how to opt in. The check passes, and a strict check (R35) fails. (UC1.1, UC1.6)
  <!-- ail from: cyber-agentkit#775 {Q3, O4} -->
  <!-- ail sdd.decided-by: cyber-agentkit#775 {Q3, O4} -->
- **R24** (directed) An opted-in file with a section id declared twice under one parent fails the check; the same id under different parents does not. (UC1)
  <!-- ail sdd.decided-by: cyber-agentkit#668, cyber-agentkit#731 {Q8, O16}, Council 2026-12-14 P1, Council 2026-12-14 P4 -->
- **R5** (induced) A file that cannot be read fails the check with a reason that is told apart from a problem of the file. (UC1.3)
  <!-- ail sdd.from: UC1.3 -->
- **R6** (directed) The check changes no file and shows no model. (UC1)
  <!-- ail sdd.decided-by: Council 2026-12-14 {Q2, O5} -->

- **R10** (induced) The check reports each problem, failing, warning, and informational alike, with the line of the file it is on, which section it belongs to (or that it belongs to the whole file), and whether it fails the check or only warns, and it gives this report whether the check passes or fails. (UC1)
  <!-- ail sdd.from: UC1; sdd.why: each reported problem names its file, line, and section, and says failing or warning -->

- **R11** (induced) The check reports a bare annotation key the reader does not know as a warning, and a prefixed key (instruction-model K14) not at all, and that warning alone does not fail the check. (UC1.2)
  <!-- ail sdd.from: agent-instruction-language#D3, instruction-model#R7; sdd.why: “A check passes a prefixed key and warns about an unknown bare key”; sdd.decided-by: cyber-agentkit#726 {Q46, O75} -->

- **R12** (induced) A key (instruction-model K16) the language defines is never reported as an unknown annotation key, and syntax the design reserves gets only the reserved-syntax warning, not also an unknown-key one. (UC1.2)
  <!-- ail sdd.from: R11; sdd.decided-by: cyber-agentkit#726 {Q46, O75} -->

- **R13** (induced) A key the language defines that sits where it has no effect, such as an id outside any section or the language key inside a section, is reported as a warning that it has no effect, not as an unknown key, and that warning alone does not fail the check. (UC1.2)
  <!-- ail sdd.from: a333d2709, R11, R12, check-instruction-file -->

- **R14** (approved) The check reports an edge whose address matches more than one section as a failing problem, and the report lists each match's full id path. (UC1)
  <!-- ail from: cyber-agentkit#738 {Q29, O64}, Council 2026-12-14 P4 -->
  <!-- ail sdd.decided-by: cyber-agentkit#738 {Q29, O64}, Council 2026-12-14 P4 -->

- **R15** (approved) In the always-loaded profile a section id with a namespace is a valid id, and two sections are a duplicate only when they share the namespace and the bare id under one parent; in any other profile a section id with a namespace fails the check as an id that is not valid. (UC1, UC1.4, UC1.5)
  <!-- ail from: cyber-agentkit#731 {Q10, O19}, cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 Q1 -->
  <!-- ail sdd.from: R39, agent-instruction-language#D10, instruction-model#R27, instruction-model#R29; sdd.decided-by: cyber-agentkit#731 {Q10, O19}, cyber-agentkit#738 {Q21, O46}, Council 2026-12-14 Q1 -->

- **R29** (induced) The check fails an opted-in file with an edge from a section that resolves to nothing. A reference edge (instruction-model R14) is not such an edge: it goes unchecked and fails nothing, as N4 says. (UC1)
  <!-- ail sdd.from: K1, R25, R39; sdd.why: the failing problems R14, R15, R17, R18, and R24 do not yet cover; sdd.decided-by: cyber-agentkit#738 {Q18, O37}, Council 2026-12-17, cyber-agentkit#755, cyber-agentkit#769 -->
- **R39** (induced) The check fails an opted-in file with a section id that is not a valid id (instruction-model K4). (UC1)
  <!-- ail sdd.from: K1, R29; sdd.decided-by: cyber-agentkit#769 -->

- **R26** (induced) The check reports as a warning a section that declares more than one id, since the ids after its first are not taken, and that warning alone does not fail the check. (UC1.2)
  <!-- ail sdd.from: K2, R40; sdd.why: the warnings R11, R12, R13, R20, and R21 do not yet cover; sdd.decided-by: cyber-agentkit#738 {Q18, O37}, Council 2026-12-17, cyber-agentkit#769 -->
- **R40** (induced) The check reports as a warning text on an annotation's line after the annotation ends, since it is not read (instruction-model R65), and that warning alone does not fail the check. (UC1.2)
  <!-- ail sdd.from: K2, R26; sdd.decided-by: cyber-agentkit#769 -->
- **R30** (induced) The check fails an opted-in file with a mention (instruction-model mentions R1) that names no section or entry. As for every problem, the report gives its line (R10). (UC1)
  <!-- ail sdd.from: K1, mentions#R1; sdd.why: a broken mention is a failing problem that R14, R15, R17, R18, R24, R25, and R29 do not cover; sdd.decided-by: cyber-agentkit#738 {Q33, O73} -->
- **R31** (induced) The check fails an opted-in file when a file-wide edge its front matter declares (instruction-model R52) resolves to nothing. (UC1)
  <!-- ail sdd.from: K1, R29, R18; sdd.why: an edge written in the front matter, for the whole file, that resolves to nothing; sdd.decided-by: cyber-agentkit#738 {Q33, O73} -->
- **R43** (induced) A problem that a short key brings is reported with its line and makes the check fail: a short key declared twice, a name that is no short key, a declaration whose target cannot be used, because it is not one whole target or its version is not a whole number, a declared file or asset that does not exist, a version in an import, and an address that a dependency adds to a short key for a URL and that has not the form imports R7 gives. The author can tell the kinds apart. (UC1)
  <!-- ail sdd.from: imports#{R3, R4, R5, R6, R7, R8, R13, R29} -->
- **R44** (induced) A tool's key in the opt-in comment is reported as a warning that says where the key goes, and it does not fail the check by itself. (UC1.2)
  <!-- ail sdd.from: imports#R16 -->

**Find** (UC2)

- **R7** (directed) The find command takes an address and prints the text of the section it names; an ambiguous address ends it with no section printed and each candidate's full address listed. (UC2, UC2.3)
  <!-- ail sdd.decided-by: cyber-agentkit#731 {Q9, O17}, Council 2026-12-14 {Q5, O14}, Council 2026-12-14 P3, Council 2026-12-14 P4 -->
- **R8** (induced) A file that cannot be read, a file that does not opt in, an address no section or entry matches, and an ambiguous address each end the find command without a section printed, and the four are told apart from each other and from a section found, an empty one included. (UC2.1, UC2.2, UC2.3, UC2.7)
  <!-- ail sdd.from: UC2.1, UC2.2, UC2.3, UC2.7; sdd.why: UC2.2 tells no match apart from an empty section; sdd.decided-by: Council 2026-12-14 P4 -->

**Adapters** (UC1, UC2)

- **R9** (induced) Each command's answer tells its caller which outcome it reached: for the check, R2 or R3; for find, one of those R8 names. (UC1, UC2)
  <!-- ail sdd.why: the outcomes are cited, and "gives the same file the same answer each time" is dropped, since no case could show it failing; sdd.decided-by: cyber-agentkit#748, Council 2026-12-14 P4 -->
- **R16** (induced) The check reports the informational problem (K3), a trailing managed region left out of the last section's range (instruction-model R40), among the warnings, with its file, line, and section as R10 says, and it never makes the check fail. (UC1.2)
  <!-- ail sdd.from: R3, R10, K3, check-instruction-file; sdd.decided-by: cyber-agentkit#696 -->

- **R17** (induced) The check fails a file where an entry would get the same address as another entry, or as a section nested under the same parent (instruction-model R56). (UC1)
  <!-- ail sdd.from: R41, instruction-model#R56, instruction-model#R46, instruction-model#R47, instruction-model#R59; sdd.why: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R17" a failing problem; sdd.decided-by: cyber-agentkit#726 {Q59, O114}, cyber-agentkit#769 -->
- **R41** (induced) The check fails a file with an entry id that is not a valid id. One that carries a namespace is not valid (instruction-model R59). (UC1)
  <!-- ail sdd.from: K1, R17; sdd.decided-by: cyber-agentkit#769 -->
- **R18** (induced) The check fails an edge from an entry that R29 or R14 would fail from a section. It also fails an edge, from either, that is ambiguous with an entry among its matches (instruction-model K6, R57). A reference edge (instruction-model R14) from an entry goes unchecked and fails nothing, as N4 says. (UC1)
  <!-- ail sdd.from: R14, R29, instruction-model#R48, instruction-model#K6, instruction-model#R57; sdd.why: .agents/spec/instruction-model/README.md K1 is the instruction file, and this spec's K1 names "R18" a failing problem; sdd.decided-by: cyber-agentkit#748 -->
- **R19** (directed) A file that declares only the untagged opt-in forms that came before the tag (instruction-model R53) is reported as not opted in and passes, with no warning that the old forms are deprecated. (UC1.1)
  <!-- ail sdd.decided-by: cyber-agentkit#726 Q53, cyber-agentkit#738 {Q26, O58} -->
- **R20** (induced) A bare version (instruction-model K15) after a heading or an entry, where the language reads none, is reported as a warning that it has no effect, and that warning alone does not fail the check. (UC1.2)
  <!-- ail sdd.from: instruction-model#R51; sdd.why: .agents/spec/instruction-model/README.md R13 is about ../../docs/agent-instruction-language.md examples, and this spec's R13 is the no-effect warning "R20" extends -->
- **R21** (induced) The check reports, as a warning with its line, each tagged comment (an annotation, instruction-model K3) that follows nothing it can describe (instruction-model R42, R58), and that warning alone does not fail the check. This covers a tagged comment before the first heading of a file that opts in through front matter (instruction-model R33, R43; second-round finding F31). (UC1.2)
  <!-- ail sdd.from: instruction-model#R43; sdd.why: a tagged comment is ours, so dropping it unseen hides a misplaced `depends` -->
- **R22** (approved) The find command takes an address that names an entry and prints the file's own text of the entry, with its source range; an address that is ambiguous for an edge is ambiguous for find, and the command tells it apart as R8 says. (UC2, UC2.5, UC2.6)
  <!-- ail from: cyber-agentkit#726 {Q57, O109}, cyber-agentkit#731 {Q11, O22} -->
  <!-- ail sdd.decided-by: cyber-agentkit#726 {Q57, O109}, cyber-agentkit#731 {Q11, O22} -->
- **R27** (induced) In the always-loaded profile, the find command takes an address that leaves out a namespace: with one match it prints the section; with more than one, and no section whose full id path equals the address (instruction-model R28), it ends as ambiguous as R7 says, and the full id it lists for each match includes the namespace. An address that equals exactly one section's full id path means that section, however many others match once their namespace is left out. (UC2.4)
  <!-- ail sdd.from: UC2.4, R7, R22; sdd.why: “Q18: O37.” (“add only the missing criteria for K1, K2, and UC2.4”); sdd.decided-by: cyber-agentkit#738 {Q18, O37}, Council 2026-12-17, Council 2026-12-22 {Q13, O10} -->
- **R28** (directed) A failing problem (K1) in the file does not stop the find command: for an address that names one section or entry, it prints that section's or entry's text and ends as it does for a file with no problem. For a duplicate id, that is the first section or entry that declares it (instruction-model R19, R66). (UC2.8)
  <!-- ail sdd.decided-by: cyber-agentkit#738 {Q27, O61} -->
- **R45** (assumed) The check fails an opted-in file with a statement whose seal no longer matches the text it covers ([instruction-model/seal](../instruction-model/seal/spec.md) R3), whatever its state, so a statement sealed as unsettled and then marked settled fails. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R46** (assumed) A statement with a settled state and no seal gets no warning for the missing seal. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R47** (assumed) A `seal` on an entry that declares no bold ID is not read, and the check warns that it has no effect, as R13 says. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R48** (assumed) The check fails an opted-in file with a statement that holds two seals that disagree, as it does for a section. (UC1)
  <!-- ail sdd.from: cyber-agentkit#931 -->
- **R49** (accepted) A file whose list of files it is laid over repeats a file, as [statement-override](../reference/statement-override/spec.md) R270 says, fails the check. (UC1)
  <!-- ail from: cyber-agentkit#942, Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942, Council 2026-12-27 -->
- **R50** (assumed) The check of one file does not report an ID that its `remove` names, whether or not the file below holds it. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R51** (assumed) A file whose list of files it is laid over holds a call with no known function, a call with no target, or a merge operation around another ([statement-override](../reference/statement-override/spec.md) R291, R292) fails the check. (UC1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R53** (derived) When a file declares a version the reader does not know (R25), the report names the version, `0.1`, as the one to write. (UC1)
  <!-- ail from: cyber-agentkit#950, R25 -->
  <!-- ail sdd.from: cyber-agentkit#950, R25 -->

## Open questions

- Q30: Is an ID under `remove` left to `reference check`, and are a file listed twice and a call that means nothing failing problems too (K1, R50, R51)? It is assumed.

## References

- [instruction-model](../instruction-model/README.md): the model, its problems, and the library function that finds a section.
- [Agent instruction language](../../../../../docs/agent-instruction-language.md): opt-in, section identifiers, D3 lenient parsing, D6.
- Issue [#668](https://github.com/cyber-uni/cyber-agentkit/issues/668), and the Council's words of 2026-12-14 (Q1 O2, Q2 O5, Q3 O8, Q4 O11, Q5 O14).
- Issues cited by the statements: [#688](https://github.com/cyber-uni/cyber-agentkit/issues/688) (plugin namespaces), [#696](https://github.com/cyber-uni/cyber-agentkit/issues/696), [#726](https://github.com/cyber-uni/cyber-agentkit/issues/726) (the tag, entries, and prefixed keys), and [#731](https://github.com/cyber-uni/cyber-agentkit/issues/731) (criteria leave the language).
- Research: skipped, the design document the Council approved (epic #654) holds the prior art; this adds a command over it.
