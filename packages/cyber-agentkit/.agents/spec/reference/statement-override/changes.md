# Changes

The record of the statements of `spec.md`.

## K50

cyber-agentkit#942, the agent's reading, not the Council's words. Options: a list item only, or a paragraph too. Both, since the issue says "AIL already gives a list item or a paragraph an id through its bold label".

## K51

cyber-agentkit#942, the agent's reading, not the Council's words. Options: only a customizer's file, or every contribution that applies over another. Every one, since composition works the same for each (K23) and the comment names a plugin and a repository only as its example.

Ready round 1, commit c66ee07e6: C7 of the across-files specs: six of them defined the term again.

Ready round 5, commit 25d77383: F6: an item can name another reference.

Ready round 6, commit 8f10731b: M3.

## K52

cyber-agentkit#942, the design comment: "It is an ordered list for the whole file, lowest first"; "An item is a short name from `imports`, or a full `ref:<plugin>/<name>`. `ref:default/<name>` is the skill's own default. `house#checklist` takes only that section." Council 2026-12-27, to the question whether the new list should let a mode be set for each file: "q16: yes. We are switching over the syntax and should support the same capability." It adds the last sentence. Council 2026-12-28, to the proposal that an item can be a call such as `[combine, house]`: "yes". It adds the last words. Ready round 2, commit 6ab3a0bf: C7 with R268: the words "takes only that section" are about the file the item names.

## K53

cyber-agentkit#942, the design comment: "`remove: #R2` under the heading, or `remove: #{R2, R4}`."

## K54

cyber-agentkit#942, the design comment: "an override can record which text it was written over" and "`over` holds the value that `seal` would have for the author's statement." Ready round 1, commit c66ee07e6: Oracle: a removal is not in the quoted words, so it moved to an assumed criterion.

## N29

cyber-agentkit#942, the design comment: "**Q5.** Left out. It is separate from merging statements." Ready round 1, commit c66ee07e6: Oracle: the second sentence was not in the quoted words and repeated resolve R99.

## N30

cyber-agentkit#942, the design comment: "If the author later uses the same id, the override replaces the author's rule. `load` cannot tell, but `reference check` then warns, because the override has no `over`."

## UC38

cyber-agentkit#942, the agent's reading, not the Council's words. Options: one use case for replace, add, and remove, or three. One: the person has one goal, a guide that differs in a few rules. The issue lists "Replace one statement and keep the others in its section", "Add a statement to a section without copying the section", and "Remove one statement".

## UC39

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fold it into UC38, or keep it apart. Apart: a file can cite a rule without changing any, as the comment says: "a file can cite `base#R1` without choosing any plugin."

## UC40

cyber-agentkit#942, the agent's reading, not the Council's words. Options: extend resolve's UC7, or state the list here. Here: this list is one part of one file being laid over another, and UC7 stays true of the older line.

Follows R268 and R287: Trigger.

Follows R268 and R287: Inputs.

Follows R268 and R287: Success.

Ready round 2, commit 6ab3a0bf: C5: mode was a second word for merge operation.

## UC41

cyber-agentkit#942, the agent's reading, not the Council's words. Options: a use case of its own, or part of UC38. Its own: the person acts later, and at another moment. The comment gives it a section, "Noticing that the author changed a rule".

## UC42

cyber-agentkit#942, the agent's reading, not the Council's words. Options: add it to resolve's UC2, or state it here. Here, since only merging by ID gives one section statements from several files.

## UC38.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: merge what can be merged, or keep today's result. The comment: "It is the default when both files opt in and the author's section has labelled statements." Replaced the line of UC38: "- Extensions (assumed) extensions: none, listed below".

## UC38.2

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse the file, or answer with a warning. The parent says a fault never stops a load.

## UC38.3

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse, or answer with a warning. As above; a fault never stops a load.

Ready round 1, commit c66ee07e6: C6: follows R257.

## UC38.4

cyber-agentkit#942, the agent's reading, not the Council's words. Options: ignore the marker in an opted-in file, or honor it. The comment: "`<!-- merge: replace -->` keeps the old result."

