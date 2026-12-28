---
metadata:
  ail: "1.0"
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# reference/statement-override — a repository changes one rule of a guide and keeps the author's updates to the rest

Someone who customizes a guide replaces, adds, or removes one labelled statement of it, and still gets the author's later changes to every other one.
<!-- ail sdd.from: cyber-agentkit#942 -->

The terms of the parent spec, [reference — an agent gets the instructions that apply wherever it works, however many places customize them](../README.md), hold here.

## What

A plugin ships a guide, and a repository wants one rule of it to read differently. Today the smallest part it can override is a section, so it copies the whole section to change one line. From then on it misses every later change the author makes to the other rules there, and nothing tells it when the rule it replaced has become a different one.

With this capability an override names the rules it changes by their IDs. The agent reads one list: the override's rules, and the author's others as they are now. An override can also cite the author's rules, choose which files it is laid over and in what order, and record which text it was written over, so a change of that text is noticed. A file that has not opted in to the agent instruction language is read as before.

This page says what an override does. The syntax is the design's: [agent instruction language](../../../../../../docs/agent-instruction-language.md), D17.

## Key terms

- **K50** (assumed) **labelled statement**: a list item or paragraph of an opted-in file that declares a bold ID, as [seal](../../instruction-model/seal/spec.md) K1 says.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **K51** (assumed) **override**: a contribution (K10) that is applied over another one of the same name, so the other is below it: a plugin's, `user`, `repo`, `local`, or managed one. **The author** is whoever wrote the file below. This is the one definition of an override, for the across-files specs too.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **K52** (decided) **laid-over list** (`extends`): an ordered list, for the whole file, of the files this one is laid over, lowest first. An item is a short key from `imports`, or a full `ref:<plugin>/<name>`. `ref:default/<name>` is the skill's own default. An item with an address, such as `house#checklist`, takes only that section.
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **K53** (decided) **remove** (`remove`): written under a heading of an override, names the author's statements of that section that the override leaves out, one or a group.
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **K54** (decided) **written over** (`over`): the record, on an override's statement, of which text it was written over. It holds the value that `seal` would have for the author's statement.
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->

## Non-goals

- **N29** (decided) Giving the agent only the statements that apply to its work.
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **N30** (decided) Noticing, when a guide is loaded, that the author has since used the ID of a statement the override added. `reference check` notices it (R275).
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **N31** (assumed) Setting a merge operation for one item of a laid-over list. The front matter `extends` still can.
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Use cases

### **UC38** — Change one statement of a guide (A5.1, A6.2)

<!-- ail sdd.from: cyber-agentkit#942 -->

(assumed)

- Trigger (assumed) a customizer, or the author of a plugin that extends another, wants one rule of a guide to read differently, to add one, or to drop one.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) Skill: the `reference` skill's Customize mode. Code: the override file, written by hand or with `reference customize`; `reference load` and `loadReference` give the result.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) the author's file and the override, both opted in.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the agent reads one list: the override's statements, and the author's others as the author has them now.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions:
  - **UC38.1** (assumed) One of the two files has not opted in, or the author's section holds no labelled statement: the section is overridden as before (R250).
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC38.2** (assumed) The override's section mixes labelled statements with other text, or holds only other text: the agent still gets a guide, with a warning (R252, R253).
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC38.3** (assumed) The override removes a statement the author does not have, or its `remove` or `over` has nothing to act on for another reason: nothing changes, with a warning (R257).
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC38.4** (assumed) The section has another operation than the default, or stands in a project section: it is overridden as before (R249, R258, R259).
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC38.5** (assumed) The author's statement holds another one the override does not mention: that one goes with it, with a warning (R260).
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC39** — Cite a statement of the guide below (A5.1)

<!-- ail sdd.from: cyber-agentkit#942 -->

(assumed)

- Trigger (assumed) a rule of the override relies on one of the author's, or refers to it.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) the override file; `reference load` gives the result.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) the override, with a short key or a full name for the author's file.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the agent reads the citation as naming a statement of the guide it has in front of it.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions:
  - **UC39.1** (assumed) The cited statement is removed or gone: the guide still loads, with a warning (R265, R266).
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC40** — Choose the files an override is laid over, and their order (A5.3, A6.2)

