# Changes

The record of the statements of `spec.md`.

## K50

cyber-agentkit#942, the agent's reading, not the Council's words. Options: a list item only, or a paragraph too. Both, since the issue says "AIL already gives a list item or a paragraph an id through its bold label".

## K51

cyber-agentkit#942, the agent's reading, not the Council's words. Options: only a customizer's file, or every contribution that applies over another. Every one, since composition works the same for each (K23) and the comment names a plugin and a repository only as its example.

## K52

cyber-agentkit#942, the design comment: "It is an ordered list for the whole file, lowest first"; "An item is a short name from `imports`, or a full `ref:<plugin>/<name>`. `ref:default/<name>` is the skill's own default. `house#checklist` takes only that section."

## K53

cyber-agentkit#942, the design comment: "`remove: #R2` under the heading, or `remove: #{R2, R4}`."

## K54

cyber-agentkit#942, the design comment: "an override can record which text it was written over" and "`over` holds the value that `seal` would have for the author's statement."

## N29

cyber-agentkit#942, the design comment: "**Q5.** Left out. It is separate from merging statements."

## N30

cyber-agentkit#942, the design comment: "If the author later uses the same id, the override replaces the author's rule. `load` cannot tell, but `reference check` then warns, because the override has no `over`."

## N31

cyber-agentkit#942, the agent's reading, not the Council's words. Options: give an item an operation, or leave that to the older line. Left out: the comment gives an item no such part, and says "The old `extends:` line keeps working".

## UC38

cyber-agentkit#942, the agent's reading, not the Council's words. Options: one use case for replace, add, and remove, or three. One: the person has one goal, a guide that differs in a few rules. The issue lists "Replace one statement and keep the others in its section", "Add a statement to a section without copying the section", and "Remove one statement".

## UC39

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fold it into UC38, or keep it apart. Apart: a file can cite a rule without changing any, as the comment says: "a file can cite `base#R1` without choosing any plugin."

## UC40

cyber-agentkit#942, the agent's reading, not the Council's words. Options: extend resolve's UC7, or state the list here. Here: this list is one part of one file being laid over another, and UC7 stays true of the older line.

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

## UC38.4

cyber-agentkit#942, the agent's reading, not the Council's words. Options: ignore the marker in an opted-in file, or honor it. The comment: "`<!-- merge: replace -->` keeps the old result."

## UC39.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse, or answer with a warning. The comment: "A citation of a removed statement warns when the guide loads". Replaced the line of UC39: "- Extensions (assumed) extensions: none, listed below".

## UC40.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: refuse, or answer with a warning. The parent says a fault never stops a load. Replaced the line of UC40: "- Extensions (assumed) extensions: none, listed below".

## UC41.1

cyber-agentkit#942, the agent's reading, not the Council's words. Options: warn at load too, or only in the check. The comment puts it on the check: "For an override written by hand without it, `reference check` warns, does not fail, and gives the value to add." Replaced the line of UC41: "- Extensions (assumed) extensions: none, listed below".

## R246

cyber-agentkit#942, the design comment: "It is the default when both files opt in and the author's section has labelled statements." The issue: "match statements by id", and "When the plugin later improves R1, the repository gets the new text."

## R247

cyber-agentkit#942, the design comment: "An added statement goes after the last one in the section."

## R248

cyber-agentkit#942, the design comment: "**Q3.** `remove: #R2` under the heading, or `remove: #{R2, R4}`", to the issue's "How is a statement removed".

## R249

cyber-agentkit#942, the design comment: "`<!-- merge: replace -->` keeps the old result."

## R250

cyber-agentkit#942, the design comment: "A file that has not opted in reads as it does today." The issue: "Keep today's result for a file that has not opted in to AIL."

## R251

cyber-agentkit#942, the design comment: "**Q2.** The author's unlabelled text stays."

## R252

cyber-agentkit#942, the design comment: "If the override mixes labelled statements with other text, the rules below are kept, the other text goes last, and the load warns."

## R253

cyber-agentkit#942, the design comment: "If it has no labelled statement, it replaces the section's text as today, and the load warns about each labelled statement lost."

## R254

cyber-agentkit#942, the agent's reading, not the Council's words. Options: match by the heading text only, by the anchor, or by the bold ID first. The bold ID first, because it is there so that a section survives a new heading; not the anchor, which would match headings that differ in text, such as `C` and `C++`. The experiment's cases for both pass.

## R255

cyber-agentkit#942, the agent's reading, not the Council's words. Options: keep what the override does not write again, or carry nothing over. Nothing: those keys speak of the author's words, which are gone, and a kept `seal` would be broken at once.

## R256

cyber-agentkit#942, the agent's reading, not the Council's words. Options: leave the keys in, or take them out. Out: they speak to the tool, as a merge marker does, and with the list kept an eval would count the author's text twice, once in the guide and once as a dependency.

## R257

cyber-agentkit#942, the agent's reading, not the Council's words. Options: say nothing, warn, or refuse. Warn: it is a typing mistake, or the author dropped the statement, and either way the override says something that no longer holds.

## R258

cyber-agentkit#942, the agent's reading, not the Council's words. Options: merge by ID under `combine` too, or leave it. Left: `combine` asks for both texts, and adding a statement needs no marker any more.

## R259

