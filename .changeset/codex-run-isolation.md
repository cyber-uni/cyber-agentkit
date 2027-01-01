---
"cyber-agentkit": minor
---

`skill test` and `instruction compare` on Codex now say when your global `AGENTS.md` reached every run, in the report and in the saved result (`leaks`), and only when you have one. With `CODEX_API_KEY` or `CODEX_ACCESS_TOKEN` set, each run starts from an empty Codex folder, so that file stays out. Before the first run the test asks `codex login status`, with no model call, and stops with `error: login:` when a run would not be logged in. `headlessInvocation('codex').isolation` names the files behind the leak (`leakFiles`), the login check (`login.status`), and the sign-in command (`login.signIn`); `login.passEnv` no longer lists `OPENAI_API_KEY`, which `codex exec` does not read as a login.
