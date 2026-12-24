# Fix a skill

Repair what `check` or `test` found, and nothing else.

## 1. Settle the autonomy level

Settle it as [test](test.md) says, before anything else. Write the `Autonomy:` line now, and again as the first
line of the reply that ends the run, even when an earlier message stated it; a run that stops before any repair, or
finds nothing to repair, still opens with it.

## 2. Get the failures

1. Use the latest `check` or `test` result in this session, or the saved `test` result (the last one `test` saved,
   not the expected result). With neither, run [check](check.md).
2. A `check` result, whether this run made it or it was already there, lists `read` checks as not checked: the
   command does not decide them. Before you edit any file, decide each one as [check](check.md)'s step 3 says, and
   write one line per ID: `<ID>: pass`, `<ID>: skipped`, or `<ID>: fail` with the part that breaks it. Leave out none.
   This session has not edited the skill yet, so [check](check.md)'s hand-off to a fresh subagent does not apply.
3. The failures are every `script` and `read` check that failed. A repair made before step 2 leaves the `read` failures
   unfound.

Each `baselinePasses` entry of a `test` result is a
warning to repair too, as Verification's Fix says: a harder case, or a guard on the author's word. Run [test](test.md) only when the author asks, within the test budget as [test](test.md) says. With no failures, say there is nothing to fix and change nothing.

A failure from a `test` result, a failing outcome or trigger case, needs a verdict before any repair: when this session
holds none for it, follow [triage](triage.md) for that case first, and take its verdict as the next step says.
`skill is wrong` goes on to step 3 as `fix` does. `case is wrong` and `both` stop there for that case: hand the case side
to the author, as `triage` says, and repair nothing for the case. `not a verdict` repairs nothing and says why. A
failure from `check`, and a `baselinePasses` warning, need no verdict.

A criterion or trigger case marked known to fail ([fails](fails.md)) is a failure to repair when the author names it
as the target. Once `test` reports it `fixed?`, offer to clear the mark, and clear it only on yes; never clear one
that still fails, and never add one to make `test` pass.

## 3. Repair each one

