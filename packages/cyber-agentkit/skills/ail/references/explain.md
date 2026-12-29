# Explain what an instruction file depends on

Show what the sections of an opted-in instruction file depend on, and what an edit to one would make stale. It reads the
file and changes none. It compares nothing with recorded results and shows no criteria.

1. Take the file the author names, and the section or the eval case when they name one. When they name no file, ask
   which file.
2. Run `explain <file> --format text`, adding `--section <address>` for one section (an address as `find` takes it),
   or `--case <name>` for an eval case of the skill the file belongs to. With both, it also says whether the section is
   in the case's closure. Use `--format json` only when the author wants the file's model as data.
3. Report the output as it prints. For each section, and the file's root:
   - what it reads directly, each edge that does not resolve shown with its reason, and one written with a short key
     shown as written, then the target the key stands for in parentheses;
   - what it reaches through other sections and files;
   - the sections that depend on it;
   - what a change to it would make stale: the sections whose reach includes it and, in a skill, the eval scopes and
     cases that read it. The note near the top says these lists are for an edit that adds, removes, or changes no id, edge, link,
     router row, or heading; an edit that does any of those is outside them, so say the lists do not cover it. For the
     file's root, "by part of the file root" lists each part with the scopes that read it, so a `description` edit
     shows `description: trigger`; a section can show "by part of the section" the same way. "no edge, and nothing
     depends on it" is printed only when a change would make nothing stale.
   - A line with "may list more" means the list is not exact: pass it on, and do not read it as the precise set.
   - A case line "the rubrics it tests follow the skill's criteria list, which this text holds" means the case names no
     criteria of its own, so it reads the skill's criteria list. Such a case goes stale only when an edit to that list
     adds, removes, or renames a criterion id (the "may list more" line says an edit that keeps every id stales none of
     them), not for any other edit to the text.
   - "Cases of the skill <outer>, which holds this one" lists cases of a skill that holds this file as a fixture;
     "not listed" names what the command does not search, such as the trigger scopes of other skills. Pass both on.
   - For a file in no skill, the note says skills that load it by a reference name, and skills whose cases hold it in
     their own files, are not searched, and each section says "not searched". Say the list is empty because those
     skills were not searched, not because nothing depends on the file.
   - A file inside a skill's eval fixture also belongs to the skill that holds it. With `--case`, when the file's own
     skill has no such case, the answer is for the holding skill, named in "the skill <outer>, which holds it"; when
     both have a case of that name, the output says which skill it answers for.
   - The command reads the file it is given, not a reference composed from several tiers. For a reference file with
     front matter, the instruction language is opted in under `metadata` (`ail`), and the HTML comment
     no longer counts; front matter that holds only reference record keys (`notice`, `merge`, `extends`, and the like)
     counts as none, so the comment still opts in. A line "read by no scope: <keys> in the front matter" names front
     matter keys no scope reads.
   - "declarations of short keys", on the file's root, lists each target the file gives a short key, with the scopes whose
     dependencies use the key. "read by no scope" there means no dependency uses it, so a change to it stales no case.
   - A file in a case's files folder, or a case's setup script or stub, lists that case as stale because the file
     is part of the case's own definition, not something its scope reads.
4. For `--case`, report every input the case's scope reads, each named as `skill test` names it, then the case's own
   definition (its entry, its rubrics, and its files folder, setup script, or stubs), and each edge that did not
   resolve. An unmarked input is a part (a section, the front matter, the root text, or settings): an edit to that part
   stales the case. `[whole]` is a file read whole: any edit to it stales the case. `[root only]` is an opted-in file
   read outside its units (sections with a bold ID, a plugin's claim, or a `depends` naming them): an edit to a unit
   stales the case only when that
   section is listed as an input of its own. To answer why an edit made a case stale, say which holds: the edited
   section or file is among the scope's inputs, or it is part of the case's own definition. The front matter shows as
   an input named "front matter". With `--section`, say whether it is "in the closure"; when it is "not in the
   closure", say the edit to that section is not what staled the case and point to `skill check`, which names the
   input that did change. The line can continue after "not in the closure" with "it holds the skill's criteria list,
   which the case's rubrics follow": then the section can still be the cause, because a criterion id changed there
   stales a case that follows the list. Say so, and do not rule the section out.
5. When the command fails, tell the failures apart, each with its own code: the file does not opt in, so it has no
   sections to explain (`not-opted-in`); the file cannot be read (`file-unreadable`); no section matches the address
   (`section-not-found`); the address matches more than one section (`section-ambiguous`, so list each full id path it
   prints and ask which); the skill has no such case (`unknown-case`, so name the cases it prints); the skill has no
   eval cases (`no-cases`); the skill's evals cannot be read (`evals-invalid`, so give the reason it prints and point
   to `skill check`); or the file belongs to no skill, so `--case` has nothing to read (`no-skill`). Print no report
   for a failure.
6. Offer to change a section only when the author asks. Changing one edits the file, which is the author's decision.
