---
'cyber-agentkit': patch
---

`skill test` installs a script sandbox with a zod free of [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and moves it to `@anthropic-ai/sandbox-runtime` 0.0.84. It now installs the sandbox with `npm install`, apart from the `npx` install of promptfoo.
