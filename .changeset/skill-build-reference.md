---
"cyber-agentkit": minor
---

`/skill` loads a new reference, `skill.build`, and builds the code a skill ships: at the end of `create` and `update`, and before `test` and `check` run that code. The default tells the agent to work out the project's toolchain from the repository, show the build command before its first run, and run it; it names no specific command. A project customizes `skill.build` at the repository, user, or managed tier to add steps the agent cannot know. A repository-level copy can run any command.
