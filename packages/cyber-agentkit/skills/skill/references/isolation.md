# Write a skill for isolation

Lay a skill out so that one edit makes few eval cases stale. `create` and `update` load this file when they write or
change a skill's steps, and measure the result at their end.

## Write

1. One capability per part. Each job that runs on its own (a command, a mode, a step) has its own
   `references/<part>.md` and its own eval folder, and a part's text names no other part's.
2. Keep text every part reads, in `SKILL.md` outside a part's file, short and stable: routing, shared vocabulary, and
   the criteria. A fact only one part needs goes in that part. An edit to shared text makes every part's cases stale.
3. Route each part by its own row of a table in `SKILL.md`, and link the part's file from that row only. A row belongs
   to its part; a link anywhere else in `SKILL.md`, such as a list, a step, or `## Done when`, makes every part read
   the file, so no part's file stays private.
4. Put deterministic behavior in code in its own place: a step that applies fixed rules to data goes in `scripts/`,
   with unit tests, in the language the project already uses and built as the `skill.build` reference says
   (load it with the `reference` skill of `cyber-agentkit`). A script changes less often than prose,
   and a prose step does not repeat what it does.

## Measure

At the end of `create` and `update`, run `skill structure <skill folder>`. Report the two lines of its `summary` as
printed, and the source it names (`declared edges` or `guessed headings and links`), before and after any restructure.
The summary opens the output and gives each scope's isolation, and the blast radius and cohesion of the widest shared
part:

- **Isolation** of a scope: the share of its files no other scope reads. 1 is fully isolated. It counts a `##` section
  as its file and a router row as the file it routes to, and leaves out what every routed skill has: the front matter,
  the shared text of `SKILL.md`, its `## Done when`, and the root eval settings. A part laid out as Write says scores 1.
- **Blast radius** of a shared part: the cases an edit to it makes stale, and the scopes they are in.
- **Cohesion** of a shared part: how much the scopes that share it have else in common. Low means the part serves
  scopes with little in common, so split it. A part marked required in every routed skill, such as the front matter,
  is never a reason to restructure.

Name the numbers behind each change you make or suggest, so the author sees why. A scope with isolation under 0.5, or a
shared part whose blast radius covers cases of scopes with low cohesion, scores badly. What to do then depends on the
command:

- `create`: restructure the skill as Write says before its evals are recorded, then measure again.
- `update`: restructure only when the author asked for it. Otherwise report the numbers and suggest the change, naming
  the scope or part and the number behind it, and make no change the work did not name.

The score reports and never blocks: the author decides whether to keep a layout that scores badly.
