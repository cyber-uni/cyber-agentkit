# Write a skill for isolation

Lay a skill out so that one edit makes few eval cases stale. `create` and `update` load this file when they write or
change a skill's steps, and measure the result at their end.

## Write

1. One capability per part. Each job that runs on its own (a command, a mode, a step) has its own
   `references/<part>.md` and its own eval folder, and a part's text names no other part's.
2. Keep text every part reads, in `SKILL.md` outside a part's file, short and stable: routing, shared vocabulary, and
   the criteria. A fact only one part needs goes in that part. An edit to shared text makes every part's cases stale.
3. Put deterministic behavior in code in its own place: a step that applies fixed rules to data goes in `scripts/`,
   with unit tests, in the language the project already uses and built as the `skill.build` reference says
   (load it with the `reference` skill of `cyber-agentkit`). A script changes less often than prose,
   and a prose step does not repeat what it does.

## Measure

At the end of `create` and `update`, run `skill structure <skill folder>` and report its numbers:

- **Isolation** of a scope: the share of its parts no other scope depends on. 1 is fully isolated.
- **Blast radius** of a shared part: the cases an edit to it makes stale, and the scopes they are in.
- **Cohesion** of a shared part: how much the scopes that share it have else in common. Low means the part serves
  scopes with little in common, so split it.

Name the numbers behind each change you make or suggest, so the author sees why. A scope with isolation under 0.5, or a
shared part whose blast radius covers cases of scopes with low cohesion, scores badly: restructure it as Write says
before the evals are recorded, then measure again. The score reports and never blocks: the author decides whether to
keep a layout that scores badly.

Restructure only the skill being created or changed. A skill already recorded is restructured only when asked.