Ready round 1, commit c66ee07e6: C6: the divergences R258 and R259 decide were in no extension.

Ready round 2, commit 6ab3a0bf: C7 with R246: a managed file merges over a project section (R295).

## UC39.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse, or answer with a warning. The comment: "A citation of a removed statement warns when the guide loads". Replaced the line of UC39: "- Extensions (assumed) extensions: none, listed below".

## UC40.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse, or answer with a warning. The parent says a fault never stops a load. Replaced the line of UC40: "- Extensions (assumed) extensions: none, listed below".

Ready round 1, commit c66ee07e6: C6: follows R269 and R271.

Follows R291 and R292.

Adds the warning of R293.

Adds R299.

## UC41.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: warn at load too, or only in the check. The comment puts it on the check: "For an override written by hand without it, `reference check` warns, does not fail, and gives the value to add." Replaced the line of UC41: "- Extensions (assumed) extensions: none, listed below".

Adds R296.

Follows R296.

Follows R296.

Ready round 4, commit 422a7525: C7, C6 F3 and F4: R296 is removed.

Ready round 5, commit 25d77383: F4: the same gap as N32, for an ID. The Council was told of the heading only, so this is the agent's reading.

Ready round 6, commit 8f10731b: M2.

## R246

cyber-agentkit#942, the design comment: "It is the default when both files opt in and the author's section has labelled statements." The issue: "match statements by id", and "When the plugin later improves R1, the repository gets the new text." Ready round 1, commit c66ee07e6: C7 with R250 and R258: the comment calls merging the default, so it applies under the default operation. Ready round 2, commit 6ab3a0bf: C7 with R253: that case is excepted.

## R247

cyber-agentkit#942, the design comment: "An added statement goes after the last one in the section." Ready round 1, commit c66ee07e6: C7: limited to sections that merge.

## R248

cyber-agentkit#942, the design comment: "**Q3.** `remove: #R2` under the heading, or `remove: #{R2, R4}`", to the issue's "How is a statement removed". Ready round 1, commit c66ee07e6: C7, C6: limited to sections that merge, and to what is below, so a file above can add one back.

## R249

cyber-agentkit#942, the design comment: "`<!-- merge: replace -->` keeps the old result."

## R250

cyber-agentkit#942, the design comment: "A file that has not opted in reads as it does today." The issue: "Keep today's result for a file that has not opted in to AIL." Ready round 1, commit c66ee07e6: C7, C5: the case with no labelled statement had no criterion, and what R261 says of a section is no longer contradicted by "a guide". The comment: "It is the default when both files opt in and the author's section has labelled statements."

## R251

cyber-agentkit#942, the design comment: "**Q2.** The author's unlabelled text stays." Ready round 1, commit c66ee07e6: C7, C6: limited to sections that merge; the comment gives no other condition, so a section with only a `remove` is covered.

## R252

cyber-agentkit#942, the design comment: "If the override mixes labelled statements with other text, the rules below are kept, the other text goes last, and the load warns." Ready round 1, commit c66ee07e6: C7: limited to sections that merge.

## R253

cyber-agentkit#942, the design comment: "If it has no labelled statement, it replaces the section's text as today, and the load warns about each labelled statement lost." Ready round 2, commit 6ab3a0bf: C7 with R246, R248, and R251, which hold only where two sections merge by statement; the operation is named because "as today" is `patch`.

## R254

cyber-agentkit#942, the agent's reading, not the Council's words. Options: match by the heading text only, by the anchor, or by the bold ID first. The bold ID first, because it is there so that a section survives a new heading; not the anchor, which would match headings that differ in text, such as `C` and `C++`. The experiment's cases for both pass.

Ready round 1, commit c66ee07e6: C7, C5: the one home of how sections of opted-in files match; the headings above must match too.

## R255

cyber-agentkit#942, the agent's reading, not the Council's words. Options: keep what the override does not write again, or carry nothing over. Nothing: those keys speak of the author's words, which are gone, and a kept `seal` would be broken at once.

