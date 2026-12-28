---
spec-type: behavioral
metadata:
  ail: "0.1"
  ail.imports.agent-instruction-language: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
  ail.imports.instruction-model: ../instruction-model/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
  ail.imports.format-instruction-file: ../../../src/instruction-language/format-instruction-file.ts
---

# instruction-format — opted-in instruction files are held to one canonical form, which an author, an agent, or CI can write and check

Reads and rewrites through the model of [instruction-model](../instruction-model/README.md); syntax is the design's:
[agent instruction language](../../../../../docs/agent-instruction-language.md) (D11, and its "Processing operations"). Issue
[#660](https://github.com/cyber-uni/cyber-agentkit/issues/660), a slice of epic
[#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).

## What

People and agents both edit instruction files, and each leaves the `id` and `depends` comments, and the spacing around them, in a slightly different shape. A reviewer then reads a diff that holds the editor's habits as well as the real change, and a CI job has no way to ask whether a file is in a shape every editor would reach.

The capability renders an opted-in file in one canonical form, through the model, and never changes wording inside a section. It also reports which files are not in that form.

- **G1** (approved) Purpose: an author, an agent, or a CI job puts an opted-in instruction file in canonical form without changing its wording, and learns which opted-in files are not in it.
  <!-- ail from: cyber-agentkit#660 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 -->
- **G2** (approved) After an agent edits a skill, formatting gives a diff of only the agent's real change.
  <!-- ail from: cyber-agentkit#660 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 -->
- **G3** (approved) CI fails a pull request whose opted-in files are not in canonical form.
  <!-- ail from: cyber-agentkit#660 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 -->

## Key terms

Shared terms: [glossary](../glossary.md); opted in, annotation, entry, key, and file annotation: [instruction-model](../instruction-model/README.md) K2, K3, K12, K16, and K15.

- **K1** (induced) **canonical form**: the one shape of an opted-in file in which every annotation is written as the Canonical form criteria say, and the whitespace around each annotation is as R5 says. A file in canonical form is unchanged by format.
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q35, cyber-agentkit#660 Q36, cyber-agentkit#660 Q38, cyber-agentkit#660 Q39 -->
- **K2** (induced) **refused file**: an opted-in file for which the model reports any error `instruction check` would fail on, or in which format finds one of three more: a tagged comment the model skips, the same key (a version included) in two comments it would merge, or a rendering whose model would differ from the input's (R25). Format refuses for a skipped tagged comment where `instruction check` only warns.
  <!-- ail sdd.from: instruction-model#K1, instruction-model#R43; sdd.why: R17's words "a file the model reports errors in ... as `instruction check` would" cover every error `instruction check` fails on, an invalid id included, which the earlier closed list left out; sdd.decided-by: cyber-agentkit#660 {Q62, O122} -->

## Non-goals

- **N1** (approved) Blank lines around headings, trailing spaces, line wrapping, and every other Markdown style rule. The repository's Markdown formatter owns them.
  <!-- ail from: cyber-agentkit#660 Q38 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q38 -->
- **N2** (approved) Rewriting a criterion marker. A criterion marker is SDD's, not the language's, so format reads it as ordinary text and leaves it as written.
  <!-- ail from: cyber-agentkit#660 Q63 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q63 -->
- **N3** (approved) Reading or rewriting the untagged form (`<!-- instruction-lang: 1.0 -->`, `metadata.instruction-lang`, an untagged `id` or `depends` comment).
  <!-- ail from: cyber-agentkit#660 Q53 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q53 -->
- **N4** (assumed) Choosing the files of a change, such as picking them from a git diff, and reading from standard input or writing to standard output. The command takes paths and rewrites them in place. Honouring git's ignore rules in a folder walk is not excluded (R34).
  <!-- ail -->
- **N5** (assumed) Reading or rewriting front matter, including `metadata.ail`. Format changes only annotation comments in the body.
  <!-- ail -->
- **N6** (induced) Assigning ids, renaming an id, opting a file in, and moving, splitting, or merging sections.
  <!-- ail sdd.from: agent-instruction-language#D11 -->

## Actors

| ID | Actor | Goal |
| --- | --- | --- |
| A1 | A1 author, person or agent, who edits an instruction file | Put the files in canonical form, and get a diff of only the real change |
| A2 | A2 CI job, or the person who reads its result | Learn whether the opted-in files of a change are in canonical form, and fail the change when one is not |

Actors assumed: the reviewer who reads the diff gains from A1's goal and is not a separate invoker.

## Use cases

### **UC1** (induced) — Format files (A1)

<!-- ail sdd.from: format-instruction-file -->

- **Trigger:** an author or an agent asks to format one or more instruction files or folders.
- **Entry points:** command `instruction format`, primary. The command serves any file that opts in, whatever its kind.
- **Inputs:** one or more files or folders.
- **Success:** each opted-in file is rewritten in place in canonical form, its wording unchanged and its model equal to the model before; a file that does not opt in is skipped.
- **Extensions:**
  - **UC1.1** (approved) a file does not opt in: format skips it and leaves it unchanged.
    <!-- ail from: cyber-agentkit#660 {Q61, O119} -->
    <!-- ail sdd.decided-by: cyber-agentkit#660 {Q61, O119} -->
  - **UC1.2** (induced) a file already in canonical form: format leaves it byte for byte.
    <!-- ail sdd.from: R13; sdd.serves: G2 -->
  - **UC1.3** (approved) a refused file: format leaves it unchanged and reports its errors.
    <!-- ail from: cyber-agentkit#660 {Q62, O122} -->
    <!-- ail sdd.decided-by: cyber-agentkit#660 {Q62, O122} -->
  - **UC1.4** (assumed) a path that cannot be read or does not exist: format says so and fails, and the outcome is told apart from a file that was formatted.
    <!-- ail -->
  - **UC1.5** (approved) a file that declares only the untagged form: format treats it as not opted in, and skips it.
    <!-- ail from: cyber-agentkit#660 Q53 -->
    <!-- ail sdd.decided-by: cyber-agentkit#660 Q53 -->
  - **UC1.6** (assumed) several paths, some formatted and some refused or unreadable: format still formats every other path, and the run fails.
    <!-- ail -->
  - **UC1.8** (assumed) no path given: format says so and fails.
    <!-- ail sdd.from: R14 -->
  - **UC1.7** (assumed) a file that can be read but not written: format leaves it as it was, says why, and fails.
    <!-- ail -->

### **UC2** (induced) — Check files (A2)

<!-- ail sdd.from: format-instruction-file -->

- **Trigger:** a CI job, or an author, asks whether opted-in files are in canonical form.
- **Entry points:** command `instruction format` with its check option, primary.
- **Inputs:** one or more files or folders.
- **Success:** the command writes nothing, lists each non-canonical opted-in file, and fails when it lists one; with none, it passes.
- **Extensions:**
  - **UC2.1** (approved) a file does not opt in: the check skips it and does not list it.
    <!-- ail from: cyber-agentkit#660 {Q61, O119} -->
    <!-- ail sdd.decided-by: cyber-agentkit#660 {Q61, O119} -->
  - **UC2.2** (assumed) a refused file: the check reports its errors, and fails, since it cannot call the file canonical.
    <!-- ail sdd.from: UC1.3 -->
  - **UC2.3** (assumed) a path that cannot be read or does not exist: the check says so and fails, told apart from a non-canonical file.
    <!-- ail sdd.from: UC1.4 -->
  - **UC2.5** (assumed) no path given: the check says so and fails.
    <!-- ail sdd.from: UC1.8 -->
  - **UC2.4** (assumed) several paths, some non-canonical: the check lists every non-canonical file among them, not only the first.
    <!-- ail sdd.from: UC1.6 -->

## Criteria

**Canonical form** (UC1)

- **R1** (approved) A section's annotations are written as one `ail` comment on the first non-blank line after its heading (R5 gives the blank line): `id` first, then `depends`, then other keys in the order written. Two comments `<!-- depends: #setup -->` and `<!-- id: impl-notes -->` become `<!-- ail id: impl-notes; depends: #setup -->`. (UC1) Heading placement amended 2026-12-17, the Council #660 Q70 O143 "Reopen Q38 and Q39 now. Change the parser's placement rule and format's blank-line rule in #660, before shipping."; override: "on the line right after its heading" (Q35) no longer holds for a heading; evidence: Prettier 3.10.3 spike.
  <!-- ail from: cyber-agentkit#660 Q35 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q35 -->
- **R2** (approved) The file's own comment `<!-- ail 0.1 -->` goes before the first heading in a file without front matter. (UC1)
  <!-- ail from: cyber-agentkit#660 Q35 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q35, Council 2026-12-28 -->
- **R3** (approved) An annotation has one space after `<!--`, after the tag, after `:`, after `;` and `,`, and before `-->`. (UC1)
  <!-- ail from: cyber-agentkit#660 Q36 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q36 -->
- **R4** (approved) `depends` items keep the author's order and are not deduplicated. (UC1)
  <!-- ail from: cyber-agentkit#660 Q36 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q36 -->
- **R5** (approved) Format owns only the whitespace around annotations: no blank line between a paragraph or a list item and its annotation, one blank line between a heading and its comments, and one newline at the end of the file. After the last comment of a heading, format keeps a blank line when the source had one, and writes none when the source had none ([heading-block](../instruction-model/heading-block/README.md) R1, R2). (UC1) Heading rule amended 2026-12-17, the Council #660 Q70 O143 "Reopen Q38 and Q39 now. Change the parser's placement rule and format's blank-line rule in #660, before shipping."; override: the words "no blank line between an element and its annotation" (Q38) no longer hold for a heading; evidence: Prettier 3.10.3 writes `## A`, a blank line, the annotation, a blank line, the body, and leaves a paragraph's and a list item's annotation as written. Extended 2026-12-17, same authority, evidence: spikes c1 to c5: the one blank line after a heading's annotation is written whatever follows it, the next heading included (R22 holds the rule). Revised 2026-12-21, owner decision on #735 for #742: after a heading's comments, keep the blank the source had, or none.
  <!-- ail from: cyber-agentkit#660 Q38 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q38 -->
- **R6** (approved) Format never touches a line inside a section except an annotation, so wording inside a section is never changed. (UC1)
  <!-- ail from: cyber-agentkit#660 Q38 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q38 -->
- **R7** (approved) An annotation stays after the element it describes: after a heading, after a paragraph, and for a list item on its own indented line at the end of the item. (UC1)
  <!-- ail from: cyber-agentkit#660 Q39 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q39 -->
- **R8** (approved) The untagged form is not read, and there is no rewrite of it. (UC1.5)
  <!-- ail from: cyber-agentkit#660 Q53 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 Q53 -->
- **R9** (approved) Format does not rewrite a criterion marker: a line such as `* **C1** x` comes out as it went in. (UC1)
  <!-- ail from: cyber-agentkit#660 Q63 -->
  <!-- ail sdd.from: N2; sdd.decided-by: cyber-agentkit#660 Q63 -->
- **R10** (assumed) A prefixed key (`sdd.state`) counts as any other key for R1's order. (UC1)
  <!-- ail sdd.from: R1 -->
- **R11** (assumed) A comment that is not an `ail` annotation is left byte for byte. (UC1)
  <!-- ail sdd.from: UC1 -->
- **R12** (assumed) A CRLF line ending and a byte order mark in the input are kept in the output, and lines format writes use the file's line ending, the first one found when the file mixes endings. (UC1)
  <!-- ail sdd.from: UC1 -->
- **R13** (approved) Formatting the design's example (in the [agent instruction language](../../../../../docs/agent-instruction-language.md)) satisfies R19. (UC1, UC1.2)
  <!-- ail from: cyber-agentkit#660 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 -->
- **R19** (assumed) For any opted-in file that is not refused, formatting twice gives the same bytes as formatting once, and the formatted file's model equals the input's. (UC1, UC1.2)
  <!-- ail sdd.from: R13 -->
- **R20** (assumed) An entry's annotation takes the form R1 gives a section's, on the entry's own line as R7 says. A file annotation with keys keeps the version first, then `id` and `depends` as R1 says. (UC1)
  <!-- ail sdd.from: R1, R2, instruction-model#K12, instruction-model#K15 -->
- **R21** (assumed) A folder is walked for Markdown files (`.md`); hidden folders and `node_modules` are skipped, inside a git repository a file git ignores is skipped, a hidden `.md` file is included, and a symbolic link is not followed; a file named directly is still read, and a file is considered only when it opts in. (UC1, UC2) Revised 2026-12-16, evidence: the build's tests; revised 2026-12-17, #660 Q69 O140, evidence: `instruction format --check .` walked the gitignored build output under apps/web/dist.
  <!-- ail sdd.from: UC1, R34 -->
- **R22** (assumed) The blank-line rules of R5 apply only at an annotation: a blank line elsewhere in a body is not touched. The one newline at the end of the file reaches every opted-in file that format writes. After a heading's last comment, format keeps a blank line when the source had one, whatever follows it, a heading included, and writes none when the source had none ([heading-block](../instruction-model/heading-block/README.md) R2). (UC1) Revised 2026-12-17, #660 Q70 O143, evidence: spike c2. Revised 2026-12-21, #742.
  <!-- ail sdd.from: R5, R6 -->
- **R23** (assumed) In a file without front matter, the file's own comment is the first line of the file when no text precedes the first heading, followed by one blank line; when text precedes the heading, the comment goes right before the heading. Either way the file's comment is followed by one blank line, since Prettier inserts it before a heading (spike c1). (UC1) Revised 2026-12-17, #660 Q70 O143, evidence: spike c1.
  <!-- ail sdd.from: R2 -->

- **R41** (induced) For any opted-in file that is not refused: (a) Prettier's Markdown formatting of a file in canonical form leaves it in canonical form, so `--check` passes after Prettier; and (b) formatting a file Prettier has formatted gives a file Prettier leaves unchanged. Shown on the design's examples and on one fixture file per case: an annotation directly before the next heading (R22), text before the file's comment (R23), an annotation directly followed by a comment that is not an annotation, and a managed region opened right after an annotation (R42); each fixture is formatted, run through Prettier 3.10.3, and checked as (a) and (b) say. A change Prettier makes inside a body, such as a blank line after a managed region's opening marker, is Prettier formatting the author's content (N1) and is outside (a) and (b), which compare only the whitespace around annotations. Evidence: the Oracle's Prettier 3.10.3 spikes c1 to c5 (scratch files, not kept; the fixtures replace them). (UC1, UC1.2) Widened 2026-12-17, #660 Q70 O143: it claimed only the design's examples.
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q70, O143} -->
- **R25** (induced) A rendering whose model would differ from the input's is not written: the file is refused (K2) and left unchanged. (UC1.3)
  <!-- ail sdd.from: R19, K2; sdd.why: the build's tests, [realization](realization.md) -->
- **R26** (induced) When any annotation of an element has text after its `-->`, format leaves all that element's annotations as written: it does not merge them and applies no blank-line rule there. (UC1)
  <!-- ail sdd.from: R1, R11; sdd.why: the build's tests -->
- **R27** (induced) A comment that is not an `ail` annotation, found among an element's annotations, stays where it is, byte for byte; the merged annotation is written at the place of the element's first annotation, and the blank lines R5 gives a heading go around the run of comment lines, not inside it: a heading and its comments stay on consecutive lines, and after the last comment format keeps the blank the source had, or none ([heading-block](../instruction-model/heading-block/README.md) R2, R4). (UC1) Refined 2026-12-17 by R42. Revised 2026-12-21, #742.
  <!-- ail sdd.from: R11, R1, R6; sdd.why: approved R6, Q38 "format never touches a line inside a section except an annotation" -->
- **R42** (induced) When the line after an annotation is a comment that is not an annotation, format adds no blank line between them. For a heading, comments of the heading run are written on consecutive lines, and after the last of them format keeps the blank the source had, or none ([heading-block](../instruction-model/heading-block/README.md) R2, R4). After a paragraph's or a list item's annotation, format never adds or removes a line after a comment that is not an annotation, so a managed region there is left as written (the one final newline of R22 and R32 excepted). This refines R27 and R5. (UC1) Revised 2026-12-21, #742, #743.
  <!-- ail sdd.from: R27, R5, R6, N1; sdd.why: spikes c3 to c5 of Prettier 3.10.3 -->
- **R28** (induced) In a file with no heading, the file annotation goes on the first body line, followed by one blank line. (UC1)
  <!-- ail sdd.from: R2, R23; sdd.why: the build's tests -->
- **R29** (induced) A list item's annotation is indented to the column where the item's text starts. (UC1)
  <!-- ail sdd.from: R7; sdd.why: the build's tests -->
- **R30** (induced) A malformed tagged comment, such as `<!-- ail id -->`, is not an annotation: format keeps it byte for byte and does not refuse the file for it. (UC1)
  <!-- ail sdd.from: R11; sdd.why: the build's tests -->
- **R31** (induced) A version written on a section's annotation is kept and written first. (UC1)
  <!-- ail sdd.from: R1, R20; sdd.why: the build's tests -->
- **R32** (induced) Whitespace-only lines at the end of the file are removed, leaving one newline. This is the one line outside an annotation that format changes, so R6 admits it. (UC1)
  <!-- ail sdd.from: R5; sdd.why: the build's tests -->

**Files and CI** (UC1, UC2)

- **R14** (approved) Format takes one or more files or folders, rewrites each opted-in file in place, and skips files that don't opt in. (UC1, UC1.1)
  <!-- ail from: cyber-agentkit#660 {Q61, O119} -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q61, O119} -->
- **R15** (approved) `--check` writes nothing, lists each non-canonical file, and fails. (UC2)
  <!-- ail from: cyber-agentkit#660 {Q61, O119} -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q61, O119} -->
- **R16** (approved) The check fails on a fixture that is not canonical, and it passes when every opted-in file is canonical, so a CI job fails a pull request with a non-canonical one. (UC2)
  <!-- ail from: cyber-agentkit#660 -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 -->
- **R44** (directed) For each non-canonical file `--check` lists, it names the first line that format would change. (UC2)
  <!-- ail sdd.decided-by: cyber-agentkit#774 -->
- **R17** (approved) For a refused file (K2; the Council's words: a file the model reports errors in), format leaves the file unchanged and reports its errors, as `instruction check` would. Format never risks dropping a comment it can't place. (UC1.3, UC2.2)
  <!-- ail from: cyber-agentkit#660 {Q62, O122} -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q62, O122} -->
- **R34** (approved) Inside a git repository, a folder walk skips files git ignores, so `format --check .` in CI reads only source; a file named directly is still read. Revises R21 and N4. (UC1, UC2)
  <!-- ail from: cyber-agentkit#660 {Q69, O140} -->
  <!-- ail sdd.decided-by: cyber-agentkit#660 {Q69, O140} -->
- **R24** (assumed) A run with an unreadable or missing path, a refused file (K2), or a file that cannot be written fails; every other path in the run is still formatted (or checked), a file that cannot be written stays as it was, and each failure is reported with its reason. (UC1.4, UC1.6, UC1.7, UC2.2, UC2.3, UC2.4)
  <!-- ail sdd.from: UC1.4, UC1.6, UC1.7, UC2.2, UC2.3, UC2.4 -->
- **R18** (assumed) The command tells apart a file formatted, a file already canonical, a file skipped, a refused file, a path not found, and a path that exists but cannot be read, and the same input gives the same answer each time. (UC1, UC2)
  <!-- ail sdd.from: UC1.4, UC2.2 -->
- **R35** (induced) In a git repository, a file git tracks is still read even when it matches an ignore pattern. (UC1, UC2)
  <!-- ail sdd.from: R34; sdd.why: the build's tests -->
- **R36** (induced) A folder that git ignores, named directly, gives no files. (UC1, UC2)
  <!-- ail sdd.from: R34; sdd.why: the build's tests -->
- **R37** (induced) A nested repository or a submodule inside the walked folder is listed as git lists it, with no special handling. (UC1, UC2)
  <!-- ail sdd.from: R34; sdd.why: the build's tests -->
- **R38** (induced) Outside a git repository, or when git is not available, the walk skips nothing for git's sake; hidden folders and `node_modules` are skipped as R21 says, in a repository or not. (UC1, UC2)
  <!-- ail sdd.from: R21, R34; sdd.why: the build's tests -->
- **R43** (induced) Inside a git repository, a folder walk does not enter a folder git ignores as a whole, so a folder it cannot read that git ignores does not fail the run, whether it is met in the walk or named directly (R36); a file git tracks is still read (R35). (UC1, UC2)
  <!-- ail sdd.from: R34, R36; sdd.why: an unreadable git-ignored folder such as a root-owned `pgdata/` made `format --check .` fail as unreadable -->
- **R39** (induced) A refusal because the rendering would change the model (R25) is reported on line 1 of the file, since it concerns the whole file. (UC1.3, UC2.2)
  <!-- ail sdd.from: R25, R17; sdd.why: the build's tests -->
- **R40** (induced) A run given no path is a usage error: it fails, and is told apart from a failure on a file. (UC1.8, UC2.5)
  <!-- ail sdd.from: UC1.8, UC2.5, R14; sdd.why: the build's tests -->

## Open questions

None open. (Q1, whether the Markdown formatter leaves format's output unchanged, is answered by R41.)

## References

- [instruction-model](../instruction-model/README.md): the model format renders through (K2, K3, K12, K15, K16, R33, R41, R42, R44, R50, R51, R58, R60).
- [instruction-check](../instruction-check/README.md): the errors format reports for a refused file.
- [Agent instruction language](../../../../../docs/agent-instruction-language.md): D1 and D11, and "Processing operations".
- Issue [#660](https://github.com/cyber-uni/cyber-agentkit/issues/660), and the Council's words 2026-12-16 (Q35, Q36, Q38, Q39, Q53, Q61 O119, Q62 O122) and 2026-12-17 (Q63, Q69 O140, Q70 O143).
- Research: skipped, the design document the Council approved (epic #654) holds prior art; this adds a command over it.
