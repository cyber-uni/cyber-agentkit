---
"cyber-agentkit": minor
---

The package ships a `llms.txt` beside its bundled `docs/`. Its links are relative to the bundled pages (`./docs/<page>.md`) and it carries no Base URL, so they resolve offline inside `node_modules` and match the installed version. `docs:sync` writes it and `docs:check` fails when it is stale.
