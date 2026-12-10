---
"cyber-agentkit": minor
---

`skill check` grades a missing piece by what it is for, whoever wrote the skill. A check stays critical only when the skill needs the piece to work, to be safe, or to run the eval cases it already has. A piece that only `/skill`'s own workflow uses is now a warning.

- An unlinked file under `references/` is its own warning, SHP-26. SHP-2 keeps only links and names to files and anchors that do not exist, which stays critical.
- SHP-7, which wants `SKILL.md` in its own folder under a `skills` root, is a warning.
- TRG-5, which wants a name-only description to read exactly `By name only` or `Partial Skill: …`, is a warning.
- INT-1 counts the opening of the `SKILL.md` body as the Intent when the skill has no `README.md`.
- RES-1, which wants a `## Research` section in `README.md`, is a warning, and a research section under another heading, such as "Prior art", counts.
- A skill with no eval file warns VER-20 and skips every other Verification check, where VER-1 used to fail as critical. The warning names a file under `evals/` in another format, such as an `evals.json`. VER-1 still fails as critical when the eval files that exist break the format.