## R256

cyber-agentkit#942, the agent's reading, not the Council's words. Options: leave the keys in, or take them out. Out: they speak to the tool, as a merge marker does, and with the list kept an eval would count the author's text twice, once in the guide and once as a dependency.

Ready round 1, commit c66ee07e6: C7 with annotations R194 and R191.

## R257

cyber-agentkit#942, the agent's reading, not the Council's words. Options: say nothing, warn, or refuse. Warn: it is a typing mistake, or the author dropped the statement, and either way the override says something that no longer holds.

Ready round 1, commit c66ee07e6: C7, C6: one answer for each way a `remove` or `over` misses; a section that matches nothing below is otherwise added as today.

Ready round 5, commit 25d77383: F3, with R278: a personal or managed file causes no warning.

Ready round 6, commit 8f10731b: M1: when such a file replaces the whole section, the section no longer merges, and the load warns; "removed it" could be read either way.

## R258

cyber-agentkit#942, the agent's reading, not the Council's words. Options: merge by ID under `combine` too, or leave it. Left: `combine` asks for both texts, and adding a statement needs no marker any more.

Ready round 1, commit c66ee07e6: C7, C6: the operation of a whole file was not covered, nor an ID the section below holds twice (reader test 16).

Follows R287: an item can set an operation.

## R259

cyber-agentkit#942, the agent's reading, not the Council's words. Options: merge a project section by ID, or leave it. Left: a project section is not laid over the main document, it follows it, and its `extends` and `merge` are ignored with a warning today (resolve R110).

Ready round 1, commit c66ee07e6: C6: the extension it decides.

Ready round 2, commit 6ab3a0bf: C7 with R246: it is about the section's own keys, not a managed file's (R295).

## R260

cyber-agentkit#942, the agent's reading, not the Council's words. Options: keep the nested one, or let it go with a warning. It goes: nothing says where it would stand without the statement that holds it. The warning keeps the loss from being silent, as in R253.

Ready round 1, commit c66ee07e6: C6: the extension it decides.

## R261

cyber-agentkit#942, the agent's reading, not the Council's words. Options: judge the opt-in by the lowest file, by every file, or by the file the text came from. By the file the text came from: whether a bold label is an ID depends on who wrote it. The layer order is K23's.

## R262

cyber-agentkit#942, the design comment: "Citing a rule needs only `imports`, so a file can cite `base#R1` without choosing any plugin."

## R263

cyber-agentkit#942, the design comment: the example, where the repository writes "Post the report of [base#R1]." and the agent reads "Post the report of [#R1]." Ready round 1, commit c66ee07e6: Oracle: the quoted example cites a listed file; the rest moved to R264.

## R264

cyber-agentkit#942, the agent's reading, not the Council's words. Options: rewrite only mentions, or every address on such a file. Every address: a `depends` left on `base#R1` would name nothing in the guide, and an eval would lose the dependency. The experiment's cases for two files below pass.

Reworded, same meaning.

Ready round 1, commit c66ee07e6: C6, Oracle: sections, whole files, only-imported files, and a short key the guide loses.

Ready round 5, commit 25d77383: F7, with R263.

## R265

cyber-agentkit#942, the design comment: "A citation of a removed statement warns when the guide loads, and fails `reference check`." Council 2026-12-27, to the question whether `reference check` only warns when a project section holds the citation, with the recommendation yes: "I agree to your recommendation, and I think that also matches the existing behavior of the customization system." Council 2026-12-27, to the question whether it only warns when the author's own file holds it and still fails when the override's own file does: "q15 agree". The two add the exceptions and set the state. Council 2026-12-28, to the proposal that the check only warns when an installed plugin's or a managed file holds the citation: "I think so. Installed. Plugin can be considered as external system, much like URLs. So there could be many factors that cause it to be quote unquote removed, because it's essentially it can be not found for whatever reason. So I think warning is appropriate." Council 2026-12-28, to the proposal that it only warns when a plugin update, and not the citing file, removed the statement: "yes same reason. Although this warning versus error is debatable, because we can really go either way." Council 2026-12-28, to the proposal that it only warns, too, when an installed plugin's override removed the statement and no update did: "f2..f5 ok. play out f1 with some examples".

