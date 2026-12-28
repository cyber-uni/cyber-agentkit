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
- **K51** (assumed) **override**: a contribution (K10) that is applied over another one of the same name, or of the name an item of its list or a step of its `extends` gives, so the other is below it: a plugin's, `user`, `repo`, `local`, or managed one. **The author** is whoever wrote the file below. This is the one definition of an override, for the across-files specs too.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **K52** (decided) **laid-over list** (`extends`): an ordered list, for the whole file, of the files this one is laid over, lowest first. An item is a short key from `imports`, or a full `ref:<plugin>/<name>`. `ref:default/<name>` is the skill's own default. An item with an address, such as `house#checklist`, takes only that section of its file (R293). An item can also say how it applies (R287), as a call (R289).
  <!-- ail from: cyber-agentkit#942, Council 2026-12-27, Council 2026-12-28 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942, Council 2026-12-27, Council 2026-12-28 -->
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
- **N32** (accepted) Noticing that the author renamed the heading of a section when the override replaces a statement there and does not say what it was written over. `reference check` asks for that while the override still matches (R275).
  <!-- ail from: Council 2026-12-28 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-28 -->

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
  - **UC38.4** (assumed) The section has another operation than the default: it is overridden as before (R249, R258). What a project section itself says of `extends`, `remove`, or `over` changes nothing (R259).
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

- Trigger (assumed) more than one plugin ships the guide, or a customizer wants only a section of one, or wants one to apply in another way.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Entry points (assumed) Code: the override file, or `reference customize` with the picks.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Inputs (assumed) the laid-over list, with a merge operation or `no-base` for an item where one is wanted.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Success (assumed) the guide is built from the files listed and what they build on, and no other plugin's, each applied as its item says, the last one winning.
  <!-- ail sdd.from: cyber-agentkit#942 -->
- Extensions:
  - **UC40.1** (assumed) A file is listed twice, an item cannot be used, a call says nothing the list knows, its plugin is not installed, only a section is listed of a file another item builds on, or the older line is written too: the guide still loads, with a warning (R269 to R272, R291 to R293, R299).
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
  - **UC41.1** (assumed) The override does not say what it was written over: `load` is quiet, and `reference check` gives the value to add (R275). Until it is added, nothing tells when the author renames, moves, or drops a replaced statement.
    <!-- ail sdd.from: cyber-agentkit#942 -->
  - **UC41.2** (assumed) The override says what it was written over, and the author no longer has the statement: the person is told, and the guide still loads (R279).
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

- **R246** (decided) When an override and the file below both opt in, the author's section holds a labelled statement, and the section's operation is the default, `patch` (K5), the two sections merge by statement, except as R253 says: a statement of the override whose ID the section below holds takes that statement's place, and each other statement of the author stays, as the author's file has it now. (UC38)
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
- **R253** (decided) When the override's section holds text and no labelled statement, the two sections do not merge by statement: under `patch`, its text replaces the text of the author's section, and the load warns of each labelled statement lost. (UC38.2)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R254** (assumed) The sections of two opted-in files match along the heading path (K5). At each level a heading matches the one below that leads with the same bold ID, and otherwise the one with the same text. A statement belongs to the nearest heading above it and matches only within the matched section. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R255** (assumed) A replaced statement is replaced with its comment: the author's `depends`, `from`, and `seal` of it are not carried over. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R256** (assumed) The guide the agent gets holds no `extends`, `remove`, or `over`, and the composed front matter ([reference](../README.md) K49) holds no laid-over list, also when the override alone supplies the guide. (UC38, UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R257** (assumed) A `remove` or `over` that has nothing to act on changes nothing, and the load warns of it. That is so when the section below does not hold the ID, no section below matches, the section does not merge by statement, the override's section also writes the ID it removes, or the key stands where it has no effect or cannot be read. There is no warning for an ID that is missing only because the `remove` of a `user`, `local`, or managed file names it. (UC38.3)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R258** (assumed) A section under any other operation than `patch`, set by a marker, for the whole file, or by an item of the list, does not merge by statement. So `combine` keeps both texts, and a statement both files hold appears twice; an override above that replaces or removes that ID does so for each. (UC38.4)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R259** (assumed) An `extends`, `remove`, or `over` that a project section (K24) itself holds changes nothing, and the load warns of each. (UC38.4, UC40)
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
- **R264** (assumed) The same holds for a citation of any other file the guide was built from, and for each kind of citation: a mention or a `depends`, of a statement, a section, or the whole file, through a short key or a full `ref:<plugin>/<name>`. It names the text the agent gets, whichever file wrote it, with enough of the path to name one place. A citation of a file outside the guide, a listed one that did not apply included, still names that file, in full where the guide does not declare the short key. (UC39)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R265** (accepted) A citation of a removed statement makes the load warn. `reference check` fails when a `user`, `repo`, or `local` file both removes the statement and cites it. It only warns when the author's file, a project section, or an installed plugin's or a managed file holds the citation, and when an installed plugin, and not the citing file, removed the statement, by an update or not. (UC39.1)
  <!-- ail from: cyber-agentkit#942, Council 2026-12-27, Council 2026-12-28 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942, Council 2026-12-27, Council 2026-12-28 -->
