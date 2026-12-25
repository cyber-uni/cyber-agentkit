# Create a skill

Build a new skill for a job the author describes, one core aspect at a time, then check and test it. Do the work
through to `test` without stopping at each aspect: stop only as [test](test.md) says, for a decision only the
author can make (such as Intent's job read two ways), and for a `test` over the test budget. Where an aspect's Draft says to show or propose a draft to the
author, that applies at `ask`; at `apply` or `apply-safe`, the report shows it instead.

## 1. Place it

1. Settle the autonomy level as [test](test.md) says.
2. Put the skill where the author said: the repository's skills folder, a plugin's `skills/`, or the user's own skills
   folder. When they said nowhere, use the repository's skills folder (`.agents/skills/` when the repository has one),
   or the user's own skills folder when the request is outside a repository.
3. Name it in lowercase words joined by `-`, naming the job.
4. If `<place>/<name>/SKILL.md` already exists, stop, change nothing, and point to `check`, `fix`, and `enhance`.

## 2. Walk the core aspects

Load the aspects as `SKILL.md` says. For each of Intent, Research, Criteria, Shape, and Trigger, in that order:

1. Draft the aspect as its Draft says, from the description and the aspects written before it. Intent's Draft: write
   the paragraph in four sentences or fewer, and ask the author when the job could be read two ways, and when the
   result is not named. Research's Draft
   researches the drafted Intent, and may change it: redraft the Intent from its recommendation before Criteria, and
   when Research stops to ask whether to adopt or extend an existing skill, write no `SKILL.md` before the answer.
   On adopt, create nothing: `vet` the skill and report it.
2. At `apply` or `apply-safe`, write it and go on to the next aspect; the report lists each
   draft. At `ask`, or when the author asked to approve each part, show the draft and ask the author to approve it,
   and write nothing before they do.
3. Write the part into `<place>/<name>/`. A skill stopped partway keeps every written part on disk.

When the author rejects a draft, redraft that aspect, and reopen every aspect after it that was already written.

## 3. Build the skill

Load [isolation](isolation.md) and write the steps as it says, so the parts stay isolated. Write the Intent as the opening of `README.md`, and Research's `## Research` section after it. Write the Criteria as `## Done when`, the last
section of `SKILL.md`; every skill has one, even a skill only another skill loads. Write the steps of `SKILL.md` before
it: the instructions an agent follows to do the job and meet each criterion. Follow the Shape.

When the job has more than one part that runs on its own (commands, modes, or steps), give each part its own
instructions file, `references/<part>.md`, and its outcome cases an eval folder of the same name, `evals/<part>/`, so
a change to one part re-runs only its cases. A job of one part stays in `SKILL.md`, its cases in the root scope. A
router table is one shape of a split, not the only one: a single job split into steps is another.

## 4. Verify

1. Draft the Verification aspect as its Draft says, from the written Criteria and the Trigger's near misses, and
   write it as in step 2. Give every case an `id`. When the Shape split the job into parts, write each part's outcome
   cases in its eval folder (`skill case add ... --scope <part>`), and the cases of `SKILL.md`'s own steps in the root
   scope.
2. When the skill ships code, build it: load `skill.build` with the `reference` skill of `cyber-agentkit` and follow
   it.
3. Run `skill structure` as [isolation](isolation.md) says and report its `summary`. When the skill scores badly,
   restructure it as [isolation](isolation.md)'s Write says and measure again, before `test` records its evals; the
   score never blocks the run.
4. Run [check](check.md) on the skill, deciding every `read` check yourself, without stopping to ask. When it finds
   a failure, repair it as [fix](fix.md) does at `create`'s level, and run `check` again.
5. Estimate `test` against the test budget as [test](test.md) says. Within it, carry on into [test](test.md)
   without asking. Over it, stop as Autonomy's Stops says, with the skill kept on disk; when the answer declines the
   runs, report `test` as not run.
6. When `test` stops at a failure, follow [fix](fix.md) for it at `create`'s level, then run `test` again for the cases
   not reached, within the budget. When a failure stays, or `check` still fails, leave the skill in place, run no case
   not reached, report each failing check or criterion and the cases not reached, and offer `fix`.

## Report

The autonomy line, the skill's path, each aspect as written, Research's size (full, quick, or skip) and recommendation, each decision made on the author's behalf, the `check`
result, the two `summary` lines of `skill structure`, the `Test budget:` line, and the `test` result per criterion, or that `test` was not run and why.
