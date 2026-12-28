---
metadata:
  ail: "0.1"
  ail.imports.instruction-model: ../README.md
  ail.imports.instruction-init: ../../instruction-init/README.md
  ail.imports.undeclared-links: ../../skill-design/undeclared-links/README.md
  ail.imports.mentions: ../mentions/README.md
  ail.imports.instruction-explain: ../../instruction-explain/README.md
  ail.imports.test: ../../skill-design/test/README.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# imports — a target has a short key a file can use in its place

An opted-in file can give a file, a reference, or a URL a short key, and use the key wherever a target is written.

The terms of the parent design spec, [instruction-model — an opted-in agent instruction file is read into a model of its sections, ids, and dependency edges](../README.md), hold here.

## Use cases

### **UC1** (approved) — Name a target by its short key (A2.5)
<!-- ail -->

- **Trigger:** an author names the same target several times in one opted-in file, or wants a short name for a long one.
- **Entry points:** the author writes the file; `instruction check` and every tool that reads the model use what it says.
- **Inputs:** the file, with its declarations (parent K18) and the places that use a short key.
- **Success:** each use of a short key names what the declaration names, as if the target were written there.
- **Extensions:**
  - **UC1.1** (approved) A short key is also the name of a file. The short key wins, and the author can still name the file.
    <!-- ail from: cyber-agentkit#795 P3, Council 2026-12-22 -->
    <!-- ail sdd.decided-by: cyber-agentkit#795 P3, Council 2026-12-22 -->
  - **UC1.2** (approved) A short key is declared twice, or its declaration cannot be used. The check fails and says where.
    <!-- ail from: cyber-agentkit#795 P4, Council 2026-12-22 -->
    <!-- ail sdd.decided-by: cyber-agentkit#795 P4, Council 2026-12-22 -->
  - **UC1.3** (approved) The target is not there. The check fails, except for a target the check cannot look up.
    <!-- ail from: cyber-agentkit#795 P4, Council 2026-12-22 -->
    <!-- ail sdd.decided-by: cyber-agentkit#795 P4, Council 2026-12-22 -->
  - **UC1.4** (accepted) The file is a reference composed from layers, and two layers declare the same short key. The top layer decides for the whole document, except for a short key of a file that one of the two lists in `extends`, which belongs only to the file that declares it.
    <!-- ail from: cyber-agentkit#795 {Q13, O33}, Council 2026-12-22, Council 2026-12-27 -->
    <!-- ail sdd.decided-by: cyber-agentkit#795 {Q13, O33}, Council 2026-12-22, Council 2026-12-27 -->

### **UC2** (approved) — Say which target a file fulfils (A2.6)
<!-- ail -->

- **Trigger:** an author writes a file that fulfils what another file or reference asks for, such as a contract.
- **Entry points:** the author writes the file; the tool that owns the target reads the relationship from the model.
- **Inputs:** the file with an implements declaration.
- **Success:** the model says which target the file fulfils, and in which version when the author gives one.
- **Extensions:** none, whether the file does fulfil the target is the owning tool's to check (parent N9).

### **UC3** (approved) — Change a file whose targets have short keys (A2.5)
<!-- ail -->

- **Trigger:** an author renames, moves, splits, merges, or deletes a declared id that a short key's use names.
- **Entry points:** the `instruction` commands, and their library calls.
- **Inputs:** the file that declares the id, and each other file the author names.
- **Success:** each use names the same section or entry afterwards, and still through its short key.
- **Extensions:** none, R15 says that a use through a short key stops a change where a written target does.

## Criteria

- **R1** (approved) A short key (parent K17) stands for its target in a dependency, a mention, a group of ids, and a range of ids. With an address after it, it names that section or entry of the target. In a dependency it may stand without one, and names the target as a whole. The target of a Markdown link is Markdown's, never a short key. (UC1)
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->
- **R2** (approved) When a short key and a file have the same name, the name means the short key, and a path that starts from the folder of the file, such as `./ctl`, still names the file. (UC1.1)
  <!-- ail from: cyber-agentkit#795 P3, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P3, Council 2026-12-22 -->
- **R3** (approved) A short key is letters, digits, and `-`, and starts with a letter, so a name with a `.` or a `/` is always a path. A declaration with any other name is reported and fails the check, in front matter and in the opt-in comment alike. (UC1.1, UC1.2)
  <!-- ail from: cyber-agentkit#795 P3, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P3, Council 2026-12-22 -->
- **R4** (approved) A file declares a short key once, whether as an import or as an implements. A second declaration of it is reported and fails the check, and the first one counts. (UC1.2)
  <!-- ail from: cyber-agentkit#795 P4, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P4, Council 2026-12-22 -->
- **R5** (approved) Front matter that writes the same declaration twice cannot be read, so the file yields no model, even when it also holds an opt-in comment. The check fails and says why, and so does each command that needs the model, such as finding or explaining a section. None of them says that the file did not opt in. `skill test` takes the inputs of such a file as it takes those of a file that does not opt in, with every declaration in it counted, and those of a skill whose `SKILL.md` is such a file as skill-design/test R178 says. (UC1.2)
  <!-- ail from: cyber-agentkit#795 P11, Council 2026-12-22 -->
  <!-- ail sdd.from: test#R178; sdd.decided-by: cyber-agentkit#795 P11, Council 2026-12-22 -->