- **R266** (assumed) The load also warns of a citation of a file the guide was built from that names no place in the guide, or more than one, for any other reason, such as a statement the author deleted. A citation of the citing file's own text counts too. This warning and that of R265 name the file that wrote the citation, and the agent reads that citation as it was written. (UC39.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R267** (decided) The files of a laid-over list apply in its order, lowest first, and the last one wins. (UC40)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R268** (accepted) A plugin that a laid-over list leaves out does not apply, unless a plugin on the list brings it in through its own `extends`. (UC40)
  <!-- ail from: cyber-agentkit#942, Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942, Council 2026-12-27 -->
- **R269** (assumed) In all else a laid-over list does what the front matter `extends` does wherever the reference specs speak of `extends`: the highest one written builds the stack, a plugin whose file of the name it leaves out is recorded or warned of the same way, and an opted-in file with a list and no body is a selection (K16). In the list that builds the stack, written in a managed, `local`, `repo`, or `user` file, two items that take different sections of one file each apply at their own place. In a plugin's file or a default they only bring that file in, so it applies once, as resolve R246 says, and an item skipped there as a repeat (R270) asks for nothing. A section taken from under a heading that nothing below holds brings that heading along, without its other text. (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R270** (accepted) A list repeats a file when it names the same item twice, or a whole file and a section of it, also when that section is given its own merge operation: only the front matter `extends` can take a file whole and give one of its sections another operation. Two sections of one file are no repeat. The load warns of a repeat and goes on, and the first place in the list counts. (UC40.1)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27, Council 2026-12-28 -->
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
- **R278** (assumed) The text an override was written over is the statement it replaced, without what a `user`, `local`, or managed file changed in it and with citations as they were written. So a change by the author or by a plugin between them is noticed, and a personal or managed file causes no warning that the text changed. (UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R279** (assumed) When an override says what it was written over and the author no longer has that ID in the section, that is a change as R273 and R274 say: a replacement is added as a new statement, and a removal removes nothing. (UC41.2)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R280** (assumed) The warning of R275 is given for a `user`, `repo`, or `local` file, and for a plugin's file only when that plugin's own source folder is what is checked. (UC41.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R281** (assumed) `reference check` fails on a warning this spec has the load give when the mistake is in a `user`, `repo`, or `local` file and stands whatever the files below hold, such as an ID the file both writes and removes, or an item R271 says can never name a file. It warns of such a mistake in a managed file, or in one a plugin or a skill ships, and fails on it only when that plugin's own source folder is what is checked. It passes on a warning that a change to a file below could cause alone, such as an ID the author dropped, so a plugin update never fails the check through this criterion. A warning about a project section never fails it (interfaces R118). R274 says its own, and for a citation of a removed statement R265 and R298 do. (UC38, UC40, UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R282** (assumed) A valid seal of a section or statement in its own file is valid in the guide when merging changed only citations in the text it covers. A seal that was broken in its file, or whose text an override changed, is not made valid. (UC38, UC39)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R283** (decided) The trace of a load says which file each labelled statement of the guide came from. (UC42)
  <!-- ail from: cyber-agentkit#942 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: cyber-agentkit#942 -->
- **R284** (assumed) The trace also names each statement an override removed, and the file that removed it. (UC42)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R285** (assumed) `reference customize`, given picks, writes them as a laid-over list, each with its merge operation, and with `no-base` where the pick asks for it, when the target has opted in, or when it is new and the guide below has. It writes the front matter `extends` otherwise, and when a pick says what a list has no form for (R270, R288). Picks are steps as the front matter `extends` holds them, so in that form they follow what resolve says of such steps, a repeat included (resolve R8, R54). The file is left with one of the two forms. (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R286** (assumed) What R273 to R276 say of a statement an override replaces by its ID holds for one its `remove` names too. It does not hold for a statement lost with the whole text of a section (R249, R253, R258). (UC41)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R287** (decided) An item of a laid-over list can say what a step of the front matter `extends` can: a merge operation for the file, a merge operation for a section it takes, and that the file comes without the files its plugin builds on. With no operation given, the file's own `merge` counts, else `patch`. (UC40)
  <!-- ail from: Council 2026-12-27 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-27 -->
- **R288** (assumed) A step's own list of files to build on has no form of its own in the laid-over list. The author names those files as items before the item instead, and gives the item `no-base` (R287). Each of them applies as any item does, so the guide can differ from the one the step gives. (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R289** (accepted) One ordered list says all of it: an item is a target, or a call, which gives a function and the targets it applies to. The functions are a fixed set: `patch`, `combine`, `replace`, `remove`, and `no-base`, which gives a file without what its plugin builds on. A call can take several targets, and a call can be a target of another. (UC40)
  <!-- ail from: Council 2026-12-28 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-28 -->
- **R290** (derived) Whether a list repeats a file (R270) is told by the targets, whatever calls they stand in. The first one counts with the calls around it, and the later one is skipped, while other targets of its call still apply. (UC40.1)
  <!-- ail from: R270 -->
  <!-- ail sdd.from: R270 -->
- **R291** (assumed) A call with several targets is the same call for each, in the order written, at its place in the list. Calls around one target add up: one merge operation and `no-base`, in either order. A merge operation around another means nothing: the load warns, and the outer one counts. (UC40, UC40.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R292** (assumed) When a call names no function of the set, the load warns and its targets apply as if they stood without it. When a call has no target, the load warns and nothing applies for it. (UC40.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R293** (assumed) An item that takes one section still brings in all that its plugin builds on, as a step of the front matter `extends` does, and `no-base` leaves it out. How a file applies that several items bring in, or that the list also names, and when the load warns of that, is as resolve R8, R246, and R247 say. (UC40, UC40.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R294** (assumed) A merge operation given to an item that takes a section applies to that section alone, and wins over a marker the author put on the section. One given to a whole file leaves such markers as they are (resolve R42). With none given, the file's own `merge` acts as it does for the whole file, so a `replace` there drops everything below. (UC40)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R295** (assumed) A managed file merges with a project section as with the main document, by statement when both have opted in, and a section of it that matches none there is not added (resolve R99). The load does not warn that its `remove` or `over` has nothing to act on there, or that the text there differs from what it was written over. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R297** (assumed) The statement R247 adds is one the override writes at the top level of its section, also when its ID stood inside one the override replaces or removes. It goes after the last statement left at the top level of the section below and all it holds, or where the last one stood when none is left. A statement the override writes inside another of its own stays inside it, unless the section below holds its ID elsewhere (R246). An ID the section below declares twice is replaced or removed at both places. (UC38)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R298** (assumed) `reference check` also fails when one `user`, `repo`, or `local` file cites a statement that another of them removes, and, when a plugin's own source folder is what is checked, when a file of that plugin both removes a statement and cites it. It only warns when a managed file removed the statement. (UC39.1)
  <!-- ail sdd.from: cyber-agentkit#942 -->
- **R299** (accepted) An item that the load skips (R271) does not count as listing its file: a file that another item brings in still comes in, and the load still warns of the skipped item. (UC40.1)
  <!-- ail from: Council 2026-12-28 -->
  <!-- ail sdd.from: cyber-agentkit#942; sdd.decided-by: Council 2026-12-28 -->

## Open questions

- Q1: Do the terms hold as written: a labelled statement is a list item or a paragraph (K50), and an override is any contribution applied over another (K51)? It is assumed.
- Q2: Are these the use cases, with what happens when something goes wrong (UC38, UC38.1, UC38.2, UC38.3, UC38.4, UC38.5, UC39, UC39.1, UC40, UC40.1, UC41, UC41.1, UC41.2, UC42)? It is assumed.
- Q3: Do sections match by bold ID and then by heading text, and statements only within the matched section, with each file merging over the result of those below it, a managed one over a project section too (R254, R261, R295)? It is assumed.
- Q4: Does a replaced or removed statement take its comment and its nested statements with it, and do added, nested, and doubled ones stand where written (R255, R260, R297)? It is assumed.
- Q5: Do the three keys and the list stay out of what the agent gets (R256)? It is assumed.
- Q6: Does a `remove` or `over` with nothing to act on only warn at load (R257), and do `combine` and a project section stay as they are today (R258, R259)? It is assumed.
- Q7: Does every citation of a file the guide was built from follow the text the agent gets, and warn when it has no single target (R264, R266)? It is assumed.
- Q8: Does the list otherwise act as the front matter `extends` does, with an unusable item answered by a warning, sections of one file each at their own place, a step's own list given as items before it, and one section's item bringing in what its plugin builds on, once, and taking its own operation (R269, R271, R288, R293, R294)? It is assumed.
- Q9: When does `reference customize` write the list and when the older line (R285)? It is assumed.
- Q10: Is the record of what was written over held against the text without personal and managed changes, for a removal too, with a vanished ID counted as a change, and its absence reported only for files the reader can edit (R278, R279, R280, R286)? It is assumed.
- Q11: Does `reference check` fail only on what is wrong in a file the reader can edit, whatever the files below hold, a citation of what another such file removes included (R281, R298)? It is assumed.
- Q12: Is a valid seal kept valid when merging rewrote only a citation (R282)? It is assumed.
- Q13: Does the trace name removed statements too (R284)? It is assumed.
- Q20: Do several targets, nested calls, an unknown function, and a call with no target act as written (R291, R292)? It is assumed.
- Q23: (kept open by the Council's choice, a known issue) When picks that `reference customize` keeps in the front matter `extends` take two sections of one file as two steps in a row (R285), which sections count? Today only the first step's do, with no warning. One step that names both sections works. Recommend: keep the first and warn. Unsure: a warning is new behavior.
- Q24: (kept open by the Council's choice, a known issue) When such picks list one file at two separate places (R285), the name is `ambiguous` and no guide loads, while UC40.1 says a guide whose list repeats a file still loads. Recommend: say that UC40.1 is about a laid-over list. Unsure: no use case names the other outcome.

## References

- Issue [#942](https://github.com/cyber-uni/cyber-agentkit/issues/942) and its design comment. Epic [#654](https://github.com/cyber-uni/cyber-agentkit/issues/654).
- [Agent instruction language](../../../../../../docs/agent-instruction-language.md): D13 (short keys), D14 (seals), D17 (one file laid over another).
- [resolve](../resolve/README.md): which files answer a name, and how the rest of a section composes. [annotations](../annotations/README.md): what composition does with a section's comments.
- [seal](../../instruction-model/seal/spec.md): what a statement's fingerprint covers.
- [trace-across-files](../../instruction-model/trace-across-files/README.md) and the across-files specs of rename, delete, move, split, and merge: what a change to a guide does to the overrides named with it.
- [instruction-check](../../instruction-check/README.md): what the check of one file reports of a list it is laid over.
- Research: skipped, the design was tried in the reference engine before it was written down, as the issue's design comment says.