## R266

cyber-agentkit#942, the agent's reading, not the Council's words. Options: treat only a removal, or every citation left without a target. Every one: the reader of the guide meets the same dead end. It names the file, since several can cite the statement.

Ready round 1, commit c66ee07e6: C6, C5: what the agent reads, and same-file citations, were not said; whether the check fails is R281's.

Ready round 2, commit 6ab3a0bf: C6 with R265: what the agent reads there was not said.

## R267

cyber-agentkit#942, the design comment: "It is an ordered list for the whole file, lowest first: `ail.extends: "base, house"`. The last one wins."

## R268

cyber-agentkit#942, the design comment: "The list is the choice: a plugin it leaves out does not apply." Council 2026-12-27, to the question whether a plugin that a listed plugin itself extends still applies when the list leaves it out, as with `extends` today, with the recommendation yes: "I agree to your recommendation, and I think that also matches the existing behavior of the customization system." It adds the exception and sets the state.

## R269

cyber-agentkit#942, the agent's reading, not the Council's words. Options: give the list rules of its own, or those of `extends`. Those of `extends`: it is the same choice written in the language, and a second set of rules would make a guide depend on which form a file uses.

cyber-agentkit#942, the agent's reading after the Council's answers of 2026-12-27, not the Council's words. Options: apply all sections of a file at one place, or each at its own. Its own: the Council said two sections of one file are no repeat, and the list is an order (R267). This is beyond what the front matter `extends` can say.

Ready round 3, commit 4761e23c: C6 K52, R293: where such a section goes was not said. The heading keeps it from reading as part of another section.

cyber-agentkit#942, the agent's reading, not the Council's words. Follows resolve R8 and R246, commits 3ccdc79e3 and 53bad4115: a list in a plugin's file or a default only brings its files in, and such a file applies once. Options: keep each section at its own place in every list, or only in the list that builds the stack. Only there: R246 is accepted, and it puts a file only brought in at one place. The plugin left out is now told by its file of the name, as K35 of the parent says.

Ready round 1 of the current count, commit ed2ff9f86: F1, a whole file and a section of it in a plugin's own list, `[base#A, base]`, had two answers. The agent's reading, not the Council's words. Options: the repeat is settled within its own list first, or resolve R246 joins both items. The first: R270 holds for any list and has the first place count, and R246 joins what different files, and different sections in one list, ask for. So that list asks for A only, with a warning, and all of base applies when another plugin takes it whole. Neither the words quoted for R270 nor those for R246 speak of this case, and none contradict it.

## R270

Council 2026-12-27, on two sections of one file in the list: "Technically, yes, but I have not considered it. But I don't see why not either." Then, to the recommendations that a repeat is the same item twice or a whole file plus a section of it, and that `load` warns and goes on while `instruction check` fails: "I agree to your recommendation, and I think that also matches the existing behavior of the customization system." The recommendation on the second: `load` should "warn and continue, while `instruction check` fails", as "The agent still gets its guide, with the file's first place in the list counting, and the check still catches the mistake." Council 2026-12-28, to the question "The old `extends:` form can take a whole file and give one of its sections its own operation. Should the new list be able to do that too?", with the recommendation to accept the gap, as "the case is rare, the repeat rule stays simple, and the old form still covers it": "agree". R287, decided on "should support the same capability", stands but for this case.

## R271

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fail the load, or skip the item. Skipped, as a step that is not installed is (resolve R55). A guide loaded by name has no folder a path could start from.

Ready round 1, commit c66ee07e6: C7 with resolve R55; C6, C5: an address with no section, and which form counts.

## R272

cyber-agentkit#942, the design comment: "The old `extends:` line keeps working. A file that has both uses the AIL list, with a warning."

## R273

cyber-agentkit#942, the design comment: "`reference load` warns when the author's text no longer matches."

