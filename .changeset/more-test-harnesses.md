---
"cyber-agentkit": minor
---

`skill test` and `instruction compare` can drive Copilot CLI, Gemini CLI, and Qwen Code: `--harness copilot-cli`, `gemini-cli`, or `qwen-code`. Each run starts from an empty config folder, so it takes its login only from a variable, such as `GH_TOKEN`, `GEMINI_API_KEY`, or `OPENAI_API_KEY`; without one the test stops with `error: login:`. `headlessInvocation()` declares the `isolation` of the three, with the new `login.store` value `'env'`. Cursor is still refused, now with the reason, in `isolationGap` too: its output is not verified to show that a skill was used.