<!-- ail sdd.from: cyber-agentkit#942 -->

(assumed)

- Trigger (assumed) more than one plugin ships the guide, or a customizer wants only a section of one.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) Code: the override file, or `reference customize` with the picks.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) the laid-over list.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the guide is built from the files listed, and no other plugin's, the last one winning.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions:
  - **UC40.1** (assumed) A file is listed twice, an item cannot be used, its plugin is not installed, or the older line is written too: the guide still loads, with a warning (R269 to R272).
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC41** — Learn that the author changed a statement the override replaces or removes (A5.4, A7.2)

<!-- ail sdd.from: cyber-agentkit#942 -->

(assumed)

- Trigger (assumed) the plugin is updated, and the author reworded, renamed, or gave to another rule the ID the override names.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) Code: `reference load` and `reference check`; `reference customize` writes the record this rests on.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) the override with what it was written over, and the author's file as it is now.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the person is told which statement of the override no longer stands over the text it was written for.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions:
  - **UC41.1** (assumed) The override does not say what it was written over: `load` is quiet, and `reference check` gives the value to add (R275).
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC41.2** (assumed) The author no longer has the statement: the person is told, and the guide still loads (R279).
    <!-- ail sdd.from: cyber-agentkit#942 -->

### **UC42** — See which file each statement came from (A2.1)

<!-- ail sdd.from: cyber-agentkit#942 -->

(assumed)

- Trigger (assumed) someone asks why the agent reads a rule as it does.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) Code: `reference load` with a trace.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) a name.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the person sees, for each labelled statement of the guide, the file that supplied it.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions (assumed) extensions: none, resolve's UC2 covers a name that has no answer.
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Criteria