## R274

Council 2026-12-27, to the question whether `reference check` fails or only warns when the author's text no longer matches `over`, with the proposal that it warns and does not fail: "q10 agree".

## R275

cyber-agentkit#942, the design comment: "For an override written by hand without it, `reference check` warns, does not fail, and gives the value to add." and "If the author later uses the same id, the override replaces the author's rule. `load` cannot tell, but `reference check` then warns, because the override has no `over`." Ready round 1, commit c66ee07e6: Oracle: a removal is not in the quoted words, so it moved to an assumed criterion.

## R276

cyber-agentkit#942, the design comment: "`reference customize` writes it." Ready round 1, commit c66ee07e6: Oracle: as R275.

## R277

cyber-agentkit#942, the design comment: "They stay two keys: `seal` is about my own words, and `over` is about the words I replaced. A statement can have both." Ready round 1, commit c66ee07e6: V7: named the keys and repeated K54 and D17; the meaning is the same.

## R278

cyber-agentkit#942, the agent's reading, not the Council's words. Options: compare with the text just below, or with the author's own words. The author's own words: otherwise a user's private override would make the repository's one warn, on that user's machine only.

Ready round 1, commit c66ee07e6: C7 with K51: which text counts when several files are below.

Ready round 6, commit 8f10731b: M1, with R257: that an ID is missing is for R257 to say.

## R279

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fail the check, as for an unknown ID without `over`, or treat it as a changed text. As a changed text: the record shows the ID was once there, so the author renamed or dropped it, which is the case the comment gives `over` for. A plugin's update alone should not fail a repository's check (interfaces UC6.8).

Ready round 1, commit c66ee07e6: C6: the extension it decides.

## R280

cyber-agentkit#942, the agent's reading, not the Council's words. Options: give it for every override, or only for a file the reader can edit. Only for those: a customizer cannot edit an installed plugin's file or an admin's.

Adds R296.

Follows the removal of R296.

Ready round 5, commit 25d77383: F5: as R281 and R298 have it; the author can add the value there.

## R281

cyber-agentkit#942, the agent's reading, not the Council's words. Options: pass them on, or fail. Fail: each is a mistake in the override itself, which interfaces UC6.8 has the check fail on.

Ready round 1, commit c66ee07e6: C7 with interfaces UC6.8: a plugin update alone could fail the check of a repository.

Council 2026-12-27 on project sections (R265); R259 warns there too, and interfaces R118 never fails a name for it. R270 no longer needs its own word: a repeat is the override's own mistake, so the check fails on it as `instruction check` does.

cyber-agentkit#942, the agent's reading, not the Council's words. Ready round 2, commit 6ab3a0bf: C7: a mistake in an installed plugin's override both failed and never failed. Options: fail for every file, or only for those the reader can edit. Those the reader can edit, as R280 has it. A plugin's author still gets the failure: `reference check --plugin <folder>` already checks a source folder apart from installed plugins.

Ready round 3, commit 4761e23c: Oracle R265: until the Council answers Q21 and Q22, this statement does not reach a citation of a removed statement.

Follows the Council's answers of 2026-12-28 on R265, and R298.

## R282

cyber-agentkit#942, the agent's reading, not the Council's words. Options: leave seals as written, drop them, or renew them for a rewritten citation. Renewed, as `instruction rename` does (rename R11, R12): the words changed only because the tool rewrote them. The comment names the gap: "The seal of a whole section can look broken in the merged guide, when its unlabelled text cites a file below."

## R283

cyber-agentkit#942, the issue: "See which file each statement came from in `reference load --trace`." The design comment lists it under "Left for the build": "`reference load --trace` does not yet say which file each statement came from."

## R284

cyber-agentkit#942, the agent's reading, not the Council's words. Options: show only what is left, or what was removed too. Both: a person who misses a rule asks the same question as one who meets a changed one.

## R285