- **R6** (approved) A declaration names one whole target: a file, a URL, a reference by name, or an asset by name (R9). A list, another short key, or a file, reference, or asset with an address is reported and fails the check. (UC1.2)
  <!-- ail from: cyber-agentkit#795 P2, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P2, Council 2026-12-22 -->
- **R7** (approved) The URL a declaration names may carry a fragment of any form. A use of a short key that names a URL may add an address, whether or not the URL has a fragment. The address is kept beside the URL, not joined to it, and is not checked against the page. It is one letter followed by letters, digits, `-`, `_`, or `.`, or a group of such addresses. In a dependency any other address is reported and fails the check. In square brackets any other address leaves the text plain, so `[cyber-sdd#123]` can still name an issue when `cyber-sdd` is a short key for a repository's URL. (UC1, UC1.2)
  <!-- ail from: cyber-agentkit#795 {P10, Q15, O40, Q16, O42}, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 {P10, Q15, O40, Q16, O42}, Council 2026-12-22 -->
- **R8** (approved) A declaration of a file that does not exist is reported and fails the check, whether or not the short key is used. A URL, with or without an address, and a reference by name are not checked. (UC1.3)
  <!-- ail from: cyber-agentkit#795 {P4, P8}, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 {P4, P8}, Council 2026-12-22 -->
- **R9** (approved) An `asset:<file name>` target, in an import, an implements, or a dependency, written out or through a short key, names the asset of exactly that full file name, from the highest tier that holds one. An asset takes no address, and a name that is not a full file name names no asset. An asset that is not there fails the check, whether a declaration names it, used or not, or a dependency does, and so does a dependency that puts an address on one. (UC1.3)
  <!-- ail from: cyber-agentkit#795, Council 2026-12-23 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795, Council 2026-12-23 -->
- **R10** (approved) A short key belongs to the file that declares it in its front matter or its opt-in comment, and no other file sees it. A key written on a section, a paragraph, or an item never declares one: there it is a tool's key (parent K14). (UC1)
  <!-- ail from: cyber-agentkit#795 P3, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P3, Council 2026-12-22 -->
- **R11** (accepted) For a reference composed from layers, the composed document has one set of short keys. When two layers declare the same one, as an import or as an implements, the top layer's declaration replaces the lower one and counts for every use in the document, a lower layer's use included, and that is no second declaration (R4). A short key for a file that the declaring layer lists in `extends` is the exception: it belongs only to the layer that declares it, and another layer's same key neither replaces it nor counts for its uses. (UC1.4)
  <!-- ail from: cyber-agentkit#795 {Q13, O33}, Council 2026-12-22, Council 2026-12-27 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 {Q13, O33}, Council 2026-12-22, Council 2026-12-27 -->
- **R12** (approved) A declaration is not a dependency: what it names is something a section needs only when a dependency uses the short key. (UC1, UC2)
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->
- **R13** (approved) An implements declaration of a reference by name may name a version of it, such as `ref:scaffold.recipe@1`. A version on a reference by name in an import is reported and fails the check. In a path or a URL, an `@` is part of the path or the URL. (UC1.2, UC2)
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->
- **R14** (approved) In an opted-in reference, the reference system's own line that says what the reference implements is read as the same relationship as an implements declaration, so the author writes it once. The model lists it without a short key. (UC2)
  <!-- ail from: cyber-agentkit#795 Q10, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 Q10, Council 2026-12-22 -->
- **R15** (approved) A rename, a move, a split, and a merge change the address in a use of a short key as they change it in a written target, and keep the short key. A delete is refused while such a use is left, and a trace lists each one. (UC3)
  <!-- ail from: cyber-agentkit#795 P6, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P6, Council 2026-12-22 -->
- **R16** (approved) A key with a dot in the opt-in comment that the language does not define, such as `sdd.state`, gets a warning that says a tool's key goes in a comment of its own, and that warning alone does not fail the check. (UC1)
  <!-- ail from: cyber-agentkit#795 {Q12, O37}, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 {Q12, O37}, Council 2026-12-22 -->
- **R17** (approved) A file a skill's run loads, which is its instructions and each reference they lead to, declares no path outside the skill's folder. The check of the skill reports one as it reports any other path outside the folder; a check of the file alone does not know the skill. A file beside them that no run loads, such as a maintainer's spec of the skill, may declare one. (UC1)
  <!-- ail from: cyber-agentkit#795 P7, Council 2026-12-22 -->
  <!-- ail sdd.decided-by: cyber-agentkit#795 P7, Council 2026-12-22 -->
- **R18** (induced) The model lists each declaration it can use, with its short key when it has one (R14), its target, whether it is an import or an implements, and its line, and the published schema (parent R10) describes them. A declaration reported under R3, R4, R6, R13, or R29, or for a name that names no asset (R9), is not listed. Two implements of one target are both listed. A model written before short keys still validates. (UC1, UC2)
  <!-- ail sdd.from: instruction-model#R10, 34d75f1e9, R29 -->