- **R246** (decided) When an override and the file below both opt in, the author's section holds a labelled statement, and the section's operation is the default, `patch` (K5), the two sections merge by statement: a statement of the override whose ID the section below holds takes that statement's place, and each other statement of the author stays, as the author's file has it now. (UC38)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R247** (decided) When two sections merge by statement, a labelled statement whose ID the section below does not hold is added after the last statement of the section. (UC38)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R248** (decided) When two sections merge by statement, the statements the override's `remove` names are left out of the section below. (UC38)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R249** (decided) A section of an override marked `<!-- merge: replace -->` replaces the author's section whole, as before. (UC38.4)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R250** (decided) A section is overridden as it was before statements merged when the override or the file below has not opted in, and when the author's section holds no labelled statement. (UC38.1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R251** (decided) When two sections merge by statement, the author's text with no label stays. (UC38)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R252** (decided) When two sections merge by statement and the override's mixes labelled statements with other text, the author's statements stay as R246 says, the override's other text goes last in the section, and the load warns. (UC38.2)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R253** (decided) When the override's section holds text and no labelled statement, its text replaces the text of the author's section, and the load warns of each labelled statement lost. (UC38.2)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R254** (assumed) The sections of two opted-in files match along the heading path (K5). At each level a heading matches the one below that leads with the same bold ID, and otherwise the one with the same text. A statement belongs to the nearest heading above it and matches only within the matched section. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R255** (assumed) A replaced statement is replaced with its comment: the author's `depends`, `from`, and `seal` of it are not carried over. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R256** (assumed) The guide the agent gets holds no `extends`, `remove`, or `over`, and the composed front matter ([reference](../README.md) K49) holds no laid-over list, also when the override alone supplies the guide. (UC38, UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R257** (assumed) A `remove` or `over` that has nothing to act on changes nothing, and the load warns of it. That is so when the section below does not hold the ID, no section below matches, the section does not merge by statement, the override's section also writes the ID it removes, or the key stands where it has no effect or cannot be read. (UC38.3)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R258** (assumed) A section under any other operation than `patch`, set by a marker or for the whole file, does not merge by statement. So `combine` keeps both texts, and a statement both files hold appears twice; an override above that replaces or removes that ID does so for each. (UC38.4)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R259** (assumed) In a project section (K24), `extends`, `remove`, and `over` change nothing, and the load warns of each. (UC38.4, UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R260** (assumed) When a statement the override replaces or removes holds a nested labelled statement that the override neither writes nor removes, that one goes too, and the load warns of it. (UC38.5)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R261** (assumed) When several files apply one over another, each merges with the result of those below it, and a section of that result merges by ID when the file its text came from opted in. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R262** (decided) A file can cite a statement of another file with `imports` alone: citing chooses no plugin and changes no order. (UC39)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R263** (decided) In the guide the agent gets, a citation of a file on the override's laid-over list names the statement of the guide itself, so `[base#R1]` reads `[#R1]`. (UC39)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R264** (assumed) The same holds for a citation of any other file the guide was built from, and for each kind of citation: a mention or a `depends`, of a statement, a section, or the whole file, through a short key or a full `ref:<plugin>/<name>`. It names the text the agent gets, whichever file wrote it, with enough of the path to name one place. A citation of a file outside the guide still names that file, in full where the guide does not declare the short key. (UC39)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R265** (decided) A citation of a removed statement makes the load warn and `reference check` fail. (UC39.1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R266** (assumed) The load also warns of a citation of a file the guide was built from that names no place in the guide, or more than one, for any other reason, such as a statement the author deleted. A citation of the citing file's own text counts too. The warning names the file that wrote the citation, and the agent reads that citation as it was written. (UC39.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R267** (decided) The files of a laid-over list apply in its order, lowest first, and the last one wins. (UC40)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R268** (decided) A plugin that a laid-over list leaves out does not apply. (UC40)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R269** (assumed) In all else a laid-over list does what the front matter `extends` does wherever the reference specs speak of `extends`: the highest one written builds the stack, a plugin it leaves out is recorded or warned of the same way, and an opted-in file with a list and no body is a selection (K16). (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R270** (assumed) When a list names one file twice, the load warns and the first place counts. (UC40.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R271** (assumed) An item of a list that can never name a file a guide can be laid over, such as a path or a name with no plugin, is skipped with a warning, and so is one whose address names no section of its file, or more than one. When no item is left, the list counts as not written, and a front matter `extends` then counts. An item whose plugin is not installed is as resolve R55 says. (UC40.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R272** (decided) The older `extends:` line keeps working. When a file has both, the laid-over list counts, and the load warns. (UC40.1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R273** (decided) When the author's text no longer matches what the override was written over, the load warns. (UC41)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R274** (accepted) When the author's text no longer matches what the override was written over, `reference check` warns and does not fail. (UC41)
  <!-- ail from: Council 2026-12-27 on cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R275** (decided) When an override replaces a statement of the author's and does not say what it was written over, `reference check` warns, does not fail, and gives the value to add. So it also warns once the author uses the ID of a statement the override added. (UC41.1)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R276** (decided) `reference customize` writes, for each statement of the author's that the text it writes replaces, what that text was written over. (UC41)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R277** (decided) One statement can hold both a seal of its own words and the record of the words it replaced, as two separate records. (UC41)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R278** (assumed) The text an override was written over is the statement it replaced, without what a `user`, `local`, or managed file changed in it and with citations as they were written. So a change by the author or by a plugin between them is noticed, and a personal file causes no warning. (UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R279** (assumed) When an override says what it was written over and the author no longer has that ID in the section, that is a change as R273 and R274 say: a replacement is added as a new statement, and a removal removes nothing. (UC41.2)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R280** (assumed) The warning of R275 is given for a `user`, `repo`, or `local` file only. (UC41.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R281** (assumed) `reference check` fails on a warning this spec has the load give when the override causes it whatever the files below hold, such as an ID it both writes and removes, or an item R271 says can never name a file. It passes on one that a change to a file below could cause alone, such as an ID the author dropped, so a plugin update never fails the check through this criterion. R265, R270, and R274 say their own. (UC38, UC40, UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R282** (assumed) A valid seal of a section or statement in its own file is valid in the guide when merging changed only citations in the text it covers. A seal that was broken in its file, or whose text an override changed, is not made valid. (UC38, UC39)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R283** (decided) The trace of a load says which file each labelled statement of the guide came from. (UC42)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R284** (assumed) The trace also names each statement an override removed, and the file that removed it. (UC42)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R285** (assumed) `reference customize`, given picks, writes them as a laid-over list when the target has opted in, or when it is new and the guide below has. It writes the front matter `extends` otherwise, and when a pick has a merge operation of its own. The file is left with one of the two forms. (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R286** (assumed) What R273 to R276 say of a statement an override replaces by its ID holds for one its `remove` names too. It does not hold for a statement lost with the whole text of a section (R249, R253, R258). (UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->

## Open questions

- Q1: Do the terms hold as written: a labelled statement is a list item or a paragraph (K50), an override is any contribution applied over another (K51), and a list item sets no merge operation (N31)? It is assumed.
- Q2: Are these the use cases, with what happens when something goes wrong (UC38, UC38.1, UC38.2, UC38.3, UC38.4, UC38.5, UC39, UC39.1, UC40, UC40.1, UC41, UC41.1, UC41.2, UC42)? It is assumed.
- Q3: Do sections match by bold ID and then by heading text, and statements only within the matched section, with each file merging over the result of those below it (R254, R261)? It is assumed.
- Q4: Does a replaced or removed statement take its comment and its nested statements with it (R255, R260)? It is assumed.
- Q5: Do the three keys and the list stay out of what the agent gets (R256)? It is assumed.
- Q6: Does a `remove` or `over` with nothing to act on only warn at load (R257), and do `combine` and a project section stay as they are today (R258, R259)? It is assumed.
- Q7: Does every citation of a file the guide was built from follow the text the agent gets, and warn when it has no single target (R264, R266)? It is assumed.
- Q8: Does the list otherwise act as the front matter `extends` does, with an unusable item answered by a warning (R269, R271)? It is assumed.
- Q9: When does `reference customize` write the list and when the older line (R285)? It is assumed.
- Q10: Is the record of what was written over held against the text without personal and managed changes, for a removal too, with a vanished ID counted as a change, and its absence reported only for files the reader can edit (R278, R279, R280, R286)? It is assumed.
- Q11: Does `reference check` fail only on what is wrong in the override whatever the files below hold (R281)? It is assumed.
- Q12: Is a valid seal kept valid when merging rewrote only a citation (R282)? It is assumed.
- Q13: Does the trace name removed statements too (R284)? It is assumed.
- Q14: Do `house#a, house#b` in one list count as listing a file twice (R270, K52, instruction-check R49)? Recommend: no, only the same item, or a whole file beside a section of it. Unsure: the Council's words "Listing a file twice is an error" and "`house#checklist` takes only that section" can be read either way together.
- Q15: Does a plugin that a listed plugin itself extends still apply when the list leaves it out (R268, R269)? Recommend: yes, as with `extends` today. Unsure: the Council's words "a plugin it leaves out does not apply" say no when read literally, and today's rule says yes.
- Q16: Does `reference check` fail on a citation of a removed statement when the citation is in a project section (R265 against interfaces R118)? Recommend: warn only there. Unsure: the Council's words "fails `reference check`" make no exception, and interfaces R118 never fails a name for a project section.
- Q17: "Listing a file twice is an error": does the load warn and go on while `instruction check` fails (R270)? Recommend: yes. Unsure: the Council's words do not say where it is an error, and a fault never stops a load today.
- Q18: Does `reference check` fail on a citation of a removed statement when the author's own file holds the citation (R265)? Recommend: warn only there. Unsure: the Council's words "fails `reference check`" make no exception, but an update that adds such a citation would then fail a repository's check, against interfaces UC6.8 and the answer "q10 agree".

## References

- Issue [#942](https://github.com/cyber-uni/cyber-agentkit/issues/942) and its design comment. Epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [Agent instruction language](../../../../../../docs/agent-instruction-language.md): D13 (short keys), D14 (seals), D17 (one file laid over another).
- [resolve](../resolve/README.md): which files answer a name, and how the rest of a section composes. [annotations](../annotations/README.md): what composition does with a section's comments.
- [seal](../../instruction-model/seal/spec.md): what a statement's fingerprint covers.
- [trace-across-files](../../instruction-model/trace-across-files/README.md) and the across-files specs of rename, delete, move, split, and merge: what a change to a guide does to the overrides named with it.
- [instruction-check](../../instruction-check/README.md): what the check of one file reports of a list it is laid over.
- Research: skipped, the design was tried in the reference engine before it was written down, as the issue's design comment says.