cyber-agentkit#942, the agent's reading, not the Council's words. Options: always write the list, or only where a file is opted in. Only there: opting in a new file over a guide that has not would opt in the whole merged guide (annotations R221), and a list cannot hold an operation (N31). The comment lists this under "Left for the build": "`reference customize --extends` still writes the old line."

Ready round 1, commit c66ee07e6: C6: both forms could be left, and the old list would still count.

Follows R287: a pick with a merge operation no longer needs the front matter form.

Ready round 2, commit 6ab3a0bf: C5: mode was a second word for merge operation, and did not say whether it included `no-base`.

Follows R288 as cut after Ready round 1 of the current count, commit ed2ff9f86. The agent's reading, not the Council's words. Picks can come from a file that holds a whole front matter `extends`, so one can give a step's own list, or a whole file with another operation for one section. Options: write the nearest list, refuse, or write the front matter form. The front matter form: the customizer gets the guide they picked, and the older line keeps working (R272).

Ready round 2 of the current count, commit 78e52dc55: C6: picks that fit neither form had no stated outcome. The agent's reading, not the Council's words. Options: say what becomes of each such pick, or say what picks are. What picks are: a run of today's `reference customize` writes such picks as given, and it and `reference load` answer that the name is `ambiguous`, as resolve R54 says, so the front matter form already has an answer for each step. No new behavior.

## R286

cyber-agentkit#942, the agent's reading after Ready round 1 (commit c66ee07e6), not the Council's words. Options: record a removal too, or only a replacement. A removal too: the author can give the removed ID to another rule just as well. A statement lost with its section was never named by the override, and R253 already warns.

## UC38.5

cyber-agentkit#942, the agent's reading after Ready round 1 (commit c66ee07e6), not the Council's words. Options: leave it to UC38, or name it. Named: R260 decides a path that does not reach the goal.

## UC41.2

cyber-agentkit#942, the agent's reading after Ready round 1 (commit c66ee07e6), not the Council's words. Options: leave it to UC41, or name it. Named: R279 decides a path of its own.

Ready round 6, commit 8f10731b: M2, with UC41.1.

## R287

Council 2026-12-27, to the question whether the new list should let a mode be set for each file: "q16: yes. We are switching over the syntax and should support the same capability." The three are what a front matter step can say today, and the default is the one it has today; N31, which left the operation out, was removed.

## R288

cyber-agentkit#942, the agent's reading after the Council's answers of 2026-12-27, not the Council's words. Options: give a step's own list a form, or say it with the order of the list. The order: a throwaway run of the stack builder compared eight cases. Five gave the same stack at once, and one gave it after naming the shared file before the earlier item. With the item's plugin missing, the step skips its files and the list keeps them. Where one of the files itself builds on the item, the step is a cycle and the list resolves.

Follows resolve R246: a file the list names applies only as named.

cyber-agentkit#942, the agent's reading, not the Council's words. Follows resolve R8, R246, and R247, commits 3ccdc79e3 and 53bad4115: naming a file makes it listed, so what others take of it no longer counts. Two cases showed the old text wrong. In `[{house: {extends: [{base: {sections: [A]}}]}}, corp]`, where corp extends base, base applies whole, and the list `base#A`, `house` with `no-base`, `corp` gave only A; the list is now `base`, `house` with `no-base`, `corp`. In `[{house: {extends: [{base: {extends: [core]}}]}}, base]`, base would have been listed twice; the list is now `house` with `no-base`, `base`, and core stays out as resolve R247 says. Options: claim the same guide always, or say when it is. Say when: a whole file with one section under another operation is a repeat in a list, and a file named earlier can move below another file its item builds on.

Ready round 1 of the current count, commit ed2ff9f86: F2, F3, and F4. The agent's reading, not the Council's words. Options: go on completing a recipe that gives the step's guide, or say only what to write. Only what to write: each fix of the recipe opened another gap, and nothing needs the two guides to be the same. A pick of `reference customize` that gives such a list keeps the front matter form (R285), and the older line keeps working (R272).

## R289

