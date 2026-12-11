---
description: The default Criteria aspect of /skill - a skill's Criteria as a Done when list of boolean statements about its result.
tags: [skill-design, aspect, criteria]
implements: skill-design.aspects.criteria@1
check-script: ../skills/skill/scripts/check-criteria.mjs
notice: "One tier of the reference `skill-design.aspects.criteria`. Another tier may override it: resolve it with the `reference` skill (`reference load skill-design.aspects.criteria`), and read this file only when that cannot run."
---

Every skill needs a done condition, including a skill that only another skill loads: the agent, or the skill that
loads it, has to know when the job is done. `/skill` writes it as a `## Done when` section of `C<n>` items, the form
`skill test` grades by ID. A missing one is a warning, not critical, for every skill: it costs `skill test` the
criteria it grades, not the skill its working, and a repository adopting `/skill check` converts its skills to the
section one at a time.

A done condition stated in prose passes CRI-1: text of `SKILL.md`, in any language and any wording, that says when the
job is done, such as "The session is done when the frontier is empty." Only reading decides it, so the check script
fails CRI-1 and `/skill check` turns the failure into a pass when it reads one. CRI-2 then fails as a warning: the prose
has no IDs, so `skill test` cannot grade it.

## Draft

1. From the Intent, list what must be true of the result when the job is done well. Ask what a reviewer of the result
   would reject, and what the author corrected last time the job was done by hand.
2. Write each as one statement that is true or false of the result: "every merged pull request appears once", not
   "summarize the pull requests well". Name the thing in the result a reader looks at.
3. Keep only what a reader can decide from the result and the case's inputs, without seeing how the agent worked. A
   rule about how to work belongs in the steps, not here.
4. Give each an ID, `C1`, `C2`, and so on, in the order a reviewer would check them.
5. Write them as the last section of `SKILL.md`, `## Done when`, one per line: `- **C1.** <statement>`. Add one line
   before the list: "Before reporting done, check each of these against the result. Report any that fails."
6. In a router skill, which sends each request to one command file under `references/`, keep in `SKILL.md`'s
   `## Done when` only the criteria every command shares. Put each command's own criteria in a `## Done when` section
   at the end of its command file, and add a line to `SKILL.md`'s `## Done when` pointing there. A run then loads only
   the routed command's criteria. IDs stay unique across all the files.
7. Show the list to the author. Three to seven criteria is usual; more than ten usually means two jobs.

## Criteria

- **CRI-1** [script, warning] `SKILL.md` has a `## Done when` section, and that section, or the `## Done when` of a file under
  `references/` the body links, lists at least one item; or `SKILL.md` states its done condition in prose, which
  reading decides.
- **CRI-2** [script] Each item starts with an ID `C<n>`, and no ID appears twice across `SKILL.md` and the reference
  files it links. In `SKILL.md`, a line with no ID that links a reference file points to that file's list and is not an
  item. A done condition stated only in prose fails it as a warning, which reading decides.
- **CRI-3** [read, warning] Each item is true or false of the result, not a goal or a quality ("clear", "good", "well").
- **CRI-4** [read, warning] Each item can be decided from the result and the case's inputs alone.
- **CRI-5** [read, warning] Together the items cover the result the Intent names; nothing the Intent promises is left
  without a criterion.
- **CRI-6** [read, warning] No item restates a rule another aspect already checks, such as the description's length.

## Fix

- CRI-1: draft the section as in Draft, and ask the author to approve it.
- CRI-2, done condition in prose: restate the sentence as `C<n>` items under `## Done when`, as in Draft steps 4 and
  5, keeping what it asks: split it into the facts it names, and add or drop none. Show the sentence beside the items.
  This makes the criterion checkable without changing it, so it follows the run's autonomy level; when the sentence
  has two readings, ask the author.
- CRI-2: number the items in order; a duplicate ID takes the next free one, and its rubric is renamed with it.
- CRI-3, CRI-4: rewrite the item as the observable fact the author meant, and ask the author when there are two
  readings.
- CRI-5: propose a criterion for each uncovered part of the Intent; the author decides.
- CRI-6: remove the item.

## Enhance

- A correction the user made while using the skill that no criterion catches.
- A criterion every saved result passes in the baseline run too: it does not show what the skill adds.
- A criterion that fails often with the skill: it may ask for something the steps never say.