1. If the skill came from an installed plugin, say before the first edit that a plugin update will overwrite it.
2. For each failure, apply its aspect's Fix: for Shape and Trigger, the one under
   [Core aspect fixes](#core-aspect-fixes); for Intent, its Fix in `SKILL.md`; for any other aspect, the Fix in its
   reference. Change only the part the
   failure named.
3. A repair that needs the author's decision, such as a new Intent, stops the run as Autonomy says. Rewriting a
   `## Done when` criterion that a check names as vague or unverifiable (such as CRI-3 or CRI-4) so that it states the
   same outcome in a form a script or a judge can decide is not such a decision: apply it, and never leave the criterion
   as written or ask the author to choose its wording.
4. At `apply-safe`, keep a repair only when the failed check now passes and no other check
   fails; ask about the rest.
5. When a repair makes another check fail, undo it, and report both with the options: keep it, leave it undone, or
   try another repair.

### Core aspect fixes

The Fix for Shape and Trigger, the core aspects `SKILL.md` writes out. "Draft" names that aspect's Draft: Shape's in
`SKILL.md`, and Trigger's in [trigger-draft.md](trigger-draft.md).

**Shape.** Move the text or the step as Draft says, and update the links. For SHP-3, move the step into a script,
and in the same change write the script's unit tests as SHP-24 asks: one test or more per rule the step applied. Then
name the candidates to retire or narrow as [step 4](#4-name-the-candidates-to-retire-or-narrow) says. For SHP-24, write the missing tests. For SHP-26, link the file from the step that needs it; when no step needs it, ask the author whether to delete it. For SHP-1, offer the ways to trim in
[SHP-1: ways to trim](#shp-1-ways-to-trim). For SHP-5, propose the reference and the interface the skill should depend
on, and the author decides each move. Apply an approved one with the `reference` skill: Create the default, then Wire a
skill. For SHP-6, ship the default. For SHP-7 to SHP-11, move the file or folder the check names, and update what links
or names it. For the skill's own spec that SHP-11 names, instead remove the link and leave the file where it is, moving
any text a step needs at run time into the skill. For SHP-12, write the body as steps or sections. For SHP-13, make the
script print what the step needs,
and point the step at that. For SHP-14, add the flag. For SHP-15 and SHP-16, delete the text. For SHP-17, keep as the
default the option most runs need, and name the condition under which the step does otherwise. For SHP-18, move the
prose to stderr or behind `--verbose`. For SHP-19, make the step load the reference through the `reference` skill, and
keep the default only as the fallback; `fix` and `enhance` never replace a reference load with a direct read. For
SHP-20, declare the loads in the front matter as the `reference` skill's Wire a skill says: add each name the check
reports to the list, and take out a declared name the text no longer loads. For SHP-22, move the link, or the text that
names the reference section, out of the shared sections into the parts that use it, and keep it in each part that does;
leave it shared when every part truly needs it, and say so. Never drop a use to clear the warning. For SHP-25, move the
repeated passage into a reference both skills load (the `reference` skill composes it), and replace it in each skill with
the load.
For SHP-27, name the reference where the link was, say to load it with the `reference` skill, and describe the fallback without a link to each file, such as "the bundled defaults in `references/`".

**Trigger.** Rewrite the description as Draft says; for TRG-4, use the failed cases in the `test` result. For TRG-3, leave out
what the body already says of how the skill works, such as the files it reads and writes: name the result in the user's words, not the file it lands in, unless a user
would type that file name. For TRG-5 and
TRG-6, set the description to exactly `By name only` and move what it said to the body or `README.md`. For TRG-7, name
the job and the words users type for it. For TRG-8, change whichever of the description and the body is out of date.
For TRG-9, add an `argument-hint` that lists what the user types, such as `"<command> [skill]"`. For TRG-10, rewrite the
first sentence as Draft says.

### SHP-1: ways to trim

Before changing anything, estimate what each way to trim that applies saves, at four characters a token, naming the
sections it touches:

1. **Drop dead text**: text for a command, option, or case the skill no longer has.
2. **Move to a reference**: a section only one command or case reads moves to its own file under `references/`, and
   the body says when to load it. It saves the most when the skill serves several commands.
3. **Tighten the prose**: cut what SHP-15 names, repeats, and explanations of reasons, and shorten sentences without
   changing what the agent does. Never cut or weaken a `## Done when` criterion.
4. **Move checkable detail to a script**: a rule a script or test can decide moves there, and the prose keeps a
   one-line pointer to it.

At `ask`, offer each one that applies, lettered, each with its own estimate in tokens and, for a move, the file it
moves to, such as `references/<name>.md` (a file of this skill, not a reference the `reference` skill loads), and apply
only what the author picks. At `apply-safe` and
`apply`, apply them in that order until SHP-1 passes, keeping each only when `test` is no worse.

## 4. Name the candidates to retire or narrow

Only after a repair of SHP-3. Write the line now, before the check below: `Candidates to retire or narrow: <ids>`.
Go through every case in every `evals.yaml` of the skill (`evals/` and each `evals/<name>/`), one at a time:

1. Write the case's `id` and its `criteria`.
2. Read the case's `checks` and the criteria's `judge` rubrics. A case is a candidate when any of them, whatever its
   kind (`script`, `regex`, or `judge`), tests only what the script's rules now decide: what is kept, dropped,
   grouped, ordered, or how it is formatted.
3. Put each candidate's `id` on the line, with the criteria that test it, such as `two-prs (C2, C3)`. A case whose
   checks read the output the script now writes stays on the line: keeping it is the author's call.
4. Write `none` only when step 2 found no case at all.

Retire or narrow none on your own. The reply that ends the run repeats the line.

## 5. Check again

Run [check](check.md) again in full. Then pick the cases to test: the cases that failed, and the cases the repair
made stale, which `skill test <skill folder> --estimate --format json` lists in `selected.stale`. Name each with
`--case`, not every case. Estimate that run against the test budget as [test](test.md) says, and write the
`Test budget:` line. Within the budget, run [test](test.md) without asking, so the report holds the latest result.
Over it, stop as Stops says, keeping every repair. When the result names cases not reached, repair the failure that
stopped it before running them; when you cannot, stop and report it with those cases.

### A mixed pass rate

A case whose pass rate was mixed (above 0 and below 100%) is verified over at least 5 runs: at the
default 3, a repair that fixes a 67% rule and one that only looks like a 100% rule read alike. Run it with
`skill test <skill folder> --case <id> --runs 5`: `--runs` gives that test a run count for the cases named, without
changing `runs` in the scope's `evals.yaml`, and keeps the threshold's share of the runs. Say in the report how many
runs the verdict rests on, and when it is under 5, that the repair is not verified. For a skill from an installed plugin, offer to file an issue with the plugin's source,
and file none unless the author accepts.

## Report

Open with the `Autonomy:` line. After a repair of SHP-3, the next line is the `Candidates to retire or narrow:` line from
step 4, copied as written there. Then each failure `check` or `test` found: repaired, with the change, or not repaired, with the reason; each decision made on
the author's behalf. List the `read` checks you
decided, each ID with pass, fail, or skipped; a report that says a `read` check went undecided means step 2 is not
done: go back and decide it. End with the latest `check` result (each failing ID with its severity) and the `test` result per
criterion and per trigger case; when `test` did not run, give the `Test budget:` line as printed, and the reason it did not run. Show
both even when every check passed.
