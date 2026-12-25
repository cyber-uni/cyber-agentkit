# Update a skill

Change an existing skill for a reason the author or the work in hand names, such as a request, an issue, or a bug,
then prove the change with `check` and `test`. It is the path for work that edits a skill's `SKILL.md`, or a file under
its `references/`, `scripts/`, `assets/`, or `evals/`, or a reference the skill loads. A new skill goes through
[create](create.md); a repair of failures `check` or `test` already found goes through [fix](fix.md).

## 1. Start

1. Find the skill as [check](check.md) does.
2. Settle the autonomy level as [test](test.md) says. Write the `Autonomy:` line now, and again as the first line
   of the reply that ends the run, even when the run stops before any change.
3. If the skill came from an installed plugin, say before the first edit that a plugin update will overwrite it.
4. When the change asks for a different job from the skill's Intent, change nothing and stop as `SKILL.md`'s Autonomy
   says: the options are to change the Intent, or to `create` a new skill for the new job.

## 2. Change it

1. Make the change the work names, and nothing else; write what you change as [isolation](isolation.md) says. At `ask`, propose it and stop for the answer first.
2. When the change adds or alters a behavior, add a trigger or outcome case for it with `skill case add`, with an
   `id`, and a criterion under `## Done when` with a rubric when the result changes. Put an outcome case in the scope
   of the part it changes: `--scope <part>` for a part with an eval folder (`evals/<part>/`), the root scope
   otherwise. Removing or weakening a criterion is the author's decision: stop as [test](test.md) says.
3. When an edit lands in a section of `SKILL.md` every part reads, but concerns only some parts, propose moving that
   text into those parts' instructions files, so a later change to it re-runs only their cases. At `ask`, propose it
   and stop for the answer. At `apply-safe`, make the move only when `check` and `test` pass after it with no
   criterion worse; otherwise ask. At `apply`, make it and report it.
4. When the author reports a failure seen in the skill's real use, write a case that reproduces it, and offer to mark it
   known to fail with the author's reason ([fails](fails.md)), so it stays red until the skill is fixed. Mark it only
   on yes.
5. When a built or generated file depends on what was edited (a compiled script, a generated manifest), rebuild it as
   the repository's instructions say. When the change adds or alters code the skill ships, build it: load `skill.build`
   with the `reference` skill of `cyber-agentkit` and follow it.

## 3. Check, then test

1. Run `skill structure` as [isolation](isolation.md) says and report its `summary`. When the skill scores badly,
   restructure it only when the author asked for it; otherwise suggest the change with the numbers behind it, and make
   none. The score never blocks the run.
2. Run [check](check.md). Follow [fix](fix.md) for each failure it finds, at the same level, and stop when `check` still
   fails.
2. Always run the estimate as [test](test.md) says, even when you expect `test` to fail or to need the author, and
   write the `Test budget:` line it prints; the report shows that line whether `test` ran or not. Within the
   budget, run [test](test.md) without asking. Over it, stop as Stops says, and keep the change. Name no case and
   pass no `--all`: `test` then runs only the cases the change made stale, unless the author asked for every case.
4. Follow [fix](fix.md) for each failure `test` finds before running a case it did not reach, then run `test` again
   within the budget. When a failure stays, stop and report it with the cases not reached. A criterion worse than before is reported, not hidden.

## Report

The autonomy line, then what changed and why, each case or criterion added with its scope, any text moved out of a
shared section, and each decision made on the author's behalf, and the structure numbers before and after, with any restructure suggested. Say which scopes `test` ran, each with the input that
changed or the cases with no entry, and which stayed current, from the result's `selected`. End with the final `check` result, run after your last edit (each failing ID with its severity), the `Test budget:` line as
printed, and the `test` result per criterion and per trigger case. When `test` did not run or failed to start, say `test`
did not run and the reason, such as an error it printed, beside the `Test budget:` line; never ask the author whether to run it. Show these even when
every check passed.
