# Explain what an instruction file depends on

Show what the sections of an opted-in instruction file depend on, and what an edit to one would make stale. It reads the
file and changes none. It compares nothing with recorded results and shows no criteria.

1. Take the file the author names, and the section or the eval case when they name one. When they name no file, ask
   which file.
2. Run `explain <file>`, adding `--section <address>` for one section (an address as `find` takes it), or
   `--case <name>` for an eval case of the skill the file belongs to. With both, it also says whether the section is
   in the case's closure. Add `--format json` only when the author wants the file's model beside the facts.
3. Report the output as it prints. For each section, and the file's root:
   - what it reads directly, each edge that does not resolve shown with its reason;
   - what it reaches through other sections and files;
   - the sections that depend on it;
   - what a change to it would make stale: the sections whose reach includes it and, in a skill, the eval scopes and
     cases that read it. For the file's root, "by part of the file root" lists each part with the scopes that read it,
     so a `description` edit shows `description: trigger`. A section or root with nothing to show is printed as
     "no edge, and nothing depends on it" only when a change to it would make nothing stale.
   - A line beginning "may list more" means the list cannot be exact: pass it on, and do not read the list as the
     precise set.
   - A file in a case's files folder, or a case's setup script or stub, lists that case as stale because the file
     is part of the case's own definition, not something its scope reads.
4. For `--case`, report every input the case's scope reads, each named as `skill test` names it, then the case's own
   definition (its entry, its rubrics, and its files folder, setup script, or stubs), and each edge that did not
   resolve. An input marked `[whole]` is read whole, so any edit to it stales the case. One marked `[root only]` is read
   outside its sections with an id, so an edit to one of its sections does not. To answer why an edit made a case
   stale, say which holds: the edited section or file is among the scope's inputs, or it is part of the case's own
   definition. With `--section`, also say whether that section is in the closure.
5. When the command fails, tell the failures apart, each with its own code: the file does not opt in, so it has no
   sections to explain (`not-opted-in`); the file cannot be read (`file-unreadable`); no section matches the address
   (`section-not-found`); the address matches more than one section (`section-ambiguous`, so list each full id path it
   prints and ask which); the skill has no such case (`unknown-case`, so name the cases it prints); or the file belongs
   to no skill, so `--case` has nothing to read (`no-skill`). Print no report for a failure.
6. Offer to change a section only when the author asks. Changing one edits the file, which is the author's decision.