cyber-agentkit#942, the agent's reading, not the Council's words. Options: merge a project section by ID, or leave it. Left: a project section is not laid over the main document, it follows it, and its `extends` and `merge` are ignored with a warning today (resolve R110).

## R260

cyber-agentkit#942, the agent's reading, not the Council's words. Options: keep the nested one, or let it go with a warning. It goes: nothing says where it would stand without the statement that holds it. The warning keeps the loss from being silent, as in R253.

## R261

cyber-agentkit#942, the agent's reading, not the Council's words. Options: judge the opt-in by the lowest file, by every file, or by the file the text came from. By the file the text came from: whether a bold label is an ID depends on who wrote it. The layer order is K23's.

## R262

cyber-agentkit#942, the design comment: "Citing a rule needs only `imports`, so a file can cite `base#R1` without choosing any plugin."

## R263

cyber-agentkit#942, the design comment: the example, where the repository writes "Post the report of [base#R1]." and the agent reads "Post the report of [#R1]."

## R264

cyber-agentkit#942, the agent's reading, not the Council's words. Options: rewrite only mentions, or every address on such a file. Every address: a `depends` left on `base#R1` would name nothing in the guide, and an eval would lose the dependency. The experiment's cases for two files below pass.

Reworded, same meaning.

## R265

cyber-agentkit#942, the design comment: "A citation of a removed statement warns when the guide loads, and fails `reference check`."

## R266

cyber-agentkit#942, the agent's reading, not the Council's words. Options: treat only a removal, or every citation left without a target. Every one: the reader of the guide meets the same dead end. It names the file, since several can cite the statement.

## R267

cyber-agentkit#942, the design comment: "It is an ordered list for the whole file, lowest first: `ail.extends: "base, house"`. The last one wins."

## R268

cyber-agentkit#942, the design comment: "The list is the choice: a plugin it leaves out does not apply."

## R269

cyber-agentkit#942, the agent's reading, not the Council's words. Options: give the list rules of its own, or those of `extends`. Those of `extends`: it is the same choice written in the language, and a second set of rules would make a guide depend on which form a file uses.

## R270

cyber-agentkit#942, the agent's reading, not the Council's words. Options: make the name `ambiguous`, as a repeat in the front matter `extends` does (resolve R54), or answer with a warning. A warning: `instruction check` already fails the file ([instruction-check](../../instruction-check/README.md)), and the agent should not lose its guide for it.

## R271

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fail the load, or skip the item. Skipped, as a step that is not installed is (resolve R55). A guide loaded by name has no folder a path could start from.

## R272

cyber-agentkit#942, the design comment: "The old `extends:` line keeps working. A file that has both uses the AIL list, with a warning."

## R273

cyber-agentkit#942, the design comment: "`reference load` warns when the author's text no longer matches."

## R274

Council 2026-12-27, to the question whether `reference check` fails or only warns when the author's text no longer matches `over`, with the proposal that it warns and does not fail: "q10 agree".

## R275

cyber-agentkit#942, the design comment: "For an override written by hand without it, `reference check` warns, does not fail, and gives the value to add." and "If the author later uses the same id, the override replaces the author's rule. `load` cannot tell, but `reference check` then warns, because the override has no `over`."

## R276

cyber-agentkit#942, the design comment: "`reference customize` writes it."

## R277

cyber-agentkit#942, the design comment: "They stay two keys: `seal` is about my own words, and `over` is about the words I replaced. A statement can have both."

## R278

cyber-agentkit#942, the agent's reading, not the Council's words. Options: compare with the text just below, or with the author's own words. The author's own words: otherwise a user's private override would make the repository's one warn, on that user's machine only.

## R279

cyber-agentkit#942, the agent's reading, not the Council's words. Options: fail the check, as for an unknown ID without `over`, or treat it as a changed text. As a changed text: the record shows the ID was once there, so the author renamed or dropped it, which is the case the comment gives `over` for. A plugin's update alone should not fail a repository's check (interfaces UC6.8).

## R280

cyber-agentkit#942, the agent's reading, not the Council's words. Options: give it for every override, or only for a file the reader can edit. Only for those: a customizer cannot edit an installed plugin's file or an admin's.

## R281

cyber-agentkit#942, the agent's reading, not the Council's words. Options: pass them on, or fail. Fail: each is a mistake in the override itself, which interfaces UC6.8 has the check fail on.

## R282

cyber-agentkit#942, the agent's reading, not the Council's words. Options: leave seals as written, drop them, or renew them for a rewritten citation. Renewed, as `instruction rename` does (rename R11, R12): the words changed only because the tool rewrote them. The comment names the gap: "The seal of a whole section can look broken in the merged guide, when its unlabelled text cites a file below."

## R283

cyber-agentkit#942, the issue: "See which file each statement came from in `reference load --trace`." The design comment lists it under "Left for the build": "`reference load --trace` does not yet say which file each statement came from."

## R284

cyber-agentkit#942, the agent's reading, not the Council's words. Options: show only what is left, or what was removed too. Both: a person who misses a rule asks the same question as one who meets a changed one.

## R285

cyber-agentkit#942, the agent's reading, not the Council's words. Options: always write the list, or only where a file is opted in. Only there: opting in a new file over a guide that has not would opt in the whole merged guide (annotations R221), and a list cannot hold an operation (N31). The comment lists this under "Left for the build": "`reference customize --extends` still writes the old line."