Council 2026-12-28, on a key for each mode: "That syntax basically create additional keys as in imports. If we structure it that way, we will not able to do more customization, or we cannot tell which comes first. We lost the order of the extensing process." Then, to the proposal of a call in the form of the Council's own language just-func, `ail.extends: [base, [combine, house], [replace, team#checklist]]`, with these functions, several targets, and nesting: "yes".

## R290

R270 says a repeat is the same item twice, or a whole file and a section of it. The target is what names the file; a call only says how it applies.

Ready round 2, commit 6ab3a0bf: C5 with R270: the first place counts, so what stands at that place does.

## R291

cyber-agentkit#942, the agent's reading after the Council's answer of 2026-12-28, not the Council's words. Options: let the inner operation count, the outer one, or neither. The outer one: a call acts on what the call inside it gives, so the outer has the last word, as the last one wins in the list (R267).

## R292

cyber-agentkit#942, the agent's reading after the Council's answer of 2026-12-28, not the Council's words. Options: skip the whole call, or keep its targets. Keep them: the author chose the files, and a fault never stops a load today. A guide that drops a chosen file is further from what the author meant than one that applies it in the default way.

## R293

cyber-agentkit#942, the agent's reading, not the Council's words. Ready round 2, commit 6ab3a0bf: C7 K52 with R268. Options: bring in the other files whole, only their section of that name, or not at all. Whole: a run of today's loader, with a step that takes one section of a plugin built on another, gave the other plugin's sections too, and the Council wants the same capability (R287).

Ready round 3, commit 4761e23c: C7 with R268, R269, and resolve R8. Options: apply the whole file, or only the section the list takes. Only the section: today's loader gives that, by a run of it, and the list is the choice. It warns, since the item that builds on the file may count on the rest.

Ready round 4, commit 422a7525: C6 F1: how much of a file that two items bring in applies was not said; resolve R246 says it, for the front matter form too.

Ready round 5, commit 25d77383: F1: resolve R246 now says it for both forms.

Ready round 6, commit 8f10731b: B1.

## R294

cyber-agentkit#942, the agent's reading, not the Council's words. Ready round 2, commit 6ab3a0bf: C5 R287 with resolve R42. Options: the item's operation wins over the author's marker, or the marker wins. Both as a front matter step does today, by a run of the loader: the operation of a `sections` entry wins, the operation of the step does not.

By a run of the loader: a step that takes one section of a file with `merge: replace` of its own left only that section.

## R295

cyber-agentkit#942, the agent's reading, not the Council's words. Ready round 2, commit 6ab3a0bf: C7 R246 with UC38.4 and R259. Options: merge by statement, or override each section whole. By statement: a managed rule that changes one statement would otherwise drop the folder's others. No warning: the managed file is written over the main document, and most project sections hold none of its IDs.

## R297

cyber-agentkit#942, the agent's reading, not the Council's words. Ready round 2, commit 6ab3a0bf: C6 R247, R258, R260: three places were not said. Each follows a neighbour: R247 (last), R260 (a nested statement goes with its parent), and R258 (each of two).

Ready round 5, commit 25d77383: F2, with R247 and R246: a new statement written inside a replacement had two places.

## R298

cyber-agentkit#942, the agent's reading after the Council's answers of 2026-12-28, not the Council's words. Options: warn, or fail. Fail: the Council's reason for a warning is that an installed plugin is an external system, and here no file is external to the one who runs the check.

A managed file is as external to the reader as an installed plugin (R265), so what it removes only warns.

## N32

Ready round 4, commit 422a7525: C6 F4. Council 2026-12-28, to the proposal to drop the renamed-heading warning (R296), since `reference check` already warns about a missing `over` while the override still matches, with the cost that someone who ignored that warning may get both versions of a rule after the author renames the heading: "f2..f5 ok. play out f1 with some examples". Ready round 5, commit 25d77383: F4: a `remove` that finds nothing warns (R257), so the gap is that of a replacement.

## R299

Ready round 4, commit 422a7525: C7 F5. Council 2026-12-28, to the proposal that such a file still comes in, with a warning about the missing section: "f2..f5 ok. play out f1 with some examples".