- **R19** (induced) For an edge or a mention written with a short key, the model gives both the text as the author wrote it and the target it stands for, so a tool can show the one and follow the other. (UC1, UC3)
  <!-- ail sdd.from: instruction-model#R26 -->
- **R20** (induced) Opting a file in proposes no dependency for a link that a dependency already covers through a short key, and proposes no declaration. (UC1)
  <!-- ail sdd.from: R1, instruction-init#R4 -->
- **R21** (induced) A link that a dependency covers through a short key is a declared link, so the check of a skill's undeclared links says nothing about it. (UC1)
  <!-- ail sdd.from: R1, undeclared-links#R5 -->
- **R22** (induced) Formatting a file keeps each declaration and each use of a short key as written, and never merges a comment that holds a tool's keys into the opt-in comment. (UC1, UC3)
  <!-- ail sdd.from: R15, mentions#R10, R16 -->
- **R23** (induced) In a file read by its path, a declared path starts from the folder that a dependency's path in that file starts from. In a reference loaded by name, however many layers it has, a path names no file, whether a dependency writes it or a short key stands for it, so a use of that short key is an edge that does not resolve. A short key for a URL or for a reference by name works there, and an upper layer can redirect it. (UC1, UC1.3, UC1.4)
  <!-- ail sdd.from: R1 -->
- **R24** (induced) One layer of a reference, checked or explained by itself, has only the short keys it declares. A use of one that only another layer declares is reported there like any use of a target that does not exist. (UC1.4)
  <!-- ail sdd.from: R10, instruction-explain#N9 -->
- **R25** (induced) The model reads the reference system's own line (R14) only when it is written as the name of a reference, an `@`, and a whole number, such as `scaffold.recipe@1`. Written any other way, it gives the model no declaration, and the check of the file says nothing of it. (UC2)
  <!-- ail sdd.from: R14, 34d75f1e9 -->
- **R26** (induced) A use of a short key whose declaration cannot be used (R6, R13, R29, or a name that names no asset, R9) names nothing. The check reports the use too, saying that the declaration cannot be used, so a bad declaration and each use of it are both reported. (UC1.2)
  <!-- ail sdd.from: R6, R13, 34d75f1e9, R29 -->
- **R27** (induced) The check of a file gives the warning of R16, and the check of a skill says nothing of it. (UC1)
  <!-- ail sdd.from: R16, d7c92d95c -->
- **R28** (derived) For a reference composed from layers, when the opt-in comment of an upper layer that patches what is below takes the place of the lower one, the composed document keeps each declaration of the lower one whose short key the upper one does not declare. A key that belongs to one layer only (R11) is left out of this on both sides: it is not kept, and the upper layer's own does not displace the lower one's same key. A citation through it is written as [statement-override](../../reference/statement-override/spec.md) R263 and R264 say. A layer that replaces what is below keeps none of them. (UC1.4)
  <!-- ail from: R11, ad0f7429c, cyber-agentkit#942 -->
  <!-- ail sdd.from: R11, ad0f7429c, cyber-agentkit#942 -->
- **R29** (induced) The version an implements declaration of a reference by name may carry (R13) is a whole number. Any other version, such as `@1.2` or `@latest`, is reported and fails the check. (UC1.2, UC2)
  <!-- ail sdd.from: R13, 34d75f1e9 -->
- **R30** (induced) A command or a library call that traces or changes an id across files is refused as a whole when the front matter of another file it is given writes a declaration twice (R5). It names that file, and nothing is written. (UC3)
  <!-- ail sdd.from: R5, R15, 58c85e0f7 -->
- **R31** (induced) A comma in a declared URL is part of the URL unless whitespace follows it, and with whitespace it makes a list (R6). In the opt-in comment a `;` ends the declaration, so a URL that holds one is declared in front matter or written with `%3B`. (UC1, UC1.2)
  <!-- ail sdd.from: R6, f2fe17e42 -->
- **R32** (induced) In a group after a short key for a URL, a member with `..` in it is a range, read as in any other group, and one that is no range is an address not of the form R7 gives. Outside a group, `..` is part of the name. (UC1, UC1.2)
  <!-- ail sdd.from: R1, R7 -->
- **R33** (induced) The form of address that R7 gives holds only for a short key whose declaration names a URL and can be used. After any other short key, one whose declaration cannot be used (R26) included, square brackets hold a mention only when the address has the form it has after a path. (UC1, UC1.2)
  <!-- ail sdd.from: R7, R26 -->
- **R34** (assumed) An asset name that more than one plugin holds, with nothing to choose between them, counts as an asset that is not there. (UC1.3)
  <!-- ail sdd.from: R9 -->
- **R35** (assumed) For a file of a skill, the assets of that skill are among those an asset target can name, below every other. `skill check` and `skill test` look where a run of the skill does, so not in the project or user tier, while `instruction check` also looks there, and in the other plugins that are enabled or that the project depends on. (UC1)
  <!-- ail sdd.from: R9 -->

## Open questions
