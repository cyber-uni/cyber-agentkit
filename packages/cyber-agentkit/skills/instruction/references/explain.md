# Explain what an instruction file depends on

Show what the sections of an opted-in instruction file depend on, and what an edit to one would make stale. It reads the
file and changes none. It compares nothing with recorded results and shows no criteria.

1. Take the file the author names, and the section or the eval case when they name one. When they name no file, ask
   which file.
2. Run `explain <file> --format text`, adding `--section <address>` for one section (an address as `find` takes it),
   or `--case <name>` for an eval case of the skill the file belongs to. With both, it also says whether the section is
   in the case's closure. Use `--format json` only when the author wants the file's model as data.
3. Report the output as it prints. For each section, and the file's root:
   - what it reads directly, each edge that does not resolve shown with its reason;
   - what it reaches through other sections and files;
   - the sections that depend on it;
   - what a change to it would make stale: the sections whose reach includes it and, in a skill, the eval scopes and
     cases that read it. The note near the top says these lists are for an edit that keeps every id and edge. For the
     file's root, "by part of the file root" lists each part with the scopes that read it, so a `description` edit
     shows `description: trigger`; a section can show "by part of the section" the same way. "no edge, and nothing
     depends on it" is printed only when a change would make nothing stale.
   - A line with "may list more" means the list is not exact: pass it on, and do not read it as the precise set.
   - "Cases of the skill <outer>, which holds this one" lists cases of a skill that holds this file as a fixture;
     "not listed" names what the command does not search, such as the trigger scopes of other skills. Pass both on.
   - A file in a case's files folder, or a case's setup script or stub, lists that case as stale because the file
     is part of the case's own definition, not something its scope reads.
4. For `--case`, report every input the case's scope reads, each named as `skill test` names it, then the case's own
   definition (its entry, its rubrics, and its files folder, setup script, or stubs), and each edge that did not
   resolve. An unmarked input is a part (a section, the front matter, the root text, or settings): an edit to that part
   stales the case. `[whole]` is a file read whole: any edit to it stales the case. `[root only]` is an opted-in file
   read outside its sections with an id: an edit to one of its sections with an id stales the case only when that
   section is listed as an input of its own. To answer why an edit made a case stale, say which holds: the edited
   section or file is among the scope's inputs, or it is part of the case's own definition. With `--section`, say
   whether it is "in the closure"; when it is "not in the closure", say the edit is not what staled the case and point
   to `skill check`, which names the input that did change.
5. When the command fails, tell the failures apart, each with its own code: the file does not opt in, so it has no
   sections to explain (`not-opted-in`); the file cannot be read (`file-unreadable`); no section matches the address
   (`section-not-found`); the address matches more than one section (`section-ambiguous`, so list each full id path it
   prints and ask which); the skill has no such case (`unknown-case`, so name the cases it prints); the skill has no
   eval cases (`no-cases`); the skill's evals cannot be read (`evals-invalid`, so give the reason it prints and point
   to `skill check`); or the file belongs to no skill, so `--case` has nothing to read (`no-skill`). Print no report
   for a failure.
6. Offer to change a section only when the author asks. Changing one edits the file, which is the author's decision.
