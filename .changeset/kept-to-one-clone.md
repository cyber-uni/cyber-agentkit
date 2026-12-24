---
"cyber-agentkit": minor
---

References have a new tier, `local`, for changes one person makes in one repository. Its files are in `cyber-agentkit/references/` inside the git folder that every worktree of the clone shares, so each worktree reads the same ones, git never commits them, and deleting the clone deletes them. It applies over the `repo` tier, and a managed reference still applies over it.

`reference create`, `customize`, and `delete`, and `harness add` and `harness remove`, take `--scope local`, and `reference where` lists the file. Outside a git repository there is no such tier: loading passes over it, and writing to it is refused.

`skill test` never reads its sandbox settings from the `local` tier, since git shows no change there, and warns when it finds some.
